export type Provenance = { provider:string; source:string; license:string; licenseUrl:string; revision?:string; changes:string };
export type Session = { type:'FP1'|'FP2'|'FP3'|'SQ'|'SPRINT'|'QUALIFYING'|'RACE'; date:string; startUtc:string|null };
export type GrandPrix = { id:string; sourceRaceId:string; season:number; round:number; grandPrixId:string; name:string; circuitId:string; layoutId:string; lengthMeters:number; turns:number; scheduledLaps:number|null; sessions:Session[] };
export type RaceResult = {position:number|null;positionText:string;driverId:string;constructorId:string;points:number|null;laps:number|null;time:string|null;status:string|null};
export type Standing = {position:number|null;id:string;points:number|null};
export type Standings = {drivers:Standing[];constructors:Standing[]};
export type SeasonData = {schemaVersion:1;season:number;provenance:Provenance;races:GrandPrix[];results:Record<string,RaceResult[]>;standings:Standings;entrants:{constructorId:string;driverIds:string[]}[]};
export type Entity = {id:string;name:string};
export type Catalog = {schemaVersion:1;provenance:Provenance;drivers:Record<string,Entity & {firstName:string;lastName:string;code:string|null}>;constructors:Record<string,Entity>;circuits:Record<string,Entity & {fullName:string;countryId:string;latitude:number|null;longitude:number|null;layouts:{id:string;lengthMeters:number;turns:number}[]}>};
export type LiveData = {schemaVersion:1;season:number;baseRevision:string;updatedAt:string;throughRound:number;provenance:Provenance;results:SeasonData['results'];standings:Standings};
export type SeasonView = SeasonData & {resultProvenance:Provenance;throughRound:number;updatedAt:string|null;liveStatus:'base'|'updated'};

const root = () => import.meta.env.BASE_URL + 'f1/';
async function get<T>(file:string, signal?:AbortSignal):Promise<T>{
  const r=await fetch(root()+file,{signal});if(!r.ok)throw new Error(file+': HTTP '+r.status);return await r.json() as T;
}
export async function listSeasons(signal?:AbortSignal):Promise<number[]>{
  const x=await get<{schemaVersion:1;seasons:number[]}>('index.json',signal);
  if(x.schemaVersion!==1||!Array.isArray(x.seasons))throw new Error('Invalid F1 index');return x.seasons;
}
export async function loadCatalog(signal?:AbortSignal):Promise<Catalog>{
  const x=await get<Catalog>('catalog.json',signal);if(x.schemaVersion!==1||!x.drivers||!x.constructors||!x.circuits)throw new Error('Invalid F1 catalog');return x;
}
export function selectSeason(base:SeasonData, live?:LiveData):SeasonView {
  const baseRound=Math.max(0,...base.races.filter(r=>base.results[r.id]?.length).map(r=>r.round));
  const fallback:SeasonView={...base,resultProvenance:base.provenance,throughRound:baseRound,updatedAt:null,liveStatus:'base'};
  if(!live||live.schemaVersion!==1||live.season!==base.season||live.baseRevision!==base.provenance.revision||!Number.isInteger(live.throughRound)||live.throughRound<baseRound||live.throughRound>base.races.length||!live.results||!live.standings?.drivers?.length||!live.standings?.constructors?.length||live.provenance?.license!=='CC-BY-NC-SA-4.0'||!Number.isFinite(Date.parse(live.updatedAt)))return fallback;
  if(Object.keys(live.results).length!==live.throughRound||!base.races.slice(0,live.throughRound).every(r=>Array.isArray(live.results[r.id])&&live.results[r.id].length>=Math.max(1,base.results[r.id]?.length??0)))return fallback;
  return {...base,results:live.results,standings:live.standings,resultProvenance:live.provenance,throughRound:live.throughRound,updatedAt:live.updatedAt,liveStatus:'updated'};
}
export async function loadSeason(season:number,signal?:AbortSignal,enableOverlay=false):Promise<SeasonView>{
  if(!Number.isInteger(season)||season<1950||season>2100)throw new Error('Invalid season');
  const base=await get<SeasonData>(season+'.json',signal);
  if(base.schemaVersion!==1||base.season!==season||!Array.isArray(base.races)||!base.results||!base.standings)throw new Error('Invalid F1 season');
  if(!enableOverlay)return selectSeason(base);
  // No upstream API requests in browser. An unavailable overlay is an expected condition.
  try{return selectSeason(base,await get<LiveData>('live/'+season+'.json',signal));}catch(e){if(signal?.aborted)throw e;return selectSeason(base);}
}
export function nextSession(data:SeasonData,now=Date.now()):{race:GrandPrix;session:Session}|null{
  const list=data.races.flatMap(race=>race.sessions.filter(session=>session.startUtc&&Date.parse(session.startUtc)>now).map(session=>({race,session})));
  return list.sort((a,b)=>Date.parse(a.session.startUtc!)-Date.parse(b.session.startUtc!))[0]??null;
}
