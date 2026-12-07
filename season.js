import * as M from './model.js';
export const personalLevels=[10,15,25,35,45,60,75];
export const planned=(s,d)=>M.inArc(d)&&M.seasonMode(s,d)==='holiday'&&M.weekday(d)!==6;
export const personalStep=(s,d)=>s.season.personal.steps.filter(x=>x.from<=d).at(-1)??null;
export function assessPersonal(s,d){
 const step=personalStep(s,d);if(!step)return {code:'setup'};
 const {logs,check}=s.season.personal, last=[];
 for(let p=M.add(d,-1);p>=step.from&&last.length<5;p=M.add(p,-1))if(planned(s,p))last.push(p);
 const hits=last.filter(k=>logs[k]?.track===step.track&&logs[k]?.level===step.level&&logs[k]?.status==='target').length;
 const fresh=check&&check.date>=step.from&&check.date>=M.add(d,-6)&&check.date<=d;
 const out={step,hits,count:last.length,fresh,next:personalLevels[step.level+1]};
 if(!planned(s,d))return {...out,code:'rest'};
 if(fresh&&check.load==='strained')return {...out,code:'hold'};
 if(last.length<5||M.difference(d,step.from)<7)return {...out,code:'build'};
 if(hits<4)return {...out,code:'hold'};
 if(!out.next)return {...out,code:'maintain'};
 return {...out,code:fresh&&check.load==='room'?'increase':'review'};
}
export function setPersonal(s,step){s.season.personal.steps=s.season.personal.steps.filter(x=>x.from!==step.from).concat(step).sort((a,b)=>a.from.localeCompare(b.from));}
