import * as M from './model.js';
import { quotes } from './quotes.js';
import { weeks, lesson } from './program.js';
import * as C from './capacity.js';
import * as S from './season.js';
import { launch } from './app.js';

launch(api=>{
const {get,button,check,art,change,go,render,flash,celebrate,getEdit,setEdit,getDate,setDate,getWeek,setWeek}=api;
const H=M.escape;
const why={
 doing:'Why am I doing this?',
 life:'What do I want my life to look like in 90 days?',
 repeating:'What am I tired of repeating?',
 prove:'What do I want to prove to myself?',
 sacrifice:'What am I unwilling to keep sacrificing?'
};
const milestones={7:'First milestone',30:'Foundation established',60:'Momentum',90:'Completion'};
const resume="Tomorrow is another opportunity. You haven't lost your progress. You don't need to make up for yesterday. You just need to show up again today.";
const title=(eyebrow,name,lead='')=>'<header class="page-head"><p class="eyebrow">'+H(eyebrow)+'</p><h1>'+H(name)+'</h1>'+(lead?'<p class="muted">'+H(lead)+'</p>':'')+'</header>';
const today=()=>M.key();
const latest=()=>today()>M.END?M.END:today();
const chosen=()=>M.inArc(getDate())&&getDate()<=latest()?getDate():M.setFrom(latest());
const week=()=>M.isDate(getWeek())&&M.weekStart(getWeek())===getWeek()?getWeek():M.weekStart(M.setFrom(today()));
const writable=d=>M.inArc(d)&&d<=today();
const field=(label,name,value='',opts='')=>'<label class="field"><span>'+H(label)+'</span><input name="'+name+'" value="'+H(value)+'" '+opts+'></label>';
const area=(label,name,value='',attrs='')=>'<label class="field"><span>'+H(label)+'</span><textarea name="'+name+'" maxlength="2000" '+attrs+'>'+H(value)+'</textarea></label>';
const bar=p=>'<progress max="100" value="'+p+'" aria-label="Completion '+p+' percent">'+p+'%</progress>';
const time=t=>t?new Intl.DateTimeFormat('en-US',{hour:'numeric',minute:'2-digit',timeZone:'UTC'}).format(new Date('2000-01-01T'+t+':00Z')):'';
const sel=(d,act='date')=>'<label class="date-field"><span>Review day</span><input type="date" data-field="'+act+'" min="'+M.START+'" max="'+M.setFrom(latest())+'" value="'+d+'"></label>';
const rowButton=(label,a,v,active=false)=>'<button class="chip'+(active?' selected':'')+'" type="button" data-act="'+a+'" data-value="'+H(v)+'" aria-pressed="'+active+'">'+H(label)+'</button>';
function qIndex(){return (Math.max(0,M.dayNumber(today())-1))%quotes.length;}
function quote(){const s=get(), n=qIndex();return '<section class="card quote"><p class="eyebrow">A THOUGHT FOR TODAY</p><blockquote>“'+H(quotes[n])+'”</blockquote>'+rowButton(s.favorites.includes(n)?'★ Saved':'☆ Save quote','favorite',n,s.favorites.includes(n))+'</section>';}
function routineForm(row,group){
  const mask=row?.days??(group==='work'||group==='shutdown'?31:127);
  return '<form class="configure" data-form="routine" data-id="'+H(row?.id??'')+'"><input type="hidden" name="group" value="'+group+'">'+field('Activity','label',row?.label??'','maxlength="180" required')+field('Time (optional)','time',row?.time??'','type="time"')+'<fieldset><legend>Days</legend><div class="day-toggle">'+M.DAYS.map((d,i)=>'<label><input type="checkbox" name="day" value="'+i+'" '+(mask&(1<<i)?'checked':'')+'><span>'+d+'</span></label>').join('')+'</div></fieldset><label class="mini"><input type="checkbox" name="timer" '+(row?.timer?'checked':'')+'> Show a 10-minute timer</label><label class="mini"><input type="checkbox" name="workOnly" '+(row&&M.isWorkRoutine(row)?'checked':'')+'> Hide on break and conference days</label><div class="inline actions"><button class="primary">'+(row?'Save activity':'Add activity')+'</button>'+(row?button('Remove','routine-remove',row.id):'')+'</div></form>';
}
function routines(d,configuration=false){
  const s=get(), date=configuration?M.setFrom(today()):d;
  return Object.entries(M.CATEGORIES).map(([g,label])=>{
    const rows=(configuration?s.routines.filter(r=>M.active(r,date)&&r.group===g):M.plan(s,d).filter(r=>r.group===g));
    const [n,total]=M.tally(s,d,g);
    if(!configuration&&M.seasonMode(s,d)!=='work'&&(g==='work'||g==='shutdown'))return '';
    const body=configuration?rows.map(r=>'<div class="config-item">'+(getEdit()===r.id?routineForm(r,g):'<div class="between"><span>'+H(r.label)+(r.time?' <small>'+H(time(r.time))+'</small>':'')+'</span>'+button('Edit','edit',r.id)+'</div>')+'</div>').join('')+routineForm(null,g):
      rows.map(r=>'<div class="task-line">'+check(r.label,'daily',r.id,!!s.checks[d]?.[r.id],time(r.time))+(r.timer&&writable(d)&&d===M.setFrom(today())&&today()<=M.END?'<div class="timer">'+button(s.timer?'Reset timer':'Start 10-minute timer','timer',r.id)+button('Stop','timer-stop')+'<output data-timer-value aria-label="Time remaining"></output></div>':'')+'</div>').join('');
    return '<section class="card list"><div class="card-head"><h3>'+H(label)+'</h3>'+(configuration?'':'<span class="counter">'+n+' / '+total+'</span>')+'</div>'+(rows.length?'':configuration?'':'<p class="muted">Nothing planned for this day.</p>')+body+'</section>';
  }).join('');
}
function rangeFields(r,p){
 const attrs='type="date" min="'+M.START+'" max="'+M.END+'"';
 return field('From',p+'From',r?.from??'',attrs)+field('Through (inclusive)',p+'Through',r?.through??'',attrs);
}
function seasonCard(d){
 const s=get(), mode=M.seasonMode(s,d), cur=d===today(), conf=getEdit()==='season';
 const holiday=s.season.holiday, conference=s.season.conference;
 const overview=(holiday?M.showDate(holiday.from)+'–'+M.showDate(holiday.through):'No break scheduled');
 const setup='<details class="program-detail" '+(conf?'open':'')+'><summary>Break &amp; conference dates</summary><form data-form="season"><fieldset><legend>Holiday break</legend>'+rangeFields(holiday,'holiday')+'</fieldset><fieldset><legend>Conference (optional)</legend>'+rangeFields(conference,'conference')+'</fieldset><p><small>Leave both dates empty to disable a mode. Editing dates changes which work items count, not saved checkmarks.</small></p><button class="primary">Save dates</button></form></details>';
 if(mode==='work'){
  const carry=S.personalStep(s,d);
  const last=M.lastSpecialEnd(s,d), coming=last&&M.difference(d,last)<=7;
  return '<section class="card season-compact"><div class="between"><strong>'+(coming?'Back to work':'Schedule modes')+'</strong><small>'+H(overview)+'</small></div>'+
  (coming?'<p>Keep the work level you left at for the first week back. Carry any personal progress forward.</p>'+(carry?'<p><small>Personal practice to keep: '+H(carry.name)+' · '+S.personalLevels[carry.level]+' minutes.</small></p>':''):'')+setup+'</section>';
 }
 const canLog=writable(d);
 if(mode==='conference')return '<section class="card program"><p class="eyebrow">CONFERENCE MODE</p><h2>One useful takeaway</h2><p>The office routine and work ramp are paused. Choose one idea to turn into a brief takeaway or a practice change. No extra catch-up work.</p>'+
 (canLog?'<form data-form="conference-note" data-id="'+d+'">'+area('What will I use?', 'text',s.season.takeaway[d]??'')+'<button class="quiet">Save takeaway</button></form>':'')+setup+'</section>';
 const q=S.assessPersonal(s,d), ps=q.step, log=s.season.personal.logs[d], atTarget=log?.track===ps?.track&&log?.level===ps?.level&&log?.status==='target', light=log?.track===ps?.track&&log?.level===ps?.level&&log?.status==='light';
 const guide={rest:'Sunday is recovery. Nothing to make up.',build:'Repeat at this level. Review after a week and five planned sessions.',hold:'Hold this level or take a lighter day. No catch-up.',review:'You have the repetitions. If it still leaves room for rest, confirm before increasing.',increase:'Ready to increase to '+q.next+' minutes.',maintain:'This is the top level. Keep it repeatable.'};
 const editing=getEdit()==='personal';
 const pSetup='<form data-form="season-personal">'+field('One personal practice (for example, reading)','name',ps?.name??'','maxlength="180" required')+'<label class="field"><span>Starting dose</span><select name="level"><option value="1">15 minutes</option><option value="2">25 minutes</option><option value="0">10 minutes</option></select></label><button class="primary">Set practice</button></form>';
 return '<section class="card program"><p class="eyebrow">BREAK MODE / '+H(overview)+'</p><h2>Stay in touch, not caught up.</h2><p>Keep your personal anchors. Email or a short step on non-urgent work is optional: one or two brief check-ins a week, around 20 minutes total each time. None count toward the work score.</p>'+
 (canLog?'<div class="inline wrap">'+rowButton('Optional email check','season-touch',d+'|email',!!s.season.touch[d]?.email)+rowButton('Optional non-urgent work','season-touch',d+'|nonurgent',!!s.season.touch[d]?.nonurgent)+'</div>':'')+
 '<div class="program-action"><strong>Personal ramp</strong><p>Pick one personal practice to push. Keep the rest of your anchors steady and leave room for rest and fun.</p>'+
 ((!ps||editing)&&cur?pSetup:ps?'<p class="dose">'+H(ps.name)+' · '+S.personalLevels[ps.level]+' min</p><p>'+q.hits+' / '+q.count+' full doses. '+H(guide[q.code]??'')+'</p>'+
 (cur?'<div class="inline wrap">'+button(editing?'Cancel':'Change practice','edit',editing?'':'personal')+
 (S.planned(s,d)?rowButton(atTarget?'✓ Full practice':'Log full dose','personal-log','target',!!atTarget)+rowButton(light?'✓ Light practice':'Log lighter practice','personal-log','light',!!light)+(atTarget||light?button('Undo','personal-log',''):''):'')+'</div>'+
 (S.planned(s,d)&&['review','increase','hold'].includes(q.code)?'<div class="inline wrap">'+rowButton('I have room','personal-check','room',!!q.fresh&&s.season.personal.check?.load==='room')+rowButton('I’m stretched','personal-check','strained',!!q.fresh&&s.season.personal.check?.load==='strained')+(q.code==='increase'?button('Move up to '+q.next+' min','personal-up','','primary'):'')+(ps.level>0?button('Step down','personal-down'):'')+'</div>':''):''):'<p>No personal practice recorded for this part of the break.</p>')+'</div>'+setup+'</section>';
}
function capacityCard(now){
 const s=get(), d=M.setFrom(now), current=C.latestTrack(s,d), live=M.inArc(now), open=getEdit()==='capacity';
 if(live&&M.seasonMode(s,d)!=='work')return '';
 const configure='<form data-form="capacity"><label class="field"><span>Train one skill</span><select name="lane">'+C.training.map(k=>'<option value="'+k+'" '+(k===(current?.lane??'focus')?'selected':'')+'>'+H(C.ladders[k].label)+'</option>').join('')+'</select></label><label class="field"><span>Starting demand</span><select name="baseline"><option value="standard">Push (recommended)</option><option value="higher">Higher (I already sustain the Push baseline)</option><option value="lighter">Lighter (I’m rebuilding capacity)</option></select></label><p><small>Push starts at 25 minutes of focus, 20 minutes advancing non-urgent work, or a 15-minute cap on optional polish after required review. Higher is more demanding; Lighter is for rebuilding.</small></p><button class="primary">Set my starting level</button></form>';
 const start='<p class="eyebrow">PROGRESSIVE OVERLOAD / WEEKDAY TRAINING</p><h2>Build capacity</h2>';
 if(!current||open)return '<section class="card program capacity">'+start+
 (current?button('Cancel','edit',''):'<p>Train one skill repeatedly. The program raises the demand only when you’ve shown you can handle the current level without giving up rest.</p>')+
 (now<=M.END?configure:'<p>The 90-day challenge has ended.</p>')+'</section>';
 const r=C.assess(s,d), dose=C.labelDose(current.lane,current.level), session=C.scheduled(now,s), log=s.capacity.logs[d], sameDose=log?.lane===current.lane&&log?.level===current.level, light=sameDose&&log.status==='light', atTarget=sameDose&&log.status==='target';
 const notes={
  returning:'Resume your last level. The first week back is for repeating it, not jumping ahead.',
  legacy:'Use Change track to start one of the three new tracks. Your earlier work stays in the level history.',
  build:'Put in five weekday sessions at this level. The first review comes after at least seven calendar days.',
  hold:'Repeat this level. Four full sessions out of your last five are needed for the next increase.',
  ease:'You reported that this feels strained. Hold the level or step down for recovery. Neither changes your history.',
  review:'You’ve built the evidence. If the current level still fits without cutting sleep or rest, confirm below.',
  increase:'Ready for the next level: '+r.next+'. You can take the increase on a weekday when you’re ready.',
  maintain:'Keep this level steady. There’s no need to push beyond the ladder or squeeze in one last increase.'
 };
 const fresh=s.capacity.check?.date>=M.add(d,-6)&&s.capacity.check?.date>=current.from&&s.capacity.check?.date<=d;
 const history=s.capacity.steps.filter(x=>x.from<=d).slice().reverse().map(x=>'<li><strong>'+H(C.ladders[x.lane].label)+' · '+H(C.labelDose(x.lane,x.level))+'</strong><small>From '+H(M.showDate(x.from))+'</small></li>').join('');
 return '<section class="card program capacity">'+start+'<div class="between"><div><p class="eyebrow">'+H(C.ladders[current.lane].label)+'</p><p class="dose">'+H(dose)+'</p></div>'+(!live&&now>M.END?'':button('Change track','edit','capacity'))+'</div>'+
 '<p>'+H(C.ladders[current.lane].instruction)+'</p>'+
 (live&&session?'<div class="inline wrap">'+rowButton(atTarget?'✓ Full dose logged':'Log full dose','cap-log','target',atTarget)+rowButton(light?'✓ Light dose logged':'Log lighter practice','cap-log','light',light)+(light||atTarget?button('Undo','cap-log',''):'')+'</div>':
 '<p class="program-note">'+(now>M.END?'Training is complete. Your levels are below.':now<M.START?'Training starts Dec 7.':'Today is a recovery day. No weekday dose to make up.')+'</p>')+
 (live?'<div class="program-action"><strong>'+r.wins+' / '+r.sessions+' full doses in recent sessions</strong><p>'+H(notes[r.code]??'')+'</p>'+
 '<small>Advance after at least seven days, four full sessions out of your last five planned weekdays, and a readiness check. Lighter sessions count as practice, not as full doses.</small></div>'+
 '<details class="program-detail" '+(['review','increase','ease'].includes(r.code)?'open':'')+'><summary>Readiness &amp; next level</summary><p>Can you sustain this without cutting sleep or rest?</p><div class="inline wrap">'+rowButton('I have room','cap-check','room',fresh&&s.capacity.check.load==='room')+rowButton('I’m stretched','cap-check','strained',fresh&&s.capacity.check.load==='strained')+'</div>'+
 '<div class="inline wrap actions">'+(r.code==='increase'&&session?button('Move up to '+r.next,'cap-increase','','primary'):'')+(session&&current.level>0?button('Step down one level','cap-ease'):'')+'</div></details>':'')+
 '<details class="program-detail"><summary>Your level history</summary><ol class="curriculum">'+history+'</ol></details></section>';
}
function programCard(now){
 const s=get(), d=M.setFrom(now), l=lesson(d), wk=M.weekStart(d), checkin=s.program.reviews[wk]??{}, live=M.inArc(now), light=s.program.light[d]===true, practice=s.program.practice[d]===true;
 const curriculum=weeks.map((w,i)=>'<li'+(i===l.index?' aria-current="step"':'')+'><strong>Week '+(i+1)+' · '+H(w.title)+'</strong><small>'+H(w.practice)+'</small></li>').join('');
 const phase31=l.n===31||l.n===61;
 const moment=l.n===90?'Day 90 is a finish, not another test.':phase31?'Phase change: review first. A new phase doesn’t require a bigger plan.':now<M.START?'Preview the first week. Your program starts Dec 7.':now>M.END?'The 90-day program has ended. You can revisit the practices below.':'';
 return '<section class="card program"><p class="eyebrow">THE PROGRAM / WEEK '+(l.index+1)+' OF 13</p><h2>'+H(l.title)+'</h2>'+
 (moment?'<p class="program-note">'+H(moment)+'</p>':'')+
 '<div class="program-action"><strong>Practice '+(light?'the minimum':'this week')+'</strong><p>'+H(light?l.minimum:l.practice)+'</p></div>'+
 (live?'<div class="program-action"><strong>'+H(l.cue[0])+'</strong><p>'+H(l.cue[1])+'</p><div class="inline wrap">'+
 rowButton(practice?'✓ Practice done':'Mark practice done','guide-practice','',practice)+
 rowButton(light?'Use regular plan':'Use lighter plan today','guide-light','',light)+'</div></div>':'')+
 (live?'<details class="program-detail" '+((M.weekday(d)===6||phase31||l.n===90||!!checkin.load)?'open':'')+'><summary>Weekly reflection</summary><p>'+H(l.review)+'</p>'+
 '<form data-form="guide-review"><fieldset class="bare"><legend>What did the week feel like?</legend><label class="mini"><input type="radio" name="load" value="room" '+(checkin.load==='room'?'checked':'')+' required> This week felt sustainable.</label><label class="mini"><input type="radio" name="load" value="full" '+(checkin.load==='full'?'checked':'')+'> This week stretched me.</label></fieldset>'+area('Note (optional)','note',checkin.note??'')+'<button class="quiet">Save check-in</button></form>'+
 '</details>':'')+
 '<details class="program-detail"><summary>See the 13-week program</summary><ol class="curriculum">'+curriculum+'</ol></details></section>';
}
function todayView(){
 const s=get(), d=chosen(), now=today(), num=M.arcDay(now), editing=getEdit()==='routines'||s.routines.some(r=>r.id===getEdit());
 const [done,total]=M.tally(s,d), pct=M.percent(done,total), elapsed=M.percent(num,90);
 const yesterday=M.add(now,-1), [yd,yt]=M.inArc(yesterday)?M.tally(s,yesterday):[0,0];
 const missed=M.inArc(now)&&M.seasonMode(s,now)==='work'&&M.seasonMode(s,yesterday)==='work'&&yt>0&&yd<yt&&!s.resumes[now];
 const stateNote=now<M.START?'The fixed start is Dec 7. You can set up your routines now.':now>M.END?'The arc is complete. You can still review or update your history.':'';
 return '<section class="hero arc">'+art()+'<div class="hero-copy"><p class="eyebrow">DEC 07, 2026 – MAR 06, 2027</p><h1>Winter Arc<span>.</span></h1><p>'+H(M.climb(num))+' · '+H(M.phase(num))+'</p><div class="hero-meter"><span>'+(!num?'Begins Dec 7':'Day '+num+' / 90')+'</span><span>'+elapsed+'%</span></div>'+bar(elapsed)+'</div></section>'+
 (stateNote?'<p class="card muted">'+H(stateNote)+'</p>':'')+seasonCard(!editing&&writable(d)?d:M.setFrom(now))+capacityCard(now)+(M.seasonMode(s,now)==='work'?programCard(now):'')+
 '<div class="inline wrap">'+button('Progress & rewards','tab','progress','chip')+button('Breaking the Cycle','private','','chip')+'</div>'+
 '<div class="section-head"><div><p class="eyebrow">DAILY PRACTICE</p><h2>'+(editing?'Configure routines':now===d?'Today’s routines':'Review routines')+'</h2></div>'+button(editing?'Done':'Edit routines','edit',editing?'':'routines')+'</div>'+
 (editing?'<p class="muted">Choose the activity, time and days. Changes start today and keep past checkmarks intact. The app never shifts the challenge dates.</p>':sel(d)+
 '<div class="card daily-score"><div class="between"><span>'+H(M.showDate(d,{weekday:'long',month:'short',day:'numeric'}))+'</span><strong>'+pct+'%</strong></div>'+bar(pct)+'<small>'+done+' of '+total+' commitments'+(writable(d)?'':' · scheduled')+'</small></div>')+
 '<div class="card workout between"><div><p class="eyebrow">WORKOUT / '+M.DAYS[M.weekday(d)]+'</p><strong>'+H(s.split[M.weekday(d)])+'</strong></div>'+button('Edit split','workout','','quiet')+'</div>'+
 (editing?routines(d,true):'<fieldset class="bare" '+(!writable(d)?'disabled':'')+'>'+routines(d)+'</fieldset>')+
 (!editing&&writable(d)?'<section class="card"><p class="eyebrow">EVENING REFLECTION</p><h2>Proof of consistency</h2><form data-form="proof" data-id="'+d+'">'+area("What's something you did today that demonstrates you're becoming more consistent?",'text',s.proof[d], 'data-auto="proof" data-day="'+d+'"')+'<button class="quiet">Save reflection</button></form></section>':'')+
 (missed?'<section class="card"><h2>Resume, don’t restart</h2><p>'+H(resume)+'</p>'+button("I'm getting back on track.",'resume','','primary')+'</section>':'')+quote();
}
function resetView(){
 const s=get(), w=week(), now=today(), can=w<=now, asOf=w===M.weekStart(M.setFrom(now))?M.setFrom(now):M.setFrom(M.add(w,6)), configuration=getEdit()==='reset';
 const rows=s.reset.filter(x=>M.active(x,asOf)), count=rows.filter(x=>s.resetChecks[w]?.[x.id]).length;
 return title('WEEKLY RESET','Make room.','Batch the work of getting ready. Leave room for rest and fun.')+
 '<div class="between week-controls">'+button('← Earlier','week-shift','-1')+'<strong>'+H(M.showDate(w))+' – '+H(M.showDate(M.add(w,6)))+'</strong>'+button('Later →','week-shift','1')+'</div>'+
 '<section class="card list"><div class="card-head"><h3>Weekly checklist</h3><div class="inline"><span class="counter">'+count+' / '+rows.length+'</span>'+button(configuration?'Done':'Edit','edit',configuration?'':'reset')+'</div></div>'+
 (configuration?s.reset.filter(x=>M.active(x,M.setFrom(now))).map(x=>'<form class="inline edit-row" data-form="reset-row" data-id="'+x.id+'"><input name="label" aria-label="Reset task" value="'+H(x.label)+'" required maxlength="180"><button class="quiet">Save</button>'+button('Remove','reset-remove',x.id)+'</form>').join('')+'<form class="inline edit-row" data-form="reset-row"><input name="label" aria-label="New reset task" placeholder="New task" required maxlength="180"><button class="quiet">Add</button></form>':
 '<fieldset class="bare" '+(can?'':'disabled')+'>'+rows.map(x=>check(x.label,'reset',x.id,!!s.resetChecks[w]?.[x.id])).join('')+'</fieldset>')+'</section>';
}
function goalsView(){
 const s=get();return title('INTENTIONAL WORK','Goals','Add what matters now. You don’t need to commit to everything on Day 1.')+
 ['Work','Personal'].map(k=>'<section class="card list"><h2>'+k+'</h2>'+s.goals.filter(g=>g.kind===k).map(g=>'<div class="goal-row">'+(getEdit()===g.id?'<form class="inline edit-row" data-form="goal" data-id="'+g.id+'"><input name="kind" type="hidden" value="'+k+'"><input name="label" aria-label="Goal label" required maxlength="180" value="'+H(g.label)+'"><button class="quiet">Save</button>'+button('Remove','goal-remove',g.id)+'</form>':'<div class="between">'+check(g.label,'goal',g.id,g.done)+button('Edit','edit',g.id)+'</div>')+'</div>').join('')+
 '<form class="inline edit-row" data-form="goal"><input type="hidden" name="kind" value="'+k+'"><input name="label" aria-label="New '+k.toLowerCase()+' goal" placeholder="Add a goal" maxlength="180" required><button class="quiet">Add</button></form></section>').join('')+
 '<section class="card"><h2>Daily habits</h2><p>Add a commitment as the challenge progresses. Choose the days it applies.</p>'+routineForm(null,'habits')+'</section>';
}
function progressView(){
 const s=get(), now=today(), d=latest(), n=M.arcDay(now);let ad=0,at=0;
 const weeks=Array.from({length:13},(_,i)=>M.add(M.START,i*7)).map((w,i)=>{
  const a=M.weekTally(s,w,d);ad+=a.done;at+=a.total;
  const r=s.reset.filter(x=>M.active(x,M.add(w,6)));const rc=r.filter(x=>s.resetChecks[w]?.[x.id]).length;
  return '<tr><th scope="row">'+(i+1)+' · '+H(M.showDate(w))+'</th><td>'+(a.total?a.pct+'%':'—')+'</td><td>'+(w<=d?rc+' / '+r.length:'—')+'</td></tr>';
 });
 const stats=Object.entries(M.CATEGORIES).map(([g,l])=>{let a=0,b=0;for(let i=0;i<n;i++){let [x,y]=M.tally(s,M.add(M.START,i),g);a+=x;b+=y;}return '<li><span>'+H(l)+'</span><strong>'+(b?M.percent(a,b)+'%':'—')+'</strong></li>';});
 const rw=week(), weekly=M.weekTally(s,rw,d), complete=weekly.total&&weekly.done/weekly.total*100>=s.weeklyTarget;
 const reward=s.weeklyRewards[rw]??s.weeklyReward;
 return title('THE CLIMB','Progress','Consistency is evidence, not a streak.')+
 '<section class="card climb"><div class="between"><h2>Mountain progression</h2><span class="counter">'+n+' / 90</span></div>'+bar(M.percent(n,90))+'<ol class="trail">'+[[1,'🏕️ Base Camp','Establish the foundation.'],[31,'⛰️ The Ascent','Build momentum and capacity.'],[61,'🏔️ Near the Summit','Demonstrate consistency.'],[90,'🏆 The Summit','Complete the challenge.']].map(([day,name,detail])=>'<li class="'+(n>=day?'open':'')+'"><span>'+H(name)+'</span><small>Day '+day+' · '+H(detail)+'</small></li>').join('')+'</ol></section>'+
 '<section class="card"><div class="between"><h2>Consistency</h2><span class="counter">'+(at?M.percent(ad,at)+'%':'—')+'</span></div><p>Checked items ÷ scheduled items through today. Weekly reset is tracked separately. Future days aren’t counted.</p><ul class="stat-list">'+stats.join('')+'</ul><table><thead><tr><th scope="col">Week</th><th scope="col">Daily</th><th scope="col">Reset</th></tr></thead><tbody>'+weeks.join('')+'</tbody></table></section>'+
 '<section class="card"><h2>Weekly reward</h2><div class="between week-controls">'+button('← Earlier','week-shift','-1')+'<strong>'+H(M.showDate(rw))+' – '+H(M.showDate(M.add(rw,6)))+'</strong>'+button('Later →','week-shift','1')+'</div><p>'+ (complete?'Target met in the days counted for this week. Take a moment to enjoy it.':'Pick a realistic target. You don’t need a perfect week.')+'</p>'+
 (complete&&reward?'<p class="reward-line">'+H(reward)+'</p>':'')+
 (complete?button(s.claimed['week-'+rw]?'Reward noted':'Mark reward enjoyed','claim','week-'+rw,'chip'):'')+
 '<form data-form="weekly">'+field('Weekly target (%)','target',s.weeklyTarget,'type="number" min="1" max="99" required')+field('Reward for this week','reward',reward,'maxlength="500"')+'<button class="quiet">Save weekly reward</button></form></section>'+
 '<section class="card"><h2>Milestone rewards</h2>'+Object.entries(milestones).map(([day,name])=>'<form data-form="milestone" data-id="'+day+'" class="milestone"><p class="eyebrow">DAY '+day+' / '+(n>=Number(day)?'UNLOCKED':'AHEAD')+'</p>'+field(name,'reward',s.rewards[day]??'','maxlength="500" placeholder="Choose a reward"')+'<div class="inline"><button class="quiet">Save reward</button>'+(n>=Number(day)?button(s.claimed['day-'+day]?'Reward noted':'Mark reward enjoyed','claim','day-'+day,'chip'):'')+'</div></form>').join('')+'</section>'+
 '<section class="card"><h2>Proof archive</h2>'+Object.entries(s.proof).filter(([,v])=>v.trim()).sort(([a],[b])=>b.localeCompare(a)).map(([day,txt])=>'<article class="proof"><time datetime="'+day+'">'+H(M.showDate(day))+'</time><p>'+H(txt)+'</p></article>').join('')+(!Object.values(s.proof).some(v=>v.trim())?'<p>Nothing recorded yet.</p>':'')+'</section>'+
 '<section class="card"><p class="eyebrow">ON THIS DEVICE</p><h2>Breaking the Cycle</h2><p>Private history lives behind this separate view, not on the dashboard.</p>'+button('Open private tracker','private','','chip')+'</section>';
}
function whyView(){
 const s=get();
 return title('THE REASON','My Why','Return to this when you need to remember what you’re doing this for.')+
 '<section class="card"><h2>Personal manifesto</h2><form data-form="why">'+Object.entries(why).map(([k,label])=>area(label,k,s.why[k],'data-auto="why"')).join('')+'<button class="quiet">Save manifesto</button></form></section>'+quote()+
 '<section class="card"><h2>Favorite quotes</h2>'+(s.favorites.length?s.favorites.map(i=>'<div class="between favorite"><p>“'+H(quotes[i])+'”</p>'+button('Remove','favorite',i)+'</div>').join(''):'<p>No favorites yet.</p>')+'</section>';
}
function privateView(){
 const s=get(), d=chosen(), now=latest(), p=M.privateStats(s,today()), able=writable(d);
 const calendar=Array.from({length:4},(_,i)=>new Date(Date.UTC(2026,11+i,1))).map(month=>{
 const first=month.toISOString().slice(0,10), next=new Date(Date.UTC(month.getUTCFullYear(),month.getUTCMonth()+1,1)).toISOString().slice(0,10);
 const rows=Array.from({length:M.difference(next,first)},(_,i)=>M.add(first,i));
 return '<section class="card calendar"><h3>'+H(M.showDate(first,{month:'long',year:'numeric'}))+'</h3><div class="calendar-grid">'+M.DAYS.map(a=>'<small aria-hidden="true">'+a.slice(0,2)+'</small>').join('')+Array.from({length:M.weekday(first)},()=>'<span></span>').join('')+rows.map(day=>{
 if(!M.inArc(day))return '<span></span>';
 const v=day<=now?s.private.logs[day]:'';
 const cls=v==='abstained'?'success':v==='lapse'?'lapse':'';
 const caption=M.showDate(day)+(v==='abstained'?', abstained':v==='lapse'?', lapse':day>now?', future':', not logged');
 return '<button class="cal-day '+cls+'" type="button" data-act="pick-private" data-value="'+day+'" aria-label="'+H(caption)+'" '+(day>now?'disabled':'')+(day===d?' aria-current="date"':'')+'>'+Number(day.slice(-2))+'</button>';
 }).join('')+'</div></section>';
 }).join('');
 return title('PRIVATE / ON THIS DEVICE','Breaking the Cycle',"Progress isn't erased by a setback. Resume, don't restart.")+
 '<section class="card"><form data-form="private-name">'+field('Name your habit','name',s.private.name,'maxlength="180" autocomplete="off" autocorrect="off" spellcheck="false"')+'<button class="quiet">Save private habit name</button></form><small>Nothing is sent anywhere. Anyone with access to this browser can open this view; it is not password-protected.</small></section>'+
 '<section class="card" id="private-log"><h2>Check in</h2>'+sel(d,'private-date')+'<div class="inline wrap">'+(able?rowButton('I abstained','record','abstained',s.private.logs[d]==='abstained')+rowButton('I had a lapse','record','lapse',s.private.logs[d]==='lapse')+button('Clear entry','record',''): '<p>Logging opens Dec 7.</p>')+'</div><small>'+(able&&!s.private.logs[d]?'Not logged yet. An unlogged day isn’t counted as a lapse.':'')+'</small></section>'+
 '<section class="card"><h2>Your progress</h2><ul class="stat-list"><li><span>Successful abstinence days</span><strong>'+p.wins+' / 90</strong></li><li><span>Days since last logged lapse</span><strong>'+(p.since??'None logged')+'</strong></li><li><span>Days logged</span><strong>'+p.logged+'</strong></li></ul>'+bar(M.percent(p.wins,90))+'</section><p class="muted">Calendar: <span class="legend success">Abstained</span> <span class="legend lapse">Lapse</span> · Blank = not logged</p>'+calendar;
}
function workoutView(){return title('MOVEMENT','Workout split','Edit any day of the week.')+'<section class="card"><form data-form="split">'+get().split.map((x,i)=>field(M.DAYS[i],'day'+i,x,'maxlength="80" required')).join('')+'<button class="primary">Save workout split</button></form></section>'+button('Back to Today','tab','today');}
function paint(view){return ({today:todayView,reset:resetView,goals:goalsView,progress:progressView,why:whyView,private:privateView,workout:workoutView}[view]??todayView)();}
function configRow(list,row,changes){
 const now=M.setFrom(today());
 if(!row){list.push({id:M.id(),...changes,from:now});return;}
 if(row.from>=now){Object.assign(row,changes);return;}
 // A revised activity retains its former plan and its checkmarks in earlier days.
 const old=row.id; row.until=now;
 list.push({id:M.id(),...changes,from:now,previous:old});
}
function removeRow(list,id){const i=list.findIndex(r=>r.id===id);if(i<0)return;const d=M.setFrom(today());if(list[i].from>=d)list.splice(i,1);else list[i].until=d;}
function editPlan(kind,list,row,vals,s){
 if(!row) return configRow(list,row,vals);
 const oldId=row.id;configRow(list,row,vals);
 if(row.until===M.setFrom(today())){
  const newId=list.at(-1).id;
  const map=kind==='daily'?s.checks[M.setFrom(today())]:s.resetChecks[M.weekStart(M.setFrom(today()))];
  if(map?.[oldId])map[newId]=true;
 }
}
function click(act,value,b){
 const s=get(), d=chosen();

 if(M.inArc(today())&&(act==='guide-practice'||act==='guide-light')){
  const day=today(), key=act==='guide-practice'?'practice':'light';
  change(z=>z.program[key][day]=!z.program[key][day]);
  if(act==='guide-light'&&get().program.light[day])flash('A lighter day is part of the program.');
 }
 if(act==='season-touch'){
   const [d,k]=value.split('|');
   if(writable(d)&&M.seasonMode(s,d)==='holiday'&&['email','nonurgent'].includes(k))change(z=>{z.season.touch[d]??={};z.season.touch[d][k]=!z.season.touch[d][k];});
 }
 if(act.startsWith('personal-')&&S.planned(s,today())){
   const day=today(), q=S.assessPersonal(s,day);
   if(act==='personal-check'&&['room','strained'].includes(value))change(z=>z.season.personal.check={load:value,date:day});
   if(act==='personal-log'&&q.step&&['target','light',''].includes(value))change(z=>{if(value)z.season.personal.logs[day]={level:q.step.level,track:q.step.track,status:value};else delete z.season.personal.logs[day];});
   if(act==='personal-up'&&q.code==='increase')change(z=>S.setPersonal(z,{...q.step,level:q.step.level+1,from:day}));
   if(act==='personal-down'&&q.step?.level>0)change(z=>S.setPersonal(z,{...q.step,level:q.step.level-1,from:day}));
 }
 if(act.startsWith('cap-')&&M.inArc(today())&&M.seasonMode(s,today())==='work'){
  const day=today(), rec=C.assess(s,day), current=rec.step;
  if(act==='cap-check'&&['room','strained'].includes(value))change(z=>z.capacity.check={load:value,date:day});
  if(act==='cap-increase'&&rec.code==='increase'&&C.scheduled(day,s)){
    if(change(z=>C.setStep(z,current.lane,current.level+1,day)))flash('Next level set. Build the same skill at the new dose.');
  }
  if(act==='cap-ease'&&current&&current.level>0&&C.scheduled(day,s)&&confirm('Use the previous level for now? Your completed sessions stay in your history.')){
    if(change(z=>C.setStep(z,current.lane,current.level-1,day)))flash('Lighter level set. Previous work still counts.');
  }
  if(act==='cap-log'&&current&&C.scheduled(day,s)&&['target','light',''].includes(value)){
    if(change(z=>{if(value)z.capacity.logs[day]={lane:current.lane,level:current.level,status:value};else delete z.capacity.logs[day];}))flash(value==='target'?'Full dose logged.':value==='light'?'Light practice logged. It still counts as showing up.':'Practice entry cleared.');
  }
 }
 if(act==='favorite')change(z=>{const i=Number(value);z.favorites=z.favorites.includes(i)?z.favorites.filter(j=>j!==i):[...z.favorites,i];});
 if(act==='private'||act==='workout')go(act);
 if(act==='pick-private'&&writable(value)){setDate(value);render();document.querySelector('#private-log')?.scrollIntoView({block:'nearest'});}
 if(act==='record'&&writable(d)){if(change(z=>{z.private.logs??={};if(value)z.private.logs[d]=value;else delete z.private.logs[d];}))flash(value==='lapse'?'Logged. You can resume today.':value==='abstained'?'Logged. That day counts.':'Entry cleared.');}
 if(act==='week-shift'){
   const newWeek=M.add(week(),Number(value)*7);
   if(newWeek>=M.START&&newWeek<=M.END){setWeek(newWeek);render();}
 }
 if(act==='routine-remove'&&change(z=>removeRow(z.routines,value))){setEdit('routines');render();flash('Activity removed from the current plan.');}
 if(act==='reset-remove')change(z=>{const i=z.reset.findIndex(r=>r.id===value), w=M.weekStart(M.setFrom(today()));if(i<0)return;if(z.reset[i].from>=w)z.reset.splice(i,1);else z.reset[i].until=w;});
 if(act==='goal-remove')change(z=>z.goals=z.goals.filter(x=>x.id!==value));
 if(act==='resume'&&M.inArc(today())&&change(z=>z.resumes[today()]=true))flash('Welcome back. Just the next step.');
 if(act==='timer'&&change(z=>z.timer=Date.now()+600000))flash('10-minute timer started.');
 if(act==='timer-stop')change(z=>z.timer=null);
 if(act==='claim'&&!s.claimed[value]&&change(z=>z.claimed[value]=true))celebrate('Take a moment to enjoy it.');
}
function submit(f,data){
 const k=f.dataset.form, id=f.dataset.id, s=get(), getVal=n=>String(data.get(n)??'').trim(), label=getVal('label');let done=false;
 if(k==='routine'){
   const group=getVal('group'), days=data.getAll('day').reduce((m,x)=>m|(1<<Number(x)),0);
   if(!days||!label){flash('Choose at least one day and name the activity.');return;}
   done=change(z=>editPlan('daily',z.routines,z.routines.find(x=>x.id===id),{label,group,days,time:getVal('time'),timer:data.has('timer')?10:0,workOnly:data.has('workOnly')},z));
   if(done&&id){setEdit('routines');render();}
 }
 if(k==='reset-row'&&label){
   const w=M.weekStart(M.setFrom(today()));
   done=change(z=>{const row=z.reset.find(x=>x.id===id);if(row){
     // Preserve completed prior weeks; the current week’s edition can be corrected.
     if(row.from>=w)row.label=label;
     else{row.until=w;const newId=M.id();z.reset.push({id:newId,label,from:w});if(z.resetChecks[w]?.[id])z.resetChecks[w][newId]=true;}
   }else z.reset.push({id:M.id(),label,from:w});});
 }
 if(k==='goal'&&label){
   done=change(z=>{const row=z.goals.find(x=>x.id===id);if(row)row.label=label;else z.goals.push({id:M.id(),label,kind:getVal('kind'),done:false,added:today()});});if(done){setEdit('');render();}
 }

 if(k==='season'){
   const range=n=>{const a=getVal(n+'From'),b=getVal(n+'Through');if(!a&&!b)return null;if(!M.isDate(a)||!M.isDate(b)||!M.inArc(a)||!M.inArc(b)||a>b)throw Error('Set a valid start and end within the 90-day arc.');return {from:a,through:b};};
   try{
     const holiday=range('holiday'),conference=range('conference');
     if(holiday&&conference&&holiday.from<=conference.through&&conference.from<=holiday.through)throw Error('Break and conference dates can’t overlap.');
     done=change(z=>{z.season.holiday=holiday;z.season.conference=conference;});if(done){setEdit('');render();}
   }catch(e){flash(e.message);return;}
 }
 if(k==='season-personal'&&M.seasonMode(s,today())==='holiday'){
   const name=getVal('name'), level=Number(getVal('level'));
   if(!name||![0,1,2].includes(level))return;
   const prior=S.personalStep(s,today());if(prior&&!confirm('Set a new personal baseline? Earlier practice stays saved.'))return;
   done=change(z=>{S.setPersonal(z,{name,level,track:M.id(),from:today()});z.season.personal.check=null;});
   if(done){setEdit('');render();}
 }
 if(k==='conference-note'&&writable(id)&&M.seasonMode(s,id)==='conference')done=change(z=>z.season.takeaway[id]=getVal('text'));
 if(k==='capacity'&&today()<=M.END){
  const lane=getVal('lane'), chosenLevel=getVal('baseline');
  if(!C.training.includes(lane))return;
  const l=C.ladders[lane], level=chosenLevel==='lighter'?Math.max(0,l.baseline-1):chosenLevel==='higher'?Math.min(l.levels.length-1,l.baseline+2):l.baseline;
  const existing=C.latestTrack(s,M.setFrom(today()));
  if(existing&&!confirm('Start a new training baseline? Your earlier levels and practice logs will be kept.'))return;
  done=change(z=>{C.setStep(z,lane,level,M.setFrom(today()));z.capacity.check=null;});
  if(done){setEdit('');render();}
 }
 if(k==='guide-review'&&M.inArc(today())&&['room','full'].includes(getVal('load'))){
  done=change(z=>z.program.reviews[M.weekStart(today())]={load:getVal('load'),note:getVal('note').slice(0,1000)});
 }
 if(k==='proof'&&writable(id))done=change(z=>z.proof[id]=getVal('text'));
 if(k==='why')done=change(z=>{for(const key of Object.keys(why))z.why[key]=getVal(key);});
 if(k==='weekly'){
   const target=Number(getVal('target'));if(!Number.isInteger(target)||target<1||target>99){flash('Choose a percentage from 1 to 99.');return;}
   done=change(z=>{z.weeklyTarget=target;z.weeklyRewards[week()]=getVal('reward');});
 }
 if(k==='milestone'&&Object.hasOwn(milestones,id))done=change(z=>z.rewards[id]=getVal('reward'));
 if(k==='private-name')done=change(z=>z.private.name=getVal('name'));
 if(k==='split'){done=change(z=>z.split=M.DAYS.map((_,i)=>getVal('day'+i)));if(done)go('today');}
 if(done)flash(k==='private-name'?'Saved on this device.':'Saved.');
}
function input(x){
 const act=x.dataset.check,k=x.value;
 if(x.dataset.field==='date'||x.dataset.field==='private-date'){if(writable(x.value)){setDate(x.value);render();}return;}
 if(act==='daily'||act==='reset'||act==='goal'){
  const d=chosen(), w=week(), was=get().weeklyTarget, prev=M.weekTally(get(),M.weekStart(M.setFrom(today())),latest());
  if(act==='daily'&&!writable(d))return;
  if(act==='reset'&&w>today())return;
  const hadTarget=prev.total&&prev.done/prev.total*100>=was;
  const ok=change(z=>{if(act==='goal'){const a=z.goals.find(a=>a.id===k);if(a)a.done=x.checked;return;}const map=act==='daily'?z.checks:z.resetChecks,key=act==='daily'?d:w;map[key]??={};if(x.checked)map[key][k]=true;else delete map[key][k];});
  if(ok&&act==='daily'&&!hadTarget&&M.inArc(today())){const now=M.weekTally(get(),M.weekStart(today()),latest());if(now.total&&now.done/now.total*100>=was)flash('Weekly target met so far. You’ve earned a moment to enjoy it.');}
  // Restore keyboard focus after painting the revised counters.
  if(document.activeElement===document.body){const el=[...document.querySelectorAll('input[data-check]')].find(e=>e.dataset.check===act&&e.value===k);el?.focus({preventScroll:true});}
 }
}
function draft(x){
 if(x.dataset.auto==='why'&&Object.hasOwn(why,x.name))change(z=>z.why[x.name]=x.value,{paint:false});
 if(x.dataset.auto==='proof'&&writable(x.dataset.day))change(z=>z.proof[x.dataset.day]=x.value,{paint:false});
}
function tick(){
 const outputs=[...document.querySelectorAll('[data-timer-value]')]; if(!outputs.length)return;
 for(const output of outputs){
 const t=get().timer;
 if(!t){output.value='';continue;}
 const n=Math.max(0,Math.ceil((t-Date.now())/1000));
 output.value=n?Math.floor(n/60)+':'+String(n%60).padStart(2,'0'):'Done';
 if(!n&&announcedTimer!==t){announcedTimer=t;flash('Ten minutes are up.');}
 }
}
let announcedTimer=null;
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
return {render:paint,click,submit,input,draft,tick,starter,revealMilestone};
});
