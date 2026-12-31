const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const raw=JSON.parse(fs.readFileSync(path.join(__dirname,'roster-pack.json'),'utf8'));
const pack=require('./roster-pack.js');assert.deepEqual(pack,raw);
const context={}; vm.createContext(context);vm.runInContext(fs.readFileSync(path.join(__dirname,'roster-pack.js'),'utf8'),context);assert.deepEqual(JSON.parse(JSON.stringify(context.TrylineRosterPack)),raw);
assert.equal(raw.schemaVersion,1);assert.equal(raw.season,2027);assert.equal(raw.licence,'CC-BY-SA-4.0');assert.equal(raw.clubs.length,15);
const allowed=new Set('FB WG CE SO SH PR HK SR LF'.split(' ')); const ids=new Set();
for(const c of raw.clubs){assert.ok(/^Q\d+$/.test(c.id));assert.ok(c.players.length>=22);assert.ok(c.source.revision>0); assert.ok(c.source.url.startsWith('https://en.wikipedia.org/w/index.php?oldid='));assert.ok([2026,2027].includes(c.source.listedSeason));
for(const p of c.players){assert.ok(p.name&&p.id&&!ids.has(p.id),p.name);assert.ok(!p.name.includes('{{')&&!p.name.includes('}}'),p.name);ids.add(p.id); assert.ok(Array.isArray(p.positions)&&p.positions.every(q=>allowed.has(q)),p.name); assert.ok(p.number===null||Number.isInteger(p.number));assert.ok(p.age===null||(p.age>=16&&p.age<=55));assert.ok(p.age===null||/^\d{4}-\d\d-\d\d$/.test(p.birthDate));if(p.careerStats){assert.ok(p.careerStats.source.revision);for(const x of p.careerStats.reportedClubStints){for(const k of ['appearances','tries','goals','fieldGoals','points'])assert.ok(x[k]===null||Number.isInteger(x[k])&&x[k]>=0);}} }
}
assert.equal(raw.clubs.filter(c=>c.source.listedSeason===2026).length,1);
const actual=raw.clubs.filter(c=>c.performance);assert.equal(actual.length,14);assert.equal(actual.reduce((a,c)=>a+c.performance.pointsFor,0),8807);assert.equal(actual.reduce((a,c)=>a+c.performance.pointsAgainst,0),8807);assert.equal(actual.reduce((a,c)=>a+c.performance.played,0),378);
for(const c of actual){const p=c.performance;assert.equal(p.wins+p.draws+p.losses,p.played);assert.equal(p.pointsFor-p.pointsAgainst,p.pointDifference);assert.equal(p.leaguePoints,2*p.wins+p.draws);}
console.log({clubs:raw.clubs.length,players:ids.size,exactDates:raw.clubs.flatMap(c=>c.players).filter(p=>p.birthDate).length,careerStats:raw.clubs.flatMap(c=>c.players).filter(p=>p.careerStats).length,missingPosition:raw.clubs.flatMap(c=>c.players).filter(p=>!p.positions.length).length,bytes:fs.statSync(path.join(__dirname,'roster-pack.js')).size,meanCombinedPoints:raw.leaguePerformance.meanCombinedPointsPerMatch});

