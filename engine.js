/* Tryline Manager: original offline event simulation. */
(function(root){
'use strict';
const P=typeof module!=='undefined'?require('./match-profiles.js'):root.TrylineProfiles;
const F=typeof module!=='undefined'?require('./club-finance.js'):root.TrylineFinance;
const M=typeof module!=='undefined'?require('./career-management.js'):root.TrylineManagement;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const roles=['FB','WG','CE','CE','WG','SO','SH','PR','HK','PR','SR','SR','LF'];
const bench=['PR','SR','HK','CE'];
const attrs=P.attributes;
const clubDefs=[['Leeds Owls','#f6c341','#203e77',77],['Wigan Iron','#e23747','#f3f2ed',83],['St Helens Pilgrims','#d21739','#f6eee5',80],['Hull Mariners','#222b32','#f1f0e8',69],['Hull East','#e24856','#eee',78],['Warrington Wolveswood','#f2c536','#263e80',79],['Huddersfield Stags','#7b1e40','#efc34e',68],['Castleford Forge','#f79632','#24292b',67],['Wakefield Vale','#3759ae','#f4f4f1',70],['Salford Reds','#d6373c','#181e25',66],['Leigh Lynx','#aa1938','#f5eadf',75],['Perpignan Fire','#eebf36','#b52732',76]];
const first=['Jack','Harry','Oliver','Josh','Liam','Ben','Luke','Tom','Sam','George','Adam','Joe','Alex','James','Max','Ethan','Finn','Noah','Ryan','Charlie','Will','Nathan','Owen','Kieran','Lewis','Archie','Matthew','Jamie','Callum','Jacob','Daniel','Isaac','Toby','Kai','Joel','Tyler','Aaron','Connor','Mason','Rory','Logan','Dylan','Scott','Dale','Reece'];
const last=['Walker','Hughes','Bennett','Wilson','Carter','Fletcher','Thompson','Ward','Harrison','Reed','Clarke','Foster','Graham','Brown','Taylor','Parker','Ellis','Hunt','Dixon','Cook','Atkinson','Miller','Robinson','Wright','Scott','Davies','Roberts','Green','Allen','Sykes','Barker','West','Hayes','Bishop','Lowe','Marsh','Wood','Fox','Wells','Cooper','Mills','Ford','King','Bell','Brook','Mason','Rowe','Farrell'];
const roleWeights={FB:{pace:3,handling:3,vision:2,kicking:1,tackle:1},WG:{pace:4,handling:3,power:1,tackle:1,stamina:1},CE:{pace:2,power:2,handling:2,tackle:3,passing:1},SO:{passing:4,vision:3,kicking:2,handling:1},SH:{passing:3,kicking:4,vision:2,handling:1},PR:{power:4,tackle:3,stamina:2,handling:1},HK:{passing:3,tackle:3,stamina:2,vision:2},SR:{power:3,tackle:3,stamina:3,handling:1},LF:{tackle:3,power:2,passing:2,stamina:3}};
const rng=(state)=>{state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;return state.seed/4294967296};
const int=(s,a,b)=>Math.floor(rng(s)*(b-a+1))+a;
const pick=(s,a)=>a[int(s,0,a.length-1)];
function rating(p,role=p.role){const w=roleWeights[role]||roleWeights[p.role];let n=0,d=0;for(const [k,v] of Object.entries(w)){n+=p[k]*v;d+=v}return Math.round(n/d*5);}
function fit(p,role){if(p.role===role)return 1;if(p.fact?.positions?.includes(role))return .95;if(['WG','CE','FB'].includes(p.role)&&['WG','CE','FB'].includes(role))return .86;if(['PR','SR','LF'].includes(p.role)&&['PR','SR','LF'].includes(role))return .88;if(['SO','SH','HK'].includes(p.role)&&['SO','SH','HK'].includes(role))return .83;return .65;}
function roleScore(p,r){return (.68*rating(p,r)+.32*((p.ability??rating(p)*2)/2))*fit(p,r)*(.55+.45*p.fitness/100)*(.86+.14*p.morale/100);}
function player(s,id,club,role,level,young=false){const age=young?int(s,18,20):int(s,19,34),a={id,club,name:pick(s,first)+' '+pick(s,last),role,age,fitness:100,morale:int(s,62,88),injury:0,contract:int(s,1,3),appearances:0,tries:0,goals:0,metres:0,tackles:0,form:[]};const w=roleWeights[role];for(const k of attrs){a[k]=clamp(Math.round(level/5+int(s,-4,3)+(w[k]||0)*.72-1),3,20);}a.potential=clamp(rating(a)+int(s,1,age<24?20:7),rating(a),99);P.ensure(a,rating);a.wage=Math.round((700+rating(a)**2*.28)/50)*50;a.value=Math.round(Math.max(5000,(rating(a)**2*11)*(age<24?1.25:age>30?.65:1))/1000)*1000;return a;}
function fixtures(teams){const a=teams.map(t=>t.id),out=[];if(a.length%2)a.push(-1);for(let leg=0;leg<2;leg++){const b=a.slice();for(let r=0;r<b.length-1;r++){const list=[];for(let i=0;i<b.length/2;i++){let h=b[i],v=b[b.length-1-i];if((r+i+leg)%2)[h,v]=[v,h];if(h!==-1&&v!==-1)list.push({h,a:v,result:null});}out.push(list);b.splice(1,0,b.pop());}}return out;}
function league2027Schedule(teams){
 const all=fixtures(teams);
 // Generate a balanced equivalent slate (not the commercially published exact calendar).
 // Remove two distinct match rounds and one match between their bye teams.
 const a=0,b=16,seenA=new Set(all[a].flatMap(f=>[f.h,f.a])),seenB=new Set(all[b].flatMap(f=>[f.h,f.a]));
 const byeA=teams.find(t=>!seenA.has(t.id)).id,byeB=teams.find(t=>!seenB.has(t.id)).id;
 let rounds=all.filter((_,i)=>i!==a&&i!==b),removed=false;
 for(const r of rounds){const idx=r.findIndex(f=>(f.h===byeA&&f.a===byeB)||(f.h===byeB&&f.a===byeA));if(!removed&&idx>=0){r.splice(idx,1);removed=true;}}
 if(!removed)throw Error('Fixture slate construction failed');
 // Preserve alternating venues for pairs playing twice; orient remaining cycles so every club has 13 home and 13 away.
 const groups=new Map();for(const f of rounds.flat()){const k=[f.h,f.a].sort((x,y)=>x-y).join(':');if(!groups.has(k))groups.set(k,[]);groups.get(k).push(f);}
 const singles=[...groups.values()].filter(g=>g.length===1).map(g=>g[0]),remaining=new Set(singles);
 while(remaining.size){let edge=remaining.values().next().value,from=edge.h,start=from;do{const f=[...remaining].find(q=>q.h===from||q.a===from);if(!f)throw Error('Unbalanced single fixture cycle');const to=f.h===from?f.a:f.h;f.h=from;f.a=to;remaining.delete(f);from=to;}while(from!==start);}
 for(const t of teams){if(rounds.flat().filter(f=>f.h===t.id).length!==13||rounds.flat().filter(f=>f.a===t.id).length!==13)throw Error('Venue balance');}
 const pairs=[['Huddersfield Giants','Bradford Bulls'],['Warrington Wolves','Leigh Leopards'],['Hull FC','Hull KR'],['Catalans Dragons','Toulouse Olympique'],['Castleford Tigers','York Knights'],['Leeds Rhinos','Wakefield Trinity'],['St Helens','Wigan Warriors']];
 const magic=pairs.map(([h,a])=>({h:teams.find(t=>t.name===h).id,a:teams.find(t=>t.name===a).id,result:null,neutral:true,stage:'magic'}));
 // Avoid long blocks of away or home games and consecutive repeat opponents.
 const pending=rounds.slice(),ordered=[],state=teams.map(()=>({venue:'',run:0,balance:0,opponent:null}));
 function cost(round){let total=0;for(const t of teams){const f=round.find(x=>x.h===t.id||x.a===t.id),v=!f?'B':f.h===t.id?'H':'A',old=state[t.id],o=f?(f.h===t.id?f.a:f.h):null;
 const r=v===old.venue?old.run+1:1;total+=(v==='B'&&r>1?60:v!=='B'&&r>1?5*r*r:0)+(o!=null&&o===old.opponent?50:0)+Math.abs(old.balance+(v==='H'?1:v==='A'?-1:0))*.8;}return total;}
 while(pending.length){let idx=0,best=Infinity;for(let i=0;i<pending.length;i++){let c=cost(pending[i])+i*.025;if(c<best){best=c;idx=i;}}const round=pending.splice(idx,1)[0];ordered.push(round);for(const t of teams){const f=round.find(x=>x.h===t.id||x.a===t.id),v=!f?'B':f.h===t.id?'H':'A',old=state[t.id];old.run=v===old.venue?old.run+1:1;old.venue=v;old.balance+=v==='H'?1:v==='A'?-1:0;old.opponent=f?(f.h===t.id?f.a:f.h):null;}}
 ordered.splice(12,0,magic);return ordered;
}
function assignSeasonSchedule(s){const league=s.teams.filter(t=>!t.cupOnly);if(s.dataMode==='real'&&league.length===15){s.format='sl2027';s.regularRounds=29;s.magicRound=12;s.fixtures=league2027Schedule(league);}else{s.format='classic';s.fixtures=fixtures(league);s.regularRounds=s.fixtures.length;s.magicRound=-1;}s.champion=null;s.leagueLeader=null;s.playoffSeeds=null;}
function applyOfficialSchedule(s,pack){
 if(pack?.season!==s.season||pack.rounds?.length!==29||s.teams.length!==15||s.week!==0)return false;
 const ids=new Map(s.teams.map(t=>[t.name,t.id])),all=pack.rounds.flat();if(all.length!==202||all.some(f=>!ids.has(f.home)||!ids.has(f.away)))return false;
 s.fixtures=pack.rounds.map(r=>r.map(f=>({h:ids.get(f.home),a:ids.get(f.away),result:null,stage:'league',neutral:!!f.neutral,day:f.day,date:f.date,kickoff:f.kickoff,venue:f.venue,sourceMatchId:f.matchId})));
 s.roundWindowStarts=s.fixtures.map(r=>Math.min(...r.map(f=>f.day)));s.roundWindowEnds=s.fixtures.map(r=>Math.max(...r.map(f=>f.day)));s.format='sl2027';s.regularRounds=29;s.magicRound=pack.magicRound;s.dateMode='official2027';s.dateOrigin=pack.origin;return true;
}
function dated(s){return s?.dateMode==='official2027'||s?.dateMode==='simulated';}
function fixtureDay(s,f,round=s.week){return Number.isInteger(f?.day)?f.day:roundDay(round,s);}
function roundEndDay(s,round=s.week){if(dated(s)&&Number.isInteger(s.roundWindowEnds?.[round]))return s.roundWindowEnds[round];const fs=s.fixtures[round];return fs?.length&&dated(s)?Math.max(...fs.map(f=>fixtureDay(s,f,round))):roundDay(round,s);}
function assignPlayoffDates(s){if(!dated(s))return;const round=s.fixtures.at(-1),offset=[254,261,268][s.week-s.regularRounds],base=offset==null?null:new Date(calendarDate(s,offset)+'T00:00Z');if(!base||!round)return;let day=Math.round((base.valueOf()-Date.parse(s.dateOrigin+'T00:00Z'))/86400000);for(const f of round){f.day=day;f.date=base.toISOString().slice(0,10);if(f.stage==='grandfinal')f.venue='Old Trafford';}}
function winner(f){if(f.winner!=null)return f.winner;return f.result[0]>f.result[1]?f.h:f.a;}
function appendPlayoffs(s){
 if(s.format!=='sl2027')return;
 if(s.week===s.regularRounds){if(dated(s)&&s.fixtures.slice(0,s.regularRounds).some(r=>r.some(f=>!f.result)))return;const seeds=table(s).slice(0,7).map(t=>t.id);s.playoffSeeds=seeds;s.leagueLeader=seeds[0];s.fixtures.push([[1,6],[2,5],[3,4]].map(([h,a])=>({h:seeds[h],a:seeds[a],result:null,stage:'eliminator'})));s.news.unshift({week:s.week,text:s.teams[seeds[0]].name+' wins the League Leaders’ Shield. Seven clubs qualify for the play-offs.'});}
 else if(s.week===s.regularRounds+1){const seed=s.playoffSeeds,win=s.fixtures[s.week-1].map(winner).sort((a,b)=>seed.indexOf(a)-seed.indexOf(b));s.fixtures.push([{h:seed[0],a:win[2],result:null,stage:'semi'},{h:win[0],a:win[1],result:null,stage:'semi'}]);}
 else if(s.week===s.regularRounds+2){const seed=s.playoffSeeds,win=s.fixtures[s.week-1].map(winner).sort((a,b)=>seed.indexOf(a)-seed.indexOf(b));s.fixtures.push([{h:win[0],a:win[1],result:null,stage:'grandfinal',neutral:true}]);}
 else if(s.week===s.regularRounds+3){s.champion=winner(s.fixtures[s.week-1][0]);awardContractTrophy(s,s.champion);s.news.unshift({week:s.week,text:s.teams[s.champion].name+' wins the Grand Final!'});}if(s.week>=s.regularRounds&&s.week<s.regularRounds+3)assignPlayoffDates(s);
}

function newGame(team=0,seed=Date.now()>>>0,pack=null,fixturePack=null,cupPack=null){
const useReal=pack?.schemaVersion===1&&Array.isArray(pack.clubs)&&pack.clubs.length>=6;
const s={version:1,dataMode:useReal?'real':'fictional',dataSeason:useReal?pack.season:null,seed:seed>>>0,season:useReal?pack.season:2027,week:0,team,teams:[],players:[],fixtures:[],news:[],captain:null,kicker:null,tactics:{attack:'balanced',defence:'balanced',kick:'territory'},training:'balanced',lineup:[],match:null,lastMatch:null,history:[],nextId:1};
const colors=['#eebf36','#bf2948','#305bb6','#1b2531','#a8354b','#db8c32','#56276b','#119378','#e36440','#b42f2f','#236abe','#e2bd42','#e6ecf0','#91537b','#1e839c'];
const defs=useReal?pack.clubs.map((c,i)=>[c.name,colors[i%colors.length],i%2?'#f4f4ed':'#183747',c.performance?.played?clamp(Math.round(73+(c.performance.pointDifference??(c.performance.pointsFor-c.performance.pointsAgainst))/c.performance.played*.40),60,84):68]):clubDefs;
for(let i=0;i<defs.length;i++){
 const [name,colour,secondary,level]=defs[i],real=useReal?pack.clubs[i]:null;
 const t={id:i,name,colour,secondary,level,cash:Math.round(550000+level*10500),w:0,d:0,l:0,pf:0,pa:0,points:0,squadLimit:Math.max(32,real?(real.players?.length??0)+2:32),source:real?.source??null,sourceId:real?.id??null,previousPerformance:real?.performance??null};t.reputation=level*2;s.teams.push(t);
 if(real){
  const seen=new Set();
  for(const fact of real.players??[]){if(seen.has(fact.id)||s.players.some(x=>x.sourceId===fact.id))continue;seen.add(fact.id);
   const role=fact.positions?.find(x=>roles.includes(x))??pick(s,roles),pl=player(s,s.nextId++,i,role,level+int(s,-7,9));pl.name=fact.name;pl.sourceId=fact.id;pl.fact={...fact};pl.real=true;pl.roleEstimated=!fact.positions?.length;
   if(Number.isFinite(fact.age)&&fact.age>=17&&fact.age<=60)pl.age=fact.age;else pl.ageEstimated=true;
   const apps=fact.reportedCareerAppearances??fact.clubAppearances;if(Number.isFinite(apps)){pl.experience=clamp(apps*.40,0,100);const experienceBoost=clamp(Math.round((Math.log1p(apps)-3)*1.6),-3,5);pl.ability=clamp(pl.ability+experienceBoost,20,198);pl.composure=clamp(pl.composure+Math.round(experienceBoost/2),1,20);}
   const known=(fact.careerStats?.reportedClubStints??[]).filter(x=>Number.isFinite(x.appearances)&&x.appearances>0&&Number.isFinite(x.tries));const recent=known.slice(-2),games=recent.reduce((n,x)=>n+x.appearances,0);if(games>=12){const ratio=recent.reduce((n,x)=>n+x.tries,0)/games,baseline={WG:.36,CE:.21,FB:.25,SO:.14,SH:.10,PR:.06,SR:.10,HK:.10,LF:.08}[role]??.10;const factor=clamp(Math.round((ratio-baseline)*4),-1,2);pl.offball=clamp(pl.offball+factor,1,20);pl.handling=clamp(pl.handling+Math.max(0,factor-1),1,20);}const kicks=recent.reduce((n,x)=>n+(x.goals??0),0);if(fact.goalKicker||games>=12&&kicks/games>.65)pl.kicking=clamp(pl.kicking+2,1,20);if(fact.captain)pl.leadership=clamp(pl.leadership+2,1,20);pl.ability=clamp(pl.ability,20,198);pl.potentialAbility=clamp(pl.ability+int(s,0,pl.age<24?38:12),pl.ability,200);pl.potential=Math.round(pl.potentialAbility/2);s.players.push(pl);
  }
  // Only fictional placeholders fill genuine gaps, with explicit labeling.
  while(roster(s,i).length<24){const rr=roles.concat(bench),r=rr[roster(s,i).length%rr.length],pl=player(s,s.nextId++,i,r,level-10);pl.filler=true;s.players.push(pl);}
 }else{const rr=roles.concat(bench,['FB','WG','SO','SH','PR','SR','LF','CE','HK']);for(let j=0;j<rr.length;j++)s.players.push(player(s,s.nextId++,i,rr[j],level-int(s,j<13?0:5,j<13?6:17)));}
}
for(let i=0;i<28;i++){const p=player(s,s.nextId++,-1,pick(s,roles),int(s,53,77));p.filler=useReal;s.players.push(p);}
for(const t of s.teams)t.wageBudget=Math.ceil(roster(s,t.id).reduce((n,p)=>n+p.wage,0)*1.17/1000)*1000;assignSeasonSchedule(s);if(useReal&&fixturePack?.season===s.season)applyOfficialSchedule(s,fixturePack);if(dated(s)&&cupPack?.season===s.season){s.cupTemplate=cupPack;s.calendarTemplate={starts:s.roundWindowStarts.slice(),ends:s.roundWindowEnds.slice(),magicRound:s.magicRound};applyCup(s,cupPack);}s.lineup=autoLineup(s,team);if(useReal){s.captain=s.lineup.slice(0,13).map(id=>getP(s,id)).find(p=>p?.fact?.captain)?.id??null;s.kicker=s.lineup.slice(0,13).map(id=>getP(s,id)).find(p=>p?.fact?.goalKicker)?.id??null;}s.news=[{week:0,text:'Welcome to '+s.teams[team].name+'. The board expects a competitive season.'}];return prepareCareer(s);}

function roster(s,id){return s.players.filter(p=>p.club===id);}
function available(p){return p.injury===0&&(p.suspension??0)===0;}
function ensureAvailable(s,id,opponent=null){const pool=roster(s,id);let fit=pool.filter(p=>available(p)&&!(p.loan?.parent===opponent&&p.loan.parentAllowed===false)).length;while(fit<17){const role=roles[fit%13],q=player(s,s.nextId++,id,role,Math.max(45,s.teams[id].level-22),true);q.filler=true;q.academy=true;if(s.teams[id].cupOnly)q.cupOnly=true;s.players.push(q);if(id===s.team)s.news.unshift({week:s.week,text:'Academy cover promoted: '+q.name+' ('+q.role+').'});fit++;}return pool;}
function autoLineup(s,id,opponent=null){const list=roster(s,id).filter(p=>available(p)&&!(p.loan?.parent===opponent&&p.loan.parentAllowed===false));const selected=[];for(const r of roles.concat(bench)){const p=list.filter(x=>!selected.includes(x.id)).sort((a,b)=>roleScore(b,r)-roleScore(a,r))[0];selected.push(p?.id??null);}return selected;}
function validLineup(s,ids,team,opponent=null){return ids.length===17&&new Set(ids).size===17&&ids.every(id=>s.players.some(p=>p.id===id&&p.club===team&&available(p)&&!(p.loan?.parent===opponent&&p.loan.parentAllowed===false)));}
function table(s){return s.teams.filter(t=>!t.cupOnly).sort((a,b)=>b.points-a.points||(b.pf-b.pa)-(a.pf-a.pa)||(b.pf/Math.max(1,b.pa))-(a.pf/Math.max(1,a.pa))||(b.tries??0)-(a.tries??0)||(b.goals??0)-(a.goals??0)||(b.drops??0)-(a.drops??0)||a.name.localeCompare(b.name));}
function startMatch(s,f,userLineup=true){
const m={seed:(s.seed+f.h*1279+f.a*391+107*s.week+(['friendly','cup'].includes(f.stage)?f.day*993+f.id*17:0))>>>0,h:f.h,a:f.a,clock:0,endClock:4800,goldenAllowed:s.format==='sl2027'&&f.stage!=='friendly',golden:false,stage:f.stage??'league',friendlyId:f.stage==='friendly'?f.id:null,cupId:f.stage==='cup'?f.id:null,knockout:['eliminator','semi','grandfinal','cup'].includes(f.stage),neutral:!!f.neutral,score:[0,0],pos:0,x:20,tackle:0,events:[],finished:false,half:false,stats:[{tries:0,goals:0,penalty:0,drop:0,metres:0,tackles:0,errors:0,sets:0,breaks:0,possession:0},{tries:0,goals:0,penalty:0,drop:0,metres:0,tackles:0,errors:0,sets:0,breaks:0,possession:0}],lineups:[],energy:{},ps:{},tactics:[],changes:[0,0],log:[]};
for(const t of [f.h,f.a]){const opponent=t===f.h?f.a:f.h;ensureAvailable(s,t,opponent);const initial=isEmployed(s)&&t===s.team&&userLineup&&validLineup(s,s.lineup,t,opponent)?s.lineup.slice():autoLineup(s,t,opponent);const pool=roster(s,t).filter(p=>available(p)&&!(p.loan?.parent===opponent&&p.loan.parentAllowed===false));for(let j=0;j<17;j++){if(!initial[j])initial[j]=pool.find(p=>!initial.includes(p.id))?.id??null;}m.lineups.push(initial);m.tactics.push(isEmployed(s)&&t===s.team&&userLineup?{...s.tactics,assistSubs:s.autoSubs!==false}:(s.calendar&&s.teams[t].coach?{attack:s.teams[t].coach.attack,defence:s.teams[t].coach.defence,kick:s.teams[t].coach.kick}:{attack:['balanced','direct','wide'][t%3],defence:['balanced','rush','hold'][t%3],kick:t%3===2?'attacking':'territory'}));for(const id of initial){const p=s.players.find(p=>p.id===id);if(p){m.energy[id]=p.fitness;m.ps[id]={tries:0,goals:0,metres:0,tackles:0,errors:0,minutes:0,played:false};}}}
m.pos=int(m,0,1);P.build(s,m,profileHelpers());return m;}
const teamId=(m,i)=>i?m.a:m.h;
const playerIndexes=new WeakMap();
function getP(s,id){if(id==null)return undefined;let index=playerIndexes.get(s);if(!index||index.size!==s.players.length){index=new Map(s.players.map(p=>[p.id,p]));playerIndexes.set(s,index);}let result=index.get(id);if(result?.id===id)return result;if(!result||result.id!==id){index=new Map(s.players.map(p=>[p.id,p]));playerIndexes.set(s,index);return index.get(id);}}
const PROFILE_HELPERS={getP,rating,fit,rng};function profileHelpers(){return PROFILE_HELPERS;}
function ensureMatch(s,m){
 if(m.profileVersion!==2)P.build(s,m,profileHelpers());
 m.lane??=1;m.origin??='restart';m.lastPasser??=null;m.unavailable??={};if(m.statSchema===3)return;m.statSchema=3;
 for(const st of m.stats)for(const k of ['carries','passes','offloads','missed','kicks','penalties','restarts','assists','tackleBusts','goalAttempts','doubleDrop','yellow','red','injuries'])st[k]??=0;
 for(const st of Object.values(m.ps))for(const k of ['carries','passes','offloads','missed','kicks','assists','tackleBusts','yellow','red','injuryWeeks'])st[k]??=0;
}
function active(s,m,i){return m.lineups[i].slice(0,13).map(id=>getP(s,id)).filter(p=>p&&!(m.unavailable?.[p.id]>m.clock));}
function value(s,m,i,p,action){return P.value(s,m,i,p,action,profileHelpers());}
function select(s,m,i,action,lane=m.lane,excluded=[]){return P.choose(s,m,i,action,lane,profileHelpers(),excluded);}
function teamAction(s,m,i,action){const ps=active(s,m,i);return ps.reduce((n,p)=>n+value(s,m,i,p,action),0)/Math.max(1,ps.length);}
function event(m,text,kind='play',player=null,other=null){const e={minute:Math.floor(m.clock/60)+1,text,kind,side:m.pos,x:Math.round(m.x),lane:m.lane,tackle:m.tackle,score:m.score.slice(),player,other,origin:m.origin};m.events.push(e);return e;}
function turnover(m,x,origin='handover',lane=1){m.pos=1-m.pos;m.x=clamp(x,1,95);m.tackle=0;m.lane=lane;m.origin=origin;m.lastPasser=null;}
function addstat(m,p,k,v){if(p&&m.ps[p.id])m.ps[p.id][k]=(m.ps[p.id][k]??0)+v;}
function addClock(m,seconds){m.clock=Math.min(m.endClock??4800,m.clock+seconds);}
function scoreTry(s,m,p,assist=null){const i=m.pos,k=P.preferredKicker(s,m,i,profileHelpers());m.score[i]+=4;m.stats[i].tries++;addstat(m,p,'tries',1);if(assist&&assist.id!==p.id){m.stats[i].assists++;addstat(m,assist,'assists',1);}const e=event(m,p.name+' scores! TRY for '+s.teams[teamId(m,i)].name+(assist&&assist.id!==p.id?' · assist '+assist.name:''),'try',p.id,assist?.id);
 if(m.golden)return e;m.stats[i].goalAttempts++;const chance=clamp(.46+(value(s,m,i,k,'conversion')-8)*.042-(m.lane!==1?.10:0),.24,.92);
 if(rng(m)<chance){m.score[i]+=2;m.stats[i].goals++;addstat(m,k,'goals',1);event(m,k.name+' converts.','goal',k.id);}else event(m,k.name+' misses the conversion.','miss',k.id);
 addClock(m,42);turnover(m,20,'restart');return e;}
function interchange(s,m,i,a,b){if(m.finished||m.changes[i]>=(m.golden?10+Math.max(0,Math.floor((m.clock-5400)/300)):8)||a<0||a>=13||b<13||b>=17)return false;const ids=m.lineups[i],p=getP(s,ids[a]),q=getP(s,ids[b]);if(!q||!available(q)||!p||(m.unavailable?.[q.id]>m.clock)||(m.unavailable?.[p.id]>m.clock&&m.unavailable[p.id]<99999))return false;[ids[a],ids[b]]=[ids[b],ids[a]];m.changes[i]++;event(m,s.teams[teamId(m,i)].name+': '+q.name+' replaces '+p.name,'sub',q.id);return true;}
function coachAI(s,m,i,changeTactics=true){
 const t=m.tactics[i],diff=m.score[i]-m.score[1-i],elapsed=m.clock;
 if(changeTactics&&elapsed>3450){t.attack=diff<-5?'wide':diff>8?'direct':t.attack;t.kick=diff>6?'territory':diff<-5?'attacking':t.kick;t.defence=diff<-9?'rush':diff>8?'hold':t.defence;}
 if(m.changes[i]<(m.golden?10:8)&&elapsed>850){const ids=m.lineups[i],a=ids.slice(0,13).map((id,j)=>({j,n:m.energy[id]??100,id})).filter(x=>!(m.unavailable?.[x.id]>m.clock)).sort((x,y)=>x.n-y.n)[0];const b=ids.slice(13).map((id,j)=>({j:j+13,p:getP(s,id),n:m.energy[id]??100})).filter(z=>z.p&&a&&z.n>a.n+10&&!(m.unavailable?.[z.p.id]>m.clock)&&!z.p.injury).sort((x,y)=>roleScore(y.p,roles[a.j])-roleScore(x.p,roles[a.j]))[0];if(a&&a.n<75&&b)interchange(s,m,i,a.j,b.j);}
}
function step(s,m,autoUser=false){
 if(m.finished)return null;
 ensureMatch(s,m);
 if(m.golden&&m.score[0]!==m.score[1]){m.finished=true;return event(m,'Golden point! Full time.','full');}
 if(!m.golden&&m.clock>=4800){m.clock=4800;if(m.goldenAllowed&&m.score[0]===m.score[1]){m.golden=true;m.endClock=5100;m.extraPeriod=1;m.pos=int(m,0,1);m.x=20;m.tackle=0;m.origin='restart';return event(m,'Golden point extra time — first score wins.','half');}m.finished=true;return event(m,'Full time.','full');}
 if(m.golden&&m.clock>=(m.endClock??5100)){if(m.extraPeriod>=2&&!m.knockout){m.finished=true;return event(m,'Golden point ended level. Full time draw.','full');}m.extraPeriod++;m.endClock+=300;turnover(m,20,'restart');return event(m,'Golden point: change ends.','half');}
 if(!m.half&&m.clock>=2400){m.half=true;m.clock=2400;turnover(m,20,'restart');return event(m,'Half time.','half');}
 for(let side=0;side<2;side++){const opposing=autoUser||teamId(m,side)!==s.team;if(opposing||m.tactics[side].assistSubs!==false)coachAI(s,m,side,opposing);}
 const i=m.pos,j=1-i,t=m.tactics[i],def=m.tactics[j].defence,team=s.teams[teamId(m,i)],defTeam=s.teams[teamId(m,j)];
 const lane=m.lane,attacking=m.x>=70,wide=t.attack==='wide',direct=t.attack==='direct';
 const dt=int(m,10,14);addClock(m,dt);m.stats[i].possession+=dt;
 for(let q=0;q<2;q++)for(let z=0;z<m.lineups[q].length;z++){const id=m.lineups[q][z],pl=getP(s,id);if(!pl)continue;const on=z<13&&!(m.unavailable[id]>m.clock);const drain=(.18+(20-pl.stamina)*.010)*(q===j&&def==='rush'?1.15:1);m.energy[id]=clamp(m.energy[id]+(on?-drain:.30),22,100);if(on){m.ps[id].minutes+=dt/60;m.ps[id].played=true;}}
 // Defensive penalty / set restart: team style and individual discipline, not a score shortcut.
 const offender=select(s,m,j,'ruck',lane),discipline=value(s,m,j,offender,'discipline');
 const infringement=clamp((m.goldenAllowed?.040:.026)+(13-discipline)*.0039+(def==='rush'?.014:def==='hold'?-.007:0),.010,.075);
 if(rng(m)<infringement){
  m.stats[j].penalties++;let e=null;
  const cardRoll=rng(m);const cardSeverity=clamp(.045+(12-discipline)*.003+(def==='rush'?.015:0),.01,.075);
  const serious=cardRoll<cardSeverity;if(!serious&&m.goldenAllowed&&m.x>20&&rng(m)<.62){m.stats[j].penalties--;m.stats[j].setRestartsConceded=(m.stats[j].setRestartsConceded??0)+1;m.stats[i].restarts++;m.tackle=0;m.origin='six-again';m.lastPasser=null;return event(m,'Six again! '+team.name+' receives a fresh set.','restart',offender.id);}
  e=event(m,offender.name+' penalised at the ruck. '+team.name+' retain possession.','penalty',offender.id);
  if(cardRoll<.0025){m.unavailable[offender.id]=99998;m.stats[j].red++;addstat(m,offender,'red',1);event(m,offender.name+' is sent off. '+defTeam.name+' down a player.','card',offender.id);}
  else if(cardRoll<cardSeverity){m.unavailable[offender.id]=m.clock+600;m.stats[j].yellow++;addstat(m,offender,'yellow',1);event(m,offender.name+' sin-binned for ten minutes.','card',offender.id);}
  if(attacking&&m.score[i]<=m.score[j]+4&&rng(m)<.20){const k=P.preferredKicker(s,m,i,profileHelpers());m.stats[i].goalAttempts++;if(rng(m)<clamp(.58+(value(s,m,i,k,'conversion')-9)*.034,.35,.9)){m.score[i]+=2;m.stats[i].penalty++;addstat(m,k,'goals',1);event(m,k.name+' kicks a penalty goal.','goal',k.id);}else event(m,k.name+' misses the penalty.','miss',k.id);addClock(m,28);turnover(m,20,'restart');}
  else{m.x=clamp(m.x+int(m,10,23),1,93);m.tackle=0;m.origin='penalty';m.lastPasser=null;m.stats[i].restarts++;addClock(m,5);}
  return e;
 }
 const last=m.tackle>=5;
 // Last tackle is a real tactical decision, including a contested attacking kick.
 if(last){
  const k=P.preferredKicker(s,m,i,profileHelpers(),'territoryKick'),kicking=value(s,m,i,k,'territoryKick');
  if((m.clock>4480||m.golden)&&Math.abs(m.score[i]-m.score[j])<=(m.goldenAllowed&&m.x<60?2:1)&&m.x>(m.goldenAllowed?49:64)&&rng(m)<.65){m.stats[i].kicks++;addstat(m,k,'kicks',1);if(rng(m)<clamp(.28+(value(s,m,i,k,'dropGoal')-8)*.038,.18,.80)){const points=m.goldenAllowed&&m.x<60?2:1;m.score[i]+=points;m.stats[i].drop++;addstat(m,k,'dropGoals',1);if(points===2){m.stats[i].doubleDrop++;addstat(m,k,'doubleDropGoals',1);}event(m,k.name+' slots a '+points+'-point drop goal!','goal',k.id);turnover(m,20,'restart');}else{event(m,k.name+' misses a drop-goal attempt.','miss',k.id);turnover(m,20,'kick');}return m.events.at(-1);}
  m.stats[i].kicks++;addstat(m,k,'kicks',1);m.stats[i].sets++;
  const attackingKick=m.x>70&&(t.kick==='attacking'||rng(m)<.42);
  if(attackingKick){
   const receiver=select(s,m,i,'support',lane,[k.id]),cover=select(s,m,j,'highBall',lane);
   const quality=(value(s,m,i,k,'attackingKick')+value(s,m,i,receiver,'support'))/2-value(s,m,j,cover,'highBall');
   const chance=clamp(.073+quality*.022+(m.x-70)*.0025,.035,.32);
   event(m,k.name+' puts up an attacking kick. '+receiver.name+' contests it.','kick',k.id,receiver.id);
   if(rng(m)<chance){m.x=100;return scoreTry(s,m,receiver,k);}
   if(rng(m)<clamp(.13+quality*.009,.04,.24)){m.x=92;m.tackle=0;m.origin='dropout';m.stats[i].restarts++;event(m,cover.name+' forced in goal — goal-line drop-out.','restart',cover.id);return m.events.at(-1);}
   turnover(m,int(m,8,19),'kick',lane);return m.events.at(-1);
  }
  const length=clamp(int(m,22,41)+Math.round(kicking*1.4),28,62),target=Math.min(100,m.x+length),chaser=select(s,m,i,'chase',lane,[k.id]),catcher=select(s,m,j,'highBall',lane);
  if(m.x<40&&target>=89&&rng(m)<clamp(.018+(kicking-10)*.005,.008,.07)){m.x=89;m.tackle=0;m.origin='forty-twenty';m.stats[i].restarts++;return event(m,k.name+' finds touch with a 40/20!','kick',k.id);}
  const e=event(m,k.name+' kicks '+length+'m; '+catcher.name+' gathers.','kick',k.id,catcher.id);
  const ret=clamp(Math.round(6+value(s,m,j,catcher,'returnKick')*.55-value(s,m,i,chaser,'chase')*.30+int(m,-3,5)),2,20);
  turnover(m,clamp(100-target,2,85),'kick',lane);m.x=clamp(m.x+ret,1,95);m.stats[j].metres+=ret;m.stats[j].carries++;addstat(m,catcher,'metres',ret);addstat(m,catcher,'carries',1);return e;
 }
 // Select a contextual action and specific participants. Field lanes mirror the attack.
 const r=rng(m),shiftChance=clamp(.26+(wide?.20:direct?-.12:0)+(attacking?.09:0),.11,.68);
 const action=r<shiftChance?'shift':r<shiftChance+.095?'dummy':'carry';
 const newLane=action==='shift'?(lane===1?(rng(m)<.5?0:2):rng(m)<.55?1:lane):lane;
 const carrierProfile=action==='dummy'?'dummyHalf':newLane===1?'carryMiddle':'carryEdge';
 let carrier=select(s,m,i,carrierProfile,newLane),passer=null;
 const tackleProfile=newLane===1?'frontTackle':'edgeTackle';
 const defender=select(s,m,j,tackleProfile,newLane),cover=select(s,m,j,'coverTackle',newLane,[defender.id]);
 const coverValue=value(s,m,j,cover,'coverTackle'),tackling=value(s,m,j,defender,tackleProfile);
 const lineSpeed=teamAction(s,m,j,'lineSpeed');
 const pressure=(def==='rush'?1.05:def==='hold'?-.15:.35)+(lineSpeed-12)*.10;
 let supportBonus=0;
 if(action==='shift'){
  const passProfile=newLane!==lane?'widePass':'shortPass';
  passer=select(s,m,i,passProfile,lane,[carrier.id]);
  const ballControl=(value(s,m,i,passer,passProfile)+value(s,m,i,carrier,'receive'))/2;
  const passErr=clamp(.044+(13-ballControl)*.007+pressure*.008,.010,.105);
  m.stats[i].passes++;addstat(m,passer,'passes',1);
  if(rng(m)<passErr){m.stats[i].errors++;addstat(m,passer,'errors',1);const e=event(m,passer.name+' throws a loose pass. Turnover.','error',passer.id,carrier.id);turnover(m,100-m.x,'error',newLane);return e;}
  supportBonus=(value(s,m,i,passer,'decision')-10)*.16+1.0;m.lastPasser=passer.id;
 }else m.lastPasser=null;
 m.lane=newLane;
 const carry=value(s,m,i,carrier,carrierProfile),handling=value(s,m,i,carrier,'receive');
 const finish=value(s,m,i,carrier,'finishing');
 const advantage=carry-(.67*tackling+.33*coverValue)+supportBonus+(i===0&&!m.neutral?.38:0)+(13-active(s,m,j).length)*.55;
 const errorChance=clamp(.040+(12.5-handling)*.007+pressure*.006+(direct?-.003:0),.010,.085);
 if(rng(m)<errorChance){m.stats[i].errors++;addstat(m,carrier,'errors',1);const e=event(m,carrier.name+' knocks on under pressure.','error',carrier.id,defender.id);turnover(m,100-m.x,'error',newLane);return e;}
 const missChance=clamp(.10+advantage*.022+(wide&&newLane!==1?.025:0)-(def==='hold'?.018:0),.04,.30);
 const missed=rng(m)<missChance;
 if(missed){m.stats[j].missed++;m.stats[i].tackleBusts++;addstat(m,defender,'missed',1);addstat(m,carrier,'tackleBusts',1);}
 const breakChance=clamp(missed? .15+advantage*.026+supportBonus*.012:.004+advantage*.002,.004,.45);
 const broke=rng(m)<breakChance;
 let metres=clamp(Math.round(4.42+carry*.117+advantage*.48+int(m,-4,4)+(direct&&newLane===1?.8:0)-(def==='rush'?.55:0)+(def==='hold'?.22:0)),0,17);
 if(missed)metres+=int(m,1,4);
 if(broke){metres+=int(m,8,24);m.stats[i].breaks++;}
 // Advanced possession and the source of the set matter; no direct per-team score generation.
 const remaining=100-m.x,scoringChance=clamp(.028+advantage*.014+(finish-12)*.009+(m.origin==='error'||m.origin==='penalty'||m.origin==='dropout'||m.origin==='six-again'?.025:0)+(wide&&newLane!==1?.026:0),.012,.24);
 const crossed=metres>=remaining;const grounding=clamp(.267+(finish-tackling)*.030+(broke?.21:0)+(passer?.05:0),.15,.83);
 const scoring=crossed?rng(m)<grounding:remaining<9&&rng(m)<scoringChance;
 const actualMetres=Math.min(scoring?remaining:Math.max(0,remaining-1),metres);m.stats[i].metres+=actualMetres;m.stats[i].carries++;addstat(m,carrier,'metres',actualMetres);addstat(m,carrier,'carries',1);m.x+=actualMetres;
 if(scoring){m.x=100;return scoreTry(s,m,carrier,passer);}
 // Tackle contacts are recorded for multiple participants, not merely one per play.
 const tackler=missed?cover:defender;
 m.stats[j].tackles++;addstat(m,tackler,'tackles',1);
 if(!broke&&rng(m)<.88){const second=missed?select(s,m,j,tackleProfile,newLane,[cover.id,defender.id]):cover;m.stats[j].tackles++;addstat(m,second,'tackles',1);}
 if(!broke&&newLane===1&&rng(m)<.32){const third=select(s,m,j,'ruck',newLane,[defender.id,cover.id]);if(third){m.stats[j].tackles++;addstat(m,third,'tackles',1);}}
 if(rng(m)<.0014+(20-carrier.durability)*.00007+(100-(m.energy[carrier.id]??100))*.000014){const injured=carrier,spot=m.lineups[i].indexOf(injured.id),weeks=int(m,1,4);m.stats[i].injuries++;m.ps[injured.id].injuryWeeks=weeks;m.unavailable[injured.id]=99999;event(m,injured.name+' injured in contact.','injury',injured.id);const replacement=m.lineups[i].slice(13).map((id,j)=>({j:j+13,p:getP(s,id)})).filter(x=>x.p&&!(m.unavailable[x.p.id]>m.clock)&&!x.p.injury).sort((a,b)=>roleScore(b.p,roles[spot])-roleScore(a.p,roles[spot]))[0];if(replacement&&m.changes[i]<(m.golden?10:8))interchange(s,m,i,spot,replacement.j);}
 const offChance=clamp(.035+(value(s,m,i,carrier,'offload')-10)*.006+advantage*.006,.012,.13);
 if(m.tackle<5&&rng(m)<offChance){const support=select(s,m,i,'support',newLane,[carrier.id]);const receive=value(s,m,i,support,'receive');if(rng(m)<clamp(.75+(receive-10)*.022,.55,.92)){m.stats[i].offloads++;addstat(m,carrier,'offloads',1);const extra=Math.min(100-m.x,int(m,2,6));m.x+=extra;m.stats[i].metres+=extra;addstat(m,support,'metres',extra);if(m.x>=100)return scoreTry(s,m,support,carrier);m.lastPasser=carrier.id;return event(m,carrier.name+' offloads to '+support.name+' after '+actualMetres+'m.','offload',carrier.id,support.id);}else{m.stats[i].errors++;addstat(m,carrier,'errors',1);const e=event(m,carrier.name+' loses the attempted offload.','error',carrier.id);turnover(m,100-m.x,'error',newLane);return e;}}
 m.tackle++;return event(m,(passer?passer.name+' shifts to ':'')+carrier.name+(broke?' breaks the line for ':missed?' busts a tackle for ':' carries for ')+actualMetres+'m; '+tackler.name+' stops him. '+m.tackle+'/6',broke?'break':missed?'bust':'play',carrier.id,tackler.id);
}
function run(s,m){let limit=1000;while(!m.finished&&limit--)step(s,m,false);if(!m.finished)throw Error('match limit');return m;}

function record(s,f,m){if(f.result)return;const served=s.calendar?s.players.filter(p=>[f.h,f.a].includes(p.club)&&(p.suspension??0)>0):[];f.result=m.score.slice();f.playedIds=m.lineups.map(ids=>ids.filter(id=>m.ps[id]?.played));if(f.stage==='cup')cupEconomics(s,f);else F.fixtureEconomics(s,f,m,rng,roster);m.finances=f.finances;f.golden=!!m.golden;if(m.score[0]!==m.score[1])f.winner=m.score[0]>m.score[1]?f.h:f.a;const league=!['eliminator','semi','grandfinal','cup'].includes(f.stage);for(let i=0;i<2;i++){const t=s.teams[teamId(m,i)],a=m.score[i],b=m.score[1-i];if(league){t.pf+=a;t.pa+=b;t.tries=(t.tries??0)+m.stats[i].tries;t.goals=(t.goals??0)+m.stats[i].goals+m.stats[i].penalty;t.drops=(t.drops??0)+m.stats[i].drop;if(a>b){t.w++;t.points+=2}else if(a===b){t.d++;t.points++}else t.l++;}for(const [id,st] of Object.entries(m.ps)){const p=getP(s,+id);if(!p||p.club!==t.id||!st.played)continue;const earned=(a>b?(p.winBonus??0):0)+st.tries*(p.tryBonus??0)+st.goals*(p.goalBonus??0);if(earned)F.book(t,'bonuses',-earned);p.appearances++;if(f.stage==='cup'){p.cupApps=(p.cupApps??0)+1;p.cupPoints=(p.cupPoints??0)+4*st.tries+2*st.goals+(st.dropGoals??0)+(st.doubleDropGoals??0);}P.ensure(p,rating);p.settled=clamp(p.settled+1.8+p.adaptability*.12,0,100);p.experience=clamp(p.experience+.65,0,100);for(const k of ['carries','passes','offloads','missed','kicks','assists','tackleBusts','dropGoals','doubleDropGoals'])p[k]=(p[k]??0)+(st[k]??0);p.points=(p.points??0)+4*st.tries+2*st.goals+(st.dropGoals??0)+(st.doubleDropGoals??0);p.tries+=st.tries;p.goals+=st.goals;p.metres+=st.metres;p.tackles+=st.tackles;p.fitness=clamp(Math.round(m.energy[id]),20,100);const grade=clamp(6+st.tries*.85+st.goals*.16+st.metres/130+st.tackles/30-st.errors*.5+(a>b?.3:-.15),3,10);st.rating=Math.round(grade*10)/10;p.ratingSum=(p.ratingSum??0)+st.rating;p.ratingGames=(p.ratingGames??0)+1;p.form.push(st.rating);p.form=p.form.slice(-5);p.morale=clamp(p.morale+(a>b?3:a===b?0:-3),20,100);if(st.red>0){p.suspension=Math.max(p.suspension??0,2+int(s,0,1));if(s.calendar)p.suspensionImposedRound=s.week;if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' suspended following a simulated dismissal.'});}if(st.injuryWeeks>0||rng(s)<.006+(100-p.fitness)*.00022){p.injury=st.injuryWeeks||int(s,1,3);if(s.calendar)p.injuryUntilDay=s.calendar.day+Math.max(2,p.injury*7-Math.floor((M.skill(s,p.club,'physio')-12)/2));if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' is injured for '+p.injury+' week(s).'});}}}for(const p of served)p.suspension=Math.max(0,p.suspension-1);f.summary={stats:m.stats,players:m.lineups.map(ids=>ids.map(id=>{const q=m.ps[id];if(!q?.played)return null;return [id,4*q.tries+2*q.goals+(q.dropGoals??0)+(q.doubleDropGoals??0),q.metres,q.tackles,q.rating??0,Math.round(q.minutes)];}).filter(Boolean))};}

function isEmployed(s){return s.manager?.employed!==false&&!s.manager?.retired;}
function clearClubBusiness(s){for(const n of s.negotiations??[])if(['club','counter','contract','player','loanReview'].includes(n.status))n.status='expired';s.scouting=[];s.shortlist=[];s.reports={};for(const l of s.transferListings??[])if(['listed','offer'].includes(l.status))l.status='expired';s.lineup=Array(17).fill(null);s.captain=null;s.kicker=null;s.pendingJob=null;}
function endEmployment(s,reason){
 prepareCareer(s);if(!isEmployed(s)||s.match)return false;const c=ensureCalendar(s),t=s.teams[s.team],tenure=s.manager.clubs.at(-1);
 if(tenure){tenure.to=s.season;tenure.toDate=calendarDate(s,c.day);tenure.reason=reason;}
 t.coachSerial=t.coach?.serial??t.coachSerial??1;t.coach=null;t.appointDay=c.day+3;
 s.manager.employed=false;s.manager.holiday=false;s.manager.lastClub=s.team;s.manager.leftReason=reason;s.manager.unemployedSince=calendarDate(s,c.day);s.manager.reputation=clamp(s.manager.reputation-(reason==='dismissed'?6:1),0,100);
 clearClubBusiness(s);s.lastMatch=null;
 s.news.unshift({week:s.week,action:'club',clubId:t.id,text:reason==='dismissed'?'The board of '+t.name+' has dismissed you as manager.':'You have resigned as manager of '+t.name+'.'});stampNews(s);return true;
}
function retireManager(s){prepareCareer(s);if(s.match||s.manager.retired)return false;if(isEmployed(s))endEmployment(s,'retired');s.manager.retired=true;s.manager.holiday=false;s.manager.employed=false;s.news.unshift({week:s.week,text:s.manager.name+' has retired from management.'});stampNews(s);return true;}
function setHoliday(s,on){prepareCareer(s);if(!isEmployed(s)||s.match)return false;s.manager.holiday=!!on;return true;}
function continueHoliday(s){
 if(!isEmployed(s)||!s.manager.holiday)return 'inactive';
 const r=continueCalendar(s);if(r==='round-results'||r==='cup-results')return 'holiday-results';if(r!=='matchday')return r;
 const old=s.lineup.slice(),team=s.team;let f=calendarFixture(s);if(f){const opponent=f.h===s.team?f.a:f.h;ensureAvailable(s,s.team,opponent);s.lineup=autoLineup(s,s.team,opponent);if(!validLineup(s,s.lineup,s.team,opponent))return 'matchday';if(['friendly','cup'].includes(f.stage)){s.match=startMatch(s,f);s.calendar.phase='match';run(s,s.match);advance(s);}else simRound(s);}else if(!playCalendarBye(s))return 'matchday';
 if(isEmployed(s)&&s.team===team)s.lineup=old;
 return 'holiday-results';
}
function makeCoach(s,t,serial){const id=t.id*73+serial*37+17;return {id, name:first[id%first.length]+' '+last[(id*11)%last.length],confidence:70,expectation:t.previousPerformance?.rank??Math.max(1,Math.min(s.teams.length,Math.round((85-t.level)*.63))),reputation:clamp(t.level-18+(id%11),10,99),judgement:10+id%9,motivating:10+(id*7)%9,attack:['balanced','direct','wide'][id%3],defence:['balanced','rush','hold'][(id+1)%3],kick:id%3===2?'attacking':'territory',joined:calendarDate(s,s.calendar.day),serial};}
function initializeCoaches(s){
 if(s.teams.some(t=>t.coach!==undefined))return;
 const candidate=s.teams.filter(t=>!t.cupOnly&&t.id!==s.team).sort((a,b)=>(b.previousPerformance?.rank??(100-b.level))-(a.previousPerformance?.rank??(100-a.level)))[0];
 for(const t of s.teams){t.coach=makeCoach(s,t,1);if(t===candidate&&s.week===0){t.coach=null;t.coachSerial=1;t.appointDay=s.calendar.day+3;}}
}
function processCoaches(s,monthChanged){
 for(const t of s.teams){if(t.cupOnly||isEmployed(s)&&t.id===s.team)continue;
  if(!t.coach&&s.calendar.day>=(t.appointDay??Infinity)){t.coach=makeCoach(s,t,(t.coachSerial??1)+1);t.coachSerial=t.coach.serial;delete t.appointDay;s.news.unshift({week:s.week,action:'club',clubId:t.id,text:t.name+' appoint '+t.coach.name+' as manager.'});}
  else if(monthChanged&&t.coach&&t.w+t.d+t.l>=4){const rank=table(s).findIndex(q=>q.id===t.id)+1;const diff=t.coach.expectation-rank;t.coach.confidence=clamp(t.coach.confidence+clamp(diff*2,-16,10),0,100);t.coach.reputation=clamp((t.coach.reputation??t.level-15)+clamp(diff*.25,-2,2),0,100);if(t.coach.confidence<=25){s.news.unshift({week:s.week,action:'club',clubId:t.id,text:t.name+' part company with '+t.coach.name+' after a board review.'});t.coachSerial=t.coach.serial;t.coach=null;t.appointDay=s.calendar.day+3;}}
 }
}
function processPlayerDay(s){
 const day=s.calendar.day;
 for(const p of s.players){
  if(p.club<0)continue;
  if(p.injury>0){
   p.injuryUntilDay??=day+Math.max(2,7*p.injury-Math.floor((M.skill(s,p.club,'physio')-12)/2));
   if(day>=p.injuryUntilDay){p.injury=0;delete p.injuryUntilDay;if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' returns to training after injury.'});}
   else p.injury=Math.ceil((p.injuryUntilDay-day)/7);
  }else if(day<roundDay(s.week,s)&&rng(s)<.0004+(20-(p.durability??12))*.000035+(100-p.fitness)*.000008){p.injury=int(s,1,3);p.injuryUntilDay=day+Math.max(2,p.injury*7-Math.floor((M.skill(s,p.club,'physio')-12)/2));if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' injured in training; expected out '+p.injury+' week(s).'});}
 }
}
function selectionReview(s,f,m){
 for(const p of roster(s,s.team)){if(!available(p)||p.loan)continue;const played=m.ps[p.id]?.played;if(played){p.missedSelection=0;if(p.unhappy==='Selection'&&p.morale>=55){p.unhappy=null;p.transferRequested=false;}continue;}p.missedSelection=(p.missedSelection??0)+1;if(p.missedSelection>=3&&p.age>=21&&rating(p)>=s.teams[s.team].level-10){p.morale=clamp(p.morale-5,20,100);if(p.missedSelection===3){p.unhappy='Selection';s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' is unhappy about his lack of opportunities.'});}else if(p.missedSelection>=5&&p.morale<50&&!p.transferRequested){p.transferRequested=true;s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' has requested a transfer.'});}}}
}
function roundDay(round,s){if(dated(s)&&Number.isInteger(s.roundWindowStarts?.[round]))return s.roundWindowStarts[round];const fs=s?.fixtures?.[round];if(dated(s)&&fs?.length&&fs.every(f=>Number.isInteger(f.day)))return Math.min(...fs.map(f=>f.day));if(dated(s)&&round>=29)return 254+(round-29)*7;return 21+Math.max(0,round)*7;}
function calendarDate(s,day){const first=dated(s)?new Date(s.dateOrigin+'T00:00:00Z'):new Date(Date.UTC(s.season,1,1));first.setUTCDate(first.getUTCDate()+(dated(s)?0:(5-first.getUTCDay()+7)%7-21)+day);return first.toISOString().slice(0,10);}
function ensureCalendar(s){
 if(s.calendar?.season!==s.season){s.calendar={season:s.season,day:s.match?(s.match.friendlyId?s.calendar?.friendlies?.find(f=>f.id===s.match.friendlyId)?.day??roundDay(s.week,s):roundDay(s.week,s)):s.week?roundEndDay(s,s.week-1):0,phase:s.match?'match':'office',monthCash:s.teams[s.team].cash};}
 const c=s.calendar;c.friendlies??=[];c.nextFriendlyId??=1;initializeCoaches(s);
 for(const row of [...(s.scouting??[]),...(s.negotiations??[]),...(s.transferListings??[])])if(row.season===s.season&&row.dueDay==null)row.dueDay=c.day+Math.max(1,Math.min(3,(row.due??s.week+1)-s.week+1));
 for(const n of s.news)if(n.date==null){n.date=calendarDate(s,Math.min(c.day,roundDay(n.week??0,s)));n.read=false;}
 return c;
}
function dueFields(s,days=2){return {due:s.week+1,...(s.calendar?{dueDay:s.calendar.day+days}:{})};}
function dueNow(s,n){return s.calendar?n.dueDay<=s.calendar.day:n.due<=s.week;}
function friendlyOnDay(s,day=s.calendar?.day,team=s.team){if(team===s.team&&!isEmployed(s))return null;return (s.calendar?.friendlies??[]).find(f=>f.day===day&&!f.result&&!f.cancelled&&(f.h===team||f.a===team));}
function friendlyDates(s,opponent){
 const c=ensureCalendar(s),team=s.team;if(!isEmployed(s)||!s.teams[opponent]||opponent===team||s.match||s.week>=s.fixtures.length)return [];
 const busy=[];for(let i=0;i<s.fixtures.length;i++)for(const f of s.fixtures[i])if([f.h,f.a].includes(team)||[f.h,f.a].includes(opponent))busy.push(fixtureDay(s,f,i));
 for(const d of s.cup?.rounds.map(r=>r.day)??[])busy.push(d);
 for(const f of c.friendlies)if(!f.cancelled&&([f.h,f.a].includes(team)||[f.h,f.a].includes(opponent)))busy.push(f.day);
 // Rugby-specific recovery: a minimum of four calendar days between appearances.
 let dates=[];for(let d=c.day+2;d<=roundDay(s.fixtures.length-1,s)-4;d++)if(busy.every(x=>Math.abs(x-d)>=4))dates.push(d);return dates;
}
function arrangeFriendly(s,opponent,home,day){
 const c=ensureCalendar(s);if(!friendlyDates(s,opponent).includes(day))return 'Date unavailable for one of the clubs.';
 const f={id:c.nextFriendlyId++,h:home?s.team:opponent,a:home?opponent:s.team,day,stage:'friendly',result:null};c.friendlies.push(f);c.friendlies.sort((a,b)=>a.day-b.day);
 s.news.unshift({week:s.week,action:'club',clubId:opponent,text:'Friendly arranged with '+s.teams[opponent].name+' for '+calendarDate(s,day)+'.'});stampNews(s);return true;
}
function cancelFriendly(s,id){
 const c=ensureCalendar(s),f=c.friendlies.find(f=>f.id===id);if(!f||f.result||f.cancelled||f.day<=c.day||![f.h,f.a].includes(s.team))return false;
 f.cancelled=true;s.news.unshift({week:s.week,text:'Friendly cancelled for '+calendarDate(s,f.day)+'.'});stampNews(s);return true;
}
function calendarFixture(s){
 const c=ensureCalendar(s);if(!isEmployed(s))return null;const ownFriendly=c.friendlies.find(f=>!f.cancelled&&!f.result&&f.day>=c.day&&[f.h,f.a].includes(s.team));
 let league=null;if(dated(s)){league=s.fixtures.flatMap((r,i)=>r.map(f=>({f,i}))).filter(({f})=>!f.result&&[f.h,f.a].includes(s.team)).sort((a,b)=>fixtureDay(s,a.f,a.i)-fixtureDay(s,b.f,b.i))[0]?.f;}else for(let i=s.week;i<s.fixtures.length&&!league;i++)league=s.fixtures[i].find(f=>!f.result&&[f.h,f.a].includes(s.team));
 const choices=[ownFriendly,league,...cupFixtures(s).filter(f=>!f.result&&f.day>=c.day&&[f.h,f.a].includes(s.team))].filter(Boolean).sort((a,b)=>fixtureDay(s,a,s.fixtures.findIndex(r=>r.includes(a)))-fixtureDay(s,b,s.fixtures.findIndex(r=>r.includes(b))));return choices[0]??null;
}
function onMatchday(s){const c=ensureCalendar(s);if(c.phase==='results'||c.phase==='news')return false;if(friendlyOnDay(s)||ownCupFixture(s))return true;if(dated(s))return !!ownDatedFixture(s);if(s.week>=s.fixtures.length)return false;return c.day>=roundDay(s.week,s);}
function recordFriendly(s,f,m,background=false){
 if(!f||f.result||!m.finished)return false;
 f.result=m.score.slice();f.playedIds=m.lineups.map(ids=>ids.filter(id=>m.ps[id]?.played));f.summary={stats:m.stats,players:[]};
 // Friendlies do not enter competition tables, official appearances, ratings, bonuses or weekly settlement.
 for(let side=0;side<2;side++){let t=s.teams[teamId(m,side)],rows=[];for(const id of m.lineups[side]){let p=getP(s,id),q=m.ps[id];if(!p||!q?.played)continue;
 p.fitness=clamp(Math.round(m.energy[id]),20,100);p.friendlyApps=(p.friendlyApps??0)+1;p.settled=clamp((p.settled??100)+1.5,0,100);
 const grade=clamp(6+q.tries*.85+q.goals*.16+q.metres/130+q.tackles/30-q.errors*.5+(m.score[side]>m.score[1-side]?.3:-.15),3,10);
 q.rating=Math.round(grade*10)/10;rows.push([id,4*q.tries+2*q.goals+(q.dropGoals??0)+(q.doubleDropGoals??0),q.metres,q.tackles,q.rating,Math.round(q.minutes)]);
 if(q.injuryWeeks>0){p.injury=q.injuryWeeks;p.injuryUntilDay=f.day+p.injury*7;if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' injured during friendly; out '+p.injury+' week(s).'});}
 if(q.red>0){p.suspension=Math.max(p.suspension??0,1);p.suspensionImposedRound=s.week-1;if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' suspended after a friendly dismissal.'});}
 }f.summary.players.push(rows);}
 const home=s.teams[f.h],away=s.teams[f.a],capacity=home.ground.capacity,base=home.ground.historicalAverageAttendance2026??capacity*.5;
 const attendance=Math.min(capacity,Math.max(100,Math.round(base*(.32+rng(s)*.18)/25)*25)),price=Math.max(5,Math.round(home.ground.ticketPrice*.6)),gate=attendance*price;
 const share=Math.round(gate*.15);F.book(home,'gate',gate-share);F.book(away,'gate',share);F.book(home,'operations',-Math.round(2000+attendance*.7));F.book(away,'travel',-Math.round(1800+(/Catalans|Toulouse/.test(home.name+' '+away.name)?3200:0)));
 f.finances={attendance,capacity,ticketPrice:price,gate,homeGate:gate-share,awayGate:share,neutral:false,venue:home.ground.name};m.finances=f.finances;
 stampNews(s);if(!background){s.lastMatch=m;s.calendar.lastResultKind='friendly';s.calendar.lastFriendlyId=f.id;s.calendar.phase='results';s.match=null;}
 return true;
}
function finishBackgroundFriendlies(s){
 for(const f of s.calendar.friendlies)if(f.day===s.calendar.day&&!f.cancelled&&!f.result&&(!isEmployed(s)||![f.h,f.a].includes(s.team)))recordFriendly(s,f,run(s,startMatch(s,f,false)),true);
}
function finishFriendly(s){const f=s.calendar?.friendlies?.find(f=>f.id===s.match?.friendlyId);return !!(f&&s.match?.finished&&recordFriendly(s,f,s.match));}



function applySimulatedCalendar(s){
 // Future calendars are projections based on the 2027 competition windows, not official published dates.
 const origin=new Date(Date.UTC(s.season,0,1));origin.setUTCDate(origin.getUTCDate()+(4-origin.getUTCDay()+7)%7);
 s.dateMode='simulated';s.dateOrigin=origin.toISOString().slice(0,10);
 s.roundWindowStarts=s.calendarTemplate.starts.slice();s.roundWindowEnds=s.calendarTemplate.ends.slice();
 // Keep the Magic Weekend in the same calendar slot as 2027.
 const magic=s.fixtures.splice(s.magicRound,1)[0];s.magicRound=s.calendarTemplate.magicRound;s.fixtures.splice(s.magicRound,0,magic);
 for(let i=0;i<s.fixtures.length;i++){const start=s.roundWindowStarts[i],end=s.roundWindowEnds[i];for(let j=0;j<s.fixtures[i].length;j++){const f=s.fixtures[i][j];f.day=start+Math.floor(j*(end-start+1)/s.fixtures[i].length);f.date=calendarDate(s,f.day);f.simulatedDate=true;}}
}

function cupFixtures(s){return s.cup?.rounds.flatMap(r=>r.fixtures??[])??[];}
function ownCupFixture(s){if(!isEmployed(s))return null;return cupFixtures(s).find(f=>!f.result&&f.day<=s.calendar?.day&&[f.h,f.a].includes(s.team))??null;}
function applyCup(s,pack,simulated=false){
 const ids=new Map(s.teams.map(t=>[t.name,t.id]));const add=(name,tier,level)=>{
  if(ids.has(name))return ids.get(name);
  const id=s.teams.length,capacity=tier==='Community'?1000:5000;
  s.teams.push({id,name,colour:'#49749b',secondary:'#f5f0e9',level,cash:level*3000,reputation:level*2,w:0,d:0,l:0,pf:0,pa:0,points:0,squadLimit:25,cupOnly:true,tier,ground:{name:name+' Ground',capacity,factual:false,capacityEstimated:true,ticketPrice:tier==='Community'?8:15,expanded:0,homeGames:0,totalAttendance:0,lastAttendance:0}});
  ids.set(name,id);for(let n=0;n<23;n++){let p=player(s,s.nextId++,id,roles.concat(bench)[n%17],level+int(s,-6,6));p.filler=true;p.cupOnly=true;s.players.push(p);}return id;
 };
 for(const name of pack.firstDraw.flat())add(name,'Community',int(s,35,43));
 for(const x of [...pack.championshipR2,...pack.championshipR3])add(x.name,'Championship',clamp(Math.round(55+(x.pf==null?0:(x.pf-x.pa)/24*.30)),43,65));
 const groups=[[],pack.championshipR2.map(x=>ids.get(x.name)),pack.championshipR3.map(x=>ids.get(x.name)),pack.slR4.map(n=>ids.get(n)),pack.slR5.map(n=>ids.get(n)),[],[],[]];
 if(groups.flat().some(x=>x==null))throw Error('Unmapped Cup entrant');
 s.cup={season:s.season,simulated,groups,champion:null,nextId:1,rounds:pack.roundDates.map((original,i)=>{const day=Math.round((Date.parse(original+'T00:00Z')-Date.parse('2027-01-07T00:00Z'))/86400000),date=calendarDate(s,day);return {date,day,name:['Round 1','Round 2','Round 3','Round 4','Round 5','Quarter-finals','Semi-finals','Final'][i],fixtures:null};})};
 let first=pack.firstDraw;if(simulated){const entries=first.flat();for(let j=entries.length-1;j>0;j--){let k=int(s,0,j);[entries[j],entries[k]]=[entries[k],entries[j]];}first=[];for(let j=0;j<entries.length;j+=2)first.push([entries[j],entries[j+1]]);}s.cup.rounds[0].fixtures=first.map(([h,a])=>makeCupFixture(s,0,ids.get(h),ids.get(a)));
}
function makeCupFixture(s,i,h,a){const r=s.cup.rounds[i];return {id:s.cup.nextId++,stage:'cup',cupRound:i,h,a,day:r.day,date:r.date,neutral:i>=6,venue:i===7?'Wembley Stadium':i===6?'Neutral venue':null,result:null};}
function rescheduleCupClashes(s,round){
 const teams=new Set(round.fixtures.flatMap(f=>[f.h,f.a]));
 const all=s.fixtures.flat();
 for(const f of all.filter(f=>!f.result&&f.day===round.day&&(teams.has(f.h)||teams.has(f.a)))){
  const busy=all.filter(x=>x!==f&&[x.h,x.a].some(id=>id===f.h||id===f.a)).map(x=>x.day).concat(s.cup.rounds.map(r=>r.day),s.calendar?.friendlies?.filter(x=>!x.cancelled&&[x.h,x.a].some(id=>id===f.h||id===f.a)).map(x=>x.day)??[]);
  let newDay=null;for(const gap of [4,3]){for(let d=round.day+1;d<Math.max(...s.roundWindowEnds);d++){if(busy.every(b=>Math.abs(b-d)>=gap)){newDay=d;break;}}if(newDay!=null)break;}
  if(newDay==null)throw Error('No rearrangement date');
  f.originalDate=f.date;f.day=newDay;f.date=calendarDate(s,newDay);f.simulatedRearrangement=true;
  if([f.h,f.a].includes(s.team))s.news.unshift({week:s.week,text:s.teams[f.h].name+' v '+s.teams[f.a].name+' rearranged to '+f.date+' (Challenge Cup clash).'});
 }
}
function cupEconomics(s,f){
 F.ensure(s,roster);const h=s.teams[f.h],a=s.teams[f.a],capacity=f.neutral?(f.cupRound===7?90000:25000):h.ground.capacity;
 const attendance=Math.min(capacity,Math.max(100,Math.round(capacity*(.43+rng(s)*.27)/25)*25)),price=f.neutral?25:h.ground.ticketPrice,gate=attendance*price,homeGate=Math.round(gate*.45),awayGate=homeGate;
 f.finances={attendance,capacity,ticketPrice:price,gate,homeGate,awayGate,neutral:f.neutral,venue:f.venue??h.ground.name};
 F.book(h,'gate',homeGate);F.book(a,'gate',awayGate);F.book(h,'operations',-Math.round(2000+attendance*.7));F.book(a,'travel',-1800);
}
function awardContractTrophy(s,clubId){for(const p of roster(s,clubId))if(p.trophyRise>0&&!p.loan){p.wage=Math.round(p.wage*(1+p.trophyRise/100));if(isEmployed(s)&&clubId===s.team)s.news.unshift({week:s.week,playerId:p.id,action:'player',text:p.name+' receives a trophy-related wage increase.'});}}
function completeCupRound(s,i){
 const round=s.cup.rounds[i];if(round.completed||!round.fixtures.every(f=>f.result))return false;round.completed=true;
 if(i===7){s.cup.champion=winner(round.fixtures[0]);awardContractTrophy(s,s.cup.champion);s.news.unshift({week:s.week,text:s.teams[s.cup.champion].name+' wins the Challenge Cup.'});if(isEmployed(s)&&s.cup.champion===s.team){s.manager.awards.unshift({season:s.season,title:'Challenge Cup winner',club:s.team});s.manager.points+=100;}return true;}
 const pool=round.fixtures.map(winner).concat(s.cup.groups[i+1]);for(let j=pool.length-1;j>0;j--){let k=int(s,0,j);[pool[j],pool[k]]=[pool[k],pool[j]];}
 const next=s.cup.rounds[i+1];next.fixtures=[];for(let j=0;j<pool.length;j+=2)next.fixtures.push(makeCupFixture(s,i+1,pool[j],pool[j+1]));rescheduleCupClashes(s,next);
 const own=next.fixtures.find(f=>[f.h,f.a].includes(s.team));if(own&&isEmployed(s))s.news.unshift({week:s.week,text:'Challenge Cup '+next.name+': '+s.teams[own.h].name+' v '+s.teams[own.a].name+'.'});return true;
}
function processCupDay(s){
 if(!s.cup)return false;
 for(let i=0;i<s.cup.rounds.length;i++){const r=s.cup.rounds[i];if(!r.fixtures||r.completed||r.day>s.calendar.day)continue;
  for(const f of r.fixtures)if(!f.result&&(!isEmployed(s)||![f.h,f.a].includes(s.team)))record(s,f,run(s,startMatch(s,f,false)));
  if(completeCupRound(s,i)){s.calendar.phase='results';s.calendar.lastResultKind='cup';s.calendar.lastCupRound=i;stampNews(s);return true;}
 }
 return false;
}
function finishCup(s){
 const f=cupFixtures(s).find(x=>x.id===s.match?.cupId);if(!f||f.result||!s.match.finished)return false;
 record(s,f,s.match);s.lastMatch=s.match;managerResult(s,f,s.match);selectionReview(s,f,s.match);s.match=null;processCupDay(s);
 s.calendar.phase='results';s.calendar.lastResultKind='cup';s.calendar.lastCupRound=f.cupRound;stampNews(s);return true;
}

function stampNews(s,before=new Set()){if(!s.calendar)return;for(const n of s.news){if(!before.has(n)&&!n.date){n.date=calendarDate(s,s.calendar.day);n.read=false;}}s.news=s.news.slice(0,50);}
function continueCalendar(s){
 prepareCareer(s);const c=ensureCalendar(s);
 if(s.manager.retired)return 'retired';if(s.match)return 'match';
 if(c.phase==='results'){if(s.news.some(n=>!n.read&&n.date===calendarDate(s,c.day)&&n.playerId)){c.phase='news';return 'news';}c.phase='office';return 'results-read';}if(c.phase==='news'){c.phase='office';return 'news-read';}
 if(s.week>=s.fixtures.length&&!s.fixtures.some(r=>r.some(f=>!f.result)))return 'season';
 if(onMatchday(s))return 'matchday';if(processCupDay(s))return 'cup-results';if(dated(s)&&processDatedLeagueDay(s))return 'round-results';
 // CM97/98 skips quiet dates and stops at the next real event or matchday.
 // No fixture is ever played by Done. Date recovery, transfers and board reviews run once per day.
 while(s.week<s.fixtures.length&&c.day<(dated(s)?roundEndDay(s):roundDay(s.week,s))&&!friendlyOnDay(s)&&!ownCupFixture(s)&&!ownDatedFixture(s)){
  const prev=calendarDate(s,c.day),old=new Set(s.news);c.day++;
  for(const p of s.players){const rest=(isEmployed(s)&&p.club===s.team&&s.training==='recovery'?5:4)+Math.max(-1,Math.floor((M.skill(s,p.club,'physio')-12)/4));p.fitness=clamp(p.fitness+rest,0,100);}
  const next=calendarDate(s,c.day);
  const monthChanged=prev.slice(0,7)!==next.slice(0,7);processPlayerDay(s);processLoans(s);finishBackgroundFriendlies(s);processManagement(s,true,monthChanged);processCoaches(s,monthChanged);
  if(c.day%7===3)aiRecruit(s);
  stampNews(s,old);if(s.news.some(n=>!old.has(n))){c.phase='news';return 'news';}if(onMatchday(s))return 'matchday';if(processCupDay(s))return 'cup-results';if(dated(s)&&processDatedLeagueDay(s))return 'round-results';
 }
 return 'matchday';
}
function playCalendarBye(s){if(s.manager?.retired||!onMatchday(s)||friendlyOnDay(s)||ownCupFixture(s)||s.match||isEmployed(s)&&s.fixtures[s.week]?.some(f=>f.h===s.team||f.a===s.team))return false;return simRound(s);}
function finishRound(s,round){for(const p of s.players){const rest=isEmployed(s)&&p.club===s.team&&s.training==='recovery'?32:25;if(!s.calendar)p.fitness=clamp(p.fitness+rest,0,100);if(!s.calendar&&p.injury>0)p.injury--;if(!s.calendar&&(p.suspension??0)>0&&round.some(f=>f.h===p.club||f.a===p.club))p.suspension--;if(isEmployed(s)&&p.club===s.team&&s.training==='skills'&&p.age<27&&rng(s)<clamp(.12+(M.skill(s,p.club,'coach')-12)*.012,.05,.25)&&rating(p)<p.potential){const k=pick(s,attrs);p[k]=clamp(p[k]+1,1,20);p.ability=clamp(p.ability+1,20,p.potentialAbility);}}F.settleRound(s,dated(s)&&s.calendar?round.filter(f=>f.result):round,roster);if(s.format==='sl2027'&&s.week<s.regularRounds){const played=new Set(round.flatMap(x=>[x.h,x.a]));for(const t of s.teams)if(!t.cupOnly&&!played.has(t.id)){const pts=s.week===s.magicRound?1:2;t.points+=pts;t.byePoints=(t.byePoints??0)+pts;}}s.week++;processLoans(s);appendPlayoffs(s);if(!s.calendar&&s.week%3===0)aiRecruit(s);processManagement(s);if(!s.calendar)s.lineup=repairLineup(s);if(s.calendar){s.calendar.phase="results";s.calendar.lastResultKind="league";s.calendar.lastRoundIndex=s.week-1;if(!dated(s)){delete s.calendar.lastLeagueResults;delete s.calendar.lastLeagueResultsDay;}stampNews(s);}else s.news=s.news.slice(0,30);return true;}

function ownDatedFixture(s){
 if(!dated(s)||!isEmployed(s))return null;
 let fixtures=s.fixtures.flatMap((r,i)=>r.map(f=>({f,i}))).filter(({f,i})=>!f.result&&[f.h,f.a].includes(s.team)&&fixtureDay(s,f,i)<=s.calendar.day).sort((a,b)=>fixtureDay(s,a.f,a.i)-fixtureDay(s,b.f,b.i));return fixtures[0]?.f??null;
}
function bookDelayed(s,f){if(f.lateSettled)return;const h=s.teams[f.h],away=s.teams[f.a],a=f.finances?.attendance??0;F.book(h,'gate',f.finances?.homeGate??0);F.book(away,'gate',f.finances?.awayGate??0);F.book(h,'merchandise',a*.65);F.book(h,'operations',-(6500+a*1.1));F.book(away,'travel',-(3500+(/Catalans|Toulouse/.test(h.name+' '+away.name)?4500:0)));for(const [i,t] of [[0,h],[1,away]])if(f.result[i]>f.result[1-i])F.book(t,'bonuses',-(2000+t.level*12));f.lateSettled=true;}
function processDatedLeagueDay(s,ownPlayed=[]){
 if(!dated(s))return false;
 // Publish scores on the date they were played, not only on round completion.
 const played=ownPlayed.slice();
 for(let i=0;i<s.fixtures.length;i++)for(let k=0;k<s.fixtures[i].length;k++){const f=s.fixtures[i][k];if(!f.result&&fixtureDay(s,f,i)<=s.calendar.day&&(!isEmployed(s)||![f.h,f.a].includes(s.team))){record(s,f,run(s,startMatch(s,f,false)));if(i<s.week)bookDelayed(s,f);played.push([i,k]);}}
 const publish=()=>{if(!played.length)return false;s.calendar.phase='results';s.calendar.lastResultKind='league';s.calendar.lastLeagueResults=played;s.calendar.lastLeagueResultsDay=s.calendar.day;s.calendar.lastRoundIndex=played[0][0];stampNews(s);return true;};
 if(s.week>=s.fixtures.length){if(s.week===s.regularRounds&&s.fixtures.length===s.regularRounds&&s.fixtures.every(r=>r.every(f=>f.result)))appendPlayoffs(s);return publish();}
 const round=s.fixtures[s.week],end=roundEndDay(s);
 if(s.calendar.day>=end&&round.every(f=>f.result||fixtureDay(s,f,s.week)>end)){finishRound(s,round);if(!played.length){delete s.calendar.lastLeagueResults;delete s.calendar.lastLeagueResultsDay;}else publish();return true;}return publish();
}
function advanceDated(s){
 if(!s.match?.finished)return false;
 const f=ownDatedFixture(s);if(!f||f.h!==s.match.h||f.a!==s.match.a)return false;
 const i=s.fixtures.findIndex(r=>r.includes(f));record(s,f,s.match);if(i<s.week)bookDelayed(s,f);s.lastMatch=s.match;managerResult(s,f,s.match);selectionReview(s,f,s.match);s.match=null;
 s.calendar.phase='results';s.calendar.lastResultKind='league';s.calendar.lastRoundIndex=i;stampNews(s);
 processDatedLeagueDay(s,[[i,s.fixtures[i].indexOf(f)]]);return true;
}
function advance(s){if(s.match?.stage==='cup')return finishCup(s);if(s.match?.stage==='friendly')return finishFriendly(s);if(s.calendar&&dated(s))return advanceDated(s);const round=s.fixtures[s.week];if(!round)return false;const f=isEmployed(s)?round.find(x=>x.h===s.team||x.a===s.team):null;if(f){if(!s.match?.finished)return false;record(s,f,s.match);s.lastMatch=s.match;managerResult(s,f,s.match);if(s.calendar)selectionReview(s,f,s.match);s.match=null;}else if(s.match)return false;for(const z of round){if(!z.result)record(s,z,run(s,startMatch(s,z,false)));}return finishRound(s,round);}
function simRound(s){if(s.manager?.retired)return false;const round=s.fixtures[s.week];if(!round)return false;const f=s.calendar&&dated(s)?ownDatedFixture(s):isEmployed(s)?round.find(x=>x.h===s.team||x.a===s.team):null;if(f){if(!s.match)s.match=startMatch(s,f);run(s,s.match);}else if(s.calendar&&dated(s))return processDatedLeagueDay(s);return advance(s);}
function aiRecruit(s){
  const buyers=s.teams.filter(t=>!t.cupOnly&&(!isEmployed(s)||t.id!==s.team)).sort((a,b)=>a.points-b.points||a.level-b.level);
  for(const t of buyers){
    const ps=roster(s,t.id),wages=ps.reduce((n,p)=>n+p.wage,0);
    if(ps.length>=Math.min(32,t.squadLimit??32)||t.cash<40000||rng(s)>(ps.length<25?.6:.22))continue;
    const needs=[...new Set(roles)].map(r=>({r,best:Math.max(0,...ps.filter(p=>p.role===r).map(p=>rating(p)))})).sort((a,b)=>a.best-b.best);
    const weak=needs[0],options=s.players.filter(p=>(!isEmployed(s)||p.club!==s.team)&&p.club!==t.id&&!s.teams[p.club]?.cupOnly&&!p.loan&&p.role===weak.r&&rating(p)>weak.best+2&&(p.club<0||roster(s,p.club).length>24)&&wages+p.wage<(t.wageBudget??65000));
    const target=options.sort((a,b)=>(rating(b)-rating(a))*1000+((b.reputation??100)-(a.reputation??100))*11+(a.value-b.value)*.035)[0];
    if(!target)continue;
    const fee=target.club<0?Math.round(target.value*.08):target.value;
    if(fee>t.cash*.35)continue;
    if(target.club>=0)F.book(s.teams[target.club],'transferIn',fee);
    F.book(t,'transferOut',-fee);M.logTransfer(s,target,target.club,t.id,fee,'Transfer');target.club=t.id;target.contract=3;M.resetContract(target,s.season);target.settled=58;if(isEmployed(s)&&s.shortlist?.includes(target.id))s.news.unshift({week:s.week,text:'Shortlist alert: '+t.name+' has signed '+target.name+'.'});
    s.news.unshift({week:s.week,playerId:target.id,action:'player',text:t.name+' signs '+target.name+' ('+target.role+').'});
  }
}
function renew(s,id){if(!isEmployed(s))return "You are not managing a club.";
 const p=getP(s,id);if(!p||p.club!==s.team||p.loan)return 'Not your contracted player.';
 if(p.contract>=4)return 'Contract already secured.';
 const cost=Math.round(p.wage*2);
 if(s.teams[s.team].cash<cost)return 'Insufficient funds.';
 F.book(s.teams[s.team],'settlements',-cost);p.contract=4;p.morale=clamp(p.morale+5,20,100);return true;
}
function prepareCareer(s){
 s.manager??={name:'Manager',reputation:35,points:0,matches:0,wins:0,clubs:[{club:s.team,from:s.season}],awards:[]};s.retired??=[];s.manager.employed??=true;s.manager.holiday??=false;s.manager.retired??=false;
 s.format??='classic';s.regularRounds??=s.fixtures.length;s.magicRound??=-1;s.shortlist??=[];s.scouting??=[];s.reports??={};s.negotiations??=[];s.transferListings??=[];s.financeHistory??=[];s.board??={confidence:70,expectation:Math.min(s.teams.length,Math.max(1,s.teams[s.team].previousPerformance?.rank??Math.round((85-s.teams[s.team].level)*.63))),lastReview:0};
 s.captain??=null;s.kicker??=null;s.autoSubs??=true;F.ensure(s,roster);M.ensure(s);s.transferHistory??=[];for(const t of s.teams){t.wageBudget??=Math.ceil(roster(s,t.id).reduce((n,p)=>n+p.wage,0)*1.17/1000)*1000;}
 for(const p of s.players){P.ensure(p,rating);p.suspension??=0;p.winBonus??=0;p.career??=[];p.points??=4*(p.tries??0)+2*(p.goals??0)+(p.dropGoals??0)+(p.doubleDropGoals??0);}
 return s;
}

function staffCandidates(s,role){prepareCareer(s);return isEmployed(s)?M.candidates(s,role):[];}
function hireStaff(s,role,id){if(!isEmployed(s)||s.match)return 'Staff changes unavailable.';prepareCareer(s);const t=s.teams[s.team],old=t.staff.find(x=>x.role===role),fresh=M.candidates(s,role).find(x=>x.id===id);
 if(!fresh)return 'Candidate unavailable.';if(old&&s.scouting.some(x=>x.staffId===old.id))return 'Wait until the scout finishes the assignment.';const cost=fresh.wage*2+(old?.wage??0)*4;if(t.cash<cost+50000||M.wages(t)-(old?.wage??0)+fresh.wage>12000)return 'The board refuses the expenditure.';F.book(t,'settlements',-cost);t.staff=t.staff.filter(x=>x.role!==role).concat(fresh);t.staffSerial++;s.news.unshift({week:s.week,text:fresh.name+' joins the staff as '+M.roles.find(x=>x[0]===role)[1]+'.'});return true;}
function dismissStaff(s,role){if(!isEmployed(s)||s.match)return 'Staff changes unavailable.';prepareCareer(s);const t=s.teams[s.team],old=t.staff.find(x=>x.role===role);if(!old)return 'Position already vacant.';if(s.scouting.some(x=>x.staffId===old.id))return 'Wait until the scout finishes the assignment.';if(t.cash<old.wage*4)return 'Insufficient funds for settlement.';F.book(t,'settlements',-old.wage*4);t.staff=t.staff.filter(x=>x.role!==role);s.news.unshift({week:s.week,text:old.name+' leaves the staff.'});return true;}
function assistantAdvice(s){prepareCareer(s);if(!isEmployed(s))return null;const squad=roster(s,s.team),availablePlayers=squad.filter(available),score=M.skill(s,s.team,'assistant');const best=[...new Set(roles)].sort((a,b)=>Math.max(0,...availablePlayers.filter(p=>p.role===a).map(p=>rating(p,a)))-Math.max(0,...availablePlayers.filter(p=>p.role===b).map(p=>rating(p,b))))[0];return {skill:score,weakRole:best,unavailable:squad.length-availablePlayers.length,tired:availablePlayers.filter(p=>p.fitness<75).length,recommend:score>=15&&availablePlayers.some(p=>p.fitness<75)?'Recovery':score>=12?'Best available squad':'Review squad manually'};}

function managerResult(s,f,m){prepareCareer(s);const i=f.h===s.team?0:1,diff=m.score[i]-m.score[1-i],opponent=s.teams[i?f.h:f.a];s.manager.matches++;if(diff>0)s.manager.wins++;const difficulty=(opponent.level-s.teams[s.team].level)*.12;const importance=f.stage==='grandfinal'?2:f.stage==='semi'?1.6:f.stage==='eliminator'?1.35:1;const earned=Math.round((diff>0?10+Math.max(-3,difficulty):diff===0?4:Math.max(0,2+difficulty))*importance);s.manager.points+=earned;s.manager.reputation=clamp(s.manager.reputation+(diff>0?.6:diff===0?.1:-.28),0,100);}
function jobOffers(s){
 const seasonBreak=s.week>=s.fixtures.length;
 if(s.manager?.retired||!seasonBreak&&!s.calendar)return [];
 return s.teams.filter(t=>!t.cupOnly&&t.id!==s.team&&(seasonBreak||t.coach==null)).map(t=>{
 const rank=table(s).findIndex(q=>q.id===t.id)+1,disappoint=rank>(t.previousPerformance?.rank??Math.round((85-t.level)*.6))+1;
 return {id:t.id,rank,available:!seasonBreak||disappoint||s.manager.reputation>=t.level-25,interest:clamp(Math.round(s.manager.reputation-(t.level-45)+(disappoint||(s.calendar&&t.coach==null)?16:0)),0,100)};
 }).filter(t=>t.available).sort((a,b)=>b.interest-a.interest);
}
function changeJob(s,id){
 if(id===s.team||s.match)return 'Job unavailable.';
 const offer=jobOffers(s).find(x=>x.id===id);if(!offer||offer.interest<25)return 'Club not interested yet.';
 if(s.week>=s.fixtures.length){s.pendingJob=id;s.news.unshift({week:s.week,text:'New job accepted with '+s.teams[id].name+'. Start the next season there.'});return true;}
 if(!s.calendar||s.teams[id].coach!=null)return 'The position is filled.';
 const old=s.teams[s.team];if(isEmployed(s)){old.coachSerial=old.coach?.serial??old.coachSerial??1;old.coach=null;old.appointDay=s.calendar.day+3;const tenure=s.manager.clubs.at(-1);tenure.to=s.season;tenure.toDate=calendarDate(s,s.calendar.day);}
 s.team=id;s.manager.employed=true;s.manager.holiday=false;s.manager.clubs.push({club:id,from:s.season,fromDate:calendarDate(s,s.calendar.day)});s.board={confidence:70,expectation:s.teams[id].previousPerformance?.rank??Math.max(1,Math.round((85-s.teams[id].level)*.6)),lastReview:s.week};s.calendar.monthCash=s.teams[id].cash;
 s.captain=null;s.kicker=null;s.lineup=Array(17).fill(null);s.tactics={attack:'balanced',defence:'balanced',kick:'territory'};
 for(const n of s.negotiations)if(['club','counter','contract','player','loanReview'].includes(n.status))n.status='expired';s.scouting=[];s.shortlist=[];s.reports={};for(const l of s.transferListings)if(['listed','offer'].includes(l.status))l.status='expired';s.lastMatch=null;
 s.news.unshift({week:s.week,action:'club',clubId:id,text:'You have been appointed manager of '+s.teams[id].name+'.'});return true;
}
function shortlist(s,id){if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);if(s.shortlist.includes(id)){s.shortlist=s.shortlist.filter(x=>x!==id);return false;}if(s.shortlist.length>=16)return 'Shortlist is full (16).';s.shortlist.push(id);return true;}
function scout(s,id,role=null){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const p=getP(s,id);if(!p||p.club===s.team)return 'Not a recruitment target.';if(s.scouting.some(x=>x.id===id))return 'Scout report already requested.';if(s.scouting.length>=5)return 'All five scouts are busy.';const staff=M.pickScout(s,p,role);if(!staff)return 'No available scout for this player.';s.scouting.push({id,staffId:staff.id,staffName:staff.name,staffSkill:staff.skill,...dueFields(s,staff.skill>=17?1:2),season:s.season});s.news.unshift({week:s.week,text:staff.name+' assigned to '+p.name+'.'});return true;}
function approach(s,id,fee,exchangeId=null){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const p=getP(s,id),t=s.teams[s.team];if(!p||p.club===s.team||p.loan)return 'Invalid recruitment target.';if(s.negotiations.some(n=>n.id===id&&['club','counter','contract','player','loanReview'].includes(n.status)))return 'An active negotiation already exists.';fee=Math.round(Number(fee));if(!Number.isFinite(fee)||fee<0||fee>t.cash)return 'Invalid offer or insufficient funds.';const swap=exchangeId==null?null:getP(s,Number(exchangeId));if(exchangeId!=null&&(!swap||p.club<0||swap.club!==s.team||swap.loan||s.negotiations.some(n=>['club','counter','contract','player'].includes(n.status)&&n.exchangeId===swap.id)))return 'Invalid part-exchange player.';const n={id,from:p.club,exchangeId:swap?.id??null,fee:p.club<0?0:fee,status:p.club<0?'contract':'club',...dueFields(s),season:s.season,asking:null,wage:p.wage,term:3,bonus:Math.round(p.wage*.035/10)*10};s.negotiations.push(n);s.news.unshift({week:s.week,text:p.club<0?'Contract talks opened with '+p.name+'.':'Bid submitted for '+p.name+'.'});return true;}
function requestLoan(s,id,options={}){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const p=getP(s,id);if(!p||p.club<0||p.club===s.team||p.loan)return 'This player is not available for a loan.';if(s.negotiations.some(n=>n.id===id&&['club','counter','contract','player','loanReview'].includes(n.status)))return 'Negotiation already active.';const term=Math.round(Number(options.term??6)),share=Math.round(Number(options.share??50)),parentAllowed=options.parentAllowed!==false;if(![4,6,8,12,16].includes(term)||![25,50,75,100].includes(share))return 'Select valid duration and wage share.';const t=s.teams[s.team];if(t.loanSeason===s.season&&t.loanCount>=5)return 'Maximum five loan arrivals this season.';s.negotiations.push({id,from:p.club,status:'loanReview',...dueFields(s),season:s.season,fee:0,wage:Math.round(p.wage*share/100),term,share,parentAllowed,explicit:options.term!=null});s.news.unshift({week:s.week,text:'Requested a '+term+'-round loan for '+p.name+'.'});return true;}
function returnLoan(s,p){if(!p.loan)return false;const parent=p.loan.parent;M.logTransfer(s,p,p.club,parent,0,'Loan return');p.club=parent;p.wage=p.loan.originalWage;p.loan=null;p.settled=78;if(!s.calendar)s.lineup=repairLineup(s);s.news.unshift({week:s.week,text:p.name+' returns to '+s.teams[parent].name+' after loan.'});return true;}
function cancelLoan(s,id){if(!isEmployed(s))return "You are not managing a club.";const p=getP(s,id);if(!p||!p.loan||p.club!==s.team&&p.loan.parent!==s.team)return 'No active loan.';if(p.loan.explicit&&s.calendar){p.loan.returnDay=s.calendar.day+1;s.news.unshift({week:s.week,text:p.name+' will return from loan tomorrow.'});return true;}return returnLoan(s,p);}
function processLoans(s){for(const p of s.players)if(p.loan&&(p.loan.season!==s.season||p.loan.returnWeek<=s.week||p.loan.returnDay!=null&&s.calendar?.day>=p.loan.returnDay))returnLoan(s,p);}
function offerRenewal(s,id){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";
 prepareCareer(s);const p=getP(s,id);if(!p||p.club!==s.team||p.loan)return 'Not your contracted player.';
 if(s.negotiations.some(n=>n.id===id&&['club','counter','contract','player','loanReview'].includes(n.status)))return 'An active negotiation already exists.';
 s.negotiations.push({id,from:p.club,fee:0,renewal:true,status:'contract',...dueFields(s),season:s.season,wage:Math.round(p.wage*1.04/50)*50,term:p.age>30?2:3,bonus:Math.round(p.wage*.035/10)*10});
 return true;
}
function releasePlayer(s,id){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";
 const p=getP(s,id),t=s.teams[s.team];if(!p||p.club!==s.team||p.loan||roster(s,s.team).length<=22)return 'Keep at least 22 squad players.';
 const fee=Math.round(p.wage*p.contract*52*.5);if(t.cash<fee)return 'Insufficient funds to pay the contract settlement.';
 F.book(t,'settlements',-fee);p.club=-1;p.contract=1;p.settled=0;if(!s.calendar)s.lineup=repairLineup(s);s.news.unshift({week:s.week,text:p.name+' released; settlement £'+fee.toLocaleString('en-GB')+'.'});return true;
}
function counterBid(s,id,fee){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const n=s.negotiations.find(n=>n.id===id&&n.status==='counter');if(!n)return 'No counter-offer.';fee=Math.round(Number(fee));if(!Number.isFinite(fee)||fee<0||fee>s.teams[s.team].cash)return 'Invalid offer or insufficient funds.';n.fee=fee;n.status='club';Object.assign(n,dueFields(s));n.season=s.season;return true;}
function contractOffer(s,id,wage,term,bonus=null,extras={}){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const n=s.negotiations.find(n=>n.id===id&&n.status==='contract'),p=getP(s,id);if(!n||!p)return 'No contract talks.';wage=Math.round(Number(wage));term=Math.round(Number(term));if(!Number.isFinite(wage)||!Number.isFinite(term)||wage<100||wage>10000||term<1||term>5)return 'Enter a valid wage and 1–5 year term.';bonus=bonus==null?(n.bonus??0):Math.round(Number(bonus));if(!Number.isFinite(bonus)||bonus<0||bonus>1000)return 'Invalid win bonus.';const tryBonus=Number(extras.tryBonus??0),goalBonus=Number(extras.goalBonus??0),trophyRise=Number(extras.trophyRise??0);if(![tryBonus,goalBonus,trophyRise].every(Number.isFinite)||tryBonus<0||tryBonus>500||goalBonus<0||goalBonus>250||trophyRise<0||trophyRise>15)return 'Invalid performance bonuses.';n.offerWage=wage;n.offerTerm=term;n.offerBonus=bonus;n.offerExtras={tryBonus:Math.round(tryBonus),goalBonus:Math.round(goalBonus),trophyRise:Math.round(trophyRise),bigClubRelease:!!extras.bigClubRelease,freeExpiry:!!extras.freeExpiry};n.status='player';Object.assign(n,dueFields(s));n.season=s.season;return true;}
function withdraw(s,id){if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const n=s.negotiations.find(x=>x.id===id&&['club','counter','contract','player','loanReview'].includes(x.status));if(!n)return false;n.status='withdrawn';return true;}
function listSale(s,id,price=null,kind='sale'){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const p=getP(s,id);if(!p||p.club!==s.team||p.loan||roster(s,s.team).length<=22)return 'Keep at least 22 players.';if(s.transferListings.some(x=>x.id===id&&['listed','offer'].includes(x.status)))return 'Player already listed.';price=price==null?p.value:Math.round(Number(price));if(!Number.isFinite(price)||price<0||price>10000000)return 'Invalid asking price.';if(kind==='loan')price=0;else p.askingPrice=price;s.transferListings.push({id,kind,status:'listed',asking:price,...dueFields(s),season:s.season});s.news.unshift({week:s.week,text:p.name+(kind==='loan'?' made available for loan.':' made available for transfer.')});return true;}

function saleDecision(s,id,action,price=null){if(!isEmployed(s)||s.match)return 'Transfer decisions unavailable.';const l=s.transferListings.find(x=>x.id===id&&['listed','offer'].includes(x.status)),p=getP(s,id);if(!l||!p||p.club!==s.team)return 'Listing unavailable.';if(action==='remove'){l.status='withdrawn';delete p.askingPrice;return true;}if(action==='decline'){l.status='listed';l.due=s.week+1;if(s.calendar)l.dueDay=s.calendar.day+4;return true;}if(action==='price'){price=Math.round(Number(price));if(!Number.isFinite(price)||price<0||price>10000000)return 'Invalid asking price.';p.askingPrice=l.asking=price;l.status='listed';Object.assign(l,dueFields(s));return true;}return false;}

function acceptSale(s,id){if(s.match)return 'Finish the match first.';if(!isEmployed(s))return "You are not managing a club.";prepareCareer(s);const l=s.transferListings.find(x=>x.id===id&&x.status==='offer'),p=getP(s,id);if(!l||!p||p.club!==s.team)return 'Offer no longer available.';const b=s.teams[l.buyer],t=s.teams[s.team];if(!b||b.cash<l.fee||roster(s,s.team).length<=22||roster(s,b.id).length>=(b.squadLimit??32)||roster(s,b.id).reduce((n,x)=>n+x.wage,0)+(l.kind==='loan'?Math.round(p.wage*.5):p.wage)>b.wageBudget)return 'Transfer no longer possible.';if(l.kind==='loan'){const wage=Math.round(p.wage*.5);if(roster(s,b.id).length>=(b.squadLimit??32)||roster(s,b.id).reduce((n,x)=>n+x.wage,0)+wage>b.wageBudget)return 'Borrowing club can no longer afford the loan.';M.logTransfer(s,p,p.club,b.id,0,'Loan',{term:6,share:50});p.loan={parent:p.club,originalWage:p.wage,season:s.season,returnWeek:s.week+6,parentAllowed:false,explicit:true};p.club=b.id;p.wage=wage;p.settled=60;l.status='completed';s.news.unshift({week:s.week,text:p.name+' joins '+b.name+' on loan.'});return true;}F.book(b,'transferOut',-l.fee);F.book(t,'transferIn',l.fee);M.logTransfer(s,p,p.club,b.id,l.fee,'Transfer');p.club=b.id;p.contract=3;M.resetContract(p,s.season);delete p.askingPrice;p.settled=58;if(!s.calendar)s.lineup=repairLineup(s);l.status='completed';s.news.unshift({week:s.week,text:b.name+' signed '+p.name+' for £'+l.fee.toLocaleString('en-GB')+'.'});return true;}
function completeTransfer(s,n,p){
 const t=s.teams[s.team];if(n.renewal){if(p.club!==s.team||roster(s,s.team).reduce((n,x)=>n+x.wage,0)-p.wage+n.offerWage>(t.wageBudget??75000))return false;p.wage=n.offerWage;p.contract=n.offerTerm;M.resetContract(p,s.season);p.winBonus=n.offerBonus??0;Object.assign(p,n.offerExtras??{});p.morale=clamp(p.morale+5,0,100);return true;}const swap=n.exchangeId!=null?getP(s,n.exchangeId):null;if(n.exchangeId!=null&&(!swap||swap.club!==s.team||swap.loan||p.club<0))return false;if(t.cash<n.fee||(!swap&&roster(s,s.team).length>=(t.squadLimit??32))||roster(s,s.team).reduce((a,x)=>a+x.wage,0)+n.offerWage-(swap?.wage??0)>(t.wageBudget??75000)||p.club!==n.from)return false;
 if(p.club>=0){if(!swap&&roster(s,p.club).length<=22&&!(p.bigClubRelease&&s.season>(p.contractStart??s.season)&&t.level>=s.teams[p.club].level+9))return false;F.book(s.teams[p.club],'transferIn',n.fee);}
 F.book(t,'transferOut',-n.fee);if(swap){M.logTransfer(s,swap,s.team,n.from,0,'Part exchange',{exchangeFor:p.id});swap.club=n.from;swap.contract=3;M.resetContract(swap,s.season);swap.settled=58;s.shortlist=s.shortlist.filter(x=>x!==swap.id);}M.logTransfer(s,p,n.from,s.team,n.fee,swap?'Part exchange':'Transfer',swap?{exchangeFor:swap.id}:{});p.club=s.team;p.wage=n.offerWage;p.contract=n.offerTerm;M.resetContract(p,s.season);p.winBonus=n.offerBonus??0;Object.assign(p,n.offerExtras??{});p.settled=55;p.morale=77;s.shortlist=s.shortlist.filter(x=>x!==p.id);if(!s.calendar)s.lineup=repairLineup(s);return true;
}

function releaseClauseReview(s){
 if(!isEmployed(s)||s.match)return false;const t=s.teams[s.team];
 const targets=roster(s,t.id).filter(p=>p.bigClubRelease&&!p.loan&&s.season>(p.contractStart??s.season)&&p.morale<85).sort((a,b)=>rating(b)-rating(a));
 for(const p of targets){const buyers=s.teams.filter(b=>!b.cupOnly&&b.id!==t.id&&b.level>=t.level+9&&b.cash>=p.value&&roster(s,b.id).length<(b.squadLimit??32)&&roster(s,b.id).reduce((n,x)=>n+x.wage,0)+p.wage<=b.wageBudget&&rating(p)>=b.level-4);
  if(!buyers.length||rng(s)>.15)continue;const b=buyers.sort((a,b)=>b.level-a.level)[0],fee=p.value;F.book(b,'transferOut',-fee);F.book(t,'transferIn',fee);M.logTransfer(s,p,t.id,b.id,fee,'Release clause');p.club=b.id;p.contract=3;M.resetContract(p,s.season);p.settled=60;s.news.unshift({week:s.week,playerId:p.id,action:'player',text:b.name+' has activated '+p.name+"’s big-club release clause."});return true;
 }return false;
}

function processManagement(s,dayOnly=false,monthChanged=false){
 prepareCareer(s);if(!isEmployed(s))return;
 for(const sc of s.scouting.filter(x=>x.season===s.season&&dueNow(s,x))){
  const p=getP(s,sc.id);if(!p)continue;
  const suitability=rating(p),uncertainty=Math.max(1,int(s,2,5)-Math.floor(((sc.staffSkill??12)-12)/3)),estimate=clamp(suitability+int(s,-uncertainty,uncertainty),1,99);
  const target=s.teams[s.team].level;
  s.reports[p.id]={round:s.week,scout:sc.staffName??'Club scout',estimate,range:[Math.max(1,estimate-uncertainty),Math.min(99,estimate+uncertainty)],verdict:estimate>=target+4?'Highly recommended':estimate>=target-4?'Recommended':'Squad depth',potential:p.age<24&&p.potentialAbility>p.ability+15?'Good development prospects':'Limited growth expected'};
  s.news.unshift({week:s.week,playerId:p.id,action:'player',text:'Scout report: '+p.name+' — '+s.reports[p.id].verdict+'.'});
 }
 s.scouting=s.scouting.filter(x=>x.season!==s.season||!dueNow(s,x));
 for(const n of s.negotiations.filter(x=>x.season===s.season&&dueNow(s,x))){
  const p=getP(s,n.id);if(!p||p.club!==n.from){if(['club','counter','contract','player','loanReview'].includes(n.status)){n.status='unavailable';s.news.unshift({week:s.week,text:'Transfer target is no longer available.'});}continue;}
  if(n.status==='loanReview'){const seller=s.teams[p.club],t=s.teams[s.team],cover=roster(s,p.club).filter(x=>x.role===p.role).length;const permitted=(t.loanSeason!==s.season||(t.loanCount??0)<5)&&roster(s,p.club).length>23&&cover>=2&&roster(s,s.team).length<(t.squadLimit??32)&&roster(s,s.team).reduce((sum,x)=>sum+x.wage,0)+n.wage<t.wageBudget;if(permitted&&rng(s)<(.72+(n.share??50)*.002)){p.loan={parent:p.club,originalWage:p.wage,season:s.season,returnWeek:s.week+n.term,parentAllowed:n.parentAllowed!==false,explicit:!!n.explicit};M.logTransfer(s,p,p.club,s.team,0,'Loan',{term:n.term,share:n.share??50});p.club=s.team;p.wage=n.wage;p.settled=60;t.loanCount=t.loanSeason===s.season?(t.loanCount??0)+1:1;t.loanSeason=s.season;n.status='loaned';s.news.unshift({week:s.week,text:'Loan agreed: '+p.name+' for '+n.term+' rounds.'});}else{n.status='rejected';s.news.unshift({week:s.week,text:seller.name+' declined the requested loan.'});}}
  else if(n.status==='club'){
   const seller=s.teams[p.club],count=roster(s,p.club).filter(x=>x.role===p.role).length;
   const release=p.bigClubRelease&&s.season>(p.contractStart??s.season)&&s.teams[s.team].level>=seller.level+9;const minimum=release?p.value:Math.round((p.askingPrice??p.value)*(count<2?1.35:count>3?.85:1.00)/1000)*1000;
   const swap=n.exchangeId!=null?getP(s,n.exchangeId):null;if(n.exchangeId!=null&&(!swap||swap.club!==s.team||swap.loan)){n.status='unavailable';continue;}if(swap&&roster(s,p.club).reduce((sum,q)=>sum+q.wage,0)-p.wage+swap.wage>seller.wageBudget){n.status='rejected';s.news.unshift({week:s.week,text:seller.name+' cannot afford the exchange player’s wage.'});continue;}const exchangeCredit=swap?Math.round(swap.value*.85):0;n.asking=Math.max(0,minimum-exchangeCredit);
   if(roster(s,p.club).length<=22&&!release&&!swap){n.status='rejected';s.news.unshift({week:s.week,text:seller.name+' will not sell '+p.name+' due to squad needs.'});}
   else if(n.fee+exchangeCredit<minimum*.65){n.status='rejected';s.news.unshift({week:s.week,text:seller.name+' rejected your bid for '+p.name+'.'});}
   else if(n.fee<n.asking){n.status='counter';s.news.unshift({week:s.week,playerId:p.id,action:'offers',text:seller.name+' requests £'+n.asking.toLocaleString('en-GB')+' for '+p.name+'.'});}
   else{const interest=s.teams[s.team].level-seller.level+(p.age>29?4:0)+(count>3?3:0)+((s.teams[s.team].reputation??s.teams[s.team].level*2)-(p.reputation??p.ability))/35;if(interest< -14&&rng(s)<.65){n.status='rejected';s.news.unshift({week:s.week,text:p.name+' is not interested in moving.'});}else{n.status='contract';n.wage=Math.round(p.wage*(1.04+Math.max(0,-interest)*.006)/50)*50;n.term=p.age>30?2:3;s.news.unshift({week:s.week,playerId:p.id,action:'offers',text:'Club accepts bid for '+p.name+'. Negotiate personal terms.'});}}
  }else if(n.status==='player'){
   const x=n.offerExtras??{},concession=Math.min(n.wage*.10,(x.tryBonus??0)*.4+(x.goalBonus??0)*.4+n.wage*(x.trophyRise??0)/100*.15+(x.bigClubRelease?n.wage*.025:0)+(x.freeExpiry?n.wage*.015:0));if(n.offerWage+concession<n.wage||n.offerTerm<n.term-1||(n.offerBonus??0)<(n.bonus??0)){n.status='contract';n.wage=Math.round(n.wage*1.01/50)*50;s.news.unshift({week:s.week,playerId:p.id,action:'offers',text:p.name+' declined your personal terms; talks remain open.'});}
   else if(completeTransfer(s,n,p)){n.status='completed';s.news.unshift({week:s.week,text:(n.renewal?'Renewed ':'Signed ')+p.name+' on a '+n.offerTerm+'-year deal.'});}else{n.status='rejected';s.news.unshift({week:s.week,text:'Signing could not be completed within your wage or transfer budget.'});}
  }
 }
 for(const l of s.transferListings.filter(x=>x.status==='listed'&&x.season===s.season&&dueNow(s,x))){const p=getP(s,l.id);if(!p||p.club!==s.team){l.status='unavailable';continue;}const buyers=s.teams.filter(t=>!t.cupOnly&&t.id!==s.team&&t.cash>(l.kind==='loan'?5000:p.value*.75)&&roster(s,t.id).length<(t.squadLimit??32)&&roster(s,t.id).filter(q=>q.role===p.role).length<=3).sort((a,b)=>b.cash-a.cash);if(buyers.length){l.status='offer';l.buyer=buyers[0].id;l.fee=l.kind==='loan'?0:Math.round(Math.min(l.asking??p.value,p.value*(.68+rng(s)*.18))/1000)*1000;s.news.unshift({week:s.week,playerId:p.id,action:'offers',text:l.kind==='loan'?buyers[0].name+' requests a six-round loan for '+p.name+'.':buyers[0].name+' offers £'+l.fee.toLocaleString('en-GB')+' for '+p.name+'.'});}else {l.due=s.week+2;if(s.calendar)l.dueDay=s.calendar.day+4;}}
 if(s.calendar?monthChanged:(!dayOnly&&s.week%4===0)){releaseClauseReview(s);for(const p of s.players){const form=p.form.length?p.form.reduce((n,x)=>n+x,0)/p.form.length:6.5;p.reputation=clamp((p.reputation??p.ability)+(form-6.4)*.4,10,200);const ageFactor=p.age<24?1.25:p.age>31?.62:1,termFactor=.7+Math.min(4,p.contract)*.11,quality=(p.ability/2*.65+rating(p)*.35);p.value=Math.max(5000,Math.round(quality**2*11*ageFactor*termFactor*(.84+.16*(form/6.5))/1000)*1000);}const rank=table(s).findIndex(t=>t.id===s.team)+1,t=s.teams[s.team],balance=t.cash,rankDiff=(s.week===0?0:s.board.expectation-rank);s.board.confidence=clamp(s.board.confidence+clamp(rankDiff,-6,6)+(balance<0?-10:balance<100000?-4:2),0,100);s.board.lastReview=s.week;if(s.calendar){s.board.lastReviewDate=calendarDate(s,s.calendar.day);s.board.monthNet=balance-(s.calendar.monthCash??balance);s.calendar.monthCash=balance;}if(s.board.confidence<35)s.news.unshift({week:s.week,text:'The board is concerned about your job security.'});s.financeHistory.unshift({season:s.season,round:s.week,cash:balance,wages:roster(s,s.team).reduce((n,p)=>n+p.wage,0),rank,confidence:s.board.confidence});s.news.unshift({week:s.week,text:'Monthly board review: confidence '+s.board.confidence+'%. '+(s.week===0?'Season has not started.':rank<=s.board.expectation?'Results meet expectations.':'Results below expectations.')});if(s.calendar&&s.week>=4&&s.board.confidence<=15&&rank>s.board.expectation)endEmployment(s,'dismissed');}
 s.negotiations=s.negotiations.slice(-40);s.transferListings=s.transferListings.slice(-40);s.financeHistory=s.financeHistory.slice(0,24);
}

function repairLineup(s){const safe=autoLineup(s,s.team),old=s.lineup.slice();return old.length===17&&validLineup(s,old,s.team)?old:safe;}
function sign(s,id){if(!isEmployed(s))return "You are not managing a club.";const p=getP(s,id),t=s.teams[s.team];if(!p||p.club===s.team||roster(s,s.team).length>=(t.squadLimit??32))return 'Squad full or unavailable.';if(p.club>=0&&roster(s,p.club).length<22)return 'Club refuses: not enough players.';const fee=p.club===-1?Math.round(p.value*.08):p.value;if(t.cash<fee)return 'Not enough transfer budget.';if(roster(s,s.team).reduce((n,x)=>n+x.wage,0)+p.wage>(t.wageBudget??65000))return 'Weekly wage budget exceeded.';if(p.club>=0)F.book(s.teams[p.club],'transferIn',fee);F.book(t,'transferOut',-fee);p.club=s.team;p.contract=3;p.morale=75;p.settled=58;s.news.unshift({week:s.week,text:'Signed '+p.name+' for £'+fee.toLocaleString('en-GB')+'.'});return true;}
function sell(s,id){if(!isEmployed(s))return "You are not managing a club.";const p=getP(s,id),t=s.teams[s.team];if(!p||p.club!==s.team||p.loan||roster(s,s.team).length<=22)return 'Keep at least 22 players.';let buyers=s.teams.filter(q=>q.id!==s.team&&q.cash>=p.value*.72&&roster(s,q.id).length<(q.squadLimit??32)).sort((a,b)=>a.cash-b.cash);if(!buyers.length)return 'No affordable offers.';let b=buyers[0],fee=Math.round(p.value*.72/1000)*1000;F.book(b,'transferOut',-fee);F.book(t,'transferIn',fee);p.club=b.id;p.contract=3;p.settled=58;if(!s.calendar)s.lineup=repairLineup(s);s.news.unshift({week:s.week,text:b.name+' signed '+p.name+' for £'+fee.toLocaleString('en-GB')+'.'});return true;}
function newSeason(s){if(s.manager?.retired||s.week<s.fixtures.length||s.match)return false;const champion=s.champion!=null?s.teams[s.champion]:table(s)[0];s.history.unshift({season:s.season,champion:champion.name,leagueLeader:table(s)[0].name,position:table(s).findIndex(t=>t.id===s.team)+1,club:s.team});if(isEmployed(s)&&champion.id===s.team){s.manager.awards.unshift({season:s.season,title:'League champion',club:s.team});s.manager.points+=150;s.manager.reputation=clamp(s.manager.reputation+6,0,100);}if(s.cup){s.cupHistory??=[];s.cupHistory.unshift({season:s.season,champion:s.teams[s.cup.champion]?.name??null});delete s.cup;}s.season++;s.week=0;delete s.dateMode;delete s.dateOrigin;delete s.roundWindowStarts;delete s.roundWindowEnds;const hadCalendar=!!s.calendar;delete s.calendar;prepareCareer(s);processLoans(s);if(s.pendingJob!=null){if(isEmployed(s))s.manager.clubs.at(-1).to=s.season-1;s.team=s.pendingJob;s.manager.employed=true;s.manager.holiday=false;s.manager.clubs.push({club:s.team,from:s.season});s.pendingJob=null;s.board={confidence:70,expectation:s.teams[s.team].previousPerformance?.rank??Math.max(1,Math.round((85-s.teams[s.team].level)*.6)),lastReview:0};s.captain=null;s.kicker=null;}F.resetSeason(s,roster);for(const n of s.negotiations)if(['club','counter','contract','player','loanReview'].includes(n.status))n.status='expired';s.scouting=[];for(const l of s.transferListings)if(['listed','offer'].includes(l.status))l.status='expired';for(const t of s.teams){t.w=t.d=t.l=t.pf=t.pa=t.points=t.tries=t.goals=t.drops=t.byePoints=0;F.book(t,'commercial',180000);}for(const p of s.players){if(s.teams[p.club]?.cupOnly){p.fitness=100;p.injury=0;delete p.injuryUntilDay;p.suspension=0;p.cupApps=0;p.cupPoints=0;p.appearances=p.tries=p.goals=p.points=p.metres=p.tackles=p.ratingSum=p.ratingGames=0;p.form=[];continue;}p.career??=[];if(p.appearances>0)p.career.unshift({season:s.season-1,club:p.club,apps:p.appearances,tries:p.tries,goals:p.goals,points:p.points??0,avgRating:p.ratingGames?Math.round(p.ratingSum/p.ratingGames*100)/100:null});p.career=p.career.slice(0,35);p.age++;p.appearances=p.tries=p.goals=p.metres=p.tackles=p.points=p.dropGoals=p.doubleDropGoals=p.ratingSum=p.ratingGames=0;for(const k of ['carries','passes','offloads','missed','kicks','assists','tackleBusts'])p[k]=0;p.form=[];p.fitness=100;p.injury=0;delete p.injuryUntilDay;p.suspension=0;delete p.suspensionImposedRound;p.missedSelection=0;p.friendlyApps=0;p.cupApps=0;p.cupPoints=0;p.unhappy=null;p.transferRequested=false;p.contract--;if(p.age>=35&&rng(s)<.4){s.retired.unshift({id:p.id,name:p.name,age:p.age,role:p.role,club:p.club,real:!!p.real,sourceId:p.sourceId??null,career:p.career.slice(),retired:s.season-1});const q=player(s,s.nextId++,p.club,p.role,int(s,49,64),true);q.career=[];q.potentialAbility=clamp(p.potentialAbility??q.potentialAbility,q.ability,200);q.potential=Math.round(q.potentialAbility/2);q.consistency=p.consistency;q.bigOccasion=p.bigOccasion;q.adaptability=p.adaptability;q.professionalism=p.professionalism;q.filler=s.dataMode==='real';q.regen=true;for(const k of ['fact','real','sourceId','ageEstimated','roleEstimated'])delete p[k];Object.assign(p,q);M.resetContract(p,s.season);delete p.askingPrice;}else{P.ensure(p,rating);p.ability=clamp(p.ability+(p.age<25?Math.round(p.professionalism/6):p.age>31?-3:0),20,p.potentialAbility);for(const k of attrs)if(rng(s)<.22)p[k]=clamp(p[k]+(p.age<25&&rating(p)<p.potential?1:p.age>31?-1:0),2,20);if(p.contract<=0){if(p.freeExpiry&&p.club>=0){M.logTransfer(s,p,p.club,-1,0,'Contract expired');if(isEmployed(s)&&p.club===s.team)s.news.unshift({week:0,playerId:p.id,text:p.name+' leaves under the free-transfer clause.'});p.club=-1;p.contract=1;M.resetContract(p,s.season);}else if(isEmployed(s)&&p.club===s.team&&roster(s,s.team).length>22){p.club=-1;p.contract=1;s.news.unshift({week:0,text:p.name+' has left at the end of his contract.'});}else if(p.club<0){p.contract=1;}else if((!isEmployed(s)||p.club!==s.team)&&roster(s,p.club).length>23&&(rating(p)<s.teams[p.club].level-4||p.age>=32)){p.club=-1;p.contract=1;}else p.contract=2;}}}assignSeasonSchedule(s);if(s.cupTemplate&&s.calendarTemplate){applySimulatedCalendar(s);applyCup(s,s.cupTemplate,true);}s.lineup=hadCalendar?Array(17).fill(null):autoLineup(s,s.team);s.lastMatch=null;s.news.unshift({week:0,text:'A fresh season begins. Last champion: '+champion.name+'.'});if(hadCalendar){ensureCalendar(s);for(const t of s.teams)if(!t.coach)t.appointDay=3;}return true;}
const api={releaseClauseReview,staffRoles:M.roles,staffCandidates,hireStaff,dismissStaff,assistantAdvice,saleDecision,cupFixtures,ownCupFixture,applyOfficialSchedule,fixtureDay,roundEndDay,ownDatedFixture,isEmployed,endEmployment,retireManager,setHoliday,continueHoliday,friendlyDates,arrangeFriendly,cancelFriendly,friendlyOnDay,calendarFixture,finishFriendly,ensureCalendar,calendarDate,roundDay,onMatchday,continueCalendar,playCalendarBye,stampNews,roles,bench,attrs,clubDefs,rating,fit,roleScore,roster,newGame,autoLineup,validLineup,table,startMatch,step,run,interchange,advance,sign,sell,renew,newSeason,record,getP,teamId,ensurePlayer:p=>P.ensure(p,rating),profiles:P.weights,prepareCareer,shortlist,scout,approach,counterBid,contractOffer,withdraw,listSale,acceptSale,processManagement,simRound,offerRenewal,releasePlayer,league2027Schedule,requestExpansion:(s,seats)=>isEmployed(s)?F.requestExpansion(s,seats,roster):'You are not managing a club.',financeCategories:F.categories,available,ensureAvailable,jobOffers,changeJob,requestLoan,cancelLoan};if(typeof module!=='undefined')module.exports=api;root.Rugby=api;
})(typeof globalThis!=='undefined'?globalThis:this);

