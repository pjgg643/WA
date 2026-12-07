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
const writable=d=>M.inArc(d)&&d<=today();
const field=(label,name,value='',opts='')=>'<label class="field"><span>'+H(label)+'</span><input name="'+name+'" value="'+H(value)+'" '+opts+'></label>';
const bar=p=>'<progress max="100" value="'+p+'" aria-label="Completion '+p+' percent">'+p+'%</progress>';
const time=t=>t?new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(new Date('2000-01-01T'+t+':00Z')):'';
const sel=(d,act='date')=>'<label class="date-field"><span>Review day</span><input type="date" data-field="'+act+'" min="'+M.START+'" max="'+M.setFrom(latest())+'" value="'+d+'"></label>';
function routineForm(row,group){
  const mask=row?.days??127;
  return '<form class="configure" data-form="routine" data-id="'+H(row?.id??'')+'"><input type="hidden" name="group" value="'+group+'">'+field('Activity','label',row?.label??'','maxlength="180" required')+field('Time (optional)','time',row?.time??'','type="time"')+'<fieldset><legend>Days</legend><div class="day-toggle">'+M.DAYS.map((d,i)=>'<label><input type="checkbox" name="day" value="'+i+'" '+(mask&(1<<i)?'checked':'')+'><span>'+d+'</span></label>').join('')+'</div></fieldset><div class="inline actions"><button class="primary">'+(row?'Save activity':'Add activity')+'</button>'+(row?button('Remove','routine-remove',row.id):'')+'</div></form>';
}
function routineCard(d,g){
 const s=get(), label=M.CATEGORIES[g], q='routine:'+g, e=getEdit(), date=M.setFrom(today());
 const editable=d===date&&today()<=M.END, configuration=editable&&(e===q||s.routines.some(r=>r.id===e&&r.group===g));
 const rows=configuration?s.routines.filter(r=>M.active(r,date)&&r.group===g):activeRoutines(s,d,g);
 const [n,total]=tally(s,d,g);
 const body=rows.map(r=>{
   const content=configuration?(e===r.id?routineForm(r,g):'<div class="between"><span>'+H(r.label)+(r.time?' <small>'+H(time(r.time))+'</small>':'')+'</span>'+button('Edit','edit',r.id)+'</div>'):
   '<div class="task-line">'+check(r.label,'daily',r.id,!!s.checks[d]?.[r.id],time(r.time))+'</div>';
   return editable?sortable(q,r.id,content):content;
 }).join('');
 return '<section class="card list routine-card" data-group="'+g+'"><div class="card-head"><h2>'+H(label)+'</h2><div class="inline"><span class="counter">'+n+' / '+total+'</span>'+(editable?button(configuration?'Done':'Edit','edit',configuration?'':q):'')+'</div></div>'+
 (configuration?'<p class="reorder-note">Drag ⠿ to reorder. Text, times and days are editable.</p>':rows.length?'':'<p>No items scheduled.</p>')+
 (configuration?body+routineForm(null,g):'<fieldset class="bare" '+(writable(d)?'':'disabled')+'>'+body+'</fieldset>')+'</section>';
}
const practiceGroups=[['morning','AM routine','red'],['habits','Daily habits','green'],['evening','PM routine','blue']];
const groups=new Set(practiceGroups.map(([g])=>g));
function activeRoutines(s,d,g){
 return s.routines.filter(r=>groups.has(r.group)&&(!g||r.group===g)&&M.active(r,d)&&(r.days&(1<<M.weekday(d))));
}
function tally(s,d,g){
 const rows=activeRoutines(s,d,g);
 return [rows.filter(r=>s.checks[d]?.[r.id]).length,rows.length];
}
function monthCard(d){
 const s=get(), month=d.slice(0,7)+'-01';
 const [y,m]=month.split('-').map(Number), end=M.add(new Date(Date.UTC(y,m,1)).toISOString().slice(0,10),-1);
 const thru=latest()<end?latest():end;
 const range=Array.from({length:Math.max(0,M.difference(thru,month)+1)},(_,i)=>M.add(month,i)).filter(M.inArc);
 const sums=practiceGroups.map(([g])=>range.reduce(([x,y],day)=>{const [a,b]=tally(s,day,g);return [x+a,y+b];},[0,0]));
 const rings=practiceGroups.map(([g,label,color],i)=>{
   const [done,total]=sums[i],pct=M.percent(done,total);
   return '<div class="month-metric '+color+'"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="track" cx="24" cy="24" r="19"/><circle class="fill" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="'+pct+' 100" transform="rotate(-90 24 24)"/></svg><div><strong>'+(total?pct+'%':'—')+'</strong><small>'+label+'</small></div></div>';
 }).join('');
 const days=range.map(day=>{
  const metrics=practiceGroups.map(([g,label,color])=>{const [a,b]=tally(s,day,g);return {label,color,a,b};});
  const desc=M.showDate(day)+': '+metrics.map(x=>x.label+' '+x.a+' of '+x.b).join(', ');
  return '<button class="month-day" type="button" data-act="month-day" data-value="'+day+'" aria-label="'+H(desc)+'" '+(d===day?'aria-current="date"':'')+'><span>'+Number(day.slice(-2))+'</span>'+
  metrics.map(x=>'<progress class="'+x.color+'" max="100" value="'+M.percent(x.a,x.b)+'" aria-hidden="true"></progress>').join('')+'</button>';
 }).join('');
 const blanks=range.length?M.weekday(range[0]):0;
 return '<section class="card month-card"><div class="card-head"><h2>Month to date</h2><small>'+H(M.showDate(month,{month:'long',year:'numeric'}))+'</small></div><div class="month-metrics">'+rings+'</div>'+
 (range.length?'<div class="month-grid">'+M.DAYS.map(a=>'<small>'+a.slice(0,2)+'</small>').join('')+'<span></span>'.repeat(blanks)+days+'</div><small>Checked ÷ scheduled through '+H(M.showDate(thru))+'. Tap a date to review it.</small>':'<p>Completion appears here on Dec 8.</p>')+'</section>';
}
function stageCard(now){
 const s=get();
 return '<section class="card stage-card" id="stages"><p class="eyebrow">YOUR 90-DAY PROGRAM</p><h2>Build on what works</h2>'+
 '<article class="stage"><h3>1 · Foundation</h3><small>Dec 8 – Jan 6</small><p>Practice your baseline routines. Keep the version you can repeat on a busy day.</p></article>'+
 M.STAGES.map(({id,title})=>{
  const begins=M.stageDate(id),opens=M.stageOpens(id),date=M.showDate(begins),saved=s.stagePlans[id],eligible=M.stageCanPlan(id,now);
  const goal=saved?.type==='goal'&&s.goals.find(g=>g.id===saved.rowId&&g.from<=now);
  const ideas=id===2?'Try one small addition, such as 10 minutes on a non-urgent priority or a short evening reset.':'Pick one sustainable increase: a few more focus minutes, a firmer polish cutoff, or one goal you can realistically finish.';
  return '<article class="stage"><h3>'+id+' · '+title+'</h3><small>Starts '+H(date)+'</small><p>'+H(ideas)+' If your baseline still feels full, keep it as is.</p>'+
  (goal?check(goal.label,'stage-goal',goal.id,goal.done):saved?'<p><strong>'+H(saved.type==='hold'?'Keep my current plan':saved.label)+'</strong> · '+(now<begins?'queued for '+H(date):'plan saved')+'</p>':'')+
  (eligible&&(!saved||now<begins)?'<form data-form="stage-plan" data-id="'+id+'"><label class="field"><span>Choose what to carry forward</span><select name="type"><option value="habit" '+(saved?.type==='habit'?'selected':'')+'>Add a daily habit</option><option value="goal" '+(saved?.type==='goal'&&saved?.kind!=='Work'?'selected':'')+'>Add a personal goal</option><option value="work-goal" '+(saved?.type==='goal'&&saved?.kind==='Work'?'selected':'')+'>Add a work goal</option><option value="hold" '+(saved?.type==='hold'?'selected':'')+'>Keep my current plan</option></select></label>'+field('Habit or goal (optional if keeping your plan)','label',saved?.label??'','maxlength="180"')+'<button class="primary">'+(saved?'Update stage plan':'Save stage plan')+'</button></form>':!saved&&now<opens?'<small>Planning opens '+H(M.showDate(opens))+', one week before the stage.</small>':'')+'</article>';
 }).join('')+'</section>';
}
function todayView(){
 const s=get(), d=chosen(), now=today(), num=M.arcDay(now);
 const [done,total]=tally(s,d), pct=M.percent(done,total);
 const prompt=M.STAGES.slice().reverse().find(({id})=>!s.stagePlans[id]&&M.stageCanPlan(id,now));
 return '<header class="page-head today-head"><p class="eyebrow">'+(num?'DAY '+num+' OF 90 · '+H(M.phase(num)):'BEGINS DECEMBER 8')+'</p><div class="between"><h1>Winter Arc</h1><span class="day-pct">'+(writable(d)?pct+'%':'—')+'</span></div>'+
 '<p class="muted">'+(now<M.START?'You can edit your routines now. Check-ins open tomorrow.':now>M.END?'The 90 days are complete. Your history is here.':H(M.showDate(d,{weekday:'long',month:'short',day:'numeric'}))+' · '+done+' of '+total+' checked')+'</p>'+
 (prompt?'<p class="stage-notice"><a href="#stages">Choose your '+H(prompt.title)+' plan →</a></p>':'')+'</header>'+
 routineCard(d,'morning')+routineCard(d,'habits')+routineCard(d,'evening')+monthCard(d)+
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
 '<section class="card"><div class="between"><h2>90-day completion</h2><strong class="day-pct">'+(sum[1]?M.percent(...sum)+'%':'—')+'</strong></div><p>Checked items out of scheduled AM routines, daily habits and PM routines through today.</p>'+bar(M.percent(...sum))+'<small>Day '+n+' / 90 · '+sum[0]+' of '+sum[1]+' checked</small></section>'+
 '<section class="card"><h2>Milestones</h2><ul class="stat-list">'+Object.entries(milestones).map(([i,label])=>'<li><span>Day '+i+' · '+H(label)+'</span><strong>'+(n>=Number(i)?'Reached':H(M.showDate(M.add(M.START,Number(i)-1))) )+'</strong></li>').join('')+'</ul></section>'+
 '<section class="card"><h2>By week</h2>'+(weeks||'<p>Tracking starts Dec 8.</p>')+'</section>';
}
function paint(view){return (view==='progress'?progressView:todayView)();}
function configRow(list,row,changes){
 const now=M.setFrom(today());
 if(!row){list.push({id:M.id(),...changes,from:now});return;}
 if(row.from>=now){Object.assign(row,changes);return;}
 // A revised activity retains its former plan and its checkmarks in earlier days.
 const old=row.id; row.until=now;
 list.splice(list.indexOf(row)+1,0,{id:M.id(),...changes,from:now});
}
function removeRow(list,id){const i=list.findIndex(r=>r.id===id);if(i<0)return;const d=M.setFrom(today());if(list[i].from>=d)list.splice(i,1);else list[i].until=d;}
function editPlan(list,row,vals,s){
 if(!row) return configRow(list,row,vals);
 const oldId=row.id;configRow(list,row,vals);
 if(row.until===M.setFrom(today())){
  const newId=list[list.indexOf(row)+1].id;
  const map=s.checks[M.setFrom(today())];
  if(map?.[oldId])map[newId]=true;
 }
}
function click(act,value){
 if(act==='month-day'&&writable(value)){setDate(value);setEdit('');render();window.scrollTo(0,0);}
 if(act==='routine-remove'){
  const group=get().routines.find(x=>x.id===value)?.group;
  if(groups.has(group)){setEdit('routine:'+group);change(z=>removeRow(z.routines,value));}
 }
}
function submit(f,data){
 const k=f.dataset.form, id=f.dataset.id, s=get(), getVal=n=>String(data.get(n)??'').trim(), label=getVal('label');let done=false;
 if(k==='routine'){
   const group=getVal('group'), days=data.getAll('day').reduce((m,x)=>m|(1<<Number(x)),0);
   if(!groups.has(group)||!days||!label){flash('Choose at least one day and name the activity.');return;}
   done=change(z=>editPlan(z.routines,z.routines.find(x=>x.id===id),{label,group,days,time:getVal('time')},z));
   if(done&&id){setEdit('routine:'+group);render();}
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
   if(type==='habit')z.routines.push({id:rowId,label,group:'habits',time:'',days:127,timer:0,from});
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
 if(act==='stage-goal'){
  const s=get(), g=s.goals.find(a=>a.id===k&&a.from<=today());
  if(g)change(z=>z.goals.find(y=>y.id===k).done=x.checked);
 }
 if(act==='daily'&&writable(chosen())){
  const d=chosen();if(!activeRoutines(get(),d).some(r=>r.id===k))return;
  change(z=>{z.checks[d]??={};if(x.checked)z.checks[d][k]=true;else delete z.checks[d][k];});
  Array.from(document.querySelectorAll('input[data-check="daily"]')).find(e=>e.value===k)?.focus({preventScroll:true});
 }
}
function starter(raw){
 if(raw.version!==1||!Array.isArray(raw.routines)||!Array.isArray(raw.reset))throw Error('This starter setup isn’t supported.');
 const next=M.normalize({...M.defaults(),routines:raw.routines,reset:raw.reset});
 if(!confirm('Load the private routine starter? It fills in the original starter slots and adds missing items. It does not import history or change your private tracker.'))return;
 const baseline=M.defaults(), now=M.setFrom(today());
 if(change(z=>{
   for(const [kind,ls] of [['routines',next.routines],['reset',next.reset]]){
     for(const r of ls){
       const base=baseline[kind].find(x=>x.id===r.id);
       const current=z[kind].find(x=>x.id===r.id);
       if(current&&base&&!current.until&&Object.keys(base).every(k=>current[k]===base[k])){
         const used=(kind==='routines'?Object.values(z.checks):Object.values(z.resetChecks)).some(x=>x[r.id]);
         if(!used)Object.assign(current,r);
       }else if(!current&&!base)z[kind].push({...r,from:now});
     }
   }
   if(Array.isArray(raw.split)&&JSON.stringify(z.split)===JSON.stringify(baseline.split))z.split=next.split.map((x,i)=>typeof raw.split[i]==='string'&&raw.split[i].trim()?raw.split[i].trim().slice(0,80):x);
 })){flash('Starter loaded on this device.');}
}
function revealMilestone(){
 const n=M.arcDay(today());
 if(!Object.hasOwn(milestones,n)||get().milestoneSeen['day-'+n])return;
 if(change(z=>z.milestoneSeen['day-'+n]=true,{paint:false}))celebrate('Day '+n+' · '+milestones[n]);
}
return {render:paint,click,submit,input,starter,revealMilestone};
});
