import * as M from './model.js';
import { launch } from './app.js';

launch(api=>{
const {get,button,check,sortable,change,go,render,flash,celebrate,getEdit,setEdit,getDate,setDate}=api;
const H=M.escape;
const milestones={7:'First milestone',30:'Foundation established',60:'Momentum',90:'Completion'};
const title=(eyebrow,name,lead='')=>'<header class="page-head"><p class="eyebrow">'+H(eyebrow)+'</p><h1>'+H(name)+'</h1>'+(lead?'<p class="muted">'+H(lead)+'</p>':'')+'</header>';
const today=()=>M.key();
const latest=()=>today()>M.END?M.END:today();
const chosen=()=>M.inArc(getDate())&&getDate()<=latest()?getDate():M.setFrom(latest());
const writable=d=>M.isDate(d)&&M.inArc(d)&&d<=today();
const field=(label,name,value='',opts='')=>'<label class="field"><span>'+H(label)+'</span><input name="'+name+'" value="'+H(value)+'" '+opts+'></label>';
const bar=p=>'<progress max="100" value="'+p+'" aria-label="Completion '+p+' percent">'+p+'%</progress>';
const sel=(d,act='date',label='Review day')=>'<label class="date-field"><span>'+H(label)+'</span><input type="date" data-field="'+act+'" min="'+M.START+'" max="'+M.setFrom(latest())+'" value="'+d+'"></label>';
const manageHabits='habits:manage';
// Phase helpers. Each habit row carries a phase index; a row shows on days inside its phase.
let phaseSel=null;
const cur=()=>M.phaseOf(today());
const editableP=p=>p>=cur();
const pname=(s,p)=>(s.phaseNames[p]||'').trim()||'Phase '+(p+1);
const pdates=p=>M.showDate(M.PHASES[p].start)+' – '+(M.PHASES[p].through?M.showDate(M.PHASES[p].through):'beyond');
const refDay=p=>M.phaseRef(p,today());
const hasHabit=(r,p)=>r.group==='habits'&&(r.phase??0)===p;
const activeHabits=(s,d)=>s.routines.filter(r=>hasHabit(r,M.phaseOf(d))&&M.active(r,d)&&(r.days&(1<<M.weekday(d))));
const phaseRows=(s,p)=>s.routines.filter(r=>hasHabit(r,p)&&M.active(r,refDay(p)));
function habitForm(row,p){
 return '<form class="configure habit-form" data-form="habit" data-id="'+H(row?.id??'')+'"><input type="hidden" name="phase" value="'+p+'">'+field('Habit name','label',row?.label??'','maxlength="180" required')+
 '<div class="inline wrap actions"><button class="primary">'+(row?'Save habit':'Add habit')+'</button>'+
 (row?button('Cancel','edit',manageHabits)+button('Remove habit','remove-habit',row.id):'')+'</div></form>';
}
function habitCard(d){
 const s=get(), e=getEdit(), now=cur();
 const p=Math.max(now,Math.min(phaseSel??now,M.PHASES.length-1));
 const configuring=e===manageHabits||phaseRows(s,p).some(r=>r.id===e);
 const rows=configuring?phaseRows(s,p):activeHabits(s,d);
 const [n,total]=tally(s,d);
 const body=rows.map(r=>{
   if(configuring){
     const days=r.days!==127?'<small>'+M.DAYS.filter((_,i)=>r.days&(1<<i)).join(', ')+'</small>':'';
     const content=e===r.id?habitForm(r,p):'<div class="between"><div>'+H(r.label)+days+'</div>'+button('Rename','edit',r.id)+'</div>';
     return sortable('habits',r.id,content);
   }
   return '<div class="task-line">'+check(r.label,'daily',r.id,!!s.checks[d]?.[r.id])+'</div>';
 }).join('');
 const phaseChoices=M.PHASES.map((_,i)=>i).filter(i=>editableP(i));
 const phaseBar='<div class="phase-bar"><label class="field"><span>Editing checklist for</span><select data-field="edit-phase">'+
  phaseChoices.map(i=>'<option value="'+i+'"'+(i===p?' selected':'')+'>'+H(pname(s,i))+' · '+H(pdates(i))+(i===now?' (current)':'')+'</option>').join('')+
  '</select></label>'+(p>now?'<small>Changes take effect automatically on '+H(M.showDate(M.PHASES[p].start))+'.</small>':'')+
  '<form class="inline wrap copy-row" data-form="phase-copy"><input type="hidden" name="to" value="'+p+'"><label class="field"><span>Copy a checklist into this phase from</span><select name="from">'+
  M.PHASES.map((_,i)=>i).filter(i=>i!==p).map(i=>'<option value="'+i+'">'+H(pname(s,i))+'</option>').join('')+
  '</select></label><button class="quiet" type="submit">Copy and replace</button></form></div>';
 const hasPhase=s.routines.some(r=>hasHabit(r,M.phaseOf(d)));
 return '<section class="card list habit-card" data-group="habits"><div class="card-head"><h2>Daily habits</h2><div class="inline"><span class="counter">'+n+' / '+total+'</span>'+
 button(configuring?'Done':'Edit list','edit',configuring?'':manageHabits)+'</div></div>'+
 (configuring?phaseBar+'<p class="reorder-note">Drag ⠿ to reorder, or focus it and use the arrow keys.</p>'+
   (body||'<p class="muted">No habits in this phase yet. Add one below, or copy a checklist from another phase.</p>')+
   (e===manageHabits?habitForm(null,p):button('Add a habit','edit',manageHabits,'primary')):
 !rows.length?'<p>'+(hasPhase?'No habits scheduled for this day.':'This phase has no checklist yet. Tap Edit list to add one or copy one from another phase.')+'</p>':
 '<fieldset class="bare" '+(writable(d)?'':'disabled')+'>'+body+'</fieldset>')+'</section>';
}
function tally(s,d){
 const rows=activeHabits(s,d);
 return [rows.filter(r=>s.checks[d]?.[r.id]).length,rows.length];
}
function monthCard(d){
 const s=get(), month=d.slice(0,7)+'-01';
 const [y,m]=month.split('-').map(Number), end=M.add(new Date(Date.UTC(y,m,1)).toISOString().slice(0,10),-1);
 const thru=latest()<end?latest():end;
 const range=Array.from({length:Math.max(0,M.difference(thru,month)+1)},(_,i)=>M.add(month,i)).filter(M.inArc);
 const [done,total]=range.reduce(([x,y],day)=>{const [a,b]=tally(s,day);return [x+a,y+b];},[0,0]);
 const pct=M.percent(done,total);
 const ring='<div class="month-metric green"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="track" cx="24" cy="24" r="19"/><circle class="fill" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="'+pct+' 100" transform="rotate(-90 24 24)"/></svg><div><strong>'+(total?pct+'%':'—')+'</strong><small>Habit completion · '+done+' / '+total+'</small></div></div>';
 const days=range.map(day=>{
  const [a,b]=tally(s,day);
  const desc=M.showDate(day)+': '+(b?a+' of '+b+' habits checked':'no habits scheduled');
  return '<button class="month-day" type="button" data-act="month-day" data-value="'+day+'" aria-label="'+H(desc)+'" '+(d===day?'aria-current="date"':'')+'><span>'+Number(day.slice(-2))+'</span>'+
   (b?'<progress class="green" max="100" value="'+M.percent(a,b)+'" aria-hidden="true"></progress>':'')+'</button>';
 }).join('');
 const blanks=range.length?M.weekday(range[0]):0;
 return '<section class="card month-card"><div class="card-head"><h2>Month to date</h2><small>'+H(M.showDate(month,{month:'long',year:'numeric'}))+'</small></div><div class="month-metrics habit-metric">'+ring+'</div>'+
 (range.length?'<div class="month-grid">'+M.DAYS.map(a=>'<small>'+a.slice(0,2)+'</small>').join('')+'<span></span>'.repeat(blanks)+days+'</div><small>Tap a date to review it.</small>':'<p>Completion appears here on Dec 8.</p>')+'</section>';
}
function stageCard(now){
 const s=get();
 return '<section class="card stage-card" id="stages"><p class="eyebrow">YOUR 90-DAY PROGRAM</p><h2>Build on what works</h2>'+
 '<article class="stage"><h3>1 · Foundation</h3><small>Dec 8 – Jan 6</small><p>Practice your key habits. Keep the version you can repeat on a busy day.</p></article>'+
 M.STAGES.map(({id,title})=>{
  const begins=M.stageDate(id),opens=M.stageOpens(id),date=M.showDate(begins),saved=s.stagePlans[id],eligible=M.stageCanPlan(id,now);
  const goal=saved?.type==='goal'&&s.goals.find(g=>g.id===saved.rowId&&g.from<=now);
  const ideas=id===2?'Try one small addition, such as 10 minutes reading or a short walk.':'Pick one sustainable increase: a few more focus minutes, a firmer polish cutoff, or one goal you can realistically finish.';
  return '<article class="stage"><h3>'+id+' · '+title+'</h3><small>Starts '+H(date)+'</small><p>'+H(ideas)+' If your baseline still feels full, keep it as is.</p>'+
  (goal?check(goal.label,'stage-goal',goal.id,goal.done):saved?'<p><strong>'+H(saved.type==='hold'?'Keep my current plan':saved.label)+'</strong> · '+(now<begins?'queued for '+H(date):'plan saved')+'</p>':'')+
  (eligible&&(!saved||now<begins)?'<form data-form="stage-plan" data-id="'+id+'"><label class="field"><span>Choose what to carry forward</span><select name="type"><option value="habit" '+(saved?.type==='habit'?'selected':'')+'>Add a daily habit</option><option value="goal" '+(saved?.type==='goal'&&saved?.kind!=='Work'?'selected':'')+'>Add a personal goal</option><option value="work-goal" '+(saved?.type==='goal'&&saved?.kind==='Work'?'selected':'')+'>Add a work goal</option><option value="hold" '+(saved?.type==='hold'?'selected':'')+'>Keep my current plan</option></select></label>'+field('Habit or goal (optional if keeping your plan)','label',saved?.label??'','maxlength="180"')+'<button class="primary">'+(saved?'Update stage plan':'Save stage plan')+'</button></form>':!saved&&now<opens?'<small>Planning opens '+H(M.showDate(opens))+', one week before the stage.</small>':'')+'</article>';
 }).join('')+'</section>';
}
function todayView(){
 const s=get(), d=chosen(), now=today(), num=M.arcDay(now);
 const [done,total]=tally(s,d), pct=M.percent(done,total);
 const prompt=M.STAGES.slice().reverse().find(({id})=>!s.stagePlans[id]&&M.stageCanPlan(id,now));
 return '<header class="page-head today-head"><p class="eyebrow">'+(num?'DAY '+num+' OF 90 · '+H(pname(s,M.phaseOf(now))):'BEGINS DECEMBER 8')+'</p><div class="between"><h1>Winter Arc</h1><span class="day-pct">'+(writable(d)&&total?pct+'%':'—')+'</span></div>'+
 '<p class="muted">'+(now<M.START?'You can edit your habits now. Check-ins open December 8.':now>M.END?'The 90 days are complete. Your history is here.':H(M.showDate(d,{weekday:'long',month:'short',day:'numeric'}))+' · '+done+' of '+total+' checked')+'</p>'+
 (prompt?'<p class="stage-notice"><a href="#stages">Choose your '+H(prompt.title)+' plan →</a></p>':'')+'</header>'+
 habitCard(d)+monthCard(d)+
 (now>=M.START?sel(d):'')+stageCard(now);
}
function progressView(){
 const s=get(), now=today(), d=latest(), n=M.arcDay(now);
 const sum=Array.from({length:n},(_,i)=>tally(s,M.add(M.START,i))).reduce(([a,b],[c,e])=>[a+c,b+e],[0,0]);
 const weeks=Array.from({length:Math.ceil(n/7)},(_,i)=>{
  const from=M.add(M.START,i*7),to=M.add(from,Math.min(6,n-i*7-1));
  const [done,total]=Array.from({length:M.difference(to,from)+1},(_,j)=>tally(s,M.add(from,j))).reduce(([a,b],[c,e])=>[a+c,b+e],[0,0]);
  return '<div class="weekly-row"><div class="between"><span>Week '+(i+1)+' · '+H(M.showDate(from))+'</span><strong>'+(total?M.percent(done,total)+'%':'—')+'</strong></div>'+bar(M.percent(done,total))+'</div>';
 }).reverse().join('');
 return title('DEC 8 – MAR 7','Progress')+
 '<section class="card"><div class="between"><h2>90-day completion</h2><strong class="day-pct">'+(sum[1]?M.percent(...sum)+'%':'—')+'</strong></div><p>Daily habits checked out of the habits on your list through today.</p>'+bar(M.percent(...sum))+'<small>Day '+n+' / 90 · '+sum[0]+' of '+sum[1]+' checked</small></section>'+
 '<section class="card"><h2>Milestones</h2><ul class="stat-list">'+Object.entries(milestones).map(([i,label])=>'<li><span>Day '+i+' · '+H(label)+'</span><strong>'+(n>=Number(i)?'Reached':H(M.showDate(M.add(M.START,Number(i)-1))) )+'</strong></li>').join('')+'</ul></section>'+
 '<section class="card"><h2>By week</h2>'+(weeks||'<p>Tracking starts Dec 8.</p>')+'</section>';
}
function settingsPanels(){
 const s=get();
 return '<section class="card"><h2>Phases</h2><p>Name each phase. The dates are fixed.</p><form data-form="phase-names">'+
  M.PHASES.map((_,i)=>'<label class="field"><span>'+H(pdates(i))+'</span><input name="p'+i+'" maxlength="60" value="'+H(s.phaseNames[i])+'" placeholder="Phase '+(i+1)+'"></label>').join('')+
  '<button class="primary">Save phase names</button></form></section>'+
  '<section class="card"><h2>Quotes</h2><p>Up to two quotes appear at the top of the app. Leave one blank to hide it.</p><form data-form="quotes">'+
  [0,1].map(i=>'<label class="field"><span>Quote '+(i+1)+'</span><textarea name="q'+i+'" maxlength="300">'+H(s.quotes[i]??'')+'</textarea></label>').join('')+
  '<button class="primary">Save quotes</button></form></section>';
}
// Row helpers. `now` is the date the change takes effect: today for the current phase, the phase start for later phases.
function configRow(list,row,changes,now){
 if(!row){list.push({id:M.id(),...changes,from:now});return;}
 if(row.from>=now){Object.assign(row,changes);return;}
 // Renaming keeps the previous label and checkmarks for earlier days.
 row.until=now;
 list.splice(list.indexOf(row)+1,0,{id:M.id(),...changes,from:now});
}
function removeRow(list,id,now){const i=list.findIndex(r=>r.id===id);if(i<0)return;if(list[i].from>=now)list.splice(i,1);else list[i].until=now;}
function editPlan(list,row,vals,now,checks){
 if(!row) return configRow(list,row,vals,now);
 const oldId=row.id;configRow(list,row,vals,now);
 if(row.until===now&&checks){
  const newId=list[list.indexOf(row)+1].id;
  const map=checks[now];
  if(map?.[oldId])map[newId]=true;
 }
}
function click(act,value){
 if(act==='month-day'&&writable(value)){setDate(value);setEdit('');render();window.scrollTo(0,0);}
 if(act==='remove-habit'){
  const s=get(), row=s.routines.find(x=>x.id===value&&x.group==='habits');
  if(row&&editableP(row.phase??0)&&M.active(row,refDay(row.phase??0))){
   setEdit(manageHabits);
   if(change(z=>removeRow(z.routines,value,refDay(row.phase??0))))flash('Habit removed from this phase.');
  }
 }
}
function submit(f,data){
 const k=f.dataset.form, id=f.dataset.id, s=get(), getVal=n=>String(data.get(n)??'').trim(), label=getVal('label');let done=false;
 if(k==='habit'){
   const p=Number(data.get('phase'));
   if(!label||!Number.isInteger(p)||!editableP(p))return;
   const eff=refDay(p);
   const row=id?s.routines.find(x=>x.id===id&&hasHabit(x,p)&&M.active(x,eff)):null;
   if(id&&!row)return;
   setEdit(manageHabits);
   done=change(z=>editPlan(z.routines,row?z.routines.find(x=>x.id===id):null,{label:label.slice(0,180),group:'habits',days:row?.days??127,time:row?.time??'',timer:0,phase:p},eff,z.checks));
   if(done)document.querySelector('[data-form="habit"] input')?.focus({preventScroll:true});
 }
 if(k==='phase-copy'){
  const to=Number(data.get('to')), from=Number(data.get('from'));
  if(!Number.isInteger(to)||!Number.isInteger(from)||to===from||!editableP(to)||!M.PHASES[from])return;
  if(!confirm('Replace the '+pname(s,to)+' checklist with a copy of the '+pname(s,from)+' checklist?'))return;
  const eff=refDay(to), source=phaseRows(s,from);
  if(change(z=>{
   for(const r of z.routines.filter(x=>hasHabit(x,to)&&M.active(x,eff)))removeRow(z.routines,r.id,eff);
   for(const r of source)z.routines.push({id:M.id(),label:r.label,group:'habits',time:r.time,days:r.days,timer:0,phase:to,from:eff});
  })){phaseSel=to;setEdit(manageHabits);flash('Checklist copied.');}
  return;
 }
 if(k==='phase-names'){
  if(change(z=>{z.phaseNames=M.PHASES.map((_,i)=>String(data.get('p'+i)??'').trim().slice(0,60));}))flash('Phase names saved.');
  return;
 }
 if(k==='quotes'){
  if(change(z=>{z.quotes=[0,1].map(i=>String(data.get('q'+i)??'').trim().slice(0,300)).filter(Boolean);}))flash('Quotes saved.');
  return;
 }
 if(k==='stage-plan'){
  const stage=Number(id), now=today(), choice=getVal('type'), type=choice==='work-goal'?'goal':choice, kind=choice==='work-goal'?'Work':'Personal';
  if(![2,3].includes(stage)||!['hold','goal','habit'].includes(type)||!M.stageCanPlan(stage,now))return;
  if(type!=='hold'&&!label){flash('Name one addition, or choose to keep your current plan.');return;}
  const start=M.stageDate(stage), old=s.stagePlans[stage];
  if(old&&now>=start)return;
  done=change(z=>{
   if(old?.rowId){z.routines=z.routines.filter(x=>x.id!==old.rowId);z.goals=z.goals.filter(x=>x.id!==old.rowId);}
   const rowId=type==='hold'?null:M.id(), from=now<=start?start:now;
   if(type==='habit')z.routines.push({id:rowId,label,group:'habits',time:'',days:127,timer:0,phase:M.phaseOf(from),from});
   if(type==='goal')z.goals.push({id:rowId,label,kind,done:false,added:now,from});
   z.stagePlans[stage]={type,kind,label:type==='hold'?'':label,rowId};
  });
  if(done)document.querySelector('#stages')?.scrollIntoView({block:'nearest'});
 }
 if(done)flash('Saved.');
}
function input(x){
 const {check:act,field}=x.dataset,k=x.value;
 if(field==='date'){if(writable(k)){setDate(k);setEdit('');render();}return;}
 if(field==='edit-phase'){const p=Number(k);if(Number.isInteger(p)&&editableP(p)){phaseSel=p;setEdit(manageHabits);render();}return;}
 if(act==='stage-goal'){
  const s=get(), g=s.goals.find(a=>a.id===k&&a.from<=today());
  if(g)change(z=>z.goals.find(y=>y.id===k).done=x.checked);
 }
 if(act==='daily'&&writable(chosen())){
  const d=chosen();if(!activeHabits(get(),d).some(r=>r.id===k))return;
  change(z=>{z.checks[d]??={};if(x.checked)z.checks[d][k]=true;else delete z.checks[d][k];});
  Array.from(document.querySelectorAll('input[data-check="daily"]')).find(e=>e.value===k)?.focus({preventScroll:true});
 }
}
function starter(raw){
 if(raw.version!==1||!Array.isArray(raw.routines)||!Array.isArray(raw.reset))throw Error('This starter setup isn’t supported.');
 const rows=M.normalize({...M.defaults(),routines:raw.routines,reset:raw.reset}).routines.filter(r=>r.group==='habits');
 if(!rows.length){flash('This starter contains no daily habits.');return;}
 if(!confirm('Load missing daily habits from this starter? It will not change your history.'))return;
 const baseline=M.defaults().routines, now=M.setFrom(today()), p=cur();
 if(change(z=>{
   for(const r of rows){
     const base=baseline.find(x=>x.id===r.id);
     const current=z.routines.find(x=>x.id===r.id);
     if(current&&base&&!current.until&&Object.keys(base).every(k=>current[k]===base[k])){
       if(!Object.values(z.checks).some(x=>x[r.id]))Object.assign(current,r);
     }else if(!current&&!base)z.routines.push({...r,phase:p,from:now});
   }
 })){flash('Daily habits loaded on this device.');}
}
function revealMilestone(){
 const n=M.arcDay(today());
 if(!Object.hasOwn(milestones,n)||get().milestoneSeen['day-'+n])return;
 if(change(z=>z.milestoneSeen['day-'+n]=true,{paint:false}))celebrate('Day '+n+' · '+milestones[n]);
}
const paint=view=>({today:todayView,progress:progressView}[view]??todayView)();
return {render:paint,click,submit,input,starter,revealMilestone,settingsPanels};
});
