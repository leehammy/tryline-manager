/* Original rugby action profiles; architectural concepts informed by public CM97/98 research.
   No original game code, data or numerical matrix reproduced. */
(function(root){
'use strict';
const A=['pace','power','stamina','handling','passing','tackle','kicking','vision','discipline','leadership','agility','positioning','teamwork','composure','workrate','offball'];
const W={
 carryMiddle:{power:4,agility:1,handling:2,stamina:1,workrate:2},
 carryEdge:{pace:3,agility:3,handling:2,power:1,offball:1},
 dummyHalf:{pace:2,vision:2,agility:2,positioning:2,handling:2},
 returnKick:{pace:3,agility:2,power:2,handling:2,positioning:1},
 shortPass:{passing:5,handling:2,vision:1,teamwork:2},
 widePass:{passing:4,vision:3,handling:1,composure:2},
 receive:{handling:5,positioning:2,offball:2,composure:1},
 support:{offball:4,positioning:2,pace:2,teamwork:2},
 offload:{power:2,handling:3,passing:3,vision:2},
 frontTackle:{tackle:5,power:3,workrate:1,discipline:1},
 edgeTackle:{tackle:4,agility:2,positioning:2,pace:1,teamwork:1},
 coverTackle:{tackle:3,pace:3,positioning:2,composure:2},
 ruck:{power:2,tackle:3,workrate:3,discipline:2},
 lineSpeed:{pace:2,workrate:3,positioning:3,teamwork:2},
 territoryKick:{kicking:5,vision:2,composure:2,positioning:1},
 attackingKick:{kicking:4,vision:3,composure:2,passing:1},
 highBall:{handling:4,positioning:3,agility:1,composure:2},
 chase:{pace:4,offball:2,workrate:2,teamwork:2},
 conversion:{kicking:7,composure:2,discipline:1},
 dropGoal:{kicking:6,composure:3,positioning:1},
 discipline:{discipline:7,composure:2,teamwork:1},
 finishing:{handling:3,pace:2,power:2,agility:2,composure:1},
 pressure:{workrate:3,teamwork:3,positioning:2,leadership:2},
 decision:{vision:4,composure:3,positioning:2,teamwork:1}
};
const R=['FB','WG','CE','CE','WG','SO','SH','PR','HK','PR','SR','SR','LF'];
const LANES=[1,0,0,2,2,0,2,1,1,1,0,2,1];
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function ensure(p,rating){
 if(!p)return p;
 const derive=(x,y,z=0)=>clamp(Math.round((p[x]+p[y])/2+z),1,20);
 p.agility??=derive('pace','handling');p.positioning??=derive('vision','tackle');p.teamwork??=derive('passing','discipline');p.composure??=derive('vision','discipline');p.workrate??=derive('stamina','tackle');p.offball??=derive('vision','pace');
 p.ability??=clamp(Math.round(rating(p)*2),20,198);p.potentialAbility??=clamp(Math.round((p.potential??rating(p))*2),p.ability,200);
 p.consistency??=clamp(8+(p.id*7%12),1,20);p.bigOccasion??=clamp(7+(p.id*11%14),1,20);p.adaptability??=clamp(7+(p.id*13%14),1,20);
 p.professionalism??=clamp(8+(p.id*17%12),1,20);p.settled??=p.club<0?65:100;
 p.experience??=clamp((p.age-18)*4,0,80);p.reputation??=clamp(Math.round(p.ability*.82+p.experience*.32),10,200);p.durability??=clamp(9+(p.id*19%12),1,20);
 return p;
}
function build(s,m,helpers){
 const {getP,rating,fit,rng}=helpers;
 m.profileVersion=2;m.profiles={};m.context=[];m.lane??=1;m.origin??='restart';m.lastPasser??=null;
 for(let side=0;side<2;side++){
  const ids=m.lineups[side],all=ids.map(id=>ensure(getP(s,id),rating)).filter(Boolean),starters=all.slice(0,13);
  const preferred=s.captain,chosen=side===(m.h===s.team?0:1)&&starters.some(p=>p.id===preferred)?starters.find(p=>p.id===preferred):[...starters].sort((a,b)=>(b.leadership+.06*b.experience)-(a.leadership+.06*a.experience))[0];
  const leadership=(starters.reduce((n,p)=>n+p.leadership,0)+(chosen?.leadership??10)*4)/Math.max(1,starters.length+4);
  const cohesion=starters.reduce((n,p)=>n+p.settled/100*.65+p.teamwork/20*.35,0)/Math.max(1,starters.length);
  const pressure=s.week>=s.fixtures.length-4?.75:.30;
  m.context[side]={captain:chosen?.id??null,leadership,cohesion,pressure,meanAbility:starters.reduce((n,p)=>n+p.ability,0)/Math.max(1,starters.length)};
  for(const p of all){
   const base=p.ability/10,consistency=(20-p.consistency)/20;
   // One match-level variation, not a fresh arbitrary ability roll for each event.
   const mood=(p.morale/5)*(1-pressure)+p.bigOccasion*pressure;
   const variation=(rng(m)+rng(m)-1)*2.8*consistency;
   const settledPenalty=(1-p.settled/100)*(2.1-p.adaptability*.055);
   const primary=clamp(base-(20-mood)*.065+variation-settledPenalty,2,base);
   const collective=(leadership-10)*.035+(cohesion-.65)*.65+(p.experience/100)*.15;
   const effective=clamp(primary+collective,2,20);
   const mean=A.reduce((n,k)=>n+p[k],0)/A.length;
   const adjusted=Object.fromEntries(A.map(k=>[k,clamp(effective+(p[k]-mean)*.86,1,20)]));
   const values={};
   for(const [name,weights] of Object.entries(W)){let num=0,den=0;for(const [k,w] of Object.entries(weights)){num+=adjusted[k]*w;den+=w;}values[name]=num/den;}
   m.profiles[p.id]={primary,effective,values};
  }
 }
}
function value(s,m,i,p,name,helpers){
 if(!p)return 8;
 const spot=m.lineups[i].indexOf(p.id);
 const suitability=spot>=0&&spot<13?helpers.fit(p,R[spot]):1;
 const base=m.profiles[p.id]?.values[name]??p.ability/10;
 // Live fatigue and being deployed out of position act downstream of ability.
 return clamp(base*(.76+.24*(m.energy[p.id]??p.fitness)/100)*(.66+.34*suitability),1,20);
}
function choose(s,m,i,name,lane,helpers,excluded=[]){
 const {rng,getP}=helpers;
 const list=m.lineups[i].slice(0,13).map((id,j)=>({p:getP(s,id),j})).filter(q=>q.p&&!excluded.includes(q.p.id)&&!(m.unavailable?.[q.p.id]>m.clock));
 const half=['SO','SH','HK'],back=['FB','WG','CE'],forward=['PR','SR','LF','HK'];
 function usage(p,j){
  const r=R[j];const dist=Math.abs(LANES[j]-lane);let weight=dist===0?2.0:dist===1?1.0:.40;
  if(name==='carryMiddle'||name==='frontTackle'||name==='ruck')weight*=forward.includes(r)?3:0.8;
  if(name==='carryEdge'||name==='edgeTackle'||name==='support'||name==='finishing')weight*=back.includes(r)?2.7:half.includes(r)?1.1:.75;
  if(name==='returnKick'||name==='highBall'||name==='coverTackle')weight*=back.includes(r)?3:0.4;
  if(name==='shortPass'||name==='widePass'||name==='decision'||name==='attackingKick'||name==='territoryKick'||name==='dropGoal')weight*=half.includes(r)?4:r==='FB'?1.6:.12;
  if(name==='dummyHalf')weight*=r==='HK'?6:half.includes(r)?1.7:.35;
  if(name==='conversion')weight*=half.includes(r)||back.includes(r)?2:.25;
  return weight*Math.pow(value(s,m,i,p,name,helpers)/12,1.7);
 }
 let weights=list.map(q=>usage(q.p,q.j)),total=weights.reduce((n,x)=>n+x,0),draw=rng(m)*total;
 return list.find((q,j)=>(draw-=weights[j])<=0)?.p??list.at(-1)?.p;
}
function preferredKicker(s,m,i,helpers,profile='conversion'){
 const ids=m.lineups[i].slice(0,13),preferred=i===(m.h===s.team?0:1)?s.kicker:null;
 if(preferred&&ids.includes(preferred)&&!(m.unavailable?.[preferred]>m.clock))return helpers.getP(s,preferred);
 return ids.map(helpers.getP.bind(null,s)).filter(p=>p&&!(m.unavailable?.[p.id]>m.clock)).sort((a,b)=>value(s,m,i,b,profile,helpers)-value(s,m,i,a,profile,helpers))[0];
}
const api={attributes:A,weights:W,lanes:LANES,ensure,build,value,choose,preferredKicker};
if(typeof module!=='undefined')module.exports=api;root.TrylineProfiles=api;
})(typeof globalThis!=='undefined'?globalThis:this);

