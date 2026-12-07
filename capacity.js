import * as M from './model.js';

export const ladders={
 focus:{label:'Focused work',unit:'minutes',levels:[15,25,35,45,60,75,90,110,135],baseline:1,instruction:'Choose one task and stay on it without email, tabs or task-switching. Split longer doses into protected blocks within your existing workday.'},
 early:{label:'Engagement with non-urgent work',unit:'minutes',levels:[10,20,30,40,50,65,80,100,120],baseline:1,instruction:'Choose important work that is not yet urgent. Block time to make a concrete advance before the day fills with reactive work. Handle genuinely urgent responsibilities first, then protect the next available block.'},
 submit:{label:'Submission-driven work',unit:'polish',levels:[20,15,10,7,5,3,0],baseline:1,instruction:'Pick one real deliverable and define what ready means before you start. Complete all substantive, accuracy and professional review first. Then cap optional polish at this level and submit, hand off for review, or mark it ready if no one needs it yet. Never send prematurely or skip a necessary check.'},
 // Historical keys from the previous release are retained, not offered for new training.
 attention:{label:'Intentional attention (previous track)',unit:'minutes',levels:[15,25,35,45,60,75,90,120,150],baseline:1,instruction:'This track is retained for your saved history. You can change to one of the new tracks without losing it.'},
 follow:{label:'Following through (previous track)',unit:'commitments',levels:[1,2,3,4,5,6,8,10],baseline:1,instruction:'This track is retained for your saved history. You can change to one of the new tracks without losing it.'}
};
export const training=['focus','early','submit'];
export const scheduled=(d,s)=>M.inArc(d)&&M.weekday(d)<5&&(!s||M.seasonMode(s,d)==='work');
export const latestTrack=(s,d)=>s.capacity.steps.filter(x=>x.from<=d).at(-1)??null;
export const labelDose=(lane,level)=>{
 const track=ladders[lane], n=track.levels[level];
 if(track.unit==='polish')return n===0?'No optional polish':n+' min optional polish max';
 return n+' '+(n===1&&track.unit==='commitments'?'commitment':track.unit);
};
export function assess(s,d){
 const step=latestTrack(s,d);
 if(!step)return {code:'setup'};
 const lane=ladders[step.lane];
 const last=[], specialEnd=M.lastSpecialEnd(s,d);
 const firstBack=specialEnd?M.add(specialEnd,1):null;
 const begin=firstBack&&firstBack>step.from?firstBack:step.from;
 for(let p=M.add(d,-1);p>=begin&&last.length<5;p=M.add(p,-1)) if(scheduled(p,s))last.push(p);
 const wins=last.filter(p=>{const x=s.capacity.logs[p];return x?.lane===step.lane&&x?.level===step.level&&x?.status==='target';}).length;
 const readyCheck=s.capacity.check?.date>=M.add(d,-6)&&s.capacity.check?.date<=d&&s.capacity.check?.date>=step.from;
 const result={step,lane,wins,sessions:last.length,next:step.level+1<lane.levels.length?labelDose(step.lane,step.level+1):''};
 if(!M.inArc(d))return {...result,code:'closed'};
 if(M.seasonMode(s,d)!=='work')return {...result,code:'paused'};
 if(firstBack&&M.difference(d,firstBack)<7)return {...result,code:'returning'};
 if(!training.includes(step.lane))return {...result,code:'legacy'};
 if(readyCheck&&s.capacity.check?.load==='strained')return {...result,code:'ease'};
 if(last.length<5||M.difference(d,begin)<7)return {...result,code:'build'};
 if(wins<4)return {...result,code:'hold'};
 if(!result.next||M.difference(M.END,d)<3)return {...result,code:'maintain'};
 if(!readyCheck||s.capacity.check?.load!=='room')return {...result,code:'review'};
 return {...result,code:'increase'};
}
export function setStep(s,lane,level,from){
 s.capacity.steps=s.capacity.steps.filter(x=>x.from!==from);
 s.capacity.steps.push({lane,level,from});
 s.capacity.steps.sort((a,b)=>a.from.localeCompare(b.from));
}
