const codec=require('./save-codec'),assert=require('node:assert/strict'),E=require('./engine'),roster=require('./data/roster-pack.json'),league=require('./data/fixtures-2027.json'),cup=require('./data/cup-2027.json');
let s=E.newGame(1,810,roster,league,cup);E.ensureCalendar(s);
for(let year=2027;year<=2029;year++){
 let n=0,explicit=0,baseline=s.manager.matches;
 while(s.week<s.fixtures.length||['news','results'].includes(s.calendar.phase)){
 const r=E.continueCalendar(s);n++;
 if(r==='news')s.news.forEach(x=>x.read=true);
 else if(r==='matchday'){const f=E.ownCupFixture(s)??E.ownDatedFixture(s);assert(f);assert.equal(f.day,s.calendar.day);E.ensureAvailable(s,s.team);s.lineup=E.autoLineup(s,s.team);s.match=E.startMatch(s,f);s.calendar.phase='match';E.run(s,s.match);assert(E.advance(s));explicit++;}
 else if(r==='season')break;else assert(['news-read','results-read','cup-results','round-results'].includes(r),r);
 const all=s.fixtures.flat().concat(E.cupFixtures(s)),slots=new Set();
 for(const f of all){if(f.result)assert(f.day<=s.calendar.day);for(const id of [f.h,f.a]){let key=f.day+':'+id;assert(!slots.has(key),'double match '+year+' '+key);slots.add(key);}}
 assert(n<2500,'stuck '+year);
 }
 assert.equal(s.manager.matches-baseline,explicit);assert.equal(E.cupFixtures(s).length,60);assert(E.cupFixtures(s).every(f=>f.result));assert.equal(s.fixtures.flat().length,208);assert(s.fixtures.flat().every(f=>f.result));assert.equal(E.table(s).length,15);
 const json=JSON.stringify(s,(k,v)=>k==='fact'&&v?{id:v.id,name:v.name,number:v.number,positions:v.positions,nationality:v.nationality,birthDate:v.birthDate,age:v.age,captain:v.captain,goalKicker:v.goalKicker,clubAppearances:v.clubAppearances,reportedClubAppearances:v.reportedClubAppearances,reportedCareerAppearances:v.reportedCareerAppearances,sourcePage:v.sourcePage}:v);const encoded=codec.encode(s),decoded=codec.decode(JSON.parse(encoded));assert.deepEqual(decoded,JSON.parse(json));assert(encoded.length<json.length*.8);console.log(year,{actions:n,explicit,champion:s.teams[s.cup.champion].name,saveChars:json.length,encodedChars:encoded.length});
 assert(E.newSeason(s));assert.equal(s.dateMode,'simulated');assert(s.cup.simulated);
}
