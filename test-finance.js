const assert=require('node:assert/strict'),E=require('./engine.js'),F=require('./club-finance.js'),roster=require('./data/roster-pack.js'),grounds=require('./data/stadium-pack.js');
assert.equal(Object.keys(grounds.stadiums).length,15);const s=E.newGame(6,222,roster);
assert(s.teams.every(t=>t.ground.factual&&t.ground.reportedCapacity>0));assert(s.teams.filter(t=>t.ground.historicalAverageAttendance2026!=null).length>=14);
let trueHome=Object.fromEntries(s.teams.map(t=>[t.id,0]));let points=0;
for(let week=0;week<29;week++){
 const round=s.fixtures[s.week];assert(E.simRound(s));
 for(const f of round){assert(f.result&&f.finances);assert(f.finances.attendance<=f.finances.capacity);assert(f.finances.attendance>0);points+=f.result[0]+f.result[1];if(!f.neutral){trueHome[f.h]++;assert.equal(f.finances.awayGate,0)}else{assert(f.finances.homeGate===f.finances.awayGate);}}
 for(const t of s.teams){assert.equal(t.ground.homeGames,trueHome[t.id]);assert.equal(t.cash,t.finance.opening+Object.values(t.finance.totals).reduce((a,b)=>a+b,0));}
}
assert(s.teams.every(t=>t.ground.homeGames===13));assert.equal(s.players.reduce((a,p)=>a+(p.points??0),0),points);assert(s.players.some(p=>p.ratingGames>0&&p.ratingSum/p.ratingGames>=3));
const last=s.lastMatch;assert(last&&last.finances&&Object.values(last.ps).some(p=>p.played&&p.rating));
const t=s.teams[s.team];const after=t.cash,lastRound=s.week-1;
s.week=lastRound;F.settleRound(s,s.fixtures[lastRound],E.roster);assert.equal(t.cash,after,'Do not post same round twice');s.week++;
for(let i=0;i<3;i++)assert(E.simRound(s));assert(s.champion!=null);for(const t of s.teams)assert.equal(t.cash,t.finance.opening+Object.values(t.finance.totals).reduce((a,b)=>a+b,0));
const oldCash=s.teams[s.team].cash;assert(E.newSeason(s));assert.equal(s.teams[s.team].finance.previous.closing,oldCash);assert.equal(s.teams[s.team].finance.opening+Object.values(s.teams[s.team].finance.totals).reduce((a,b)=>a+b,0),s.teams[s.team].cash);
let q=E.newGame(0,45,roster),home=q.teams[0],g=home.ground;q.board.confidence=85;home.cash=2000000;home.finance.opening=home.cash;g.homeGames=3;g.totalAttendance=Math.round(g.capacity*.94*3);const c=g.capacity;assert.equal(E.requestExpansion(q,500),true);assert.equal(home.finance.totals.facilities,-255000);for(let i=0;i<6;i++)E.simRound(q);assert.equal(g.capacity,c+500);assert.equal(g.project,null);
console.log('PASS: 15 sourced stadiums; 13 ordinary gates and neutral/bye correctly accounted; all player scoring points reconcile with match totals; ratings, cash ledger, duplicate round protection, season rollover and stadium expansion.');

