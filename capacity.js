import * as M from './model.js';

export const ladders={
 focus:{label:'Focused work',unit:'minutes',levels:[15,25,35,45,60,75,90,110,135],baseline:1,instruction:'Use distraction-free minutes on the work you already planned. Split longer doses across your existing work blocks. Don’t extend your workday.'},
 attention:{label:'Intentional attention',unit:'minutes',levels:[15,25,35,45,60,75,90,120,150],baseline:1,instruction:'Use one intentional block without opening your usual distraction apps. Keep planned breaks and don’t change the private tracker.'},
 follow:{label:'Following through',unit:'commitments',levels:[1,2,3,4,5,6,8,10],baseline:1,instruction:'Pick commitments already on today’s plan. Start and finish them as intended. Don’t make up extra chores to hit the number.'}
};
export const scheduled=d=>M.inArc(d)&&M.weekday(d)<5;
export const latestTrack=(s,d)=>s.capacity.steps.filter(x=>x.from<=d).at(-1)??null;
export const labelDose=(lane,level)=>{
 const track=ladders[lane], n=track.levels[level];
 return n+' '+(n===1&&track.unit==='commitments'?'commitment':track.unit);
};
export function assess(s,d){
 const step=latestTrack(s,d);
 if(!step)return {code:'setup'};
 const lane=ladders[step.lane];
 const last=[];
 for(let p=M.add(d,-1);p>=step.from&&last.length<5;p=M.add(p,-1)) if(scheduled(p))last.push(p);
 const wins=last.filter(p=>{const x=s.capacity.logs[p];return x?.lane===step.lane&&x?.level===step.level&&x?.status==='target';}).length;
 const readyCheck=s.capacity.check?.date>=M.add(d,-6)&&s.capacity.check?.date<=d&&s.capacity.check?.date>=step.from;
 const result={step,lane,wins,sessions:last.length,next:step.level+1<lane.levels.length?labelDose(step.lane,step.level+1):''};
 if(!M.inArc(d))return {...result,code:'closed'};
 if(readyCheck&&s.capacity.check?.load==='strained')return {...result,code:'ease'};
 if(last.length<5||M.difference(d,step.from)<7)return {...result,code:'build'};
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
