const assert=require('node:assert/strict'),E=require('./engine.js');
const s=E.newGame(0,893); const c=E.ensureCalendar(s);
assert.equal(c.day,0);assert.equal(s.week,0);const date=E.calendarDate(s,0);
const initialLineup=[...s.lineup],initialSeed=s.seed,initialCash=s.teams[0].cash;
const p=s.players.find(x=>x.club<0);assert.equal(E.scout(s,p.id),true);assert.equal(E.approach(s,p.id,0),true);
const n=s.negotiations.at(-1); assert.equal(E.contractOffer(s,p.id,n.wage,n.term,n.bonus),true);
assert.equal(E.continueCalendar(s),'news');assert.equal(s.week,0);assert.equal(c.day,2);assert(s.reports[p.id]);assert.equal(p.club,s.team);assert.equal(n.status,'completed');assert.equal(s.manager.matches,0);
assert.equal(E.continueCalendar(s),'news-read');assert.equal(c.day,2);assert.equal(s.week,0);
for(let i=0;i<40&&!E.onMatchday(s);i++){const before=c.day;const r=E.continueCalendar(s);assert.equal(s.week,0);assert(s.fixtures[0].every(f=>!f.result));if(r==='news-read')assert.equal(c.day,before);else assert(c.day>before);}
assert(E.onMatchday(s));assert.equal(s.week,0);assert.equal(c.day,E.roundDay(0));assert.deepEqual(s.lineup,initialLineup);
assert.equal(E.continueCalendar(s),'matchday');assert.equal(c.day,E.roundDay(0));assert.equal(E.playCalendarBye(s),false);
const f=s.fixtures[0].find(f=>f.h===s.team||f.a===s.team);assert(f);
s.match=E.startMatch(s,f);c.phase='match';assert.equal(E.continueCalendar(s),'match');assert.equal(c.day,E.roundDay(0));E.run(s,s.match);assert(E.advance(s));
assert.equal(s.week,1);assert.equal(c.phase,'results');assert.equal(c.day,E.roundDay(0));assert(s.fixtures[0].every(f=>f.result));assert.equal(s.manager.matches,1);
let snapshot=JSON.stringify(s.fixtures[0]),bal=s.teams[0].cash;
let ack=E.continueCalendar(s);if(ack==='news'){for(const n of s.news)n.read=true;assert.equal(E.continueCalendar(s),'news-read');}else assert.equal(ack,'results-read');assert.equal(c.day,E.roundDay(0));assert.equal(s.week,1);assert.equal(s.teams[0].cash,bal);assert.equal(JSON.stringify(s.fixtures[0]),snapshot);
const oldDay=c.day;assert(['news','matchday'].includes(E.continueCalendar(s)));assert(c.day>oldDay);assert.equal(s.week,1);
assert(s.fixtures[1].every(f=>!f.result));assert(s.board.lastReviewDate);assert.equal(s.board.lastReviewDate.slice(0,7),'2027-02');
const clone=JSON.parse(JSON.stringify(s));E.ensureCalendar(clone);assert.deepEqual(clone.calendar,s.calendar);
const old=E.newGame(0,33);E.simRound(old);const prev=JSON.stringify(old.fixtures[0]);E.ensureCalendar(old);assert.equal(old.calendar.day,E.roundDay(0));E.continueCalendar(old);assert.equal(old.week,1);assert.equal(JSON.stringify(old.fixtures[0]),prev);
console.log('PASS: dates, scout/player reply before kickoff, monthly board, no accidental fixture, explicit team + round, results acknowledge, legacy save migration.');

{const jobs=E.newGame(0,321);E.ensureCalendar(jobs);jobs.manager.reputation=95;const j=E.jobOffers(jobs).find(x=>x.interest>=25);assert(j);const oldClub=jobs.team,oldDay=jobs.calendar.day,oldFixtures=JSON.stringify(jobs.fixtures);assert.equal(E.changeJob(jobs,j.id),true);assert.equal(jobs.team,j.id);assert.equal(jobs.week,0);assert.equal(jobs.calendar.day,oldDay);assert.equal(JSON.stringify(jobs.fixtures),oldFixtures);assert(jobs.lineup.every(x=>x===null));assert.equal(jobs.manager.clubs.at(-1).club,j.id);assert.equal(jobs.teams[oldClub].coach,null);console.log("PASS vacancy acceptance and preserved calendar.");}
