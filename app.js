import * as M from './model.js';
let state, storageIssue='';
try {const raw=localStorage.getItem(M.KEY); state=raw?M.normalize(JSON.parse(raw)):M.defaults();}
catch {state=M.defaults(); storageIssue='Saved data couldn’t be read. It has not been overwritten. Use Settings to restore a backup.';}
let protect=!!storageIssue, view=state.prepDone?'today':'prep', edit='', previous='today', selected='', selectedWeek='';
const screen=document.querySelector('#screen'), nav=document.querySelector('#nav'), toast=document.querySelector('#toast');
const H=M.escape, button=(text,act,value='',cls='quiet')=>'<button type="button" class="'+cls+'" data-act="'+act+'" data-value="'+H(value)+'">'+H(text)+'</button>';
let toastTimer, clockDate=M.key(), arc=null;
function flash(message){clearTimeout(toastTimer);toast.textContent=message;toast.classList.add('visible');toastTimer=setTimeout(()=>toast.classList.remove('visible'),4000);}
function save(next=state,{restore=false}={}){
  if(protect&&!restore){flash('Storage is protected. Restore a backup before changing data.');return false;}
  try{localStorage.setItem(M.KEY,JSON.stringify(next));state=next;protect=false;storageIssue='';return true;}
  catch{storageIssue='This device couldn’t save changes. Export a backup before closing the app.';flash(storageIssue);return false;}
}
function change(fn,{paint=true}={}){const next=structuredClone(state);fn(next);const ok=save(next);if(paint)render();return ok;}
function refresh(){screen.focus({preventScroll:true});window.scrollTo(0,0);}
function go(name){view=name;edit='';render();refresh();if(name==='today')arc?.revealMilestone();}
function check(text,action,value,done,time=''){return '<label class="check"><input type="checkbox" data-check="'+action+'" value="'+H(value)+'" '+(done?'checked':'')+'><span class="check-copy">'+(time?'<small>'+H(time)+'</small>':'')+H(text)+'</span></label>'}
// A reordering wrapper keeps item identity and checkmarks independent of position.
function sortable(group,id,content){
 return '<div class="sort-row" data-sort="'+H(group)+'" data-row="'+H(id)+'"><div class="sort-content">'+content+'</div><button class="grip" type="button" aria-label="Reorder item. Drag or use the arrow keys." title="Drag or use arrow keys" data-grip>⠿</button></div>';
}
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
function prep(){
 const total=state.prep.length,done=state.prep.filter(x=>x.done).length;
 return '<header class="page-head prep-head"><p class="eyebrow">DECEMBER 7, 2026</p><h1>Prep Day</h1><p>Make tonight’s list. Start fresh tomorrow.</p></header>'+
 '<section class="card list"><div class="card-head"><h2>Tonight’s to-dos</h2><span class="counter">'+done+' / '+total+'</span></div>'+
 '<form class="inline edit-row" data-form="prep-add"><input name="label" maxlength="180" required placeholder="Add a to-do" aria-label="New to-do"><button class="primary">Add</button></form>'+
 (total?'<p class="reorder-note">Drag ⠿ to reorder.</p>':'<p class="muted">Nothing on your list yet.</p>')+
 state.prep.map(x=>sortable('prep',x.id,edit===x.id?'<form class="inline edit-row" data-form="prep-row" data-id="'+x.id+'"><input name="label" maxlength="180" required value="'+H(x.label)+'" aria-label="To-do"><button class="quiet">Save</button>'+button('Remove','remove-prep',x.id)+'</form>':'<div class="between">'+check(x.label,'prep',x.id,x.done)+button('Edit','edit',x.id)+'</div>')).join('')+'</section>'+
 '<section class="card finish"><p>'+(state.prepDone?'Prep Day is complete.':'Mark Prep Day complete when you’re ready. You don’t have to check every box.')+'</p>'+button(state.prepDone?'Open Winter Arc':'Mark Prep Day complete',state.prepDone?'home':'clear','','primary')+'<small>Day 1: Dec 8, 2026 · Day 90: Mar 7, 2027</small></section>';
}
function render(){
  applyPhoto();
  nav.hidden=!state.prepDone; nav.innerHTML=state.prepDone?[['today','Today','◉'],['reset','Weekly reset','↺'],['goals','Goals','◇'],['progress','Progress','↗'],['why','My why','✧']].map(([n,label,icon])=>'<button type="button" data-act="tab" data-value="'+n+'"'+(view===n?' aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join(''):'';
  const banner=storageIssue?'<p class="warning" role="alert">'+H(storageIssue)+'</p>':'';
  screen.innerHTML=banner+(view==='prep'?prep():view==='settings'?settings():arc?arc.render(view):'<h1>Winter Arc</h1>');
  arc?.tick();
}
function settings(){return '<p class="eyebrow">DEVICE / DATA</p><h1>Settings</h1><section class="card"><h2>Background photo</h2><p>Choose a photo from this device. It never leaves the app unless you include it in a backup.</p><label class="file">Choose a photo<input type="file" id="photo" accept="image/*"></label>'+(state.photo?button('Remove background photo','remove-photo'):'')+'</section><section class="card"><h2>Backups</h2><p>Your entries are stored in this browser on this device. Clearing site data, changing the site URL, or reinstalling can remove access to them. Keep a backup somewhere you control.</p><label class="check"><input id="private-export" type="checkbox"><span>Include private Breaking the Cycle data</span></label>'+'<label class="check"><input id="photo-export" type="checkbox"><span>Include background photo</span></label>'+button('Export JSON','export','','primary')+'<label class="file">Restore backup or load starter setup<input type="file" id="import" accept=".json,application/json"></label><small>Restoring a backup replaces current non-private entries. A backup that excludes private data leaves your current private tracker untouched. A starter setup adds missing preset items without restoring history.</small></section><section class="card"><h2>On your iPhone</h2><p>Open your published site in Safari, tap Share, then Add to Home Screen. Open the Home Screen icon before entering your private habit. If you entered data in Safari first and it isn’t visible from the icon, export it from Safari and restore it in the installed app.</p><p id="offline-note">Offline access is prepared after the first successful online load.</p></section>'+button('View Prep Day','tab','prep')+button('Back','back');}
function download(){const include=document.querySelector('#private-export')?.checked===true;const file=new Blob([JSON.stringify(M.backup(state,include,document.querySelector('#photo-export')?.checked===true),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='winter-arc-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);flash('Backup ready. Choose where to save it.');}
async function restore(file){if(!file)return;
 try{if(file.size>8_000_000)throw Error('That file is too large for a Winter Arc backup.');const raw=JSON.parse(await file.text());
 if(raw?.format==='winter-arc-starter'){if(!arc)throw Error('Open Winter Arc before importing a starter setup.');arc.starter(raw);return;}
 const next=M.recover(raw,state);if(!confirm('Restore this backup? It will replace current non-private data.'+(Object.hasOwn(raw.data,'private')?' It also replaces your private tracker.':'')))return;
 if(save(next,{restore:true})){go(state.prepDone?'today':'prep');flash('Backup restored.');}
 }catch(e){flash(e instanceof SyntaxError?'Couldn’t read that JSON file.':e.message);}
}
function celebrate(title){const node=document.createElement('div');node.className='celebrate';node.setAttribute('role','status');node.innerHTML='<div><span aria-hidden="true">✦</span><strong>'+H(title)+'</strong></div>';document.body.append(node);setTimeout(()=>node.remove(),1700);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const {act,value}=b.dataset;
 if(act==='home')go(state.prepDone?'today':'prep');
 else if(act==='tab'){if(value==='prep'||state.prepDone)go(value);}
 else if(act==='settings'){if(view!=='settings')previous=view;go('settings');}
 else if(act==='back')go(previous);
 else if(act==='edit'){edit=edit===value?'':value;render();}
 else if(act==='remove-prep'){edit='';change(s=>s.prep=s.prep.filter(x=>x.id!==value));}
 else if(act==='remove-photo')change(s=>s.photo=null);
 else if(act==='clear'){if(change(s=>s.prepDone=new Date().toISOString(),{paint:false})){go('today');celebrate('Prep Day complete');}}
 else if(act==='export')download();
 else arc?.click(act,value,b);
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();const data=new FormData(f), label=String(data.get('label')??'').trim(), id=f.dataset.id;
 if(['prep-add','prep-row'].includes(f.dataset.form)){
  if(!label)return;const adding=f.dataset.form==='prep-add';edit='';
  change(s=>{if(adding)s.prep.push({id:M.id(),label,done:false});else s.prep.find(x=>x.id===id).label=label;});
  if(adding)document.querySelector('[data-form="prep-add"] input')?.focus({preventScroll:true});
 }
 else arc?.submit(f,data);
});
document.addEventListener('change',e=>{const x=e.target;if(x.id==='import'){const file=x.files[0];x.value='';restore(file);}
 else if(x.id==='photo'){const file=x.files[0];x.value='';choosePhoto(file);}
 else if(x.dataset.check==='prep'){
  const ok=change(s=>s.prep.find(r=>r.id===x.value).done=x.checked,{paint:false});
  if(!ok)x.checked=!x.checked;
  const c=screen.querySelector('.counter');if(c)c.textContent=state.prep.filter(r=>r.done).length+' / '+state.prep.length;
 }
 else arc?.input(x);
});
document.addEventListener('input',e=>arc?.draft(e.target));
function timeTick(){const d=M.key();if(clockDate!==d){clockDate=d;render();if(view==='today')arc?.revealMilestone();}arc?.tick();}
setInterval(timeTick,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)timeTick();});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
export function launch(factory){arc=factory({get:()=>state,button,check,sortable,change,save,go,render,flash,celebrate,getEdit:()=>edit,setEdit:v=>edit=v,getDate:()=>selected,setDate:v=>selected=v,getWeek:()=>selectedWeek,setWeek:v=>selectedWeek=v});render();if(view==='today')arc?.revealMilestone();}
render();

// Only handles suppress touch scrolling; the rest of each row scrolls normally.
function moveRow(group,from,to){
 if(from===to)return;
 const done=change(s=>{
  const rows=group==='prep'?s.prep:group==='reset'?s.reset:group.startsWith('goal:')?s.goals:s.routines;
  const a=rows.findIndex(x=>x.id===from),b=rows.findIndex(x=>x.id===to);
  if(a<0||b<0)return;
  rows.splice(b,0,rows.splice(a,1)[0]);
 });
 if(done)Array.from(screen.querySelectorAll('[data-grip]')).find(h=>h.closest('[data-row]').dataset.row===from)?.focus({preventScroll:true});
}
let drag=null;
const cleanDrag=()=>{
 if(!drag)return;
 drag.row.classList.remove('dragging');drag.target?.classList.remove('drop-before','drop-after');
 const old=drag;drag=null;cancelAnimationFrame(old.raf);return old;
};
function trackDrag(){
 if(!drag)return;
 drag.target?.classList.remove('drop-before','drop-after');
 const row=document.elementFromPoint(drag.x,drag.y)?.closest('[data-sort]');
 if(row&&row!==drag.row&&row.dataset.sort===drag.row.dataset.sort){
   drag.target=row;
   row.classList.add(row.compareDocumentPosition(drag.row)&Node.DOCUMENT_POSITION_FOLLOWING?'drop-before':'drop-after');
 }
}
document.addEventListener('pointerdown',e=>{
 const grip=e.target.closest('[data-grip]');if(!grip||!e.isPrimary||e.button!==0)return;
 cleanDrag();const row=grip.closest('[data-sort]');
 drag={row,id:e.pointerId,target:null,x:e.clientX,y:e.clientY,origin:e.clientY,raf:0};
 grip.setPointerCapture(e.pointerId);
 const edge=()=>{if(!drag)return;const dy=drag.y<95?-7:drag.y>innerHeight-105?7:0;if(dy&&drag.row.classList.contains('dragging')){window.scrollBy(0,dy);trackDrag();}drag.raf=requestAnimationFrame(edge);};
 drag.raf=requestAnimationFrame(edge);
});
document.addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return;
 drag.x=e.clientX;drag.y=e.clientY;
 if(Math.abs(drag.y-drag.origin)>4||drag.row.classList.contains('dragging')){drag.row.classList.add('dragging');trackDrag();}
});
document.addEventListener('pointerup',e=>{
 if(drag?.id!==e.pointerId)return;
 const {row,target}=cleanDrag();if(target)moveRow(row.dataset.sort,row.dataset.row,target.dataset.row);
});
document.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cleanDrag()});
document.addEventListener('keydown',e=>{
 const grip=e.target.closest('[data-grip]');
 if(!grip||!['ArrowUp','ArrowDown','Home','End'].includes(e.key))return;
 e.preventDefault();
 const row=grip.closest('[data-sort]'), group=row.dataset.sort;
 const rows=Array.from(screen.querySelectorAll('[data-sort]')).filter(r=>r.dataset.sort===group);
 const i=rows.indexOf(row), j=e.key==='Home'?0:e.key==='End'?rows.length-1:i+(e.key==='ArrowUp'?-1:1);
 if(rows[j])moveRow(group,row.dataset.row,rows[j].dataset.row);
});
