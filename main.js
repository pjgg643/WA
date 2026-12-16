import * as M from './data.js';
let state, storageIssue='';
try {const raw=localStorage.getItem(M.KEY); state=raw?M.normalize(JSON.parse(raw)):M.defaults();}
catch {state=M.defaults(); storageIssue='Saved data couldn’t be read. It has not been overwritten. Use Settings to restore a backup.';}
let protect=!!storageIssue, view='today', edit='', previous='today', selected='', schedId='', progressMonth='';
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

// ---------- Dates and completion ----------
const today=()=>M.key();
const latest=()=>today()>M.END?M.END:today();
const chosen=()=>M.inArc(selected)?selected:M.setFrom(latest());
const writable=d=>M.isDate(d)&&M.inArc(d)&&d<=today();
const editDay=()=>M.setFrom(today());
const field=(label,name,value='',opts='')=>'<label class="field"><span>'+H(label)+'</span><input name="'+name+'" value="'+H(value)+'" '+opts+'></label>';
const metricLabels={am:'AM routine',pm:'PM routine',office:'Office / clock-out time'};
const mode=(sc,w)=>typeof sc.fixed?.[w]==='boolean'?sc.fixed[w]:sc.fixed!==false;
const plannedItems=(sc,w,d)=>w==='pm'&&sc.pm.length&&state.pmFirst[d]?[{...sc.pm[0],...state.pmFirst[d]},...sc.pm.slice(1)]:sc[w];
const tracking=d=>M.inArc(d)&&d>=M.TRACK_START;
const testing=d=>M.inArc(d)&&d<M.TRACK_START;
const officeOn=d=>M.weekday(d)<5;
const metricOn=(d,w)=>tracking(d)&&(w==='office'?officeOn(d):routineOn(d,w));
const metricDone=(d,w)=>metricOn(d,w)&&!!(w==='office'?state.officeDone[d]:state.routineDone[d]?.[w]);
const metrics=Object.keys(metricLabels);
const pmEditable=d=>d===today()&&M.inArc(d)&&[0,3].includes(M.weekday(d))&&routineOn(d,'pm');

// ---------- Routines ----------
const dayList=days=>days===127?'Every day':M.DAYS.filter((_,i)=>days&(1<<i)).join(', ')||'No days chosen';
function schedSummary(x){
 const when=x.kind==='default'?'When no override applies':x.kind==='weekday'?dayList(x.days):(x.from&&x.through?M.showDate(x.from)+' – '+M.showDate(x.through):'Dates not set')+(x.kind==='range'&&x.days!==127?' · '+dayList(x.days):'');
 return when+' · AM '+(mode(x,'am')?'clock times':'by the minute')+' · PM '+(mode(x,'pm')?'clock times':'by the minute');
}
const rItem=it=>'<span class="r-emoji">'+H(it.emoji||'•')+'</span><span class="r-time">'+H(it.time)+'</span><span class="r-task">'+H(it.task)+'</span>';
function routineCard(sc,w,d){
 const items=plannedItems(sc,w,d), done=metricDone(d,w), name=metricLabels[w];
 return '<section class="'+(w==='am'?'routine-card routine-am today-am':'card routine-card routine-pm')+'"><div class="card-head"><h'+(w==='am'?'3':'2')+'>'+name+'</h'+(w==='am'?'3':'2')+'><div class="inline"><small>'+H(sc.name)+'</small>'+
 (tracking(d)&&writable(d)?'<button type="button" class="quiet" data-act="routine-done" data-value="'+w+'" aria-label="'+name+' complete" aria-pressed="'+done+'">'+(done?'✓ Complete':'Mark complete')+'</button>':'')+'</div></div>'+
 (!mode(sc,w)&&d===today()?'<div class="routine-start"><button type="button" class="primary" data-act="live-start" data-value="'+w+'"'+(tracking(d)&&items.length?'':' disabled')+'>Start routine</button></div>':'')+
 (items.length?'<ul class="routine-list">'+items.map(it=>'<li class="routine-item">'+rItem(it)+'</li>').join('')+'</ul>':'<p class="muted">No items yet. Add them in Settings.</p>')+
 '</section>';
}
function pmFirstEditor(sc,d){
 if(!pmEditable(d)||!sc.pm.length)return '';
 const it=plannedItems(sc,'pm',d)[0];
 return '<div class="today-pm-edit">'+(edit==='pm-first'?
 '<form class="configure" data-form="pm-first">'+field('First PM task (optional)','task',it.task,'maxlength="180"')+
 '<div class="two">'+field('Emoji','emoji',it.emoji,'maxlength="16"')+field(mode(sc,'pm')?'Time':'Length','time',it.time,'maxlength="40"')+'</div>'+
 '<div class="inline wrap actions"><button class="primary">Save for today only</button>'+button('Cancel','edit')+(state.pmFirst[d]?button('Use scheduled first step','reset-pm-first'):'')+'</div></form>':
 button('Edit today’s first PM step','edit','pm-first'))+'</div>';
}
// Bonuses: extras that never count toward routine or office completion.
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
function bonusProgress(month){
 const counts={};
 for(const [d,map] of Object.entries(state.bonusChecks)){if(!M.inArc(d)||d>today()||!d.startsWith(month))continue;for(const id of Object.keys(map))counts[id]=(counts[id]||0)+1;}
 const rows=state.bonuses.filter(b=>!b.removed||counts[b.id]>0).sort((a,b)=>(counts[b.id]||0)-(counts[a.id]||0));
 return '<section class="card"><h2>Bonuses</h2>'+(rows.length?'<ul class="stat-list">'+rows.map(b=>'<li><span>'+H(b.label)+'</span><strong>'+(counts[b.id]||0)+'×</strong></li>').join('')+'</ul>':'<p class="muted">Bonuses you complete will show here.</p>')+'</section>';
}
// Routines done on a day, out of 2 (AM and PM).
const routineOn=(d,w)=>!!(state.routineDays[w]&(1<<M.weekday(d)));
function todayCard(d,sc,run){
 const liveButton=d!==today()?'':testing(d)?(sc.am.length||sc.pm.length?button('Preview live view','preview-today','','primary'):''):run?button('Open live view','live-open','','primary'):'';
 const officeLabel=M.weekday(d)===4?"don't clock out before 4:30":"don't leave office before 5";
 return '<section class="card today-card"><h2>Today</h2>'+
 (liveButton?'<div class="live-bar">'+liveButton+'</div>':'')+
 (routineOn(d,'am')?routineCard(sc,'am',d):'')+
 (officeOn(d)&&tracking(d)?'<fieldset class="bare today-office" '+(writable(d)?'':'disabled')+'>'+check(officeLabel,'office','office',metricDone(d,'office'))+'</fieldset>':'')+
 (testing(d)?'<p class="muted">System testing · completion is not tracked. Tracking starts Dec 17.</p>':'')+
 pmFirstEditor(sc,d)+'</section>';
}
function todayView(){
 const d=chosen(), now=today(), n=M.arcDay(now), sc=M.scheduleFor(state,d), run=currentRun();
 const tag=d<now?'Past day':d>now?'Upcoming':'';
 return '<header class="page-head today-head"><p class="eyebrow">'+(n?'DAY '+n+' OF 90':'BEGINS '+M.showDate(M.START,{month:'long',day:'numeric'}).toUpperCase())+'</p><h1>Winter Arc</h1>'+
 '<textarea class="today-quote" id="today-quote" aria-label="Your quote" placeholder="Type a quote…" maxlength="500" rows="2">'+H(state.todayQuote)+'</textarea>'+
 '<div class="day-nav"><button type="button" class="quiet day-step" data-act="day-step" data-value="-1" aria-label="Previous day"'+(d<=M.START?' disabled':'')+'>&lt;</button>'+
 '<p class="muted">'+H(M.showDate(d,{weekday:'long',month:'short',day:'numeric'}))+(tag?' · '+tag:'')+'</p>'+
 '<button type="button" class="quiet day-step" data-act="day-step" data-value="1" aria-label="Next day"'+(d>=M.END?' disabled':'')+'>&gt;</button></div>'+
 (tag&&selected?button('Back to today','day-home'):'')+'</header>'+
 todayCard(d,sc,run)+bonusCard(d)+(routineOn(d,'pm')?routineCard(sc,'pm',d):'');
}
const dayToggle=(days,prefix)=>'<div class="day-toggle">'+M.DAYS.map((a,i)=>'<label><input type="checkbox" name="'+prefix+i+'" '+(days&(1<<i)?'checked':'')+'><span>'+a.slice(0,2)+'</span></label>').join('')+'</div>';
const readDays=(data,prefix)=>M.DAYS.reduce((t,_,i)=>data.get(prefix+i)?t|(1<<i):t,0);
function routineItemForm(x,w,it){
 return '<form class="configure" data-form="r-item" data-sched="'+x.id+'" data-which="'+w+'" data-id="'+(it?it.id:'')+'"><div class="row3">'+
 '<label class="field"><span>Emoji</span><input name="emoji" maxlength="16" value="'+H(it?.emoji??'')+'" placeholder="🙂" autocomplete="off"></label>'+
 '<label class="field"><span>'+(mode(x,w)?'Time':'Length')+'</span><input name="time" maxlength="40" value="'+H(it?.time??'')+'" placeholder="'+(mode(x,w)?'5–5:15am':'30 min')+'" autocomplete="off"></label>'+
 '<label class="field"><span>Task (optional)</span><input name="task" maxlength="180" value="'+H(it?.task??'')+'" autocomplete="off"></label></div>'+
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
function timingForm(x,w){
 const timing='<fieldset><legend>'+w.toUpperCase()+' timing</legend><label class="field"><span>Mode</span><select name="'+w+'Mode"><option value="fixed"'+(mode(x,w)?' selected':'')+'>Clock times</option><option value="flex"'+(!mode(x,w)?' selected':'')+'>By the minute</option></select></label>'+
 '<small>For by-the-minute routines, tap Start routine on Today. Clock times start at the first item’s time.</small></fieldset>';
 return timing;
}
function schedView(){
 const x=state.schedules.find(s=>s.id===schedId);if(!x){view='settings';return settings();}
 const def=x.kind==='default';
 const meta='<section class="card"><form data-form="sched-meta" data-id="'+x.id+'">'+
 (def?'<p>Used on any day that no override covers.</p>':field('Override name','name',x.name,'maxlength="60" required')+
  '<label class="field"><span>Applies to</span><select name="kind"><option value="weekday"'+(x.kind==='weekday'?' selected':'')+'>Every week on the days below</option><option value="range"'+(x.kind==='range'?' selected':'')+'>A date range (only the days below)</option></select></label>'+
  '<div class="two"><label class="field"><span>From (date range)</span><input type="date" name="from" value="'+x.from+'"></label><label class="field"><span>Through (date range)</span><input type="date" name="through" value="'+x.through+'"></label></div>'+
  '<fieldset><legend>Days</legend>'+dayToggle(x.days,'d')+'</fieldset>')+
 timingForm(x,'am')+timingForm(x,'pm')+
 '<button class="primary">Save routine settings</button></form></section>';
 const others=state.schedules.filter(s=>s.id!==x.id);
 const copy=others.length?'<section class="card"><h2>Copy from another routine</h2><form data-form="copy" data-id="'+x.id+'" class="inline wrap copy-row"><label class="field grow"><span>Replace both lists with a copy of</span><select name="from">'+others.map(s=>'<option value="'+s.id+'">'+H(s.name)+'</option>').join('')+'</select></label><button class="quiet">Copy</button></form></section>':'';
 return '<p class="eyebrow">ROUTINE</p><h1>'+H(x.name)+'</h1><p class="muted">'+H(schedSummary(x))+'</p>'+meta+routineEditor(x,'am')+routineEditor(x,'pm')+copy+
 '<div class="inline wrap">'+button('Preview AM','preview-sched',x.id+'|am','primary')+button('Preview PM','preview-sched',x.id+'|pm','primary')+button('Back to settings','tab','settings')+(def?'':button('Delete this override','del-sched',x.id))+'</div>';
}

// ---------- Progress ----------
const shownMonth=()=>progressMonth||M.setFrom(latest()).slice(0,7);
function offsetMonth(month,delta){
 const [y,m]=month.split('-').map(Number);
 return new Date(Date.UTC(y,m-1+delta,1)).toISOString().slice(0,7);
}
function monthCard(month){
 const first=month+'-01', now=today(), last=M.add(offsetMonth(month,1)+'-01',-1);
 const range=Array.from({length:M.difference(last,first)+1},(_,i)=>M.add(first,i));
 const labels=['AM routine','PM routine','Office / clock-out'];
 const tiles=range.map(day=>{
  const isTest=testing(day), future=day>now, active=M.inArc(day);
  const info=metrics.map((w,i)=>{
   const done=!future&&metricDone(day,w);
   const kind=!metricOn(day,w)?'off':future?'upcoming':done?'done':'missed';
   return {kind, label:labels[i]+': '+{off:'not scheduled',upcoming:'upcoming',done:'done',missed:'not done'}[kind]};
  });
  const status=isTest?'System testing':!active?'Outside the arc':info.map(x=>x.label).join(', ');
  const copy='<span class="month-number">'+Number(day.slice(-2))+'</span>'+
   (isTest?'<small class="month-test-label">Test</small>':active?'<span class="month-boxes" aria-hidden="true">'+info.map(({kind})=>'<span class="month-box '+kind+'">'+({off:'−',done:'✓'}[kind]||'')+'</span>').join('')+'</span>':'');
  const attr=' class="month-tile'+(isTest?' testing':'')+(day===now?' current':'')+(!active||future?' inactive':'')+'" aria-label="'+H(M.showDate(day)+'. '+status)+'"';
  return writable(day)?'<button type="button"'+attr+' title="'+H(status)+'" data-act="month-day" data-value="'+day+'">'+copy+'</button>':'<div'+attr+' role="img">'+copy+'</div>';
 }).join('');
 return '<section class="card month-card"><div class="card-head"><h2>'+H(M.showDate(first,{month:'long',year:'numeric'}))+'</h2><div class="month-nav">'+
 '<button type="button" class="quiet" data-act="month-step" data-value="-1" aria-label="Previous month"'+(month<=M.START.slice(0,7)?' disabled':'')+'>&lt;</button>'+
 '<button type="button" class="quiet" data-act="month-step" data-value="1" aria-label="Next month"'+(month>=M.END.slice(0,7)?' disabled':'')+'>&gt;</button></div></div>'+
 '<p class="month-key">Boxes left to right: AM, PM, Office/clock-out.</p>'+
 '<div class="month-calendar">'+M.DAYS.map(a=>'<small>'+a.slice(0,2)+'</small>').join('')+'<span></span>'.repeat(M.weekday(first))+tiles+'</div>'+
 '<p class="month-key">✓ Done · □ Not done · − Not scheduled. Future dates are dimmed.</p>'+
 (month==='2026-12'?'<p class="muted">Dec 14–16: system testing. Completion tracking begins Dec 17.</p>':'')+'</section>';
}
function progressView(){
 const month=shownMonth();
 return '<header class="page-head"><h1>Progress</h1></header>'+monthCard(month)+bonusProgress(month);
}

// ---------- Settings ----------
function settings(){
 const def=state.schedules.find(x=>x.kind==='default'), others=state.schedules.filter(x=>x.kind!=='default');
 const row=x=>'<div class="between"><div><strong>'+H(x.name)+'</strong><small>'+H(schedSummary(x))+'</small></div>'+button('Edit','open-sched',x.id)+'</div>';
 return '<p class="eyebrow">DEVICE / DATA</p><h1>Settings</h1>'+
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
 screen.innerHTML=banner+(view==='settings'?settings():view==='sched'?schedView():view==='progress'?progressView():todayView());
}

// ---------- Live view ----------
const live=document.createElement('div');
live.id='live';live.hidden=true;live.setAttribute('role','dialog');live.setAttribute('aria-label','Live routine');
live.innerHTML='<button class="live-x" type="button" data-act="live-close" aria-label="Close live view">✕</button><div class="live-body"><div class="live-emoji"></div><div class="live-task"></div><div class="live-clock" aria-live="off"></div><div class="live-next"></div><div class="live-tag" hidden>PREVIEW · 10× SPEED</div></div>';
document.body.append(live);
const L={emoji:live.querySelector('.live-emoji'),task:live.querySelector('.live-task'),clock:live.querySelector('.live-clock'),next:live.querySelector('.live-next')};
let shown=false, wake=null, liveKey='', preview=null;
const tag=live.querySelector('.live-tag');
function localTime(day,minutes){
 const d=new Date(day+'T00:00:00');d.setMinutes(minutes);return d.getTime();
}
function timeline(sc,w,d,previewStart){
 const items=plannedItems(sc,w,d);
 if(mode(sc,w))return M.fixedTimeline(items,w,localTime(d,0));
 const start=previewStart??state.runs[d]?.[w];
 return Number.isFinite(start)?M.flexTimeline(items,start):[];
}
function currentRun(now=Date.now()){
 const d=M.key(new Date(now)), sc=M.scheduleFor(state,d);
 if(!tracking(d))return null;
 const runs=['pm','am'].filter(w=>routineOn(d,w)).map(w=>{
  const tl=timeline(sc,w,d);if(!tl.length)return null;
  return {w,key:d+':'+w,tl,start:tl[0].start,end:tl.at(-1).end,done:sc.done?.[w],fixed:mode(sc,w)};
 }).filter(Boolean);
 const active=runs.filter(r=>now>=r.start&&now<r.end).sort((a,b)=>Number(a.fixed)-Number(b.fixed)||b.start-a.start)[0];
 if(active)return {...active,idx:active.tl.findLastIndex(x=>x.start<=now)};
 const next=runs.find(r=>r.fixed&&now>=localTime(d,r.w==='am'?300:1020)&&now<r.start);
 return next?{...next,key:next.key+':wait',waiting:next.w}:null;
}
const pad=n=>String(n).padStart(2,'0');
// Hours and minutes, rounded up to the next whole minute.
const countdown=ms=>{const m=Math.ceil(ms/60000);return pad(Math.floor(m/60))+':'+pad(m%60);};
const clockLabel=ms=>new Date(ms).toLocaleTimeString('en-US',{hour:'numeric',minute:'2-digit'});
// White until five minutes remain, then pale red deepening to bright red at 00:00.
const redFor=rem=>{const t=Math.min(1,Math.max(0,1-rem/300000));return 'hsl(0,'+Math.round(45+55*t)+'%,'+Math.round(84-34*t)+'%)';};
const setText=(el,v)=>{if(el.textContent!==v)el.textContent=v;};
function paintLive(run,now=Date.now()){
 if(run.waiting){
  const rem=Math.max(0,run.start-now), first=run.tl[0];
  live.style.background='#000';live.style.color=rem>300000?'#fff':redFor(rem);
  setText(L.emoji,'');setText(L.task,run.waiting.toUpperCase()+' routine starts at '+clockLabel(run.start));
  setText(L.clock,countdown(rem));setText(L.next,'Up next: '+(first.task||first.emoji||clockLabel(first.start)));return;
 }
 const i=run.idx, since=now-run.tl[i].start;
 let show=i, bg='#000', fg='';
 if(i>0&&since<1500){show=i-1;const on=Math.floor(since/250)%2===0;bg=on?'#ff1a1a':'#000';fg=on?'#000':'#ff1a1a';}
 else if(since<(i>0?6500:5000)){bg='#00d65f';fg='#000';}
 const it=run.tl[show], next=run.tl[show+1], rem=show<i?0:Math.max(0,(next?next.start:run.end)-now);
 if(!fg)fg=rem>300000?'#fff':redFor(rem);
 live.style.background=bg;live.style.color=fg;
 setText(L.emoji,it.emoji||'');setText(L.task,it.task);setText(L.clock,countdown(rem));
 setText(L.next,'Up next: '+(next?[clockLabel(next.start),next.task||next.emoji].filter(Boolean).join(' · '):(run.done||'routine complete')));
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
 const run=currentRun(), closed=run&&(state.liveClosed===run.key||state.liveClosed===run.key+':wait'), k=run?run.key+(closed?':closed':''):'';
 if(k!==liveKey){liveKey=k;if(view==='today')render();}
 if(!run||closed){if(shown)hideLive();return;}
 if(!shown)showLive();
 paintLive(run);
}
function startRun(w){
 const d=today();
 const sc=M.scheduleFor(state,d);
 if(chosen()!==d||!tracking(d)||!routineOn(d,w)||mode(sc,w)||!sc[w].length)return;
 change(s=>{s.runs[d]={...(s.runs[d]||{}),[w]:Date.now()};s.liveClosed='';const keys=Object.keys(s.runs).sort();while(keys.length>7)delete s.runs[keys.shift()];},{paint:false});
 tick();
}
// Preview plays a routine at 10x speed, starting just over 5 minutes before a task change.
function startPreview(sc,day,w=sc.am.length?'am':'pm'){
 const tl=timeline(sc,w,day,Date.now());
 if(!tl.length){flash(mode(sc,w)&&sc[w].length?'Add times live view can read, like 5am, to preview.':'Add routine items to preview the live view.');return;}
 const change=tl[1]?tl[1].start:tl[0].end;
 preview={tl,done:sc.done?.[w],end:tl.at(-1).end,real:Date.now(),base:Math.max(tl[0].start,change-320000)};
 tag.hidden=false;tick();
}
function stopPreview(){preview=null;tag.hidden=true;hideLive();liveKey='';tick();}
// ---------- Events ----------
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const {act,value}=b.dataset;
 if(act==='home')go('today');
 else if(act==='tab'){if(['today','progress','settings'].includes(value))go(value);}
 else if(act==='settings'){if(!['settings','sched'].includes(view))previous=view;go('settings');}
 else if(act==='back')go(previous);
 else if(act==='edit'){edit=edit===value?'':value;render();}
 else if(act==='remove-bonus'){edit=bonusManage;change(s=>{const b=s.bonuses.find(x=>x.id===value);if(!b)return;const used=Object.values(s.bonusChecks).some(m=>m[value]);if(used)b.removed=true;else s.bonuses=s.bonuses.filter(x=>x.id!==value);});flash('Bonus removed. Its past count stays in Progress.');}
 else if(act==='open-sched'){schedId=value;go('sched');}
 else if(act==='add-sched'){
  const id=M.id(), range=value==='range';
  if(change(s=>s.schedules.push({id,kind:range?'range':'weekday',name:range?'Date range':'Weekday override',days:range?127:0,from:range?editDay():'',through:'',fixed:true,am:[],pm:[]}),{paint:false})){schedId=id;go('sched');}
 }
 else if(act==='del-sched'){if(confirm('Delete this override and its items?')&&change(s=>s.schedules=s.schedules.filter(x=>x.id!==value||x.kind==='default'),{paint:false}))go('settings');}
 else if(act==='remove-item'){const [sid,w,iid]=value.split('|');edit='';change(s=>{const x=s.schedules.find(y=>y.id===sid);if(x&&['am','pm'].includes(w))x[w]=x[w].filter(i=>i.id!==iid);});}
 else if(act==='remove-photo')change(s=>s.photo=null);
 else if(act==='export')download();
 else if(act==='month-step'){
  const n=Number(value);if(![-1,1].includes(n))return;
  const m=offsetMonth(shownMonth(),n);if(m<M.START.slice(0,7)||m>M.END.slice(0,7))return;
  progressMonth=m;render();
  (screen.querySelector('[data-act="month-step"][data-value="'+n+'"]:not([disabled])')??screen.querySelector('[data-act="month-step"]:not([disabled])'))?.focus({preventScroll:true});
 }
 else if(act==='month-day'&&writable(value)){selected=value;go('today');}
 else if(act==='day-step')stepDay(Number(value));
 else if(act==='day-home'){selected='';edit='';render();}
 else if(act==='live-close'&&preview)stopPreview();
 else if(act==='preview-today'){const d=today();startPreview(M.scheduleFor(state,d),d);}
 else if(act==='preview-tomorrow'){const d=M.add(today(),1);startPreview(M.scheduleFor(state,d),d);}
 else if(act==='preview-sched'){const [id,w]=value.split('|'),x=state.schedules.find(y=>y.id===id);if(x)startPreview(x,today(),w);}
 else if(act==='live-close'){const run=currentRun();if(run)change(s=>s.liveClosed=run.key,{paint:false});hideLive();liveKey='';tick();}
 else if(act==='live-open'){change(s=>s.liveClosed='',{paint:false});tick();}
 else if(act==='live-start'&&['am','pm'].includes(value))startRun(value);
 else if(act==='routine-done'){
  const d=chosen();if(!writable(d)||!['am','pm'].includes(value)||!metricOn(d,value))return;
  change(s=>{const r={...(s.routineDone[d]||{}),[value]:!metricDone(d,value)};if(r.am||r.pm)s.routineDone[d]=r;else delete s.routineDone[d];});
  screen.querySelector('[data-act="routine-done"][data-value="'+value+'"]')?.focus({preventScroll:true});
 }
 else if(act==='reset-pm-first'&&pmEditable(today())){edit='';change(s=>delete s.pmFirst[today()]);tick();}
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();
 const data=new FormData(f), k=f.dataset.form, v=n=>String(data.get(n)??'').trim();
 if(k==='pm-first'){
  const d=today(),sc=M.scheduleFor(state,d),task=v('task').slice(0,180);
  if(chosen()!==d||!pmEditable(d)||!sc.pm.length)return;
  const time=v('time').slice(0,40),emoji=v('emoji').slice(0,16);
  if(!task&&!time&&!emoji){flash('Enter a time, task, or emoji.');return;}
  if(mode(sc,'pm')&&time&&!M.parseClock(time,null,'pm')){flash('Enter a clock time, such as 5:30pm.');return;}
  edit='';if(change(s=>s.pmFirst[d]={task,time,emoji})){tick();flash('Saved for today only.');}
 }
 else if(k==='r-item'){
  const sid=f.dataset.sched, w=f.dataset.which, iid=f.dataset.id, task=v('task');
  const x=state.schedules.find(y=>y.id===sid);if(!x||!['am','pm'].includes(w))return;
  const rec={emoji:v('emoji').slice(0,16),time:v('time').slice(0,40),task:task.slice(0,180)};
  if(!rec.task&&!rec.time&&!rec.emoji){flash('Enter a time, task, or emoji.');return;}
  edit='';
  if(change(s=>{const t=s.schedules.find(y=>y.id===sid);if(iid){const it=t[w].find(i=>i.id===iid);if(it)Object.assign(it,rec);}else t[w].push({id:M.id(),...rec});})){
   flash(mode(x,w)&&!M.parseClock(rec.time,null,w)?(rec.time?'Saved. Live View can’t read that time yet. Try 5am or 5–5:15am.':'Saved. Add a clock time to include this step in Live View.'):'Saved.');
   if(!iid)document.querySelector('form[data-form="r-item"][data-which="'+w+'"][data-id=""] input[name="emoji"]')?.focus({preventScroll:true});
  }
 }
 else if(k==='done-text'){
  const sid=f.dataset.sched, w=f.dataset.which;if(!['am','pm'].includes(w))return;
  if(change(s=>{const x=s.schedules.find(y=>y.id===sid);if(x){x.done??={am:'',pm:''};x.done[w]=v('done').slice(0,80);}}))flash('Saved.');
 }
 else if(k==='sched-meta'){
  const id=f.dataset.id;
  change(s=>{const x=s.schedules.find(y=>y.id===id);if(!x)return;x.fixed={am:v('amMode')!=='flex',pm:v('pmMode')!=='flex'};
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
 else if(k==='copy'){
  const to=f.dataset.id, src=state.schedules.find(x=>x.id===v('from'));
  if(!src||!confirm('Replace this routine’s AM and PM items with a copy of '+src.name+'?'))return;
  if(change(s=>{const x=s.schedules.find(y=>y.id===to);for(const w of ['am','pm'])x[w]=src[w].map(i=>({...i,id:M.id()}));x.done={am:src.done?.am??'',pm:src.done?.pm??''};}))flash('Copied.');
 }
});
document.addEventListener('input',e=>{
 const x=e.target;if(x.id!=='today-quote')return;
 const quote=x.value.slice(0,500);
 if(state.todayQuote!==quote)change(s=>s.todayQuote=quote,{paint:false});
});
document.addEventListener('change',e=>{const x=e.target;
 if(x.id==='import'){const file=x.files[0];x.value='';restore(file);}
 else if(x.id==='photo'){const file=x.files[0];x.value='';choosePhoto(file);}
 else if(x.dataset.check==='bonus'){
  const d=chosen(), k=x.value;
  if(!writable(d)||!liveBonuses().some(b=>b.id===k)){x.checked=!x.checked;return;}
  change(s=>{s.bonusChecks[d]??={};if(x.checked)s.bonusChecks[d][k]=true;else{delete s.bonusChecks[d][k];if(!Object.keys(s.bonusChecks[d]).length)delete s.bonusChecks[d];}});
 }
 else if(x.dataset.check==='office'){
  const d=chosen();if(!writable(d)||!metricOn(d,'office')){x.checked=!x.checked;return;}
  change(s=>{if(x.checked)s.officeDone[d]=true;else delete s.officeDone[d];});
  screen.querySelector('[data-check="office"]')?.focus({preventScroll:true});
 }
 else if(x.dataset.field==='date'){if(writable(x.value)){selected=x.value;edit='';render();}}
});
function timeTick(){const d=M.key();if(clockDate!==d){clockDate=d;render();}}
setInterval(()=>{timeTick();tick();},250);
document.addEventListener('visibilitychange',()=>{if(!document.hidden){timeTick();tick();holdWake();}});
if('serviceWorker' in navigator&&location.protocol!=='file:'){
 const hadController=!!navigator.serviceWorker.controller;let reloaded=false;
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(hadController&&!reloaded){reloaded=true;location.reload();}});
 navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'}).then(r=>r.update()).catch(()=>{});
}
render();tick();

// ---------- Step between days ----------
function stepDay(n){
 const next=M.add(chosen(),n);
 if(!M.inArc(next))return;
 selected=next;edit='';render();
 screen.classList.remove('slide-left','slide-right');void screen.offsetWidth;screen.classList.add(n>0?'slide-left':'slide-right');
}

// ---------- Drag to reorder ----------
function listFor(s,group){
 if(group==='scheds')return s.schedules;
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
