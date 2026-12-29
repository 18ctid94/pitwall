import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {makeOverlay,requestPages} from './jolpica.mjs';
import {selectSeason,nextSession} from '../../src/data/f1/index.ts';
const json=f=>JSON.parse(readFileSync(new URL('../../public/f1/'+f,import.meta.url),'utf8'));
const catalog=json('catalog.json'),a=json('2026.json'),b=json('2027.json');
test('source revision and 47 unique events, 23 actual results, 24 future events',()=>{
  assert.equal(a.races.length,23);assert.equal(b.races.length,24);
  assert.equal(Object.keys(a.results).length,23);assert.equal(Object.keys(b.results).length,0);
  assert.equal(a.standings.drivers.length,25);assert.equal(a.standings.constructors.length,11);
  assert.deepEqual(b.standings,{drivers:[],constructors:[]});
  assert.equal(new Set([...a.races,...b.races].map(r=>r.id)).size,47);
  assert.equal(a.entrants.length,11);assert.equal(b.entrants.length,11);
  assert.equal(b.races.filter(r=>r.sessions.some(s=>s.type==='SPRINT')).length,10);
  assert.equal(a.provenance.revision,b.provenance.revision);
});
test('calendar references and UTC date fields',()=>{
  for(const v of [a,b])for(const [i,r] of v.races.entries()){
    assert.equal(r.round,i+1);assert.equal(r.season,v.season);
    assert(catalog.circuits[r.circuitId].layouts.some(l=>l.id===r.layoutId));
    assert.equal(r.sessions.filter(s=>s.type==='RACE').length,1);
    assert.equal(new Set(r.sessions.map(s=>s.type)).size,r.sessions.length);
    for(const s of r.sessions){assert.match(s.date,/^\d{4}-\d{2}-\d{2}$/);if(s.startUtc){assert(s.startUtc.endsWith('Z'));assert(s.startUtc.startsWith(s.date));assert(Number.isFinite(Date.parse(s.startUtc)));}}
    for(const result of v.results[r.id]??[]){assert(catalog.drivers[result.driverId]);assert(catalog.constructors[result.constructorId]);}
  }
});
test('Bahrain race name is not a circuit key; new layout IDs exist',()=>{
  assert.equal(a.races.find(x=>x.grandPrixId==='bahrain').layoutId,'sepang-1');
  assert.equal(b.races[0].layoutId,'bahrain-1');
  assert(b.races.some(r=>r.layoutId==='portimao-1'));assert(b.races.some(r=>r.layoutId==='istanbul-1'));
  assert(b.races.some(r=>r.layoutId==='madring-1'));
});
test('UTC session time preserved; next race weekend selected',()=>{
  assert.equal(b.races[0].sessions.find(s=>s.type==='RACE').startUtc,'2027-03-14T15:00:00Z');
  assert.equal(nextSession(b,Date.parse('2026-12-29T00:00:00Z')).race.id,'2027-01');
  assert.equal(nextSession(a,Date.parse('2026-12-29T00:00:00Z')),null);
});
const driver={driverId:'russell',givenName:'George',familyName:'Russell'},team={constructorId:'mercedes',name:'Mercedes'};
const result={position:'1',positionText:'1',points:'25',laps:'57',Driver:driver,Constructor:team,status:'Finished'};
const race={season:'2027',round:'1',date:'2027-03-14',Circuit:{circuitId:'bahrain'},Results:[result]};
const ds=[{season:'2027',round:'1',DriverStandings:[{position:'1',points:'25',Driver:driver}]}];
const cs=[{season:'2027',round:'1',ConstructorStandings:[{position:'1',points:'25',Constructor:team}]}];
test('adapter canonical IDs, overlay provenance, no mutation',()=>{
  const live=makeOverlay(b,catalog,[race],ds,cs,'2027-03-14T18:00:00Z');
  assert.equal(live.results['2027-01'][0].driverId,'george-russell');
  assert.equal(live.results['2027-01'][0].constructorId,'mercedes');
  assert.equal(selectSeason(b,live).liveStatus,'updated');
  assert.equal(selectSeason(b).liveStatus,'base');assert.equal(Object.keys(b.results).length,0);
  assert.equal(selectSeason(b,{...live,baseRevision:'wrong'}).liveStatus,'base');
  assert.equal(selectSeason(b,{...live,throughRound:25}).liveStatus,'base');
});
test('empty pre-season is normal, invalid provider data rejected',()=>{
  assert.equal(makeOverlay(b,catalog,[],[],[]),null);
  assert.throws(()=>makeOverlay(a,catalog,[],[],[]),/missing existing round/);
  assert.throws(()=>makeOverlay(b,catalog,[{...race,Circuit:{circuitId:'sepang'}}],ds,cs),/identity mismatch/);
  assert.throws(()=>makeOverlay(b,catalog,[race,race],ds,cs),/Duplicate result/);
  assert.throws(()=>makeOverlay(b,catalog,[{...race,Results:[{...result,Driver:{driverId:'unknown',givenName:'Fake',familyName:'Name'}}]}],ds,cs),/Unmapped/);
  assert.throws(()=>makeOverlay(b,catalog,[race],[{...ds[0],round:'2'}],cs),/Standings round mismatch/);
});
test('pagination correctly concatenates split race results and rejects HTTP 429 / incomplete page',async()=>{
  const make=(offset,rows)=>new Response(JSON.stringify({MRData:{total:'2',offset:String(offset),limit:'1',RaceTable:{Races:[{...race,Results:rows}]}}}));
  let calls=0;const response=await requestPages('2027/results.json',async()=>make(calls++,[result]));
  assert.equal(response.length,2);assert.equal(calls,2);
  await assert.rejects(requestPages('2027/results.json',async()=>new Response('',{status:429,headers:{'Retry-After':'10'}})),/429/);
  await assert.rejects(requestPages('2027/results.json',async()=>make(0,[])),/Incomplete page/);
});
