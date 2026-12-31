const assert=require('node:assert/strict'), E=require('./engine.js');
let s=E.newGame(0,12345);
assert.equal(s.teams.length,12);assert.equal(s.fixtures.length,22);assert.equal(s.players.length,340);
assert(E.validLineup(s,s.lineup,0));assert.equal(new Set(s.players.map(p=>p.id)).size,s.players.length);
const pairs=new Map();for(const round of s.fixtures){assert.equal(round.length,6);assert.equal(new Set(round.flatMap(f=>[f.h,f.a])).size,12);for(const f of round){const k=f.h+':'+f.a;pairs.set(k,(pairs.get(k)||0)+1);}} assert.equal(pairs.size,132);assert([...pairs.values()].every(x=>x===1));
const f=s.fixtures[0].find(f=>f.h===s.team||f.a===s.team);
let a=E.run(s,E.startMatch(s,f)),b=E.startMatch(s,f);while(!b.finished)E.step(s,b);assert.deepEqual(a,b);
assert.equal(a.clock,4800);assert(a.half);for(let i=0;i<2;i++)assert.equal(a.score[i],4*a.stats[i].tries+2*a.stats[i].goals+2*a.stats[i].penalty+a.stats[i].drop);
let m=E.startMatch(s,f);for(let j=0;j<38;j++)E.step(s,m);let copy=JSON.parse(JSON.stringify(m));E.run(s,m);E.run(s,copy);assert.deepEqual(m,copy);
m=E.startMatch(s,f);const idx=m.h===s.team?0:1;assert(E.interchange(s,m,idx,0,13));assert.equal(m.changes[idx],1);assert.equal(new Set(m.lineups[idx]).size,17);for(let j=0;j<7;j++)assert(E.interchange(s,m,idx,0,13));assert(!E.interchange(s,m,idx,0,13));
let fAgent=s.players.find(p=>p.club===-1),balance=s.teams[0].cash;assert.equal(E.sign(s,fAgent.id),true);assert.equal(fAgent.club,0);assert(s.teams[0].cash<balance);assert.equal(E.renew(s,fAgent.id),true);assert.equal(fAgent.contract,4);assert.equal(E.sell(s,fAgent.id),true);assert.notEqual(fAgent.club,0);
for(let season=0;season<3;season++){for(let r=0;r<22;r++){let z=s.fixtures[s.week].find(x=>[x.h,x.a].includes(s.team));s.match=E.run(s,E.startMatch(s,z));assert(E.advance(s));assert.equal(s.week,r+1);assert.equal(s.teams.reduce((n,t)=>n+t.pf,0),s.teams.reduce((n,t)=>n+t.pa,0));assert.equal(s.teams.reduce((n,t)=>n+t.w+t.d+t.l,0),12*(r+1));}assert(E.newSeason(s));assert.equal(s.season,2028+season);}
let samples=1000,points=0,tries=0,metres=0,errors=0,draws=0,home=0,min=Infinity,max=0,t0=performance.now();
for(let k=1;k<=samples;k++){let g=E.newGame(k%12,k),m=E.run(g,E.startMatch(g,g.fixtures[0][k%6]));const total=m.score[0]+m.score[1];points+=total;tries+=m.stats[0].tries+m.stats[1].tries;metres+=m.stats[0].metres+m.stats[1].metres;errors+=m.stats[0].errors+m.stats[1].errors;draws+=m.score[0]===m.score[1];home+=m.score[0]>m.score[1];min=Math.min(min,total);max=Math.max(max,total);assert.equal(m.clock,4800);assert(m.finished);assert(m.events.length<600);for(let i=0;i<2;i++)assert.equal(m.score[i],4*m.stats[i].tries+2*m.stats[i].goals+2*m.stats[i].penalty+m.stats[i].drop);}
assert(points/samples>25&&points/samples<60);
console.log('PASS: schedule, 3 full seasons (396 fixtures), lineup/interchanges, transfer/renew/sale, replay determinism, score arithmetic, '+samples+' independent matches.');
console.log(JSON.stringify({samples,points:points/samples,tries:tries/samples,metres:metres/samples,errors:errors/samples,draws:draws/samples,home:home/samples,range:[min,max],ms:Math.round(performance.now()-t0)},null,2));
