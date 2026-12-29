import {readFile, writeFile, rename, mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';

export const circuitIds = Object.freeze({albert_park:'melbourne',shanghai:'shanghai',suzuka:'suzuka',bahrain:'bahrain',jeddah:'jeddah',miami:'miami',villeneuve:'montreal',monaco:'monaco',catalunya:'catalunya',red_bull_ring:'spielberg',silverstone:'silverstone',spa:'spa-francorchamps',hungaroring:'hungaroring',zandvoort:'zandvoort',monza:'monza',madring:'madring',baku:'baku',sepang:'sepang',marina_bay:'marina-bay',americas:'austin',rodriguez:'mexico-city',interlagos:'interlagos',vegas:'las-vegas',losail:'lusail',yas_marina:'yas-marina',portimao:'portimao',istanbul:'istanbul'});
export const teamIds=Object.freeze({red_bull:'red-bull',rb:'racing-bulls',aston_martin:'aston-martin',mercedes:'mercedes',ferrari:'ferrari',mclaren:'mclaren',alpine:'alpine',haas:'haas',audi:'audi',williams:'williams',cadillac:'cadillac'});
export const driverIds=Object.freeze({antonelli:'kimi-antonelli',max_verstappen:'max-verstappen',russell:'george-russell',norris:'lando-norris',hamilton:'lewis-hamilton',leclerc:'charles-leclerc',piastri:'oscar-piastri',hadjar:'isack-hadjar',lawson:'liam-lawson',gasly:'pierre-gasly',arvid_lindblad:'arvid-lindblad',colapinto:'franco-colapinto',bearman:'oliver-bearman',bortoleto:'gabriel-bortoleto',hulkenberg:'nico-hulkenberg',sainz:'carlos-sainz-jr',ocon:'esteban-ocon',alonso:'fernando-alonso',albon:'alexander-albon',tsunoda:'yuki-tsunoda',ryo_hirakawa:'ryo-hirakawa',stroll:'lance-stroll',bottas:'valtteri-bottas',perez:'sergio-perez',rafael_camara:'rafael-camara'});
const normalize=v=>String(v??'').normalize('NFKD').replace(/\p{Diacritic}/gu,'').replace(/[^a-z0-9]/gi,'').toLowerCase();
function mapped(id, aliases, entities, name) {
  const candidate=aliases[id];
  if(candidate && entities[candidate]) return candidate;
  const matches=Object.values(entities).filter(e=>normalize(e.name)===normalize(name));
  if(matches.length===1) return matches[0].id;
  throw Error('Unmapped provider ID: '+id);
}
const driver=(d,c)=>mapped(d.driverId,driverIds,c.drivers,d.givenName+' '+d.familyName);
const team=(t,c)=>mapped(t.constructorId,teamIds,c.constructors,t.name);
function numeric(v, field){if(v===null||v===undefined||v===''||!Number.isFinite(Number(v)))throw Error('Invalid '+field);return Number(v)}
function pos(v){const n=numeric(v,'position');if(!Number.isInteger(n)||n<1)throw Error('Invalid position');return n}
const optionalNum=v=>v==null||v===''?null:Number.isFinite(Number(v))?Number(v):null;
const raceId=(season,round)=>season+'-'+String(round).padStart(2,'0');
const pause=ms=>new Promise(r=>setTimeout(r,ms));
export async function requestPages(endpoint, fetcher=fetch) {
  let offset=0, total=null, rows=[], requests=0;
  while(total===null||offset<total){
    if(++requests>40)throw Error('Pagination ceiling reached');
    if(requests>1)await pause(400);
    const url='https://api.jolpi.ca/ergast/f1/'+endpoint+'?limit=100&offset='+offset;
    const r=await fetcher(url,{headers:{'User-Agent':'PITWALL-DataFoundation/1.0','Accept':'application/json'},signal:AbortSignal.timeout(20000)});
    if(!r.ok)throw Error('Jolpica HTTP '+r.status+(r.headers.get('Retry-After')?' Retry-After: '+r.headers.get('Retry-After'):''));
    const d=(await r.json()).MRData;if(!d)throw Error('Missing MRData');
    const t=numeric(d.total,'total'),o=numeric(d.offset,'offset'),limit=numeric(d.limit,'limit');
    if(!Number.isInteger(t)||t<0||!Number.isInteger(limit)||limit<1||o!==offset||(total!==null&&t!==total))throw Error('Invalid pagination');
    total=t;
    const page=d.RaceTable?.Races??d.StandingsTable?.StandingsLists;
    if(!Array.isArray(page))throw Error('Missing table');
    const size=page.reduce((n,x)=>n+(x.Results??x.DriverStandings??x.ConstructorStandings??[]).length,0);
    if(size!==Math.min(limit,total-offset))throw Error('Incomplete page');
    rows.push(...page);offset+=size;
    if(total===0)break;
  }
  return rows;
}
export function makeOverlay(base,catalog,raceRows,driverRows,teamRows,updatedAt=new Date().toISOString()){
  const results={}, seen=new Set();const season=base.season;
  for(const race of raceRows){
    const round=pos(race.round),id=raceId(season,round),target=base.races.find(r=>r.id===id);
    if(Number(race.season)!==season||!target||circuitIds[race.Circuit?.circuitId]!==target.circuitId||race.date!==target.sessions.find(s=>s.type==='RACE')?.date)throw Error('Race identity mismatch: '+id);
    const list=results[id]??=[];
    for(const x of race.Results??[]){
      const driverId=driver(x.Driver,catalog),constructorId=team(x.Constructor,catalog);
      const unique=id+'/'+driverId;if(seen.has(unique))throw Error('Duplicate result '+unique);seen.add(unique);
      list.push({position:pos(x.position),positionText:String(x.positionText??x.position),driverId,constructorId,points:numeric(x.points,'points'),laps:optionalNum(x.laps),time:x.Time?.time??null,status:x.status??null});
    }
    if(!list.length)throw Error('Empty race results');
    results[id]=list;
  }
  const rounds=Object.keys(results).map(id=>Number(id.split('-').at(-1))).sort((a,b)=>a-b);
  if(rounds.some((r,i)=>r!==i+1))throw Error('Non-contiguous result rounds');
  for(const id of Object.keys(base.results))if(!results[id])throw Error('Provider missing existing round '+id);
  if(!rounds.length){if(driverRows.length||teamRows.length)throw Error('Standings without results');return null;}
  const latest=rounds.at(-1);
  const collect=(rows,key,convert)=>{
    const result=[];const seen=new Set();
    for(const obj of rows){if(Number(obj.season)!==season||Number(obj.round)!==latest)throw Error('Standings round mismatch');for(const x of obj[key]??[]){const id=convert(x);if(seen.has(id))throw Error('Duplicate standings '+id);seen.add(id);result.push({position:pos(x.position),id,points:numeric(x.points,'points')});}}
    if(!result.length)throw Error('Missing standings');return result.sort((a,b)=>a.position-b.position);
  };
  const standings={drivers:collect(driverRows,'DriverStandings',x=>driver(x.Driver,catalog)),constructors:collect(teamRows,'ConstructorStandings',x=>team(x.Constructor,catalog))};
  if(base.standings.drivers.length>standings.drivers.length||base.standings.constructors.length>standings.constructors.length)throw Error('Incomplete standings');
  for(const [id,rows] of Object.entries(results)){if(rows.length<(base.results[id]?.length??1))throw Error('Incomplete race '+id);rows.sort((a,b)=>a.position-b.position);}
  return {schemaVersion:1,season,baseRevision:base.provenance.revision,updatedAt,throughRound:latest,provenance:{provider:'Jolpica F1 API',source:'https://api.jolpi.ca/ergast/f1/',license:'CC-BY-NC-SA-4.0',licenseUrl:'https://creativecommons.org/licenses/by-nc-sa/4.0/',changes:'Selected fields; mapped to PITWALL IDs; non-commercial use only.'},results,standings};
}
export async function refresh(root,season,fetcher=fetch){
  const dir=path.join(root,'public/f1'),base=JSON.parse(await readFile(path.join(dir,season+'.json'),'utf8')),catalog=JSON.parse(await readFile(path.join(dir,'catalog.json'),'utf8'));
  const results=await requestPages(season+'/results.json',fetcher);await pause(400);
  const drivers=await requestPages(season+'/driverstandings.json',fetcher);await pause(400);
  const teams=await requestPages(season+'/constructorstandings.json',fetcher);
  const overlay=makeOverlay(base,catalog,results,drivers,teams);
  if(!overlay){console.log('No published results: '+season+'; base kept');return null;}
  const dest=path.join(dir,'live',season+'.json');await mkdir(path.dirname(dest),{recursive:true});
  // A stale/corrupt upstream response must never overwrite a more complete local snapshot.
  try{const old=JSON.parse(await readFile(dest,'utf8'));if(old.season===season&&old.throughRound>overlay.throughRound)throw Error('Older provider result than existing snapshot');}catch(e){if(e.code!=='ENOENT')throw e;}
  await writeFile(dest+'.tmp',JSON.stringify(overlay)+'\n');await rename(dest+'.tmp',dest);
  console.log('Updated '+season+' through round '+overlay.throughRound);return overlay;
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
  const year=Number(process.argv[2]);if(![2026,2027].includes(year)){console.error('Usage: node scripts/f1/jolpica.mjs 2026|2027');process.exitCode=1;}
  else refresh(root,year).catch(e=>{console.error(e.message+'; base and last good overlay retained');process.exitCode=1;});
}
