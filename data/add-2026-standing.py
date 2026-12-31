import json,pathlib,importlib.util
ROOT=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('refresh_rosters',ROOT/'refresh-rosters.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
p=json.loads((ROOT/'roster-pack.json').read_text(encoding='utf-8'))
source={'url':'https://en.wikipedia.org/wiki/2026_Super_League_season#Table','title':'2026 Super League season — Table (English Wikipedia contributors)','licence':'CC-BY-SA-4.0','retrieved':'2026-12-31','asOf':'2026-09-12','crossCheck':'https://www.superleague.co.uk/'}
# rank, wins, losses, PF, PA, pts; factual aggregates manually normalised from linked licensed table.
rows={
'Q1210267':(1,22,5,851,439,44),'Q1202117':(2,20,7,904,426,40),'Q2549837':(3,20,7,726,465,40),
'Q3565244':(4,19,8,709,486,38),'Q3229159':(5,17,10,644,497,34),'Q3143019':(6,16,11,748,503,32),
'Q1134319':(7,15,12,636,614,30),'Q3532920':(8,10,17,578,704,20),'Q862384':(9,10,17,537,802,20),
'Q3572603':(10,9,18,545,791,18),'Q863661':(11,8,19,488,597,16),'Q3142169':(12,8,19,509,765,16),
'Q2941467':(13,8,19,464,866,16),'Q2352689':(14,7,20,468,852,14)}
for c in p['clubs']:
 if c['id'] not in rows:c['performance']=None;continue
 rank,w,l,pf,pa,lp=rows[c['id']]
 c['performance']={'season':2026,'competition':'Super League','rank':rank,'played':27,'wins':w,'draws':0,'losses':l,'pointsFor':pf,'pointsAgainst':pa,'leaguePoints':lp,'pointDifference':pf-pa,'source':source}
total=sum(r[3] for r in rows.values());assert total==sum(r[4] for r in rows.values());assert sum(r[1] for r in rows.values())==189
p['leaguePerformance']={'season':2026,'regularSeasonMatches':189,'pointsForTotal':total,'meanCombinedPointsPerMatch':total/189,'teamCount':14,'source':source,'notes':'London Broncos (new 2027 entrant) had no 2026 Super League record. A null historical performance is not a measured zero.'}
mod.write(p)
print(p['leaguePerformance'])

