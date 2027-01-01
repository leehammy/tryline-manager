/* Original illustrative game economy. Historical ground facts are separate from simulation inputs. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
let grounds=root.TrylineStadiumPack;
if(typeof module!=='undefined'&&!grounds){try{grounds=require('./data/stadium-pack.js')}catch{}}
const categories=['gate','commercial','merchandise','wages','operations','travel','transferIn','transferOut','settlements','facilities','bonuses'];
function ensure(s,roster){
 for(const t of s.teams){
  const fact=grounds?.stadiums?.[t.sourceId]??null;
  if(!t.ground||(!t.ground.factual&&fact&&!t.ground.project&&!t.ground.expanded)){
   const fallback=Math.round(clamp(5500+(t.level-55)*310,4500,21000)/250)*250;
   t.ground={name:fact?.name??t.name+' Ground',capacity:fact?.capacity??fallback,reportedCapacity:fact?.capacity??null,factual:!!fact?.name,capacityEstimated:fact?.capacity==null,source:fact?.source??null,capacityNote:fact?.capacityNote??null,historicalAverageAttendance2026:fact?.historicalAverageAttendance2026??null,ticketPrice:21,expanded:0,project:null,homeGames:0,totalAttendance:0,lastAttendance:0};
  }
  t.finance??={season:s.season,opening:t.cash,history:[],lastWeek:null,totals:{}};
  for(const k of categories)t.finance.totals[k]??=0;
 }
}
function book(t,category,amount){if(!Number.isFinite(amount))throw Error('Invalid transaction');const sum=Math.round(amount);t.cash+=sum;if(t.finance)t.finance.totals[category]=(t.finance.totals[category]??0)+sum;return sum;}
function fixtureEconomics(s,f,m,rng,roster){
 ensure(s,roster);if(f.finances)return f.finances;
 const home=s.teams[f.h],away=s.teams[f.a],neutral=!!f.neutral;
 const capacity=neutral?f.stage==='grandfinal'?65000:45000:home.ground.capacity;
 const draw=(home.level-64)*.012+(away.level-64)*.006;
 const recent=(home.w-home.l)/Math.max(4,home.w+home.d+home.l)*.12;
 const ticketPenalty=neutral?0:(home.ground.ticketPrice-21)*.012;
 const derby=(home.name.includes('Hull')&&away.name.includes('Hull')||[home.name,away.name].every(n=>/Wigan|St Helens/.test(n)))?.11:0;
 const base=neutral?.62:home.ground.historicalAverageAttendance2026!=null?clamp(home.ground.historicalAverageAttendance2026/capacity,.18,.98):.53;
 const occupancy=clamp(base+draw*.45+recent+derby-ticketPenalty+(f.stage==='grandfinal'?.20:0)+(rng(s)-.5)*.18,.15,.995);
 const attendance=Math.min(capacity,Math.round(capacity*occupancy/25)*25),price=neutral?24:home.ground.ticketPrice;
 const total=attendance*price,homeGate=neutral?Math.round(total*(f.stage==='grandfinal'?.40:.17)):total,awayGate=neutral?homeGate:0;
 f.finances={attendance,capacity,ticketPrice:price,gate:total,homeGate,awayGate,neutral,venue:f.venue||(neutral?f.stage==='grandfinal'?'Grand Final (neutral)':'Magic Weekend (neutral)':home.ground.name)};
 if(!neutral){home.ground.homeGames++;home.ground.totalAttendance+=attendance;home.ground.lastAttendance=attendance;}
 return f.finances;
}
function settleRound(s,round,roster){
 ensure(s,roster);
 for(const t of s.teams){
  if(t.cupOnly)continue;
  if(t.finance.lastWeek?.season===s.season&&t.finance.lastWeek?.round===s.week+1)continue;
  let f=round.find(x=>x.h===t.id||x.a===t.id),before=t.cash;
  const weeks={season:s.season,round:s.week+1,gate:0,commercial:0,merchandise:0,wages:0,operations:0,travel:0,bonuses:0};
  const atHome=f?.h===t.id&&!f.neutral,away=f?.a===t.id||f?.neutral;
  const attendance=f?.finances?.attendance??0;
  weeks.gate=f?(f.h===t.id?f.finances?.homeGate:f.finances?.awayGate)??0:0;
  weeks.commercial=Math.round(26000+t.level*240); // fictional sponsor/media share
  weeks.merchandise=Math.round(3500+t.level*35+(atHome?attendance*.65:0));
  weeks.wages=-roster(s,t.id).reduce((n,p)=>n+p.wage,0)-s.players.filter(p=>p.loan?.parent===t.id).reduce((n,p)=>n+Math.max(0,p.loan.originalWage-p.wage),0);
  weeks.operations=-Math.round(11000+t.ground.capacity*.32+(atHome?6500+attendance*1.1:0));
  weeks.travel=away?-Math.round(3500+(f.neutral?2500:0)+(/Catalans|Toulouse/.test(s.teams[f.h].name+' '+s.teams[f.a].name)?4500:0)):0;
  if(f?.result&&((f.h===t.id&&f.result[0]>f.result[1])||(f.a===t.id&&f.result[1]>f.result[0])))weeks.bonuses=-Math.round(2000+t.level*12+roster(s,t.id).filter(p=>(f.playedIds?.[f.h===t.id?0:1]??[]).includes(p.id)).reduce((n,p)=>n+(p.winBonus??0),0));
  for(const k of ['gate','commercial','merchandise','wages','operations','travel','bonuses'])book(t,k,weeks[k]);
  weeks.net=t.cash-before;weeks.balance=t.cash;t.finance.lastWeek=weeks;t.finance.history.unshift(weeks);t.finance.history=t.finance.history.slice(0,40);
  if(t.ground.project&&--t.ground.project.remaining<=0){t.ground.capacity+=t.ground.project.seats;t.ground.expanded+=t.ground.project.seats;t.ground.project=null;if(t.id===s.team)s.news.unshift({week:s.week,text:'Ground improvement complete. New simulated capacity: '+t.ground.capacity.toLocaleString('en-GB')+'.'});}
 }
}
function requestExpansion(s,seats,roster){
 ensure(s,roster);const t=s.teams[s.team],g=t.ground;if(g.project)return 'Ground project already underway.';
 seats=clamp(Math.round(Number(seats)||500),250,3000);const cost=seats*380+65000,occupancy=g.homeGames?g.totalAttendance/(g.homeGames*g.capacity):0;
 if(s.board.confidence<60)return 'Board refuses: confidence is too low.';
 if(g.homeGames<2||occupancy<.78)return 'Board wants sustained demand before expanding.';
 if(t.cash<cost+150000)return 'Board refuses: insufficient reserves.';
 book(t,'facilities',-cost);g.project={seats,cost,remaining:6};s.news.unshift({week:s.week,text:'Board approves '+seats+' additional seats in the simulated ground. Completion in six rounds.'});return true;
}
function resetSeason(s,roster){ensure(s,roster);for(const t of s.teams){t.finance.previous={season:t.finance.season,opening:t.finance.opening,totals:{...t.finance.totals},closing:t.cash};t.finance.season=s.season;t.finance.opening=t.cash;t.finance.totals=Object.fromEntries(categories.map(k=>[k,0]));t.finance.lastWeek=null;t.finance.history=[];t.ground.homeGames=0;t.ground.totalAttendance=0;t.ground.lastAttendance=0;}}
const api={ensure,book,fixtureEconomics,settleRound,requestExpansion,resetSeason,categories};
if(typeof module!=='undefined')module.exports=api;root.TrylineFinance=api;
})(typeof globalThis!=='undefined'?globalThis:this);

