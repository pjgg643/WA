import * as M from './model.js';
let state, storageIssue='';
try {const raw=localStorage.getItem(M.KEY); state=raw?M.normalize(JSON.parse(raw)):M.defaults();}
catch {state=M.defaults(); storageIssue='Saved data couldn’t be read. It has not been overwritten. Use Settings to restore a backup.';}
let protect=!!storageIssue, view=state.cleared?'today':'mountain', edit='', previous='today', selected='', selectedWeek='';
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
function mount(){
 const total=state.mountain.length, done=state.mountain.filter(x=>x.done).length;
 return '<section class="hero mountain">'+art()+'<div class="hero-copy"><p class="eyebrow">PHASE 01 / DEC 06, 2026</p><h1>Move the<br>Mountain<span>.</span></h1><p class="hero-quote">“It’s not over until I win.”</p><p>Clear the decks. Close open loops.<br>Prepare for what’s next.</p></div></section>'+
 '<div class="section-head"><div><p class="eyebrow">THE RESET</p><h2>Preparation checklist</h2></div><span class="counter">'+done+' / '+total+'</span></div>'+
 Object.keys(M.MOUNTAIN).map(group=>'<section class="card list"><div class="card-head"><h3>'+H(group)+'</h3>'+button(edit==='mount:'+group?'Done':'Edit','edit','mount:'+group)+'</div>'+state.mountain.filter(x=>x.group===group).map(x=>edit==='mount:'+group?'<form class="inline edit-row" data-form="mount-row" data-id="'+x.id+'"><input name="label" maxlength="180" required value="'+H(x.label)+'" aria-label="Task name"><button class="quiet">Save</button>'+button('Remove','remove-mountain',x.id)+'</form>':check(x.label,'mountain',x.id,x.done)).join('')+(edit==='mount:'+group?'<form class="inline edit-row" data-form="mount-add" data-id="'+H(group)+'"><input name="label" maxlength="180" required placeholder="Add a task" aria-label="New preparation task"><button class="quiet">Add</button></form>':'')+'</section>').join('')+
 '<section class="card finish"><p>'+(state.cleared?'Cleared '+H(new Date(state.cleared).toLocaleString()):'You decide when you’re ready. No boxes required.')+'</p>'+button(state.cleared?'Return to Winter Arc':'🏔️ THE MOUNTAIN IS CLEARED',state.cleared?'home':'clear','','primary')+'<small>Winter Arc dates stay Dec 7, 2026–Mar 6, 2027.</small></section>';
}
function art(){return '<svg class="ridgeline" viewBox="0 0 830 345" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#282d44"/><stop offset="1" stop-color="#0d1019"/></linearGradient><linearGradient id="peak" x2="0" y2="1"><stop stop-color="#c5cce1"/><stop offset=".48" stop-color="#636d89"/><stop offset="1" stop-color="#11151f"/></linearGradient></defs><path fill="url(#sky)" d="M0 0h830v345H0z"/><circle cx="645" cy="86" r="42" fill="#ffdfaa" opacity=".84"/><path fill="#343a50" d="M0 284l97-71 80 29 115-104 105 94 112-105 65 40 82-81 174 135v124H0z"/><path fill="url(#peak)" d="M169 345l152-115 67 9L552 69l75 78 33 2 170 133v63z"/><path fill="#e3e7f7" opacity=".66" d="M552 69l75 78-48-22-21 11-19-20-37 6z"/><path fill="#282e44" opacity=".9" d="M552 69l-11 78 18 35-42 64 53 39-33 60H169l152-115 67 9z"/><path fill="#151a28" d="M0 300l86-40 124 31 113-24 91 48 72-18 145 48H0z"/><path fill="#090b14" d="M0 319l198-4 107 30H0z"/><path fill="#edf1fe" opacity=".40" d="M552 69l23 24 22 34-26-17-7 7-12-9-17 7-21 3 13-19z"/><path fill="none" stroke="#dde6fb" stroke-width="1.05" opacity=".28" d="m530 127-34 31-9 15-25 17M593 146l24 20 24 4 37 33m-45-8 41 27 17 6 31 27m-232-52-37 24-25 3-29 15"/><g class="flurry far" fill="#f1f6ff" opacity=".53"><circle cx="88" cy="86" r="0.95"/><circle cx="239" cy="53" r="0.76"/><circle cx="366" cy="44" r="1.25"/><circle cx="442" cy="105" r="0.77"/><circle cx="517" cy="135" r="1.5"/><circle cx="607" cy="69" r="1.22"/><circle cx="670" cy="126" r="0.8"/><circle cx="728" cy="89" r="0.96"/><circle cx="779" cy="58" r="1.05"/><circle cx="426" cy="60" r="0.75"/><circle cx="682" cy="187" r="1.03"/><circle cx="452" cy="208" r="0.68"/></g><g class="flurry near" fill="#f1f6ff" opacity=".77"><circle cx="174" cy="115" r="0.72"/><circle cx="311" cy="116" r="1.1"/><circle cx="400" cy="157" r="1.42"/><circle cx="487" cy="49" r="1.12"/><circle cx="566" cy="35" r="0.83"/><circle cx="636" cy="153" r="1.38"/><circle cx="701" cy="44" r="1.65"/><circle cx="752" cy="140" r="1.45"/><circle cx="804" cy="108" r="1.27"/><circle cx="594" cy="185" r="0.83"/><circle cx="748" cy="227" r="0.86"/><circle cx="789" cy="201" r="1.3"/></g></svg>'}
function render(){
  nav.hidden=!state.cleared; nav.innerHTML=state.cleared?[['today','Today','◉'],['reset','Weekly reset','↺'],['goals','Goals','◇'],['progress','Progress','↗'],['why','My why','✧']].map(([n,label,icon])=>'<button type="button" data-act="tab" data-value="'+n+'"'+(view===n?' aria-current="page"':'')+'><span aria-hidden="true">'+icon+'</span>'+label+'</button>').join(''):'';
  const banner=storageIssue?'<p class="warning" role="alert">'+H(storageIssue)+'</p>':'';
  screen.innerHTML=banner+(view==='mountain'?mount():view==='settings'?settings():arc?arc.render(view):'<h1>Winter Arc</h1><p>The mountain is cleared.</p>');
  arc?.tick();
}
function settings(){return '<p class="eyebrow">DEVICE / DATA</p><h1>Settings</h1><section class="card"><h2>Backups</h2><p>Your entries are stored in this browser on this device. Clearing site data, changing the site URL, or reinstalling can remove access to them. Keep a backup somewhere you control.</p><label class="check"><input id="private-export" type="checkbox"><span>Include private Breaking the Cycle data</span></label>'+button('Export JSON','export','','primary')+'<label class="file">Restore backup or load starter setup<input type="file" id="import" accept=".json,application/json"></label><small>Restoring a backup replaces current non-private entries. A backup that excludes private data leaves your current private tracker untouched. A starter setup adds missing preset items without restoring history.</small></section><section class="card"><h2>On your iPhone</h2><p>Open your published site in Safari, tap Share, then Add to Home Screen. Open the Home Screen icon before entering your private habit. If you entered data in Safari first and it isn’t visible from the icon, export it from Safari and restore it in the installed app.</p><p id="offline-note">Offline access is prepared after the first successful online load.</p></section>'+button('View preparation checklist','tab','mountain')+button('Back','back');}
function download(){const include=document.querySelector('#private-export')?.checked===true;const file=new Blob([JSON.stringify(M.backup(state,include),null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download='winter-arc-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),8000);flash('Backup ready. Choose where to save it.');}
async function restore(file){if(!file)return;
 try{if(file.size>2_000_000)throw Error('That file is too large for a Winter Arc backup.');const raw=JSON.parse(await file.text());
 if(raw?.format==='winter-arc-starter'){if(!arc)throw Error('Open Winter Arc before importing a starter setup.');arc.starter(raw);return;}
 const next=M.recover(raw,state);if(!confirm('Restore this backup? It will replace current non-private data.'+(Object.hasOwn(raw.data,'private')?' It also replaces your private tracker.':'')))return;
 if(save(next,{restore:true})){go(state.cleared?'today':'mountain');flash('Backup restored.');}
 }catch(e){flash(e instanceof SyntaxError?'Couldn’t read that JSON file.':e.message);}
}
function celebrate(title){const node=document.createElement('div');node.className='celebrate';node.setAttribute('role','status');node.innerHTML='<div><span aria-hidden="true">✦</span><strong>'+H(title)+'</strong></div>';document.body.append(node);setTimeout(()=>node.remove(),1700);}
document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;const {act,value}=b.dataset;
 if(act==='home')go(state.cleared?'today':'mountain');
 else if(act==='tab'){if(value==='mountain'||state.cleared)go(value);}
 else if(act==='settings'){if(view!=='settings')previous=view;go('settings');}
 else if(act==='back')go(previous);
 else if(act==='edit'){edit=edit===value?'':value;render();}
 else if(act==='remove-mountain'){change(s=>s.mountain=s.mountain.filter(x=>x.id!==value));}
 else if(act==='clear'){if(change(s=>s.cleared=new Date().toISOString(),{paint:false})){go('today');celebrate('The mountain is cleared');}}
 else if(act==='export')download();
 else arc?.click(act,value,b);
});
document.addEventListener('submit',e=>{const f=e.target;if(!f.dataset.form)return;e.preventDefault();const data=new FormData(f), label=String(data.get('label')??'').trim(), id=f.dataset.id;
 if(['mount-add','mount-row'].includes(f.dataset.form)){if(!label)return;change(s=>{if(f.dataset.form==='mount-add')s.mountain.push({id:M.id(),group:id,label,done:false});else s.mountain.find(x=>x.id===id).label=label;});}
 else arc?.submit(f,data);
});
document.addEventListener('change',e=>{const x=e.target;if(x.id==='import'){const file=x.files[0];x.value='';restore(file);}
 else if(x.dataset.check==='mountain'){const row=x.closest('.check');const ok=change(s=>s.mountain.find(r=>r.id===x.value).done=x.checked,{paint:false});if(!ok)x.checked=!x.checked;const c=screen.querySelector('.counter');if(c)c.textContent=state.mountain.filter(r=>r.done).length+' / '+state.mountain.length;row?.classList.toggle('checked',x.checked);}
 else arc?.input(x);
});
document.addEventListener('input',e=>arc?.draft(e.target));
function timeTick(){const d=M.key();if(clockDate!==d){clockDate=d;render();if(view==='today')arc?.revealMilestone();}arc?.tick();}
setInterval(timeTick,1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)timeTick();});
if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('./sw.js').catch(()=>{});
export function launch(factory){arc=factory({get:()=>state,button,check,art,change,save,go,render,flash,celebrate,getEdit:()=>edit,setEdit:v=>edit=v,getDate:()=>selected,setDate:v=>selected=v,getWeek:()=>selectedWeek,setWeek:v=>selectedWeek=v});render();if(view==='today')arc?.revealMilestone();}
render();
