const assert=require('node:assert/strict'),E=require('./engine.js');
const s=E.newGame(0,555);E.ensureCalendar(s);
let op=1,dates=E.friendlyDates(s,op);assert(dates.length);let day=dates[0];
assert.notEqual(E.arrangeFriendly(s,op,true,E.roundDay(0)-1),true);
assert(E.arrangeFriendly(s,op,true,day));const f=s.calendar.friendlies[0];
assert(!E.friendlyDates(s,op).includes(day));assert.notEqual(E.arrangeFriendly(s,2,false,day),true);
let extra=E.friendlyDates(s,2).find(d=>d>day);assert(extra!=null);assert(E.arrangeFriendly(s,2,false,extra));assert(E.cancelFriendly(s,s.calendar.friendlies.find(x=>x.day===extra).id));
let prior=JSON.stringify(s.fixtures),t=s.teams.map(t=>[t.points,t.pf,t.pa,t.w,t.d,t.l]),apps=s.players.map(p=>p.appearances),matches=s.manager.matches;
for(let k=0;k<30&&!E.onMatchday(s);k++){let r=E.continueCalendar(s);assert.equal(s.week,0);if(r==='news')for(const n of s.news)n.read=true;}
assert.equal(s.calendar.day,day);assert.equal(E.calendarFixture(s).id,f.id);assert.equal(E.continueCalendar(s),'matchday');assert.equal(E.playCalendarBye(s),false);
E.ensureAvailable(s,s.team);s.lineup=E.autoLineup(s,s.team);s.match=E.startMatch(s,E.calendarFixture(s));assert.equal(s.match.stage,'friendly');assert.equal(s.match.goldenAllowed,false);
E.run(s,s.match);assert(E.advance(s));assert(f.result);assert.equal(s.week,0);assert.equal(s.calendar.day,day);assert.equal(s.calendar.lastResultKind,'friendly');assert.equal(s.manager.matches,matches);assert.equal(JSON.stringify(s.fixtures),prior);assert.deepEqual(s.teams.map(t=>[t.points,t.pf,t.pa,t.w,t.d,t.l]),t);assert.deepEqual(s.players.slice(0,apps.length).map(p=>p.appearances),apps);assert(f.finances.gate>0);assert(f.summary.players.every(a=>a.length>0));assert.equal(E.advance(s),false);
let state=JSON.parse(JSON.stringify(s));E.ensureCalendar(state);assert.deepEqual(state.calendar.friendlies[0].result,f.result);console.log('PASS friendly date collision/cancel, explicit kickoff, report and cash; league schedule, points and player stats unchanged.');
