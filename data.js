export const KEY='winter-arc.v1:'+new URL('./',import.meta.url).pathname;
export const START='2026-12-14';
export const TRACK_START='2026-12-17';
export const END='2027-03-13';
export const PREP='2026-12-07';
export const holidayDefault={from:'2026-12-19',through:'2027-01-03'};
export const DAY=86400000;
export const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export const CATEGORIES={morning:'Morning routine',work:'Workday',shutdown:'Work shutdown',evening:'Evening routine',habits:'Daily habits'};
export const STAGES=[{id:2,day:31,title:'Momentum'},{id:3,day:61,title:'Consolidation'}];
// Phase windows are fixed. A phase starts on its start date; the latest start on or before a day decides its phase.
export const PHASES=[{start:'2026-12-08',through:'2026-12-18'},{start:'2026-12-19',through:'2027-01-03'},{start:'2027-01-02',through:'2027-02-28'},{start:'2027-03-01',through:'2027-06-30'},{start:'2027-07-01',through:null}];
export const phaseOf=d=>{let p=0;PHASES.forEach((x,i)=>{if(d>=x.start)p=i});return p;};
// The date a checklist edit takes effect: today for the current phase, the start date for a later one, clamped to the phase window.
export const phaseRef=(p,today)=>{const x=PHASES[p];let d=today>x.start?today:x.start;if(x.through&&d>x.through)d=x.through;return d;};
export const stageDate=stage=>add(START,stage===2?30:60);
export const stageOpens=stage=>add(stageDate(stage),-7);
export const stageCanPlan=(stage,d)=>d>=stageOpens(stage)&&d<=(stage===2?add(stageDate(3),-1):END);
export const historyDate=d=>d>=PREP&&d<=END;
export const photoOK=s=>typeof s==='string'&&s.length<=610000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(s);
export function key(d=new Date()){return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
export const ordinal=d=>Math.round(Date.parse(d+'T00:00:00Z')/DAY);
export const fromOrdinal=n=>new Date(n*DAY).toISOString().slice(0,10);
export const add=(d,n)=>fromOrdinal(ordinal(d)+n);
export const difference=(a,b)=>ordinal(a)-ordinal(b);
export const isDate=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&Number.isFinite(ordinal(s))&&fromOrdinal(ordinal(s))===s;
export const inArc=d=>d>=START&&d<=END;
export const weekday=d=>((ordinal(d)+3)%7+7)%7;
export const weekStart=d=>add(d,-weekday(d));
export const dayNumber=d=>difference(d,START)+1;
export const arcDay=d=>Math.max(0,Math.min(90,dayNumber(d)));
export const showDate=(d,opts={month:'short',day:'numeric'})=>new Intl.DateTimeFormat('en-US',{timeZone:'UTC',...opts}).format(new Date(d+'T12:00:00Z'));
export const phase=d=>d<31 ? 'Foundation' : d<61 ? 'Momentum' : 'Consolidation';
export const climb=d=>d===90?'🏆 The Summit':d>=61?'🏔️ Near the Summit':d>=31?'⛰️ The Ascent':'🏕️ Base Camp';
export const id=()=>globalThis.crypto?.randomUUID?.()??('id-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2));
export const percent=(a,b)=>b?Math.round(a/b*100):0;
export const setFrom=d=>d<START?START:d>END?END:d;
export const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function defaultSchedules(){return [
 {id:'default',kind:'default',name:'Default',days:127,from:'',through:'',fixed:true,am:[],pm:[]},
 {id:'saturday',kind:'weekday',name:'Saturday',days:1<<5,from:'',through:'',fixed:false,am:[],pm:[]},
 {id:'sunday',kind:'weekday',name:'Sunday',days:1<<6,from:'',through:'',fixed:false,am:[],pm:[]}];}
export function defaults(){
  const records=(data,group)=>data.map(([label,time='',days=127,timer=0],i)=>({id:group+'-'+i,label,group,time,days,timer,phase:0,from:START}));
  return {version:1,mountain:[],prep:[],prepDone:null,photo:null,stagePlans:{},
  routines:records([['FBYT & Pin during Freedom breaks only']],'habits'),
  reset:['Laundry and prepare clothes','Grocery delivery and food prep','Clean','Self-care','Prepare outfits (Saturday)','Plan work priorities','Review calendar and appointments','Plan workouts','Fun, especially outdoors','Thrifting or shopping','Sunday morning plans','Library'].map((label,i)=>({id:'reset-'+i,label,from:START})),
  split:['Upper','Legs','Flex','Upper','Legs','Run & calisthenics','Flex'],checks:{},resetChecks:{},proof:{},goals:[],favorites:[],why:{},weeklyTarget:75,weeklyReward:'',weeklyRewards:{},milestoneSeen:{},program:{practice:{},light:{},reviews:{},adopted:{}},capacity:{steps:[],logs:{},check:null},season:{holiday:{...holidayDefault},conference:null,touch:{},takeaway:{},personal:{steps:[],logs:{},check:null}},rewards:{},claimed:{},resumes:{},timer:null,schedules:defaultSchedules(),listSets:[{id:'default',kind:'default',name:'Default',days:127,from:'',through:''}],runs:{},liveClosed:'',routineDone:{},officeDone:{},pmFirst:{},routineDays:{am:127,pm:79},bonuses:[],bonusChecks:{}};
}
export function active(row,d){return row.from<=d&&(!row.until||d<row.until)}
export function seasonMode(s,d){const within=r=>r&&d>=r.from&&d<=r.through;return within(s.season?.holiday)?'holiday':within(s.season?.conference)?'conference':'work';}
export function isWorkRoutine(r){return r.group==='work'||r.group==='shutdown'||(typeof r.workOnly==='boolean'?r.workOnly:['morning-2','morning-6'].includes(r.id));}
export function plan(s,d){return s.routines.filter(r=>active(r,d)&&(r.days&(1<<weekday(d)))&&(seasonMode(s,d)==='work'||!isWorkRoutine(r)));}
export function lastSpecialEnd(s,d){
 return [s.season?.holiday?.through,s.season?.conference?.through].filter(x=>x&&x<d).sort().at(-1)??null;
}
export function tally(s,d,group){const p=plan(s,d).filter(r=>!group||r.group===group);return [p.filter(r=>s.checks[d]?.[r.id]).length,p.length]}
export function weekTally(s,w,through,includeToday=true){
  let done=0,total=0;
  for(let i=0;i<7;i++){const d=add(w,i);if(!inArc(d)||d>through||(!includeToday&&d===through))continue;const [a,b]=tally(s,d);done+=a;total+=b;}
  return {done,total,pct:percent(done,total)};
}
const isObject=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const cleanText=(v,max=2000)=>typeof v==='string'?v.slice(0,max):'';
const safeId=x=>typeof x==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(x)&&!['__proto__','constructor','prototype'].includes(x);
const list=v=>Array.isArray(v)?v.slice(0,2500):[];
const boolMap=v=>Object.fromEntries(Object.entries(isObject(v)?v:{}).filter(([k,b])=>safeId(k)&&b===true));
const dated=(v,fn)=>Object.fromEntries(Object.entries(isObject(v)?v:{}).filter(([k])=>isDate(k)&&historyDate(k)).map(([k,x])=>[k,fn(x)]));
export function normalize(o){
  if(!isObject(o)||o.version!==1||!Array.isArray(o.routines)||!Array.isArray(o.reset))throw Error('This is not a supported Winter Arc backup.');
  const base=defaults();
  const rows=(v,fn)=>{const seen=new Set();return list(v).filter(x=>isObject(x)&&safeId(x.id)&&typeof x.label==='string'&&x.label.trim()&&!seen.has(x.id)&&seen.add(x.id)).map(x=>fn({...x,label:cleanText(x.label,180)}));};
  const dates=x=>({from:isDate(x.from)?x.from:START,...(isDate(x.until)?{until:x.until}:{})});
  // Keep prior preparation records separate from the new, blank Prep Day.
  base.mountain=rows(o.mountain,x=>({id:x.id,label:x.label,group:cleanText(x.group,80),done:x.done===true}));
  base.prep=rows(o.prep,x=>({id:x.id,label:x.label,done:x.done===true}));
  base.prepDone=typeof o.prepDone==='string'&&Number.isFinite(Date.parse(o.prepDone))?o.prepDone:null;
  base.photo=photoOK(o.photo)?o.photo:null;
  base.stagePlans=Object.fromEntries(STAGES.flatMap(({id})=>{
    const x=o.stagePlans?.[id];
    return x&&['hold','habit','goal'].includes(x.type)?[[id,{type:x.type,kind:x.kind==='Work'?'Work':'Personal',label:cleanText(x.label,180),rowId:safeId(x.rowId)?x.rowId:null}]]:[];
  }));
  base.routines=rows(o.routines,x=>({id:x.id,label:x.label,group:Object.hasOwn(CATEGORIES,x.group)?x.group:'habits',time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time)?x.time:'',days:Number.isInteger(x.days)&&x.days>=1&&x.days<=127?x.days:127,timer:x.timer===10?10:0,...(safeId(x.set)?{set:x.set}:{}),phase:Number.isInteger(x.phase)&&x.phase>=0&&x.phase<PHASES.length?x.phase:0,...(typeof x.workOnly==='boolean'?{workOnly:x.workOnly}:{}),...dates(x)}));
  base.reset=rows(o.reset,x=>({id:x.id,label:x.label,...dates(x)}));
  base.split=base.split.map((v,i)=>cleanText(o.split?.[i],80)||v);
  base.checks=dated(o.checks,boolMap);
  base.resetChecks=dated(o.resetChecks,boolMap);
  base.proof=dated(o.proof,x=>cleanText(x));
  base.why=Object.fromEntries(['doing','life','repeating','prove','sacrifice'].map(k=>[k,cleanText(o.why?.[k],4000)]));
  base.goals=rows(o.goals,x=>({id:x.id,label:x.label,kind:x.kind==='Work'?'Work':'Personal',done:x.done===true,added:isDate(x.added)?x.added:START,...(isDate(x.from)?{from:x.from}:{})}));
  base.favorites=[...new Set(list(o.favorites).filter(x=>Number.isInteger(x)&&x>=0&&x<40))];
  base.weeklyTarget=Number.isFinite(o.weeklyTarget)?Math.max(1,Math.min(99,Math.round(o.weeklyTarget))):75;
  base.weeklyReward=cleanText(o.weeklyReward,500);
  base.weeklyRewards=dated(o.weeklyRewards,x=>cleanText(x,500));
  base.milestoneSeen=boolMap(o.milestoneSeen);
  base.program={
    practice:dated(o.program?.practice,x=>x===true),
    light:dated(o.program?.light,x=>x===true),
    reviews:dated(o.program?.reviews,x=>({load:['room','full'].includes(x?.load)?x.load:'',note:cleanText(x?.note,1000)})),
    adopted:Object.fromEntries(Object.entries(boolMap(o.program?.adopted)).filter(([k])=>k==='momentum'||k==='consolidation'))
  };
  base.rewards=Object.fromEntries([7,30,60,90].map(k=>[k,cleanText(o.rewards?.[k],500)]));
  const limits={focus:9,early:9,submit:7,attention:9,follow:8};
  const validLevel=x=>isObject(x)&&Object.hasOwn(limits,x.lane)&&Number.isInteger(x.level)&&x.level>=0&&x.level<limits[x.lane];
  base.capacity={
    steps:list(o.capacity?.steps).filter(x=>validLevel(x)&&isDate(x.from)&&inArc(x.from)).map(x=>({lane:x.lane,level:x.level,from:x.from})).sort((a,b)=>a.from.localeCompare(b.from)),
    logs:Object.fromEntries(Object.entries(dated(o.capacity?.logs,x=>x)).filter(([,x])=>validLevel(x)&&['target','light'].includes(x.status)).map(([k,x])=>[k,{lane:x.lane,level:x.level,status:x.status}])),
    check:isDate(o.capacity?.check?.date)&&inArc(o.capacity.check.date)&&['room','strained'].includes(o.capacity.check.load)?{date:o.capacity.check.date,load:o.capacity.check.load}:null
  };
  if(isObject(o.season)){
    const validateRange=r=>isDate(r?.from)&&isDate(r?.through)&&inArc(r.from)&&inArc(r.through)&&r.from<=r.through?{from:r.from,through:r.through}:null;
    const personal=o.season.personal;
    const validPersonal=x=>isObject(x)&&Number.isInteger(x.level)&&x.level>=0&&x.level<=6;
    base.season={
      holiday:validateRange(o.season.holiday),conference:validateRange(o.season.conference),
      touch:dated(o.season.touch,boolMap),takeaway:dated(o.season.takeaway,x=>cleanText(x)),
      personal:{
        steps:list(personal?.steps).filter(x=>validPersonal(x)&&isDate(x.from)&&inArc(x.from)&&safeId(x.track)&&cleanText(x.name,180).trim()).map(x=>({from:x.from,name:cleanText(x.name,180),level:x.level,track:x.track})).sort((a,b)=>a.from.localeCompare(b.from)),
        logs:Object.fromEntries(Object.entries(dated(personal?.logs,x=>x)).filter(([,x])=>validPersonal(x)&&safeId(x.track)&&['target','light'].includes(x.status)).map(([k,x])=>[k,{level:x.level,track:x.track,status:x.status}])),
        check:isDate(personal?.check?.date)&&inArc(personal.check.date)&&['room','strained'].includes(personal.check.load)?{date:personal.check.date,load:personal.check.load}:null
      }
    };
  }
  base.claimed=boolMap(o.claimed);
  base.resumes=dated(o.resumes,x=>x===true);
  base.timer=Number.isFinite(o.timer)?o.timer:null;
  // Checklist rows planned for the retired later phases are dropped; current rows keep their history.
  base.routines=base.routines.filter(r=>!(r.phase>0)).map(({phase,...r})=>r);
  const validStart=(x,fallback)=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x)?x:fallback;
  const item=x=>isObject(x)&&safeId(x.id)?{id:x.id,emoji:cleanText(x.emoji,16),time:cleanText(x.time,40),task:cleanText(x.task,180)}:null;
  if(Array.isArray(o.schedules)){
    let sc=list(o.schedules).filter(x=>isObject(x)&&safeId(x.id)&&['default','weekday','range'].includes(x.kind)).map(x=>({id:x.id,kind:x.kind,name:cleanText(x.name,60)||'Override',days:Number.isInteger(x.days)&&x.days>=0&&x.days<=127?x.days:127,from:isDate(x.from)?x.from:'',through:isDate(x.through)?x.through:'',fixed:{am:typeof x.fixed?.am==='boolean'?x.fixed.am:x.fixed!==false,pm:typeof x.fixed?.pm==='boolean'?x.fixed.pm:x.fixed!==false},start:{am:validStart(x.start?.am,'05:00'),pm:validStart(x.start?.pm,'17:00')},done:{am:cleanText(x.done?.am,80),pm:cleanText(x.done?.pm,80)},am:list(x.am).map(item).filter(t=>t&&t.task),pm:list(x.pm).map(item).filter(t=>t&&t.task)}));
    const def=sc.find(x=>x.kind==='default')??defaultSchedules()[0];
    base.schedules=[def,...sc.filter(x=>x.kind!=='default')];
  }
  if(Array.isArray(o.listSets)){
    const ls=list(o.listSets).filter(x=>isObject(x)&&safeId(x.id)&&['default','weekday','range'].includes(x.kind)).map(x=>({id:x.id,kind:x.kind,name:cleanText(x.name,60)||'Override',days:Number.isInteger(x.days)&&x.days>=0&&x.days<=127?x.days:127,from:isDate(x.from)?x.from:'',through:isDate(x.through)?x.through:''}));
    base.listSets=[ls.find(x=>x.kind==='default')??base.listSets[0],...ls.filter(x=>x.kind!=='default')];
  }
  base.runs=Object.fromEntries(Object.entries(isObject(o.runs)?o.runs:{}).filter(([k,v])=>isDate(k)&&isObject(v)).sort(([a],[b])=>a.localeCompare(b)).slice(-7).map(([k,v])=>[k,Object.fromEntries(['am','pm'].filter(w=>Number.isFinite(v[w])).map(w=>[w,v[w]]))]));
  base.liveClosed=cleanText(o.liveClosed,40);
  base.bonuses=rows(o.bonuses,x=>({id:x.id,label:x.label,...(x.removed===true?{removed:true}:{})}));
  base.bonusChecks=dated(o.bonusChecks,boolMap);
  const rd=x=>Number.isInteger(x)&&x>=0&&x<=127;
  if(isObject(o.routineDays))base.routineDays={am:rd(o.routineDays.am)?o.routineDays.am:127,pm:rd(o.routineDays.pm)?o.routineDays.pm:79};
  base.routineDone=Object.fromEntries(Object.entries(dated(o.routineDone,x=>({am:x?.am===true,pm:x?.pm===true}))).filter(([d,x])=>d>=TRACK_START&&inArc(d)&&(x.am||x.pm)));
  base.officeDone=Object.fromEntries(Object.entries(dated(o.officeDone,x=>x===true)).filter(([d,x])=>x&&d>=TRACK_START&&inArc(d)&&weekday(d)<5));
  base.pmFirst=Object.fromEntries(Object.entries(dated(o.pmFirst,x=>({task:cleanText(x?.task,180),time:cleanText(x?.time,40),emoji:cleanText(x?.emoji,16)}))).filter(([d,x])=>inArc(d)&&[0,3].includes(weekday(d))&&x.task.trim()));
  return base;
}
export function backup(s,includePhoto=false){const data=JSON.parse(JSON.stringify(s)); if(!includePhoto)delete data.photo; return {format:'winter-arc-backup',version:1,data};}
export function recover(raw,previous){
  if(raw?.format!=='winter-arc-backup'||raw.version!==1)throw Error('Choose a Winter Arc JSON backup.');
  const next=normalize(raw.data);
  if(!Object.hasOwn(raw.data,'photo'))next.photo=previous.photo;
  return next;
}

// Routine schedules: a date range beats a weekday override, which beats the default. Earlier in the list wins.
export const bit=d=>1<<weekday(d);
export function pick(list,d){const b=bit(d);return list.find(x=>x.kind==='range'&&x.from&&x.through&&d>=x.from&&d<=x.through&&(x.days&b))??list.find(x=>x.kind==='weekday'&&(x.days&b))??list.find(x=>x.kind==='default');}
export const scheduleFor=(s,d)=>pick(s.schedules,d);
export const listSetFor=(s,d)=>pick(s.listSets,d);
// Reads "5am", "5:15 pm", "17:30" or a span like "5-5:15am". Minutes after midnight; ambiguous hours follow the previous item.
export function parseClock(text,prev,fallback){
  const m=[...String(text??'').matchAll(/(\d{1,2})(?::([0-5]\d))?\s*(am|pm|a|p)?\b/gi)].slice(0,2);
  if(!m.length)return null;
  const parts=m.map(x=>({h:+x[1],min:+(x[2]||0),mer:x[3]?x[3][0].toLowerCase():''}));
  if(parts[1]&&!parts[0].mer&&parts[1].mer)parts[0].mer=parts[1].mer;
  const conv=(p,after)=>{
    if(p.h>23||(p.mer&&(p.h<1||p.h>12)))return null;
    const c=p.mer?[(p.h%12+(p.mer==='p'?12:0))*60+p.min]:(p.h>12||p.h===0)?[p.h*60+p.min]:[(p.h%12)*60+p.min,(p.h%12+12)*60+p.min];
    if(after==null)return c.length>1&&fallback==='pm'?c[1]:c[0];
    const ok=c.find(v=>v>=after);return ok??c[0]+1440;
  };
  const start=conv(parts[0],prev);if(start==null)return null;
  return {start,end:parts[1]?conv(parts[1],start):null};
}
export function parseMinutes(text){
  const t=String(text??'').toLowerCase();
  const h=t.match(/(\d+(?:\.\d+)?)\s*h(?:ou)?r?s?(?![a-z])/), m=t.match(/(\d+)\s*m(?:in(?:ute)?s?)?(?![a-z])/);
  let v=(h?parseFloat(h[1])*60:0)+(m?+m[1]:0);
  if(!h&&!m){const n=t.match(/\d+/);v=n?+n[0]:0;}
  return v>0?Math.min(Math.round(v),720):15;
}
export function fixedTimeline(items,which,base){
  let prev=null;const out=[];
  for(const it of items){const t=parseClock(it.time,prev,which);if(!t)continue;prev=t.start;out.push({...it,start:base+t.start*60000,hint:t.end!=null&&t.end>t.start?base+t.end*60000:null});}
  out.forEach((x,i)=>{x.end=out[i+1]?out[i+1].start:(x.hint??x.start+30*60000);});
  return out.filter(x=>x.end>x.start);
}
export function flexTimeline(items,startMs){
  let t=startMs;return items.map(it=>{const start=t;t+=parseMinutes(it.time)*60000;return {...it,start,end:t};});
}
