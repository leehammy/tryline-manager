const assert=require('node:assert/strict'),E=require('./engine'),roster=require('./data/roster-pack.json'),league=require('./data/fixtures-2027.json'),cup=require('./data/cup-2027.json');
for(const name of ['London Broncos','Castleford Tigers','Leeds Rhinos','Catalans Dragons']){
const tid=roster.clubs.findIndex(t=>t.name===name);assert(tid>=0);let s=E.newGame(tid,777,roster,league,cup);assert.equal(s.teams.length,63);assert.equal(E.table(s).length,15);E.ensureCalendar(s);let n=0,own=0,ownCup=0;
while(s.week<s.fixtures.length||['news','results'].includes(s.calendar.phase)){
 let r=E.continueCalendar(s);n++;
 if(r==='news')s.news.forEach(x=>x.read=true);
 else if(r==='matchday'){let f=E.ownCupFixture(s)??E.ownDatedFixture(s);assert(f, 'no own fixture '+s.calendar.day);assert.equal(f.day,s.calendar.day);assert(!f.result);E.ensureAvailable(s,s.team);s.lineup=E.autoLineup(s,s.team);s.match=E.startMatch(s,f);s.calendar.phase='match';E.run(s,s.match);assert(E.advance(s));assert(f.result);own++;if(f.stage==='cup')ownCup++;}
 else if(r==='season')break;
 else assert(['results-read','news-read','round-results','cup-results'].includes(r),r);
 let all=s.fixtures.flat().concat(E.cupFixtures(s)),played=all.filter(f=>f.result);
 for(const f of played)assert(f.day<=s.calendar.day,'future match');
 const slots=new Set();for(const f of all)for(const id of [f.h,f.a]){assert(!slots.has(f.day+':'+id),'double match '+f.day+':'+s.teams[id].name);slots.add(f.day+':'+id);}
 assert(n<2500,'stuck');
}
assert.equal(E.cupFixtures(s).length,60);assert(E.cupFixtures(s).every(f=>f.result&&f.result[0]!==f.result[1]));assert(s.cup.champion!=null);assert.equal(s.fixtures.flat().length,208);assert(s.fixtures.flat().every(f=>f.result));assert.equal(s.manager.matches,own);assert.equal(E.table(s).length,15);assert(E.newSeason(s));assert.equal(E.table(s).length,15);assert.equal(s.fixtures.flat().length,202);assert.equal(s.dateMode,'simulated');assert(s.cup.simulated);assert.equal(s.cup.rounds[0].fixtures.length,14);console.log(name,{ownCup,own,actions:n,champion:s.cupHistory[0].champion});}
