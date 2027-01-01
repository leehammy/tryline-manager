const assert=require('node:assert/strict'),E=require('./engine.js'),roster=require('./data/roster-pack.json'),pack=require('./data/fixtures-2027.json');
let s=E.newGame(1,777,roster,pack);assert.equal(s.dateMode,'official2027');assert.equal(s.magicRound,11);assert.equal(s.fixtures.flat().length,202);assert.equal(E.calendarDate(s,0),'2027-01-07');E.ensureCalendar(s);let old=E.newGame(1,777,roster);assert(!old.dateMode);
let loops=0,explicit=0,results=0,news=0,aiDays=0;
function validate(){for(const rr of s.fixtures)for(const f of rr)if(f.result)assert(f.day<=s.calendar.day,'future fixture already played: '+f.date);}
while(s.week<s.fixtures.length||['news','results'].includes(s.calendar.phase)){
 let oldDay=s.calendar.day,oldTeam=s.team,r=E.continueCalendar(s);loops++;validate();
 if(r==='news'){for(const n of s.news)n.read=true;news++;}
 else if(r==='news-read'||r==='results-read')assert.equal(s.calendar.day,oldDay);
 else if(r==='round-results'){assert(s.calendar.phase==='results');results++;const keys=s.calendar.lastLeagueResults;if(keys?.length){assert.equal(s.calendar.lastLeagueResultsDay,s.calendar.day);for(const [i,k] of keys){const f=s.fixtures[i][k];assert(f.result);assert(f.day<=s.calendar.day);if(f.h!==s.team&&f.a!==s.team)aiDays++;}}}
 else if(r==='matchday'){
  let f=E.ownDatedFixture(s);assert(f);assert.equal(f.day,s.calendar.day);assert(!f.result);E.ensureAvailable(s,s.team);s.lineup=E.autoLineup(s,s.team);assert(E.validLineup(s,s.lineup,s.team));s.match=E.startMatch(s,f);s.calendar.phase='match';E.run(s,s.match);assert(E.advance(s));assert(f.result);explicit++;validate();}
 else if(r==='season')break;
 else throw new Error('unexpected '+r+' day '+s.calendar.day+' week '+s.week);
 assert(loops<2000,'calendar stuck');
}
assert(aiDays>20);assert.equal(s.week,32);assert.equal(s.fixtures.flat().length,208);assert(s.fixtures.flat().every(f=>f.result));assert.equal(s.manager.matches,explicit);assert.equal(s.fixtures.at(-1)[0].date,'2027-10-02');assert.equal(s.teams[8].byePoints,5);assert.equal(E.newSeason(s),true);assert(!s.dateMode);
console.log(JSON.stringify({officialMatches:208,explicit,news,roundResults:results,aiDays,advanceActions:loops,season:s.season},null,2));
