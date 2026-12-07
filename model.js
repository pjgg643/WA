export const KEY='winter-arc.v1:'+new URL('./',import.meta.url).pathname;
export const START='2026-12-08';
export const END='2027-03-07';
export const PREP='2026-12-07';
export const holidayDefault={from:'2026-12-19',through:'2027-01-03'};
export const DAY=86400000;
export const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export const CATEGORIES={morning:'Morning routine',work:'Workday',shutdown:'Work shutdown',evening:'Evening routine',habits:'Daily habits'};
export const STAGES=[{id:2,day:31,title:'Momentum'},{id:3,day:61,title:'Consolidation'}];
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
export function defaults(){
  const records=(data,group)=>data.map(([label,time='',days=127,timer=0],i)=>({id:group+'-'+i,label,group,time,days,timer,from:START}));
  return {version:1,mountain:[],prep:[],prepDone:null,photo:null,stagePlans:{},
  routines:[
    ...records([['Breakfast, stretch and meditate','05:30'],['Personal time','05:45'],['Email or appointment preparation','06:00',31],['Workout','06:30'],['Shower, breakfast and get ready','07:15'],['Open windows for plants'],['Leave for the office (8:00–8:15 a.m.)','08:00',31]],'morning'),
    ...records([['Deep work and appointment preparation','09:00',31],['Appointments and professional work','10:30',31],['Weekly routine, priority work or studying','10:30',17],['Post-appointment work','17:00',31],['Professional development','',31]],'work'),
    ...records([['Close or capture open commitments','',31],['Review tomorrow’s calendar','',31],['Pick tomorrow’s first priority','',31],['Set work aside','',31]],'shutdown'),
    ...records([['FBYT & Pin during Freedom breaks only']],'habits'),
    ...records([['Unwind and move'],['Dinner','19:30'],['Clean for 10 minutes','19:50',127,10],['Prepare tomorrow’s food, clothes and workout','20:00'],['Tea, shower and wind down','20:15'],['Vitamins'],['In bed','21:00'],['Reading','21:10'],['Lights out','21:30']],'evening')],
  reset:['Laundry and prepare clothes','Grocery delivery and food prep','Clean','Self-care','Prepare outfits (Saturday)','Plan work priorities','Review calendar and appointments','Plan workouts','Fun, especially outdoors','Thrifting or shopping','Sunday morning plans','Library'].map((label,i)=>({id:'reset-'+i,label,from:START})),
  split:['Upper','Legs','Flex','Upper','Legs','Run & calisthenics','Flex'],checks:{},resetChecks:{},proof:{},goals:[],favorites:[],why:{},weeklyTarget:75,weeklyReward:'',weeklyRewards:{},milestoneSeen:{},program:{practice:{},light:{},reviews:{},adopted:{}},capacity:{steps:[],logs:{},check:null},season:{holiday:{...holidayDefault},conference:null,touch:{},takeaway:{},personal:{steps:[],logs:{},check:null}},rewards:{},claimed:{},resumes:{},timer:null,private:{name:'',logs:{}}};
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
export function privateStats(s,d){
  const logs=Object.entries(s.private.logs).filter(([k])=>inArc(k)&&k<=d).sort(([a],[b])=>a.localeCompare(b));
  const wins=logs.filter(([,v])=>v==='abstained').length;
  const last=logs.filter(([,v])=>v==='lapse').at(-1)?.[0];
  return {wins,last,since:last?difference(d,last):null,logged:logs.length};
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
  base.routines=rows(o.routines,x=>({id:x.id,label:x.label,group:Object.hasOwn(CATEGORIES,x.group)?x.group:'habits',time:/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(x.time)?x.time:'',days:Number.isInteger(x.days)&&x.days>=1&&x.days<=127?x.days:127,timer:x.timer===10?10:0,...(typeof x.workOnly==='boolean'?{workOnly:x.workOnly}:{}),...dates(x)}));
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
  base.private={name:cleanText(o.private?.name,180),logs:Object.fromEntries(Object.entries(dated(o.private?.logs,x=>x)).filter(([,v])=>v==='abstained'||v==='lapse'))};
  return base;
}
export function backup(s,includePrivate=false,includePhoto=false){const data=JSON.parse(JSON.stringify(s)); if(!includePrivate)delete data.private; if(!includePhoto)delete data.photo; return {format:'winter-arc-backup',version:1,data};}
export function recover(raw,previous){
  if(raw?.format!=='winter-arc-backup'||raw.version!==1)throw Error('Choose a Winter Arc JSON backup.');
  const next=normalize(raw.data);
  if(!Object.hasOwn(raw.data,'private'))next.private=previous.private;
  if(!Object.hasOwn(raw.data,'photo'))next.photo=previous.photo;
  return next;
}
