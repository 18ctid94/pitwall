import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {normalizePreferences,accent,route,upcomingRace,storageKey} from '../src/model.ts';
const get=p=>JSON.parse(readFileSync(new URL('../public/'+p,import.meta.url),'utf8'));
test('27 season layouts all have actual SVG and display path',()=>{
 const layouts=get('circuits/index.json'),a=get('f1/2026.json'),b=get('f1/2027.json');
 const used=new Set([...a.races,...b.races].map(r=>r.layoutId));
 assert.equal(used.size,27);
 for(const id of used){assert(layouts[id].path.length>10);assert(existsSync(new URL('../public/circuits/'+id+'.svg',import.meta.url)));}
});
test('pilot audit is honest; no official coordinate status claimed',()=>{
 const {pilots}=get('circuits/audit.json');assert.equal(pilots.length,4);
 for(const p of pilots){assert.equal(p.officialSectorStatus,'unverified');assert(p.svgSampleMaxNearestError<1);assert(Number.isFinite(p.fit.normalizedRMSEPercent));}
 assert.equal(pilots.find(p=>p.layoutId==='madring-1').bacingerLength-pilots.find(p=>p.layoutId==='madring-1').pitwallLength,58);
});
test('preference normalization and theme do not touch legacy keys',()=>{
 assert.equal(storageKey,'pitwall.renewal.preferences.v1');
 assert.deepEqual(normalizePreferences({language:'en',following:['mercedes','mercedes','bad'],theme:'mercedes'}),{language:'en',following:['mercedes'],theme:'mercedes'});
 assert.equal(accent(normalizePreferences({following:['mercedes'],theme:'mercedes'})),'#40d6c1');
 assert.equal(accent(normalizePreferences({following:[],theme:'mercedes'})),'#f05b57');
});
test('hash routes, unknown fallback and next calendar event',()=>{
 assert.deepEqual(route('#/race/2026-01'),{page:'race',id:'2026-01'});
 assert.equal(route('#/nope').page,'home');
 assert.equal(upcomingRace(get('f1/2027.json'),new Date('2026-12-29')).id,'2027-01');
 assert.equal(upcomingRace(get('f1/2026.json'),new Date('2026-12-29')),undefined);
});
