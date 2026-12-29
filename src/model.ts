import type {GrandPrix,SeasonData} from './data/f1/index';
export type Page = 'home'|'calendar'|'standings'|'circuits'|'settings'|'race';
export const teams:Record<string,string>={alpine:'#f09bd2','aston-martin':'#35bca3',audi:'#e17b7d',cadillac:'#c5c5cd',ferrari:'#ef4c55',haas:'#dadce0',mclaren:'#ffa23c',mercedes:'#40d6c1','racing-bulls':'#8faaff','red-bull':'#8b9cf4',williams:'#589aff'};
export const storageKey='pitwall.renewal.preferences.v1';
export type Preferences={language:'ko'|'en';following:string[];theme:string};
export function normalizePreferences(value:unknown):Preferences {
 const v=value as Partial<Preferences>|null;
 const following=Array.isArray(v?.following)?[...new Set(v.following.filter(x=>typeof x==='string'&&Object.hasOwn(teams,x)))]:[];
 return {language:v?.language==='en'?'en':'ko',following,theme:typeof v?.theme==='string'&&following.includes(v.theme)?v.theme:''}
}
export function accent(p:Preferences){return teams[p.theme]||'#f05b57'}
export function route(hash:string):{page:Page;id:string} {
 const [p,id='']=hash.replace(/^#\/?/,'').split('/');
 return {page:['home','calendar','standings','circuits','settings','race'].includes(p)?p as Page:'home',id};
}
export function raceDate(r:GrandPrix){return r.sessions.find(s=>s.type==='RACE')?.date||''}
export function upcomingRace(s:SeasonData,now=new Date()){return s.races.find(r=>!s.results[r.id]?.length&&raceDate(r)>=now.toISOString().slice(0,10))}
export function displayDate(s:string,lang:'ko'|'en'){if(!s)return '—';return new Intl.DateTimeFormat(lang==='ko'?'ko-KR':'en-GB',{month:'short',day:'numeric',timeZone:'UTC'}).format(new Date(s+'T00:00:00Z'))}
