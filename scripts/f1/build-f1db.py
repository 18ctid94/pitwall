"""Build versioned PITWALL base data from F1DB. Python 3.9+, PyYAML (dev-only)."""
import argparse, datetime, json, pathlib, re, urllib.request
import yaml

ROOT = pathlib.Path(__file__).resolve().parents[2]
PREFIX = 'f1db/f1db/'
SESSION_FIELDS = [('FP1','freePractice1'),('FP2','freePractice2'),('FP3','freePractice3'),('SQ','sprintQualifying'),('SPRINT','sprintRace'),('QUALIFYING','qualifying'),('RACE','')]
def parse(t):
    return yaml.load(t, Loader=yaml.BaseLoader)
def integer(v):
    return int(v) if v not in (None,'') and str(v).isdigit() else None
def num(v):
    return float(v) if v not in (None,'') else None
def utc(date, time):
    if not date: return None
    if not time: return {'date':date,'startUtc':None}
    if not re.fullmatch(r'\d{2}:\d{2}(:\d{2})?',time): raise ValueError(f'Invalid time {time}')
    dt=datetime.datetime.fromisoformat(date+'T'+time)
    return {'date':date,'startUtc':dt.isoformat(timespec='seconds')+'Z'}
def dump(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    tmp=path.with_suffix('.tmp')
    tmp.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    tmp.replace(path)
def get(url):
    req=urllib.request.Request(url,headers={'User-Agent':'PITWALL-DataFoundation/1.0','Accept':'application/vnd.github+json' if 'api.github.com' in url else '*/*'})
    with urllib.request.urlopen(req,timeout=30) as r: return r.read().decode()
def download(rev,seasons):
    data={}
    def raw(p):
        if PREFIX+p not in data: data[PREFIX+p]=get(f'https://raw.githubusercontent.com/f1db/f1db/{rev}/{p}')
        return data[PREFIX+p]
    def listing(p):
        return json.loads(get(f'https://api.github.com/repos/f1db/f1db/contents/{p}?ref={rev}'))
    for y in seasons:
        base=f'src/data/seasons/{y}'
        for f in ['driver-standings.yml','constructor-standings.yml','entrants.yml']:
            raw(base+'/'+f)
        for item in listing(base+'/races'):
            p=item['path']; raw(p+'/race.yml')
            # Source listing, not guessed dates, controls which results actually exist.
            for f in listing(p):
                if f['name']=='race-results.yml': raw(f['path'])
    ids={k:set() for k in ('drivers','constructors','circuits')}
    for v in list(data.values()):
        for field,kind in [('driverId','drivers'),('constructorId','constructors'),('circuitId','circuits')]:
            ids[kind].update(re.findall(r'\b'+field+r': ([a-z0-9-]+)',v))
    for kind,values in ids.items():
        for id in sorted(values): raw(f'src/data/{kind}/{id}.yml')
    return data
def build(data,rev,seasons,out):
    src={k.removeprefix(PREFIX):v for k,v in data.items() if k.startswith(PREFIX)}
    provenance={'provider':'F1DB','revision':rev,'source':'https://github.com/f1db/f1db/tree/'+rev+'/src/data','license':'CC-BY-4.0','licenseUrl':'https://creativecommons.org/licenses/by/4.0/','changes':'Selected fields, normalized IDs and UTC dates; no graphics copied.'}
    entities={}
    for kind in ['drivers','constructors','circuits']:
        catalog={}
        for path,t in src.items():
            if not path.startswith('src/data/'+kind+'/'):continue
            x=parse(t); id=x['id']; a={'id':id,'name':x['name']}
            if kind=='drivers':a.update(firstName=x.get('firstName'),lastName=x.get('lastName'),code=x.get('abbreviation'))
            if kind=='circuits':a.update(fullName=x.get('fullName'),countryId=x.get('countryId'),latitude=num(x.get('latitude')),longitude=num(x.get('longitude')),layouts=[{'id':l['id'],'lengthMeters':round(float(l['length'])*1000),'turns':int(l['turns'])} for l in x.get('layouts',[])])
            catalog[id]=a
        entities[kind]=dict(sorted(catalog.items()))
    outputs={}
    for season in seasons:
        base=f'src/data/seasons/{season}/'
        races=[]; results={}
        for path,t in sorted(src.items()):
            if not path.startswith(base+'races/') or not path.endswith('/race.yml'):continue
            x=parse(t); rid=f"{season}-{int(x['round']):02d}"; sessions=[]
            for kind,prefix in SESSION_FIELDS:
                date=x.get(prefix+'Date' if prefix else 'date');time=x.get(prefix+'Time' if prefix else 'time')
                value=utc(date,time)
                if value:sessions.append({'type':kind,**value})
            circuit=entities['circuits'][x['circuitId']]
            if x['circuitLayoutId'] not in [l['id'] for l in circuit['layouts']]:raise ValueError('Unknown layout '+x['circuitLayoutId'])
            r={'id':rid,'sourceRaceId':x['id'],'season':season,'round':int(x['round']),'grandPrixId':x['grandPrixId'],'name':x['officialName'],'circuitId':x['circuitId'],'layoutId':x['circuitLayoutId'],'lengthMeters':round(float(x['courseLength'])*1000),'turns':int(x['turns']),'scheduledLaps':integer(x.get('scheduledLaps') or x.get('laps')),'sessions':sessions}
            races.append(r)
            rp=path.replace('/race.yml','/race-results.yml')
            if rp in src:
                rows=parse(src[rp]) or []
                results[rid]=[{'position':integer(z.get('position')),'positionText':z.get('position'),'driverId':z['driverId'],'constructorId':z['constructorId'],'points':num(z.get('points')),'laps':integer(z.get('laps')),'time':z.get('time') or None,'status':z.get('reasonRetired') or None} for z in rows]
        if not races or [r['round'] for r in races]!=list(range(1,len(races)+1)):raise ValueError(f'Invalid round sequence: {season}')
        standings={}
        for key,kind,field in [('drivers','driver','driverId'),('constructors','constructor','constructorId')]:
            rows=parse(src.get(base+kind+'-standings.yml','')) or []
            standings[key]=[{'position':integer(z['position']),'id':z[field],'points':num(z['points'])} for z in rows]
        entrants=parse(src.get(base+'entrants.yml','')) or []
        roster=[{'constructorId':x['constructorId'],'driverIds':[d['driverId'] for d in x.get('drivers',[])]} for x in entrants]
        for rows in results.values():
            for row in rows:
                assert row['driverId'] in entities['drivers'] and row['constructorId'] in entities['constructors']
        outputs[season]={'schemaVersion':1,'season':season,'provenance':provenance,'races':races,'results':results,'standings':standings,'entrants':roster}
    # Validate all seasons before publishing any file.
    dump(out/'catalog.json',{'schemaVersion':1,'provenance':provenance,**entities})
    for season,data in outputs.items():dump(out/f'{season}.json',data)
    dump(out/'index.json',{'schemaVersion':1,'seasons':sorted(seasons),'provenance':provenance})
    return outputs
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--revision',required=True);p.add_argument('--seasons',nargs='+',type=int,default=[2026,2027]);p.add_argument('--source-json',type=pathlib.Path);p.add_argument('--out',type=pathlib.Path,default=ROOT/'public/f1');a=p.parse_args()
    if not re.fullmatch('[a-f0-9]{40}',a.revision):p.error('Use a pinned 40-character F1DB commit SHA')
    data=json.loads(a.source_json.read_text()) if a.source_json else download(a.revision,a.seasons)
    for y,v in build(data,a.revision,a.seasons,a.out).items():print(y,len(v['races']),'races',len(v['results']),'results')
