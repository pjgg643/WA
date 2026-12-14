import * as M from './data.js';
let state, storageIssue='';
try {const raw=localStorage.getItem(M.KEY); state=raw?M.normalize(JSON.parse(raw)):M.defaults();}
catch {state=M.defaults(); storageIssue='Saved data couldn’t be read. It has not been overwritten. Use Settings to restore a backup.';}
let protect=!!storageIssue, view='today', edit='', previous='today', selected='', schedId='';
const screen=document.querySelector('#screen'), nav=document.querySelector('#nav'), toast=document.querySelector('#toast');
const H=M.escape;
const button=(text,act,value='',cls='quiet')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-value="'+H(value)+'">'+H(text)+'</button>';
let toastTimer, clockDate=M.key();
function flash(message){clearTimeout(toastTimer);toast.textContent=message;toast.classList.add('visible');toastTimer=setTimeout(()=>toast.classList.remove('visible'),4000);}
function save(next=state,{restore=false}={}){
  if(protect&&!restore){flash('Storage is protected. Restore a backup before changing data.');return false;}
  try{localStorage.setItem(M.KEY,JSON.stringify(next));state=next;protect=false;storageIssue='';return true;}
  catch{storageIssue='This device couldn’t save changes. Export a backup before closing the app.';flash(storageIssue);return false;}
}
function change(fn,{paint=true}={}){const next=structuredClone(state);fn(next);const ok=save(next);if(paint)render();return ok;}
// Saves the migrated shape once so retired features are cleared.
if(!protect)save(state);
function go(name){view=name;edit='';render();screen.focus({preventScroll:true});window.scrollTo(0,0);}
function check(text,action,value,done){return '<label class="check"><input type="checkbox" data-check="'+action+'" value="'+H(value)+'" '+(done?'checked':'')+'><span class="check-copy">'+H(text)+'</span></label>'}
function sortable(group,id,content){
 return '<div class="sort-row" data-sort="'+H(group)+'" data-row="'+H(id)+'"><div class="sort-content">'+content+'</div><button class="grip" type="button" aria-label="Reorder item. Drag or use the arrow keys." title="Drag or use arrow keys" data-grip>⠿</button></div>';
}

// ---------- Background photo ----------
const photo=document.querySelector('#backdrop-photo');
function applyPhoto(){if(state.photo){if(photo.getAttribute('src')!==state.photo)photo.src=state.photo;photo.hidden=false;}else{photo.hidden=true;photo.removeAttribute('src');}}
async function choosePhoto(file){
 if(!file)return;
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const canvas=document.createElement('canvas'); const scale=Math.min(1,1400/Math.max(img.naturalWidth,img.naturalHeight));
  canvas.width=Math.max(1,Math.round(img.naturalWidth*scale)); canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
  let data=canvas.toDataURL('image/jpeg',.8);
  while(!M.photoOK(data)&&canvas.width>100&&canvas.height>100){
   canvas.width=Math.round(canvas.width*.78);canvas.height=Math.round(canvas.height*.78);
   ctx.fillStyle='#000';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);data=canvas.toDataURL('image/jpeg',.72);
  }
  if(!M.photoOK(data))throw Error('Photo too large');
  if(change(s=>s.photo=data))flash('Background saved on this device.');
 }catch{flash('Couldn’t open that photo. Try a JPEG or PNG.');}finally{URL.revokeObjectURL(url);}
}

// ---------- Dates and the daily checklist ----------
const today=()=>M.key();
const latest=()=>today()>M.END?M.END:today();
const chosen=()=>M.inArc(selected)?selected:M.setFrom(latest());
const writable=d=>M.isDate(d)&&M.inArc(d)&&d<=today();
const editDay=()=>M.setFrom(today());
const bar=p=>'<progress max="100" value="'+p+'" aria-label="Completion '+p+' percent">'+p+'%</progress>';
const field=(label,name,value='',opts='')=>'<label class="field"><span>'+H(label)+'</span><input name="'+name+'" value="'+H(value)+'" '+opts+'></label>';
const manage='checklist:manage';
const inSet=(r,id)=>r.group==='habits'&&(r.set||'default')===id;
const checklist=(s,d)=>{const id=M.listSetFor(s,d).id;return s.routines.filter(r=>inSet(r,id)&&M.active(r,d)&&(r.days&(1<<M.weekday(d))));};
const current=(s,id=M.listSetFor(s,editDay()).id)=>s.routines.filter(r=>inSet(r,id)&&M.active(r,editDay()));
function tally(d){const rows=checklist(state,d);return [rows.filter(r=>state.checks[d]?.[r.id]).length,rows.length];}
// Renaming an item that already has history ends the old row today and starts a new one, so past check-ins keep their label.
function editRow(list,row,label,checks,set='default'){
 const now=editDay();
 if(!row){list.push({id:M.id(),label,group:'habits',time:'',days:127,timer:0,set,from:now});return;}
 if(row.from>=now){row.label=label;return;}
 row.until=now;const fresh={id:M.id(),label,group:'habits',time:row.time,days:row.days,timer:0,...(row.set?{set:row.set}:{}),from:now};
 list.splice(list.indexOf(row)+1,0,fresh);
 if(checks[now]?.[row.id])checks[now][fresh.id]=true;
}
function removeRow(list,id){const i=list.findIndex(r=>r.id===id);if(i<0)return;const now=editDay();if(list[i].from>=now)list.splice(i,1);else list[i].until=now;}
function itemForm(row,set,cancel=manage){
 return '<form class="configure" data-form="check-item" data-set="'+H(set)+'" data-id="'+H(row?.id??'')+'">'+field('Item name','label',row?.label??'','maxlength="180" required autocomplete="off"')+
 '<div class="inline wrap actions"><button class="primary">'+(row?'Save item':'Add item')+'</button>'+(row?button('Cancel','edit',cancel)+button('Remove item','remove-check',row.id):'')+'</div></form>';
}
function checklistCard(d){
 const e=d===editDay()?edit:'', set=M.listSetFor(state,d===editDay()?editDay():d), rows=current(state,set.id), configuring=e===manage||rows.some(r=>r.id===e);
 const shown=configuring?rows:checklist(state,d), [n,total]=tally(d);
 const body=shown.map(r=>configuring?sortable('habits',r.id,e===r.id?itemForm(r,set.id):'<div class="between"><div>'+H(r.label)+'</div>'+button('Rename','edit',r.id)+'</div>'):
  '<div class="task-line">'+check(r.label,'daily',r.id,!!state.checks[d]?.[r.id])+'</div>').join('');
 return '<section class="card list habit-card"><div class="card-head"><h2>Daily checklist</h2><div class="inline">'+(set.kind==='default'?'':'<small>'+H(set.name)+'</small>')+'<span class="counter">'+n+' / '+total+'</span>'+
 (configuring?button('Done','edit',''):'')+'</div></div>'+
 (configuring?(rows.length?'<p class="reorder-note">Drag ⠿ to reorder.</p>':'')+body+(e===manage?itemForm(null,set.id):button('Add an item','edit',manage,'primary')):
  !shown.length?'<p class="muted">No items yet. Tap Edit list to add some.</p>':'<fieldset class="bare" '+(writable(d)?'':'disabled')+'>'+body+'</fieldset>')+'</section>';
}

// ---------- Routines ----------
const dayList=days=>days===127?'Every day':M.DAYS.filter((_,i)=>days&(1<<i)).join(', ')||'No days chosen';
function schedSummary(x){
 const when=x.kind==='default'?'When no override applies':x.kind==='weekday'?dayList(x.days):(x.from&&x.through?M.showDate(x.from)+' – '+M.showDate(x.through):'Dates not set')+(x.kind==='range'&&x.days!==127?' · '+dayList(x.days):'');
 return when+' · '+(x.fixed?'set times':'times not fixed');
}
const rItem=it=>'<span class="r-emoji">'+H(it.emoji||'•')+'</span><span class="r-time">'+H(it.time)+'</span><span class="r-task">'+H(it.task)+'</span>';
function routineCard(sc,w,d){
 const items=sc[w], started=state.runs[today()]?.[w];
 const done=!!state.routineDone[d]?.[w], name=w==='am'?'AM routine':'PM routine';
 return '<section class="card routine-card routine-'+w+'"><div class="card-head"><h2>'+name+'</h2><div class="inline"><small>'+H(sc.name)+'</small>'+
 '<label class="check routine-check" title="Mark '+name+' complete"><input type="checkbox" data-check="routine" value="'+w+'" aria-label="'+name+' complete" '+(done?'checked':'')+(writable(d)?'':' disabled')+'></label></div></div>'+
 (items.length?'<ul class="routine-list">'+items.map(it=>'<li class="routine-item">'+rItem(it)+'</li>').join('')+'</ul>':'<p class="muted">No items yet. Tap Edit to add some.</p>')+
 (!sc.fixed&&items.length&&d===today()?button(started?'Restart live view':'Start live view','live-start',w):'')+'</section>';
}
// Today's and this week's (Monday onward) checklist completion.
// Bonuses: extras that never count toward checklist or routine completion.
const bonusManage='bonus:manage';
const liveBonuses=()=>state.bonuses.filter(b=>!b.removed);
function bonusForm(b){
 return '<form class="configure" data-form="bonus-item" data-id="'+H(b?.id??'')+'">'+field('Bonus name','label',b?.label??'','maxlength="180" required autocomplete="off"')+
 '<div class="inline wrap actions"><button class="primary">'+(b?'Save bonus':'Add bonus')+'</button>'+(b?button('Cancel','edit',bonusManage)+button('Remove bonus','remove-bonus',b.id):'')+'</div></form>';
}
function bonusCard(d){
 const items=liveBonuses(), e=d===editDay()?edit:'', configuring=e===bonusManage||items.some(b=>b.id===e);
 const done=items.filter(b=>state.bonusChecks[d]?.[b.id]).length;
 const body=items.map(b=>configuring?sortable('bonuses',b.id,e===b.id?bonusForm(b):'<div class="between"><div>'+H(b.label)+'</div>'+button('Rename','edit',b.id)+'</div>'):
  '<div class="task-line">'+check(b.label,'bonus',b.id,!!state.bonusChecks[d]?.[b.id])+'</div>').join('');
 return '<section class="card list bonus-card"><div class="card-head"><h2>Bonuses</h2><div class="inline">'+(items.length?'<span class="counter">'+done+'</span>':'')+
 (d===editDay()?button(configuring?'Done':'Edit list','edit',configuring?'':bonusManage):'')+'</div></div>'+
 (configuring?(items.length?'<p class="reorder-note">Drag ⠿ to reorder.</p>':'')+body+(e===bonusManage?bonusForm(null):button('Add a bonus','edit',bonusManage,'primary')):
  !items.length?'<p class="muted">No bonuses yet. Tap Edit list to add some.</p>':'<fieldset class="bare" '+(writable(d)?'':'disabled')+'>'+body+'</fieldset>')+'</section>';
}
function bonusProgress(){
 const counts={};
 for(const [d,map] of Object.entries(state.bonusChecks)){if(!M.inArc(d))continue;for(const id of Object.keys(map))counts[id]=(counts[id]||0)+1;}
 const rows=state.bonuses.filter(b=>counts[b.id]>0).sort((a,b)=>counts[b.id]-counts[a.id]);
 return '<section class="card"><h2>Bonuses</h2>'+(rows.length?'<ul class="stat-list">'+rows.map(b=>'<li><span>'+H(b.label)+'</span><strong>'+counts[b.id]+'×</strong></li>').join('')+'</ul>':'<p class="muted">Bonuses you complete will show here.</p>')+'</section>';
}
// Routines done on a day, out of 2 (AM and PM).
const routineOn=(d,w)=>!!(state.routineDays[w]&(1<<M.weekday(d)));
const routinesOn=d=>['am','pm'].filter(w=>routineOn(d,w));
const routinesDone=d=>routinesOn(d).filter(w=>state.routineDone[d]?.[w]).length;
function sumRange(from,to,fn){let a=0,b=0;for(let d=from;d<=to;d=M.add(d,1)){const [x,y]=fn(d);a+=x;b+=y;}return [a,b];}
const routineTally=d=>[routinesDone(d),routinesOn(d).length];
// Today's checklist % and routines out of 2, then the same for the week so far (Monday onward).
function statsCard(now){
 if(now<M.START)return '<section class="card stats-card"><h2>Today</h2><p>'+(M.add(now,1)===M.START?'Arc starts tomorrow.':'Arc starts '+H(M.showDate(M.START,{month:'long',day:'numeric'}))+'.')+'</p></section>';
 const end=now>M.END?M.END:now, from=M.weekStart(end)<M.START?M.START:M.weekStart(end);
 const [a,b]=tally(end), r=routinesDone(end), rt=routinesOn(end).length;
 const [c,e]=sumRange(from,end,tally), [f,g]=sumRange(from,end,routineTally);
 return '<section class="card stats-card"><h2>Today</h2><div class="stats-grid">'+
 '<div class="stat"><strong>'+(b?M.percent(a,b)+'%':'—')+'</strong><small>Checklist · '+a+' / '+b+'</small>'+bar(M.percent(a,b))+'</div>'+
 '<div class="stat"><strong>'+r+' / '+rt+'</strong><small>Routines completed</small>'+bar(M.percent(r,rt))+'</div></div>'+
 '<p class="week-line">Week so far · checklist '+(e?M.percent(c,e)+'%':'—')+' · routines '+f+' / '+g+'</p></section>';
}
function todayView(){
 const d=chosen(), now=today(), n=M.arcDay(now), sc=M.scheduleFor(state,d), run=currentRun(), home=M.setFrom(latest());
 const tag=d<now?'Past day':d>now?'Upcoming':'';
 const [done,total]=tally(d);
 return '<header class="page-head today-head"><p class="eyebrow">'+(n?'DAY '+n+' OF 90':'BEGINS '+M.showDate(M.START,{month:'long',day:'numeric'}).toUpperCase())+'</p><div class="between"><h1>Winter Arc</h1><span class="day-pct">'+(writable(d)&&total?M.percent(done,total)+'%':'—')+'</span></div>'+
 '<div class="day-nav"><button type="button" class="quiet day-step" data-act="day-step" data-value="-1" aria-label="Previous day"'+(d<=M.START?' disabled':'')+'>&lt;</button>'+
 '<p class="muted">'+H(M.showDate(d,{weekday:'long',month:'short',day:'numeric'}))+(tag?' · '+tag:'')+'</p>'+
 '<button type="button" class="quiet day-step" data-act="day-step" data-value="1" aria-label="Next day"'+(d>=M.END?' disabled':'')+'>&gt;</button></div>'+
 (tag&&selected?button('Back to today','day-home'):'')+'</header>'+
 (run&&state.liveClosed===run.key?'<div class="live-bar">'+button('Open live view','live-open','','primary')+'</div>':'')+
 checklistCard(d)+(routineOn(d,'am')?routineCard(sc,'am',d):'')+(routineOn(d,'pm')?routineCard(sc,'pm',d):'')+bonusCard(d)+
 statsCard(now);
}
const dayToggle=(days,prefix)=>'<div class="day-toggle">'+M.DAYS.map((a,i)=>'<label><input type="checkbox" name="'+prefix+i+'" '+(days&(1<<i)?'checked':'')+'><span>'+a.slice(0,2)+'</span></label>').join('')+'</div>';
const readDays=(data,prefix)=>M.DAYS.reduce((t,_,i)=>data.get(prefix+i)?t|(1<<i):t,0);
function routineItemForm(x,w,it){
 return '<form class="configure" data-form="r-item" data-sched="'+x.id+'" data-which="'+w+'" data-id="'+(it?it.id:'')+'"><div class="row3">'+
 '<label class="field"><span>Emoji</span><input name="emoji" maxlength="16" value="'+H(it?.emoji??'')+'" placeholder="🙂" autocomplete="off"></label>'+
 '<label class="field"><span>'+(x.fixed?'Time':'Length')+'</span><input name="time" maxlength="40" value="'+H(it?.time??'')+'" placeholder="'+(x.fixed?'5–5:15am':'30 min')+'" autocomplete="off"></label>'+
 '<label class="field"><span>Task</span><input name="task" maxlength="180" required value="'+H(it?.task??'')+'" autocomplete="off"></label></div>'+
 '<div class="inline wrap actions"><button class="primary">'+(it?'Save':'Add')+'</button>'+(it?button('Cancel','edit','')+button('Remove','remove-item',x.id+'|'+w+'|'+it.id):'')+'</div></form>';
}
function routineEditor(x,w){
 const items=x[w];
 return '<section class="card list"><div class="card-head"><h2>'+(w==='am'?'AM routine':'PM routine')+'</h2><span class="counter">'+items.length+'</span></div>'+
 (items.length?'<p class="reorder-note">Drag ⠿ to reorder.</p>':'<p class="muted">No items yet.</p>')+
 items.map(it=>sortable(x.id+':'+w,it.id,edit===it.id?routineItemForm(x,w,it):'<div class="between"><div class="routine-item">'+rItem(it)+'</div>'+button('Edit','edit',it.id)+'</div>')).join('')+
 routineItemForm(x,w,null)+
 '<form class="configure inline wrap copy-row" data-form="done-text" data-sched="'+x.id+'" data-which="'+w+'"><label class="field grow"><span>“Up next” text during the last item</span><input name="done" maxlength="80" value="'+H(x.done?.[w]??'')+'" placeholder="routine complete" autocomplete="off"></label><button class="quiet">Save</button></form></section>';
}
function schedView(){
 const x=state.schedules.find(s=>s.id===schedId);if(!x){view='settings';return settings();}
 const def=x.kind==='default';
 const meta='<section class="card"><form data-form="sched-meta" data-id="'+x.id+'">'+
 (def?'<p>Used on any day that no override covers.</p>':field('Override name','name',x.name,'maxlength="60" required')+
  '<label class="field"><span>Applies to</span><select name="kind"><option value="weekday"'+(x.kind==='weekday'?' selected':'')+'>Every week on the days below</option><option value="range"'+(x.kind==='range'?' selected':'')+'>A date range (only the days below)</option></select></label>'+
  '<div class="two"><label class="field"><span>From (date range)</span><input type="date" name="from" value="'+x.from+'"></label><label class="field"><span>Through (date range)</span><input type="date" name="through" value="'+x.through+'"></label></div>'+
  '<fieldset><legend>Days</legend>'+dayToggle(x.days,'d')+'</fieldset>')+
 '<label class="check"><input type="checkbox" name="fixed" '+(x.fixed?'checked':'')+'><span>Times are fixed<small>On: live view follows the clock. Type times like 5am or 5–5:15am. Off: live view starts when you open the app. Type lengths like 30 min.</small></span></label>'+
 '<button class="primary">Save routine settings</button></form></section>';
 const others=state.schedules.filter(s=>s.id!==x.id);
 const copy=others.length?'<section class="card"><h2>Copy from another routine</h2><form data-form="copy" data-id="'+x.id+'" class="inline wrap copy-row"><label class="field grow"><span>Replace both lists with a copy of</span><select name="from">'+others.map(s=>'<option value="'+s.id+'">'+H(s.name)+'</option>').join('')+'</select></label><button class="quiet">Copy</button></form></section>':'';
 return '<p class="eyebrow">ROUTINE</p><h1>'+H(x.name)+'</h1><p class="muted">'+H(schedSummary(x))+'</p>'+meta+routineEditor(x,'am')+routineEditor(x,'pm')+copy+
 '<div class="inline wrap">'+button('Preview live view','preview-sched',x.id,'primary')+button('Back to settings','tab','settings')+(def?'':button('Delete this override','del-sched',x.id))+'</div>';
}

function setSummary(x){return x.kind==='default'?'When no override applies':x.kind==='weekday'?dayList(x.days):(x.from&&x.through?M.showDate(x.from)+' – '+M.showDate(x.through):'Dates not set')+(x.kind==='range'&&x.days!==127?' · '+dayList(x.days):'');}
let setId='';
function overrideFields(x){
 return field('Override name','name',x.name,'maxlength="60" required')+
 '<label class="field"><span>Applies to</span><select name="kind"><option value="weekday"'+(x.kind==='weekday'?' selected':'')+'>Every week on the days below</option><option value="range"'+(x.kind==='range'?' selected':'')+'>A date range (only the days below)</option></select></label>'+
 '<div class="two"><label class="field"><span>From (date range)</span><input type="date" name="from" value="'+x.from+'"></label><label class="field"><span>Through (date range)</span><input type="date" name="through" value="'+x.through+'"></label></div>'+
 '<fieldset><legend>Days</legend>'+dayToggle(x.days,'d')+'</fieldset>';
}
function applyOverride(x,data,v){
 x.name=v('name').slice(0,60)||x.name;x.kind=v('kind')==='range'?'range':'weekday';x.days=readDays(data,'d');
 const a=v('from'),b=v('through');x.from=M.isDate(a)?a:'';x.through=M.isDate(b)?b:'';if(x.from&&x.through&&x.from>x.through)[x.from,x.through]=[x.through,x.from];
}
const overrideNote=x=>x.kind==='range'&&!(x.from&&x.through)?'Saved. Add both dates so this override can apply.':x.kind!=='default'&&!x.days?'Saved. Choose at least one day so this override can apply.':'Saved.';
function listSetView(){
 const x=state.listSets.find(s=>s.id===setId);if(!x){view='settings';return settings();}
 const def=x.kind==='default', rows=current(state,x.id), others=state.listSets.filter(s=>s.id!==x.id);
 return '<p class="eyebrow">DAILY CHECKLIST</p><h1>'+H(x.name)+'</h1><p class="muted">'+H(setSummary(x))+'</p>'+
 (def?'':'<section class="card"><form data-form="listset-meta" data-id="'+x.id+'">'+overrideFields(x)+'<button class="primary">Save override settings</button></form></section>')+
 '<section class="card list habit-card"><div class="card-head"><h2>Items</h2><span class="counter">'+rows.length+'</span></div>'+
 (rows.length?'<p class="reorder-note">Drag ⠿ to reorder.</p>':'<p class="muted">No items yet.</p>')+
 rows.map(r=>sortable('habits',r.id,edit===r.id?itemForm(r,x.id,''):'<div class="between"><div>'+H(r.label)+'</div>'+button('Rename','edit',r.id)+'</div>')).join('')+itemForm(null,x.id,'')+'</section>'+
 (others.length?'<section class="card"><h2>Copy from another checklist</h2><form data-form="copy-list" data-id="'+x.id+'" class="inline wrap copy-row"><label class="field grow"><span>Replace these items with a copy of</span><select name="from">'+others.map(s=>'<option value="'+s.id+'">'+H(s.name)+'</option>').join('')+'</select></label><button class="quiet">Copy</button></form></section>':'')+
 '<div class="inline wrap">'+button('Back to settings','tab','settings')+(def?'':button('Delete this override','del-listset',x.id))+'</div>';
}

// ---------- Progress ----------
function monthCard(d){
 const month=d.slice(0,7)+'-01';
 const [y,m]=month.split('-').map(Number), end=M.add(new Date(Date.UTC(y,m,1)).toISOString().slice(0,10),-1);
 const thru=latest()<end?latest():end;
 const range=Array.from({length:Math.max(0,M.difference(thru,month)+1)},(_,i)=>M.add(month,i)).filter(M.inArc);
 const [done,total]=range.reduce(([a,b],day)=>{const [c,e]=tally(day);return [a+c,b+e];},[0,0]);
 const pct=M.percent(done,total);
 const ring='<div class="month-metric green"><svg viewBox="0 0 48 48" aria-hidden="true"><circle class="track" cx="24" cy="24" r="19"/><circle class="fill" cx="24" cy="24" r="19" pathLength="100" stroke-dasharray="'+pct+' 100" transform="rotate(-90 24 24)"/></svg><div><strong>'+(total?pct+'%':'—')+'</strong><small>Checklist completion · '+done+' / '+total+'</small></div></div>';
 const days=range.map(day=>{const [a,b]=tally(day);
  return '<button class="month-day" type="button" data-act="month-day" data-value="'+day+'" aria-label="'+H(M.showDate(day)+': '+(b?a+' of '+b+' checked':'nothing scheduled'))+'"><span>'+Number(day.slice(-2))+'</span>'+(b?'<progress class="green" max="100" value="'+M.percent(a,b)+'" aria-hidden="true"></progress>':'')+'</button>';}).join('');
 return '<section class="card month-card"><div class="card-head"><h2>Month to date</h2><small>'+H(M.showDate(month,{month:'long',year:'numeric'}))+'</small></div><div class="month-metrics habit-metric">'+ring+'</div>'+
 (range.length?'<div class="month-grid">'+M.DAYS.map(a=>'<small>'+a.slice(0,2)+'</small>').join('')+'<span></span>'.repeat(M.weekday(range[0]))+days+'</div><small>Tap a date to review it on the Today tab.</small>':'<p>Completion appears here on '+H(M.showDate(M.START))+'.</p>')+'</section>';
}
function routineProgress(){
 const now=latest();if(now<M.START)return '';
 const month=now.slice(0,7)+'-01', mFrom=month<M.START?M.START:month;
 const count=(from,w)=>{let n=0,t=0;for(let d=from;d<=now;d=M.add(d,1)){if(!routineOn(d,w))continue;t++;if(state.routineDone[d]?.[w])n++;}return [n,t];};
 const row=(label,[n,t])=>'<li><span>'+label+'</span><strong>'+n+' / '+t+(t?' · '+M.percent(n,t)+'%':'')+'</strong></li>';
 const block=(title,from)=>{const am=count(from,'am'),pm=count(from,'pm'),all=[am[0]+pm[0],am[1]+pm[1]];
  return '<h3>'+title+'</h3><ul class="stat-list">'+row('Both routines',all)+row('AM routine',am)+row('PM routine',pm)+'</ul>'+bar(M.percent(...all));};
 return '<section class="card routine-progress"><h2>Routines</h2>'+block(M.showDate(month,{month:'long'})+' to date',mFrom)+block('90-day arc',M.START)+'</section>';
}
function progressView(){
 const n=M.arcDay(today());
 const sum=Array.from({length:n},(_,i)=>tally(M.add(M.START,i))).reduce(([a,b],[c,e])=>[a+c,b+e],[0,0]);
 const weeks=Array.from({length:Math.ceil(n/7)},(_,i)=>{
  const from=M.add(M.START,i*7),to=M.add(from,Math.min(6,n-i*7-1));
  const [done,total]=Array.from({length:M.difference(to,from)+1},(_,j)=>tally(M.add(from,j))).reduce(([a,b],[c,e])=>[a+c,b+e],[0,0]);
  return '<div class="weekly-row"><div class="between"><span>Week '+(i+1)+' · '+H(M.showDate(from))+'</span><strong>'+(total?M.percent(done,total)+'%':'—')+'</strong></div>'+bar(M.percent(done,total))+'</div>';
 }).reverse().join('');
 return '<header class="page-head"><p class="eyebrow">'+H((M.showDate(M.START)+' – '+M.showDate(M.END)).toUpperCase())+'</p><h1>Progress</h1></header>'+monthCard(M.setFrom(latest()))+
 routineProgress()+bonusProgress()+
 '<section class="card"><div class="between"><h2>90-day completion</h2><strong class="day-pct">'+(sum[1]?M.percent(...sum)+'%':'—')+'</strong></div><p>Checklist items checked out of the items on your list through today.</p>'+bar(M.percent(...sum))+'<small>Day '+n+' / 90 · '+sum[0]+' of '+sum[1]+' checked</small></section>'+
 '<section class="card"><h2>By week</h2>'+(weeks||'<p>Tracking starts '+H(M.showDate(M.START))+'.</p>')+'</section>';
}

// ---------- Settings ----------
function settings(){
 const def=state.schedules.find(x=>x.kind==='default'), others=state.schedules.filter(x=>x.kind!=='default');
 const row=x=>'<div class="between"><div><strong>'+H(x.name)+'</strong><small>'+H(schedSummary(x))+'</small></div>'+button('Edit','open-sched',x.id)+'</div>';
 const lrow=x=>'<div class="between"><div><strong>'+H(x.name)+'</strong><small>'+H(setSummary(x))+'</small></div>'+button('Edit','open-listset',x.id)+'</div>';
 return '<p class="eyebrow">DEVICE / DATA</p><h1>Settings</h1>'+
 '<section class="card list"><h2>Daily checklists</h2><p>The default checklist shows unless an override matches the day. A date-range override beats a weekday override. If two of the same kind match, the higher one wins.</p>'+
 '<div class="sched-row">'+lrow(state.listSets[0])+'</div>'+(state.listSets.length>1?'<p class="reorder-note">Drag ⠿ to reorder overrides.</p>':'')+state.listSets.slice(1).map(x=>sortable('listsets',x.id,lrow(x))).join('')+
 '<div class="inline wrap actions">'+button('Add weekday override','add-listset','weekday')+button('Add date-range override','add-listset','range')+'</div></section>'+
 '<section class="card list"><h2>Routines</h2><p>The default routine runs unless an override matches the day. A date-range override beats a weekday override. If two of the same kind match, the higher one wins.</p>'+
 '<div class="sched-row">'+row(def)+'</div>'+(others.length?'<p class="reorder-note">Drag ⠿ to reorder overrides.</p>':'')+others.map(x=>sortable('scheds',x.id,row(x))).join('')+
 '<div class="inline wrap actions">'+button('Preview tomorrow’s live view','preview-tomorrow','','primary')+'</div>'+
 '<form data-form="routine-days" class="configure"><fieldset><legend>Days with an AM routine</legend>'+dayToggle(state.routineDays.am,'am')+'</fieldset><fieldset><legend>Days with a PM routine</legend>'+dayToggle(state.routineDays.pm,'pm')+'</fieldset><button class="quiet">Save routine days</button></form>'+'<div class="inline wrap actions">'+button('Add weekday override','add-sched','weekday')+button('Add date-range override','add-sched','range')+'</div></section>'+
 '<section class="card"><h2>Background photo</h2><p>Choose a photo from this device. It never leaves the app unless you include it in a backup.</p><label class="file">Choose a photo<input type="file" id="photo" accept="image/*"></label>'+(state.photo?button('Remove background photo','remove-photo'):'')+'</section>'+
 '<section class="card"><h2>Backups</h2><p>Your entries are stored in this browser on this device. Clearing site data, changing the site URL, or reinstalling can remove access to them. Keep a backup somewhere you control.</p>'+
 '<label class="check"><input id="photo-export" type="checkbox"><span>Include background photo</span></label>'+button('Export JSON','export','','primary')+
 '<label class="file">Restore backup<input type="file" id="import" accept=".json,application/json"></label><small>Restoring a backup replaces your current data.</small></section>'+button('Back','back');
}
function download(){const file=new Blob([JSON.stringify(M.backup(state,document.querySelector('#photo-export')?.checked===true),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='winter-arc-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);flash('Backup ready. Choose where to save it.');}
async function restore(file){if(!file)return;
 try{if(file.size>8_000_000)throw Error('That file is too large for a Winter Arc backup.');const raw=JSON.parse(await file.text());
 const next=M.recover(raw,state);if(!confirm('Restore this backup? It will replace your current data.'))return;
 if(save(next,{restore:true})){go('today');flash('Backup restored.');}
 }catch(e){flash(e instanceof SyntaxError?'Couldn’t read that JSON file.':e.message);}
}

function render(){
 applyPhoto();
 nav.hidden=false;
 nav.innerHTML=[['today','Today','◉'],['progress','Progress','↗']].map(([n,label,icon])=>'<button type="button" data-act="tab" data-value="'+n+'"'+(view===n?' aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join('');
 const banner=storageIssue?'<p class="warning" role="alert">'+H(storageIssue)+'</p>':'';
 screen.innerHTML=banner+(view==='settings'?settings():view==='sched'?schedView():view==='listset'?listSetView():view==='progress'?progressView():todayView());
}

// ---------- Live view ----------
const live=document.createElement('div');
live.id='live';live.hidden=true;live.setAttribute('role','dialog');live.setAttribute('aria-label','Live routine');
live.innerHTML='<button class="live-x" type="button" data-act="live-close" aria-label="Close live view">✕</button><div class="live-body"><div class="live-emoji"></div><div class="live-task"></div><div class="live-clock" aria-live="off"></div><div class="live-next"></div><div class="live-tag" hidden>PREVIEW · 10× SPEED</div></div>';
document.body.append(live);
const L={emoji:live.querySelector('.live-emoji'),task:live.querySelector('.live-task'),clock:live.querySelector('.live-clock'),next:live.querySelector('.live-next')};
let shown=false, wake=null, liveKey='', preview=null;
const tag=live.querySelector('.live-tag');
function currentRun(now=Date.now()){
 const d=M.key(new Date(now)), sc=M.scheduleFor(state,d), mid=new Date(now);mid.setHours(0,0,0,0);
 if(d<M.START)return null;

 for(const w of ['am','pm']){
  if(!routineOn(d,w))continue;
  const st=state.runs[d]?.[w];
  const tl=sc.fixed?M.fixedTimeline(sc[w],w,mid.getTime()):st?M.flexTimeline(sc[w],st):[];
  if(!tl.length)continue;
  const end=tl.at(-1).end;
  if(now>=tl[0].start&&now<end)return {key:d+':'+w,tl,end,idx:tl.findLastIndex(x=>x.start<=now),done:sc.done?.[w]};
 }
 return null;
}
const pad=n=>String(n).padStart(2,'0');
// Hours and minutes, rounded up to the next whole minute.
const countdown=ms=>{const m=Math.ceil(ms/60000);return pad(Math.floor(m/60))+':'+pad(m%60);};
const clockLabel=ms=>new Date(ms).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
// White until five minutes remain, then pale red deepening to bright red at 00:00.
const redFor=rem=>{const t=Math.min(1,Math.max(0,1-rem/300000));return 'hsl(0,'+Math.round(45+55*t)+'%,'+Math.round(84-34*t)+'%)';};
const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
function paintLive(run,now=Date.now()){
 const i=run.idx, since=now-run.tl[i].start;
 let show=i, bg='#000', fg='';
 if(i>0&&since<1500){show=i-1;const on=Math.floor(since/250)%2===0;bg=on?'#ff1a1a':'#000';fg=on?'#000':'#ff1a1a';}
 else if(since<(i>0?6500:5000)){bg='#00d65f';fg='#000';}
 const it=run.tl[show], next=run.tl[show+1], rem=show<i?0:Math.max(0,(next?next.start:run.end)-now);
 if(!fg)fg=rem>300000?'#fff':redFor(rem);
 live.style.background=bg;live.style.color=fg;
 setText(L.emoji,it.emoji||'');setText(L.task,it.task);setText(L.clock,countdown(rem));
 setText(L.next,'Up next: '+(next?clockLabel(next.start)+' · '+next.task:(run.done||'routine complete')));
}
async function holdWake(){try{if(shown&&!wake&&'wakeLock' in navigator){wake=await navigator.wakeLock.request('screen');wake.addEventListener('release',()=>{wake=null;});}}catch{}}
function showLive(){shown=true;live.hidden=false;document.body.classList.add('live-on');holdWake();}
function hideLive(){shown=false;live.hidden=true;document.body.classList.remove('live-on');wake?.release().catch(()=>{});wake=null;}
function tick(){
 if(preview){
  const now=preview.base+(Date.now()-preview.real)*10;
  if(now>=preview.end){stopPreview();return;}
  if(!shown)showLive();
  paintLive({tl:preview.tl,done:preview.done,end:preview.end,idx:preview.tl.findLastIndex(x=>x.start<=now)},now);return;
 }
 const run=currentRun(), closed=run&&state.liveClosed===run.key, k=run?run.key+(closed?':closed':''):'';
 if(k!==liveKey){liveKey=k;if(view==='today')render();}
 if(!run||closed){if(shown)hideLive();return;}
 if(!shown)showLive();
 paintLive(run);
}
function startRun(w){
 const d=today();
 change(s=>{s.runs[d]={...(s.runs[d]||{}),[w]:Date.now()};s.liveClosed='';const keys=Object.keys(s.runs).sort();while(keys.length>7)delete s.runs[keys.shift()];},{paint:false});
 tick();
}
// Preview plays a routine at 10x speed, starting just over 5 minutes before a task change.
function startPreview(sc,day){
 const mid=new Date(day+'T00:00:00').getTime(), w=sc.am.length?'am':'pm';
 const tl=sc.fixed?M.fixedTimeline(sc[w],w,mid):M.flexTimeline(sc[w],mid+8*3600000);
 if(!tl.length){flash(sc.fixed&&sc[w].length?'Add times live view can read, like 5am, to preview.':'Add routine items to preview the live view.');return;}
 const change=tl[1]?tl[1].start:tl[0].end;
 preview={tl,done:sc.done?.[w],end:tl.at(-1).end,real:Date.now(),base:Math.max(tl[0].start,change-320000)};
 tag.hidden=false;tick();
}
function stopPreview(){preview=null;tag.hidden=true;hideLive();liveKey='';tick();}
// On days without set times, opening the app starts the AM routine, or the PM routine after noon once AM has run.
function autoStart(){
 const d=today(), sc=M.scheduleFor(state,d);
 if(!sc||sc.fixed||currentRun())return;
 const r=state.runs[d]||{};
 const w=!r.am&&sc.am.length&&routineOn(d,'am')?'am':!r.pm&&sc.pm.length&&routineOn(d,'pm')&&new Date().getHours()>=12?'pm':'';
 if(w)startRun(w);
}

// ---------- Events ----------
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const {act,value}=b.dataset;
 if(act==='home')go('today');
 else if(act==='tab'){if(['today','progress','settings'].includes(value))go(value);}
 else if(act==='settings'){if(!['settings','sched','listset'].includes(view))previous=view;go('settings');}
 else if(act==='back')go(previous);
 else if(act==='edit'){edit=edit===value?'':value;render();}
 else if(act==='remove-check'){edit=view==='listset'?'':manage;if(change(s=>removeRow(s.routines,value)))flash('Item removed from your list.');}
 else if(act==='remove-bonus'){edit=bonusManage;change(s=>{const b=s.bonuses.find(x=>x.id===value);if(!b)return;const used=Object.values(s.bonusChecks).some(m=>m[value]);if(used)b.removed=true;else s.bonuses=s.bonuses.filter(x=>x.id!==value);});flash('Bonus removed. Its past count stays in Progress.');}
 else if(act==='open-sched'){schedId=value;go('sched');}
 else if(act==='open-listset'){setId=value;go('listset');}
 else if(act==='add-listset'){
  const id=M.id(), range=value==='range';
  if(change(s=>s.listSets.push({id,kind:range?'range':'weekday',name:range?'Date range':'Weekday override',days:range?127:0,from:range?editDay():'',through:''}),{paint:false})){setId=id;go('listset');}
 }
 else if(act==='del-listset'){if(confirm('Delete this checklist override? Days it covered will use another checklist, including past days.')&&change(s=>s.listSets=s.listSets.filter(x=>x.id!==value||x.kind==='default'),{paint:false}))go('settings');}
 else if(act==='add-sched'){
  const id=M.id(), range=value==='range';
  if(change(s=>s.schedules.push({id,kind:range?'range':'weekday',name:range?'Date range':'Weekday override',days:range?127:0,from:range?editDay():'',through:'',fixed:true,am:[],pm:[]}),{paint:false})){schedId=id;go('sched');}
 }
 else if(act==='del-sched'){if(confirm('Delete this override and its items?')&&change(s=>s.schedules=s.schedules.filter(x=>x.id!==value||x.kind==='default'),{paint:false}))go('settings');}
 else if(act==='remove-item'){const [sid,w,iid]=value.split('|');edit='';change(s=>{const x=s.schedules.find(y=>y.id===sid);if(x&&['am','pm'].includes(w))x[w]=x[w].filter(i=>i.id!==iid);});}
 else if(act==='remove-photo')change(s=>s.photo=null);
 else if(act==='export')download();
 else if(act==='month-day'&&writable(value)){selected=value;go('today');}
 else if(act==='day-step')stepDay(Number(value));
 else if(act==='day-home'){selected='';edit='';render();}
 else if(act==='live-close'&&preview)stopPreview();
 else if(act==='preview-tomorrow'){const d=M.add(today(),1);startPreview(M.scheduleFor(state,d),d);}
 else if(act==='preview-sched'){const x=state.schedules.find(y=>y.id===value);if(x)startPreview(x,today());}
 else if(act==='live-close'){const run=currentRun();if(run)change(s=>s.liveClosed=run.key,{paint:false});hideLive();liveKey='';tick();}
 else if(act==='live-open'){change(s=>s.liveClosed='',{paint:false});tick();}
 else if(act==='live-start'&&['am','pm'].includes(value))startRun(value);
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();
 const data=new FormData(f), k=f.dataset.form, v=n=>String(data.get(n)??'').trim();
 if(k==='check-item'){
  const label=v('label').slice(0,180), id=f.dataset.id;if(!label)return;
  const set=state.listSets.some(x=>x.id===f.dataset.set)?f.dataset.set:'default';
  const row=id?current(state,set).find(r=>r.id===id):null;if(id&&!row)return;
  edit=view==='listset'?'':manage;
  if(change(s=>editRow(s.routines,row?s.routines.find(r=>r.id===id):null,label,s.checks,set)))document.querySelector('[data-form="check-item"] input')?.focus({preventScroll:true});
 }
 else if(k==='r-item'){
  const sid=f.dataset.sched, w=f.dataset.which, iid=f.dataset.id, task=v('task');
  const x=state.schedules.find(y=>y.id===sid);if(!x||!task||!['am','pm'].includes(w))return;
  const rec={emoji:v('emoji').slice(0,16),time:v('time').slice(0,40),task:task.slice(0,180)};
  edit='';
  if(change(s=>{const t=s.schedules.find(y=>y.id===sid);if(iid){const it=t[w].find(i=>i.id===iid);if(it)Object.assign(it,rec);}else t[w].push({id:M.id(),...rec});})){
   flash(x.fixed&&!M.parseClock(rec.time,null,w)?'Saved. Live view can’t read that time yet. Try 5am or 5–5:15am.':'Saved.');
   if(!iid)document.querySelector('form[data-form="r-item"][data-which="'+w+'"][data-id=""] input[name="emoji"]')?.focus({preventScroll:true});
  }
 }
 else if(k==='done-text'){
  const sid=f.dataset.sched, w=f.dataset.which;if(!['am','pm'].includes(w))return;
  if(change(s=>{const x=s.schedules.find(y=>y.id===sid);if(x){x.done??={am:'',pm:''};x.done[w]=v('done').slice(0,80);}}))flash('Saved.');
 }
 else if(k==='sched-meta'){
  const id=f.dataset.id;
  change(s=>{const x=s.schedules.find(y=>y.id===id);if(!x)return;x.fixed=!!data.get('fixed');
   if(x.kind!=='default'){x.name=v('name').slice(0,60)||x.name;x.kind=v('kind')==='range'?'range':'weekday';x.days=readDays(data,'d');
    const a=v('from'),b=v('through');x.from=M.isDate(a)?a:'';x.through=M.isDate(b)?b:'';if(x.from&&x.through&&x.from>x.through)[x.from,x.through]=[x.through,x.from];}});
  const x=state.schedules.find(y=>y.id===id);
  flash(x.kind==='range'&&!(x.from&&x.through)?'Saved. Add both dates so this override can apply.':x.kind!=='default'&&!x.days?'Saved. Choose at least one day so this override can apply.':'Saved.');
 }
 else if(k==='routine-days'){
  if(change(s=>{s.routineDays={am:readDays(data,'am'),pm:readDays(data,'pm')};}))flash('Routine days saved.');
 }
 else if(k==='bonus-item'){
  const label=v('label').slice(0,180), id=f.dataset.id;if(!label)return;
  edit=bonusManage;
  if(change(s=>{if(id){const b=s.bonuses.find(x=>x.id===id&&!x.removed);if(b)b.label=label;}else s.bonuses.push({id:M.id(),label});}))document.querySelector('[data-form="bonus-item"] input')?.focus({preventScroll:true});
 }
 else if(k==='listset-meta'){
  const id=f.dataset.id;change(s=>{const x=s.listSets.find(y=>y.id===id);if(x&&x.kind!=='default')applyOverride(x,data,v);});
  flash(overrideNote(state.listSets.find(y=>y.id===id)));
 }
 else if(k==='copy-list'){
  const to=f.dataset.id, src=state.listSets.find(x=>x.id===v('from'));
  if(!src||!confirm('Replace this checklist’s items with a copy of '+src.name+'?'))return;
  const items=current(state,src.id);
  if(change(s=>{for(const r of current(s,to))removeRow(s.routines,r.id);for(const r of items)s.routines.push({id:M.id(),label:r.label,group:'habits',time:'',days:r.days,timer:0,set:to,from:editDay()});}))flash('Copied.');
 }
 else if(k==='copy'){
  const to=f.dataset.id, src=state.schedules.find(x=>x.id===v('from'));
  if(!src||!confirm('Replace this routine’s AM and PM items with a copy of '+src.name+'?'))return;
  if(change(s=>{const x=s.schedules.find(y=>y.id===to);for(const w of ['am','pm'])x[w]=src[w].map(i=>({...i,id:M.id()}));x.done={am:src.done?.am??'',pm:src.done?.pm??''};}))flash('Copied.');
 }
});
document.addEventListener('change',e=>{const x=e.target;
 if(x.id==='import'){const file=x.files[0];x.value='';restore(file);}
 else if(x.id==='photo'){const file=x.files[0];x.value='';choosePhoto(file);}
 else if(x.dataset.check==='bonus'){
  const d=chosen(), k=x.value;
  if(!writable(d)||!liveBonuses().some(b=>b.id===k)){x.checked=!x.checked;return;}
  change(s=>{s.bonusChecks[d]??={};if(x.checked)s.bonusChecks[d][k]=true;else{delete s.bonusChecks[d][k];if(!Object.keys(s.bonusChecks[d]).length)delete s.bonusChecks[d];}});
 }
 else if(x.dataset.check==='routine'){
  const d=chosen(), w=x.value;
  if(!writable(d)||!['am','pm'].includes(w)||!routineOn(d,w)){x.checked=!x.checked;return;}
  change(s=>{const r={...(s.routineDone[d]||{}),[w]:x.checked};if(r.am||r.pm)s.routineDone[d]=r;else delete s.routineDone[d];});
 }
 else if(x.dataset.check==='daily'){
  const d=chosen(), k=x.value;
  if(!writable(d)||!checklist(state,d).some(r=>r.id===k)){x.checked=!x.checked;return;}
  change(s=>{s.checks[d]??={};if(x.checked)s.checks[d][k]=true;else delete s.checks[d][k];});
  Array.from(document.querySelectorAll('input[data-check="daily"]')).find(e=>e.value===k)?.focus({preventScroll:true});
 }
 else if(x.dataset.field==='date'){if(writable(x.value)){selected=x.value;edit='';render();}}
});
function timeTick(){const d=M.key();if(clockDate!==d){clockDate=d;render();}}
setInterval(()=>{timeTick();tick();},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){timeTick();autoStart();tick();holdWake();}});
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 const hadController=!!navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!reloaded){reloaded=true;location.reload();}});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
}
render();autoStart();tick();

// ---------- Step between days ----------
function stepDay(n){
 const next=M.add(chosen(),n);
 if(!M.inArc(next))return;
 selected=next;edit='';render();
 screen.classList.remove('slide-left','slide-right');void screen.offsetWidth;screen.classList.add(n>0?'slide-left':'slide-right');
}

// ---------- Drag to reorder ----------
function listFor(s,group){
 if(group==='habits')return s.routines;
 if(group==='scheds')return s.schedules;
 if(group==='listsets')return s.listSets;
 if(group==='bonuses')return s.bonuses;
 const [sid,w]=group.split(':'), x=s.schedules.find(y=>y.id===sid);
 return x&&['am','pm'].includes(w)?x[w]:null;
}
function moveRow(group,from,to){
 if(from===to)return;
 const done=change(s=>{const rows=listFor(s,group);if(!rows)return;const a=rows.findIndex(x=>x.id===from),b=rows.findIndex(x=>x.id===to);if(a<0||b<0)return;rows.splice(b,0,rows.splice(a,1)[0]);});
 if(done)Array.from(screen.querySelectorAll('[data-grip]')).find(h=>h.closest('[data-row]').dataset.row===from)?.focus({preventScroll:true});
}
let drag=null;
const cleanDrag=()=>{if(!drag)return;drag.row.classList.remove('dragging');drag.target?.classList.remove('drop-before','drop-after');const old=drag;drag=null;cancelAnimationFrame(old.raf);return old;};
function trackDrag(){
 if(!drag)return;
 drag.target?.classList.remove('drop-before','drop-after');
 const row=document.elementFromPoint(drag.x,drag.y)?.closest('[data-sort]');
 if(row&&row!==drag.row&&row.dataset.sort===drag.row.dataset.sort){drag.target=row;row.classList.add(row.compareDocumentPosition(drag.row)&Node.DOCUMENT_POSITION_FOLLOWING?'drop-before':'drop-after');}
}
document.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('[data-grip]');if(!grip||!e.isPrimary||e.button!==0)return;
 cleanDrag();const row=grip.closest('[data-sort]');
 drag={row,id:e.pointerId,target:null,x:e.clientX,y:e.clientY,origin:e.clientY,raf:0};
 grip.setPointerCapture(e.pointerId);
 const edge=()=>{if(!drag)return;const dy=drag.y<95?-7:drag.y>innerHeight-105?7:0;if(dy&&drag.row.classList.contains('dragging')){window.scrollBy(0,dy);trackDrag();}drag.raf=requestAnimationFrame(edge);};
 drag.raf=requestAnimationFrame(edge);
});
document.addEventListener('pointermove',e=>{if(drag?.id!==e.pointerId)return;drag.x=e.clientX;drag.y=e.clientY;if(Math.abs(drag.y-drag.origin)>4||drag.row.classList.contains('dragging')){drag.row.classList.add('dragging');trackDrag();}});
document.addEventListener('pointerup',e=>{if(drag?.id!==e.pointerId)return;const {row,target}=cleanDrag();if(target)moveRow(row.dataset.sort,row.dataset.row,target.dataset.row);});
document.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cleanDrag();});
document.addEventListener('keydown',e=>{
 const grip=e.target.closest('[data-grip]');if(!grip||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
 e.preventDefault();
 const row=grip.closest('[data-sort]'), group=row.dataset.sort, rows=Array.from(screen.querySelectorAll('[data-sort]')).filter(r=>r.dataset.sort===group);
 const i=rows.indexOf(row), j=e.key==='Home'?0:e.key==='End'?rows.length-1:i+(e.key==='ArrowUp'?-1:1);
 if(rows[j])moveRow(group,row.dataset.row,rows[j].dataset.row);
});
