/* Tryline Manager: original offline event simulation. */
(function(root){
'use strict';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const roles=['FB','WG','CE','CE','WG','SO','SH','PR','HK','PR','SR','SR','LF'];
const bench=['PR','SR','HK','CE'];
const attrs=['pace','power','stamina','handling','passing','tackle','kicking','vision','discipline','leadership'];
const clubDefs=[['Leeds Owls','#f6c341','#203e77',77],['Wigan Iron','#e23747','#f3f2ed',83],['St Helens Pilgrims','#d21739','#f6eee5',80],['Hull Mariners','#222b32','#f1f0e8',69],['Hull East','#e24856','#eee',78],['Warrington Wolveswood','#f2c536','#263e80',79],['Huddersfield Stags','#7b1e40','#efc34e',68],['Castleford Forge','#f79632','#24292b',67],['Wakefield Vale','#3759ae','#f4f4f1',70],['Salford Reds','#d6373c','#181e25',66],['Leigh Lynx','#aa1938','#f5eadf',75],['Perpignan Fire','#eebf36','#b52732',76]];
const first=['Jack','Harry','Oliver','Josh','Liam','Ben','Luke','Tom','Sam','George','Adam','Joe','Alex','James','Max','Ethan','Finn','Noah','Ryan','Charlie','Will','Nathan','Owen','Kieran','Lewis','Archie','Matthew','Jamie','Callum','Jacob','Daniel','Isaac','Toby','Kai','Joel','Tyler','Aaron','Connor','Mason','Rory','Logan','Dylan','Scott','Dale','Reece'];
const last=['Walker','Hughes','Bennett','Wilson','Carter','Fletcher','Thompson','Ward','Harrison','Reed','Clarke','Foster','Graham','Brown','Taylor','Parker','Ellis','Hunt','Dixon','Cook','Atkinson','Miller','Robinson','Wright','Scott','Davies','Roberts','Green','Allen','Sykes','Barker','West','Hayes','Bishop','Lowe','Marsh','Wood','Fox','Wells','Cooper','Mills','Ford','King','Bell','Brook','Mason','Rowe','Farrell'];
const roleWeights={FB:{pace:3,handling:3,vision:2,kicking:1,tackle:1},WG:{pace:4,handling:3,power:1,tackle:1,stamina:1},CE:{pace:2,power:2,handling:2,tackle:3,passing:1},SO:{passing:4,vision:3,kicking:2,handling:1},SH:{passing:3,kicking:4,vision:2,handling:1},PR:{power:4,tackle:3,stamina:2,handling:1},HK:{passing:3,tackle:3,stamina:2,vision:2},SR:{power:3,tackle:3,stamina:3,handling:1},LF:{tackle:3,power:2,passing:2,stamina:3}};
const rng=(state)=>{state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;return state.seed/4294967296};
const int=(s,a,b)=>Math.floor(rng(s)*(b-a+1))+a;
const pick=(s,a)=>a[int(s,0,a.length-1)];
function rating(p,role=p.role){const w=roleWeights[role]||roleWeights[p.role];let n=0,d=0;for(const [k,v] of Object.entries(w)){n+=p[k]*v;d+=v}return Math.round(n/d*5);}
function fit(p,role){if(p.role===role)return 1;if(['WG','CE','FB'].includes(p.role)&&['WG','CE','FB'].includes(role))return .86;if(['PR','SR','LF'].includes(p.role)&&['PR','SR','LF'].includes(role))return .88;if(['SO','SH','HK'].includes(p.role)&&['SO','SH','HK'].includes(role))return .83;return .65;}
function roleScore(p,r){return rating(p,r)*fit(p,r)*(.55+.45*p.fitness/100)*(.86+.14*p.morale/100);}
function player(s,id,club,role,level,young=false){const age=young?int(s,18,20):int(s,19,34),a={id,club,name:pick(s,first)+' '+pick(s,last),role,age,fitness:100,morale:int(s,62,88),injury:0,contract:int(s,1,3),appearances:0,tries:0,goals:0,metres:0,tackles:0,form:[]};const w=roleWeights[role];for(const k of attrs){a[k]=clamp(Math.round(level/5+int(s,-4,3)+(w[k]||0)*.72-1),3,20);}a.potential=clamp(rating(a)+int(s,1,age<24?20:7),rating(a),99);a.wage=Math.round((700+rating(a)**2*.28)/50)*50;a.value=Math.round(Math.max(5000,(rating(a)**2*11)*(age<24?1.25:age>30?.65:1))/1000)*1000;return a;}
function fixtures(teams){const a=teams.map(t=>t.id),out=[];for(let leg=0;leg<2;leg++){const b=a.slice();for(let r=0;r<b.length-1;r++){const list=[];for(let i=0;i<b.length/2;i++){let h=b[i],v=b[b.length-1-i];if((r+i+leg)%2)[h,v]=[v,h];list.push({h,a:v,result:null});}out.push(list);b.splice(1,0,b.pop());}}return out;}
function newGame(team=0,seed=Date.now()>>>0){const s={version:1,seed:seed>>>0,season:2027,week:0,team,teams:[],players:[],fixtures:[],news:[],tactics:{attack:'balanced',defence:'balanced',kick:'territory'},training:'balanced',lineup:[],match:null,lastMatch:null,history:[],nextId:1};for(let i=0;i<clubDefs.length;i++){const [name,colour,secondary,level]=clubDefs[i];s.teams.push({id:i,name,colour,secondary,level,cash:Math.round(550000+level*10500),w:0,d:0,l:0,pf:0,pa:0,points:0});const rr=roles.concat(bench,['FB','WG','SO','SH','PR','SR','LF','CE','HK']);for(let j=0;j<rr.length;j++){s.players.push(player(s,s.nextId++,i,rr[j],level-int(s,j<13?0:5,j<13?6:17)));}}for(let i=0;i<28;i++)s.players.push(player(s,s.nextId++,-1,pick(s,roles),int(s,53,77)));s.fixtures=fixtures(s.teams);s.lineup=autoLineup(s,team);s.news=[{week:0,text:'Welcome to '+s.teams[team].name+'. The board expects a competitive season.'}];return s;}
function roster(s,id){return s.players.filter(p=>p.club===id);}
function autoLineup(s,id){const list=roster(s,id).filter(p=>p.injury===0);const selected=[];for(const r of roles.concat(bench)){const p=list.filter(x=>!selected.includes(x.id)).sort((a,b)=>roleScore(b,r)-roleScore(a,r))[0];selected.push(p?.id??null);}return selected;}
function validLineup(s,ids,team){return ids.length===17&&new Set(ids).size===17&&ids.every(id=>s.players.some(p=>p.id===id&&p.club===team&&p.injury===0));}
function table(s){return [...s.teams].sort((a,b)=>b.points-a.points||(b.pf-b.pa)-(a.pf-a.pa)||b.pf-a.pf||a.name.localeCompare(b.name));}
function startMatch(s,f,userLineup=true){
const m={seed:(s.seed+f.h*1279+f.a*391+107*s.week)>>>0,h:f.h,a:f.a,clock:0,score:[0,0],pos:0,x:20,tackle:0,events:[],finished:false,half:false,stats:[{tries:0,goals:0,penalty:0,drop:0,metres:0,tackles:0,errors:0,sets:0,breaks:0,possession:0},{tries:0,goals:0,penalty:0,drop:0,metres:0,tackles:0,errors:0,sets:0,breaks:0,possession:0}],lineups:[],energy:{},ps:{},tactics:[],changes:[0,0],log:[]};
for(const t of [f.h,f.a]){const initial=t===s.team&&userLineup&&validLineup(s,s.lineup,t)?s.lineup.slice():autoLineup(s,t);const pool=roster(s,t);for(let j=0;j<17;j++){if(!initial[j])initial[j]=pool.find(p=>!initial.includes(p.id))?.id??null;}m.lineups.push(initial);m.tactics.push(t===s.team&&userLineup?{...s.tactics}:{attack:'balanced',defence:'balanced',kick:'territory'});for(const id of initial){const p=s.players.find(p=>p.id===id);if(p){m.energy[id]=p.fitness;m.ps[id]={tries:0,goals:0,metres:0,tackles:0,errors:0,minutes:0,played:false};}}}
m.pos=int(m,0,1);return m;}
const teamId=(m,i)=>i?m.a:m.h;
function getP(s,id){return s.players.find(p=>p.id===id);}
function active(s,m,i){return m.lineups[i].slice(0,13).map(id=>getP(s,id)).filter(Boolean);}
function eff(p,m,k){return p? p[k]*(.58+.42*(m.energy[p.id]??p.fitness)/100)*(.85+.15*p.morale/100):9;}
function avg(ps,m,k){return ps.length?ps.reduce((n,p)=>n+eff(p,m,k),0)/ps.length:9;}
function choose(s,m,i,which){const ps=active(s,m,i);let weights=ps.map(p=>which==='carry'?(['PR','SR','LF'].includes(p.role)?2.3:['WG','CE','FB'].includes(p.role)?1.4:.6):which==='kick'?(['SH','SO','FB'].includes(p.role)?5:.05):which==='tackle'?(['PR','SR','LF','HK'].includes(p.role)?2:1):(['SH','SO','HK'].includes(p.role)?3:1));let r=rng(m)*weights.reduce((a,b)=>a+b,0);return ps.find((p,j)=>(r-=weights[j])<=0)||ps[0];}
function event(m,text,kind='play',player=null){let e={minute:Math.min(80,Math.floor(m.clock/60)+1),text,kind,side:m.pos,x:Math.round(m.x),tackle:m.tackle,score:m.score.slice(),player};m.events.push(e);return e;}
function turn(m,x){m.pos=1-m.pos;m.x=clamp(x,1,90);m.tackle=0;}
function addstat(m,p,k,v){if(p&&m.ps[p.id])m.ps[p.id][k]+=v;}
function scoreTry(s,m,p){const i=m.pos,k=choose(s,m,i,'kick');m.score[i]+=4;m.stats[i].tries++;addstat(m,p,'tries',1);let e=event(m,p.name+' scores! TRY for '+s.teams[teamId(m,i)].name,'try',p.id);if(rng(m)<clamp(.42+eff(k,m,'kicking')*.027,.35,.92)){m.score[i]+=2;m.stats[i].goals++;addstat(m,k,'goals',1);event(m,k.name+' converts.','goal',k.id);}else event(m,k.name+' misses the conversion.','miss',k.id);m.clock+=55;m.x=23;m.pos=1-i;m.tackle=0;return e;}
function interchange(s,m,i,a,b){if(m.finished||m.changes[i]>=8||a<0||a>=13||b<13||b>=17)return false;const ids=m.lineups[i],p=getP(s,ids[a]),q=getP(s,ids[b]);if(!q||q.injury>0||!p)return false;[ids[a],ids[b]]=[ids[b],ids[a]];m.changes[i]++;event(m,s.teams[teamId(m,i)].name+': '+q.name+' replaces '+p.name,'sub',q.id);return true;}
function coachAI(s,m,i){const t=m.tactics[i],diff=m.score[i]-m.score[1-i];if(m.clock>3600){t.attack=diff<-5?'wide':diff>6?'direct':'balanced';t.kick=diff>6?'territory':'attacking';}if(m.changes[i]<8&&m.clock>1100){const ids=m.lineups[i],a=ids.slice(0,13).map((id,j)=>({j,n:m.energy[id]??100})).sort((x,y)=>x.n-y.n)[0];const b=ids.slice(13).map((id,j)=>({j:j+13,p:getP(s,id),n:m.energy[id]??100})).filter(z=>z.p&&z.n>a.n+12).sort((x,y)=>roleScore(y.p,roles[a.j])-roleScore(x.p,roles[a.j]))[0];if(a.n<72&&b)interchange(s,m,i,a.j,b.j);}}
function step(s,m,autoUser=false){
if(m.finished)return null;
if(m.clock>=4800){m.clock=4800;m.finished=true;return event(m,'Full time.','full');}
if(!m.half&&m.clock>=2400){m.half=true;m.clock=2400;m.pos=1-m.pos;m.x=20;m.tackle=0;return event(m,'Half time.','half');}
for(let i=0;i<2;i++)if(autoUser||teamId(m,i)!==s.team)coachAI(s,m,i);
const i=m.pos,j=1-i,t=m.tactics[i],def=m.tactics[j].defence,attack=active(s,m,i),defend=active(s,m,j),p=choose(s,m,i,'carry'),d=choose(s,m,j,'tackle'),k=choose(s,m,i,'kick');
if(!p||!d||!k){m.clock=4800;return event(m,'Match abandoned: incomplete squad.','full');}
let dt=int(m,17,26);m.clock=Math.min(4800,m.clock+dt);m.stats[i].possession+=dt;
for(let q=0;q<2;q++)for(const id of m.lineups[q]){const pl=getP(s,id);if(!pl)continue;const on=m.lineups[q].indexOf(id)<13;m.energy[id]=clamp(m.energy[id]+(on?-(.30+(20-pl.stamina)*.016):.46),22,100);if(on){m.ps[id].minutes+=dt/60;m.ps[id].played=true;}}
const quality=(avg(attack,m,'power')+avg(attack,m,'handling')+avg(attack,m,'passing'))/3-avg(defend,m,'tackle')+(i===0?.45:0);
const roll=rng(m),discipline=avg(defend,m,'discipline'),err=clamp(.042+(12-avg(attack,m,'handling'))*.006+(t.attack==='wide'?.012:0),.02,.105);
if(roll<err){m.stats[i].errors++;addstat(m,p,'errors',1);const e=event(m,p.name+' knocks on. Scrum to the opposition.','error',p.id);turn(m,100-m.x);return e;}
if(roll<err+clamp(.021+(12-discipline)*.003+(def==='rush'?.014:0),.01,.06)){const e=event(m,'Penalty to '+s.teams[teamId(m,i)].name+' for a defensive infringement.','penalty');if(m.x>72&&m.score[i]<=m.score[j]+4&&rng(m)<.30){if(rng(m)<.50+eff(k,m,'kicking')*.02){m.score[i]+=2;m.stats[i].penalty++;addstat(m,k,'goals',1);event(m,k.name+' kicks a penalty goal.','goal',k.id);}m.clock+=40;turn(m,20);}else{m.x=clamp(m.x+int(m,12,25),1,92);m.tackle=0;}return e;}
if(m.tackle===5){if(m.clock>4500&&Math.abs(m.score[i]-m.score[j])<=1&&m.x>65&&rng(m)<.55){if(rng(m)<.26+eff(k,m,'kicking')*.023){m.score[i]++;m.stats[i].drop++;event(m,k.name+' slots a drop goal!','goal',k.id);turn(m,20);return m.events.at(-1);}}if(m.x>=76&&t.kick==='attacking'&&rng(m)<.16+quality*.012){return scoreTry(s,m,pick(m,attack));}m.stats[i].sets++;const length=clamp(int(m,25,43)+Math.round(eff(k,m,'kicking')*.95),27,62),target=Math.min(99,m.x+length);const e=event(m,k.name+' kicks downfield on the last.','kick',k.id);turn(m,clamp(100-target+int(m,2,11),7,70));return e;}
const width=t.attack==='wide',direct=t.attack==='direct';
let metres=clamp(Math.round(5.7+quality*.65+eff(p,m,'power')*.17+int(m,-4,4)+(direct?1:0)-(def==='rush'?1.1:def==='hold'?-.5:0)),0,19);
const breakChance=clamp(.034+quality*.006+(width?.018:0)+(eff(p,m,'pace')-10)*.003+(def==='rush'?.012:def==='hold'?-.012:0),.012,.13);
const broke=rng(m)<breakChance;if(broke){metres+=int(m,13,34);m.stats[i].breaks++;}
m.stats[i].metres+=metres;addstat(m,p,'metres',metres);m.x+=metres;
if(m.x>=100 || (m.x>90&&rng(m)<clamp(.12+quality*.024+(width?.035:0),.055,.30))){m.x=100;return scoreTry(s,m,p);}
m.stats[j].tackles++;addstat(m,d,'tackles',1);m.tackle++;if(rng(m)<.08&&eff(p,m,'handling')>10){m.x=clamp(m.x+int(m,2,7),1,98);return event(m,p.name+' offloads in the tackle.','offload',p.id);}
return event(m,p.name+' '+(broke?'breaks the line for ':'carries for ')+metres+'m; '+d.name+' tackles. '+m.tackle+'/6',broke?'break':'play',p.id);
}
function run(s,m){let limit=600;while(!m.finished&&limit--)step(s,m,false);if(!m.finished)throw Error('match limit');return m;}
function record(s,f,m){if(f.result)return;f.result=m.score.slice();for(let i=0;i<2;i++){const t=s.teams[teamId(m,i)],a=m.score[i],b=m.score[1-i];t.pf+=a;t.pa+=b;if(a>b){t.w++;t.points+=2}else if(a===b){t.d++;t.points++}else t.l++;for(const [id,st] of Object.entries(m.ps)){const p=getP(s,+id);if(!p||p.club!==t.id||!st.played)continue;p.appearances++;p.tries+=st.tries;p.goals+=st.goals;p.metres+=st.metres;p.tackles+=st.tackles;p.fitness=clamp(Math.round(m.energy[id]),20,100);const grade=clamp(6+st.tries*.85+st.goals*.16+st.metres/130+st.tackles/30-st.errors*.5+(a>b?.3:-.15),3,10);p.form.push(Math.round(grade*10)/10);p.form=p.form.slice(-5);p.morale=clamp(p.morale+(a>b?3:a===b?0:-3),20,100);if(rng(s)<.013+(100-p.fitness)*.00045){p.injury=int(s,1,4);if(p.club===s.team)s.news.unshift({week:s.week,text:p.name+' is injured for '+p.injury+' week(s).'});}}}}
function advance(s){const round=s.fixtures[s.week];if(!round)return false;const f=round.find(x=>x.h===s.team||x.a===s.team);if(!s.match?.finished)return false;record(s,f,s.match);s.lastMatch=s.match;s.match=null;for(const z of round){if(!z.result)record(s,z,run(s,startMatch(s,z,false)));}for(const p of s.players){const rest=p.club===s.team&&s.training==='recovery'?32:25;p.fitness=clamp(p.fitness+rest,0,100);if(p.injury>0)p.injury--;if(p.club===s.team&&s.training==='skills'&&p.age<27&&rng(s)<.12&&rating(p)<p.potential){const k=pick(s,attrs);p[k]=clamp(p[k]+1,1,20);}}for(const t of s.teams){const wages=roster(s,t.id).reduce((n,p)=>n+p.wage,0);t.cash+=Math.round((round.some(f=>f.h===t.id)?90000:50000)+t.level*300-wages);}s.week++;if(s.week%3===0)aiRecruit(s);s.lineup=repairLineup(s);s.news=s.news.slice(0,30);return true;}
function aiRecruit(s){
  const buyers=s.teams.filter(t=>t.id!==s.team).sort((a,b)=>a.points-b.points||a.level-b.level);
  for(const t of buyers.slice(0,3)){
    const ps=roster(s,t.id),wages=ps.reduce((n,p)=>n+p.wage,0);
    if(ps.length>=29||t.cash<40000)continue;
    const needs=[...new Set(roles)].map(r=>({r,best:Math.max(0,...ps.filter(p=>p.role===r).map(p=>rating(p)))})).sort((a,b)=>a.best-b.best);
    const weak=needs[0],options=s.players.filter(p=>p.club!==s.team&&p.club!==t.id&&p.role===weak.r&&rating(p)>weak.best+2&&(p.club<0||roster(s,p.club).length>24)&&wages+p.wage<65000);
    const target=options.sort((a,b)=>(rating(b)-rating(a))*1000+(a.value-b.value)*.03)[0];
    if(!target)continue;
    const fee=target.club<0?Math.round(target.value*.08):target.value;
    if(fee>t.cash*.35)continue;
    if(target.club>=0)s.teams[target.club].cash+=fee;
    t.cash-=fee;target.club=t.id;target.contract=3;
    s.news.unshift({week:s.week,text:t.name+' signs '+target.name+' ('+target.role+').'});
  }
}
function renew(s,id){
 const p=getP(s,id);if(!p||p.club!==s.team)return 'Not your player.';
 if(p.contract>=4)return 'Contract already secured.';
 const cost=Math.round(p.wage*2);
 if(s.teams[s.team].cash<cost)return 'Insufficient funds.';
 s.teams[s.team].cash-=cost;p.contract=4;p.morale=clamp(p.morale+5,20,100);return true;
}
function repairLineup(s){const safe=autoLineup(s,s.team),old=s.lineup.slice();return old.length===17&&validLineup(s,old,s.team)?old:safe;}
function sign(s,id){const p=getP(s,id),t=s.teams[s.team];if(!p||p.club===s.team||roster(s,s.team).length>=32)return 'Squad full or unavailable.';if(p.club>=0&&roster(s,p.club).length<22)return 'Club refuses: not enough players.';const fee=p.club===-1?Math.round(p.value*.08):p.value;if(t.cash<fee)return 'Not enough transfer budget.';if(roster(s,s.team).reduce((n,x)=>n+x.wage,0)+p.wage>65000)return 'Weekly wage budget exceeded.';if(p.club>=0)s.teams[p.club].cash+=fee;t.cash-=fee;p.club=s.team;p.contract=3;p.morale=75;s.news.unshift({week:s.week,text:'Signed '+p.name+' for £'+fee.toLocaleString('en-GB')+'.'});return true;}
function sell(s,id){const p=getP(s,id),t=s.teams[s.team];if(!p||p.club!==s.team||roster(s,s.team).length<=22)return 'Keep at least 22 players.';let buyers=s.teams.filter(q=>q.id!==s.team&&q.cash>=p.value*.72&&roster(s,q.id).length<31).sort((a,b)=>a.cash-b.cash);if(!buyers.length)return 'No affordable offers.';let b=buyers[0],fee=Math.round(p.value*.72/1000)*1000;b.cash-=fee;t.cash+=fee;p.club=b.id;p.contract=3;s.lineup=repairLineup(s);s.news.unshift({week:s.week,text:b.name+' signed '+p.name+' for £'+fee.toLocaleString('en-GB')+'.'});return true;}
function newSeason(s){if(s.week<s.fixtures.length||s.match)return false;const champion=table(s)[0];s.history.unshift({season:s.season,champion:champion.name,position:table(s).findIndex(t=>t.id===s.team)+1});s.season++;s.week=0;for(const t of s.teams){t.w=t.d=t.l=t.pf=t.pa=t.points=0;t.cash+=180000;}for(const p of s.players){p.age++;p.appearances=p.tries=p.goals=p.metres=p.tackles=0;p.form=[];p.fitness=100;p.injury=0;p.contract--;if(p.age>=35&&rng(s)<.4){const q=player(s,s.nextId++,p.club,p.role,int(s,49,64),true);Object.assign(p,q);}else{for(const k of attrs)if(rng(s)<.22)p[k]=clamp(p[k]+(p.age<25&&rating(p)<p.potential?1:p.age>31?-1:0),2,20);if(p.contract<=0){if(p.club===s.team&&roster(s,s.team).length>22){p.club=-1;p.contract=1;s.news.unshift({week:0,text:p.name+' has left at the end of his contract.'});}else p.contract=2;}}}s.fixtures=fixtures(s.teams);s.lineup=autoLineup(s,s.team);s.lastMatch=null;s.news.unshift({week:0,text:'A fresh season begins. Last champion: '+champion.name+'.'});return true;}
const api={roles,bench,attrs,clubDefs,rating,fit,roleScore,roster,newGame,autoLineup,validLineup,table,startMatch,step,run,interchange,advance,sign,sell,renew,newSeason,record,getP,teamId};if(typeof module!=='undefined')module.exports=api;root.Rugby=api;
})(typeof globalThis!=='undefined'?globalThis:this);

