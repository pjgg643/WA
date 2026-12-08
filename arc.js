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
const activeHabits=(s,d)=>s.routines.filter(r=>r.group==='habits'&&M.active(r,d)&&(r.days&(1<<M.weekday(d))));
function habitForm(row){
 return '<form class="configure habit-form" data-form="habit" data-id="'+H(row?.id??'')+'">'+field('Habit name','label',row?.label??'','maxlength="180" required')+
 '<div class="inline wrap actions"><button class="primary">'+(row?'Save habit':'Add habit')+'</button>'+
 (row?button('Cancel','edit',manageHabits)+button('Remove habit','remove-habit',row.id):'')+'</div></form>';
}
function habitCard(d){
 const s=get(), e=getEdit(), date=M.setFrom(today());
 const editable=d===date&&today()<=M.END;
 const available=s.routines.filter(r=>r.group==='habits'&&M.active(r,date));
 const configuring=editable&&(e===manageHabits||available.some(r=>r.id===e));
 const rows=configuring?available:activeHabits(s,d);
 const [n,total]=tally(s,d);
 const body=rows.map(r=>{
   if(configuring){
     const days=r.days!==127?'<small>'+M.DAYS.filter((_,i)=>r.days&(1<<i)).join(', ')+'</small>':'';
     const content=e===r.id?habitForm(r):'<div class="between"><div>'+H(r.label)+days+'</div>'+button('Rename','edit',r.id)+'</div>';
     return sortable('habits',r.id,content);
   }
   return '<div class="task-line">'+check(r.label,'daily',r.id,!!s.checks[d]?.[r.id])+'</div>';
 }).join('');
 return '<section class="card list habit-card" data-group="habits"><div class="card-head"><h2>Daily habits</h2><div class="inline"><span class="counter">'+n+' / '+total+'</span>'+
 (editable?button(configuring?'Done':'Edit list','edit',configuring?'':manageHabits):'')+'</div></div>'+
 (configuring?'<p class="reorder-note">Drag ⠿ to reorder, or focus it and use the arrow keys.</p>'+body+(e===manageHabits?habitForm():''):
 !rows.length?'<p>'+(editable?'Choose the few habits you want to focus on.':'No habits scheduled for this day.')+'</p>'+
 (editable?button('Add a habit','edit',manageHabits,'primary'):''):'<fieldset class="bare" '+(writable(d)?'':'disabled')+'>'+body+'</fieldset>')+'</section>';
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
 return '<header class="page-head today-head"><p class="eyebrow">'+(num?'DAY '+num+' OF 90 · '+H(M.phase(num)):'BEGINS DECEMBER 8')+'</p><div class="between"><h1>Winter Arc</h1><span class="day-pct">'+(writable(d)&&total?pct+'%':'—')+'</span></div>'+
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
let privateDate='';
const privateDay=()=>writable(privateDate)?privateDate:M.setFrom(latest());
function privateView(){
 const s=get(), d=privateDay(), now=latest(), p=M.privateStats(s,today()), able=writable(d);
 const calendar=Array.from({length:4},(_,i)=>new Date(Date.UTC(2026,11+i,1))).map(month=>{
  const first=month.toISOString().slice(0,10), next=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,1)).toISOString().slice(0,10);
  const rows=Array.from({length:M.difference(next,first)},(_,i)=>M.add(first,i));
  return '<section class="card calendar"><h3>'+H(M.showDate(first,{month:'long',year:'numeric'}))+'</h3><div class="calendar-grid">'+M.DAYS.map(a=>'<small aria-hidden="true">'+a.slice(0,2)+'</small>').join('')+'<span></span>'.repeat(M.weekday(first))+rows.map(day=>{
   if(!M.inArc(day))return '<span></span>';
   const v=day<=now?s.private.logs[day]:'';
   const cls=v==='abstained'?'success':v==='lapse'?'lapse':'';
   const caption=M.showDate(day)+(v==='abstained'?', abstained':v==='lapse'?', lapse':day>now?', future':', not logged');
   return '<button class="cal-day '+cls+'" type="button" data-act="pick-private" data-value="'+day+'" aria-label="'+H(caption)+'" '+(day>now?'disabled':'')+(day===d?' aria-current="date"':'')+'>'+Number(day.slice(-2))+'</button>';
  }).join('')+'</div></section>';
 }).join('');
 const status=s.private.logs[d];
 const mark=(text,v)=>'<button class="chip" type="button" data-act="private-record" data-value="'+v+'" aria-pressed="'+(status===v)+'">'+text+'</button>';
 return title('PRIVATE / ON THIS DEVICE','Breaking the Cycle',"Progress isn't erased by a setback. Resume, don't restart.")+
 '<section class="card"><form data-form="private-name">'+field('Name your habit','name',s.private.name,'maxlength="180" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false"')+
 '<button class="quiet">Save private habit name</button></form><small>Stored only in this browser on this device. Your private tracker is excluded from backups unless you choose to include it. It isn’t password-protected.</small></section>'+
 '<section class="card" id="private-log"><h2>Check in</h2>'+(able?sel(d,'private-date','Log date')+'<div class="inline wrap private-actions">'+
 mark('I abstained','abstained')+mark('I had a lapse','lapse')+(status?button('Clear entry','private-record',''):'')+'</div>':
 '<p>Logging opens December 8.</p>')+(able&&!status?'<small>Not logged yet. An unlogged day isn’t counted as a lapse.</small>':'')+'</section>'+
 '<section class="card"><h2>Your progress</h2><ul class="stat-list"><li><span>Successful abstinence days</span><strong>'+p.wins+' / 90</strong></li>'+
 '<li><span>Days since last logged lapse</span><strong>'+(p.since??'None logged')+'</strong></li><li><span>Days logged</span><strong>'+p.logged+'</strong></li></ul>'+
 bar(M.percent(p.wins,90))+'</section><p class="muted">Calendar: <span class="legend success">Abstained</span> <span class="legend lapse">Lapse</span> · Blank = not logged</p>'+
 '<div class="private-calendar">'+calendar+'</div>';
}
function paint(view){return ({today:todayView,progress:progressView,private:privateView}[view]??todayView)();}
function configRow(list,row,changes){
 const now=M.setFrom(today());
 if(!row){list.push({id:M.id(),...changes,from:now});return;}
 if(row.from>=now){Object.assign(row,changes);return;}
 // Renaming keeps the previous label and checkmarks for earlier days.
 row.until=now;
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
 if(act==='remove-habit'&&today()<=M.END){
  const row=get().routines.find(x=>x.id===value&&x.group==='habits'&&M.active(x,M.setFrom(today())));
  if(row){setEdit(manageHabits);if(change(z=>removeRow(z.routines,value)))flash('Habit removed from your current list.');}
 }
 if(act==='pick-private'&&writable(value)){
  privateDate=value;render();document.querySelector('#private-log')?.scrollIntoView({block:'nearest'});
 }
 if(act==='private-record'&&['','abstained','lapse'].includes(value)&&writable(privateDay())){
  const d=privateDay();
  if(change(z=>{if(value)z.private.logs[d]=value;else delete z.private.logs[d];})){
   flash(value==='lapse'?'Logged. You can resume today.':value==='abstained'?'Logged. That day counts.':'Entry cleared.');
   document.querySelector('[data-act="private-record"][data-value="'+value+'"]')?.focus({preventScroll:true});
  }
 }
}
function submit(f,data){
 const k=f.dataset.form, id=f.dataset.id, s=get(), getVal=n=>String(data.get(n)??'').trim(), label=getVal('label');let done=false;
 if(k==='habit'){
   if(!label||today()>M.END)return;
   const row=id?s.routines.find(x=>x.id===id&&x.group==='habits'&&M.active(x,M.setFrom(today()))):null;
   if(id&&!row)return;
   setEdit(manageHabits);
   done=change(z=>editPlan(z.routines,row?z.routines.find(x=>x.id===id):null,{label:label.slice(0,180),group:'habits',days:row?.days??127,time:row?.time??'',timer:0},z));
   if(done)document.querySelector('[data-form="habit"] input')?.focus({preventScroll:true});
 }
 if(k==='private-name'){
  if(change(z=>z.private.name=getVal('name').slice(0,180)))flash('Saved on this device.');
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
 if(field==='private-date'){if(writable(k)){privateDate=k;render();}return;}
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
 if(!confirm('Load missing daily habits from this starter? It will not change your history or private tracker.'))return;
 const baseline=M.defaults().routines, now=M.setFrom(today());
 if(change(z=>{
   for(const r of rows){
     const base=baseline.find(x=>x.id===r.id);
     const current=z.routines.find(x=>x.id===r.id);
     if(current&&base&&!current.until&&Object.keys(base).every(k=>current[k]===base[k])){
       if(!Object.values(z.checks).some(x=>x[r.id]))Object.assign(current,r);
     }else if(!current&&!base)z.routines.push({...r,from:now});
   }
 })){flash('Daily habits loaded on this device.');}
}
function revealMilestone(){
 const n=M.arcDay(today());
 if(!Object.hasOwn(milestones,n)||get().milestoneSeen['day-'+n])return;
 if(change(z=>z.milestoneSeen['day-'+n]=true,{paint:false}))celebrate('Day '+n+' · '+milestones[n]);
}
return {render:paint,click,submit,input,starter,revealMilestone};
});
