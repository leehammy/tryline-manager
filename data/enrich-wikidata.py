import json,sys,time,re,pathlib,datetime,collections,urllib.parse,urllib.request,urllib.error
import importlib.util
ROOT=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('refresh_rosters',ROOT/'refresh-rosters.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
pack=json.loads((ROOT/'roster-pack.json').read_text(encoding='utf-8'))
players=[(c,p) for c in pack['clubs'] for p in c['players']]
def val(c):
    return c.get('datavalue',{}).get('value')
def norm(t):
    return t.replace('_',' ').strip().casefold()
def get_birth(e):
    for claim in e.get('claims',{}).get('P569',[]):
        if claim.get('rank')=='deprecated':continue
        v=val(claim.get('mainsnak',{}))
        if not isinstance(v,dict):continue
        precision=v.get('precision',0); t=v.get('time','')
        if precision>=11 and re.match(r'^\+\d{4}-\d\d-\d\d',t):
            try:return datetime.date.fromisoformat(t[1:11])
            except ValueError:pass
    return None
def get_apps(e,club):
    candidates=[]
    for c in e.get('claims',{}).get('P54',[]):
        if c.get('rank')=='deprecated':continue
        cv=val(c.get('mainsnak',{}))
        if not isinstance(cv,dict) or cv.get('id')!=club:continue
        for q in c.get('qualifiers',{}).get('P1350',[]):
            amount=val(q)
            if isinstance(amount,dict) and amount.get('amount'):
                try: n=int(amount['amount']); 
                except ValueError: continue
                if n>=0:candidates.append(n)
    return candidates[0] if len(set(candidates))==1 else None
titles=sorted(set(p['wikipediaPage'].replace('_',' ') for c,p in players if p.get('wikipediaPage')))
entities={}; failed=[]
for i in range(0,len(titles),45):
    batch=titles[i:i+45]
    try:
        r=mod.api('https://www.wikidata.org/w/api.php',{'action':'wbgetentities','sites':'enwiki','titles':'|'.join(batch),'props':'claims|sitelinks','sitefilter':'enwiki','redirects':'yes','format':'json'},tries=2)
        for e in r.get('entities',{}).values():
            title=e.get('sitelinks',{}).get('enwiki',{}).get('title')
            if title and e.get('id'):entities[norm(title)]=e
        print(i,len(titles),len(entities),flush=True)
    except Exception as err:
        failed+=batch;print('partial batch failure',i,str(err),flush=True)
    time.sleep(.8)
reference=datetime.date(2027,1,1)
for club,p in players:
    if not p.get('wikipediaPage'):continue
    e=entities.get(norm(p['wikipediaPage']))
    if not e:continue
    p['wikidataId']=e['id'];p['wikidataSource']='https://www.wikidata.org/wiki/'+e['id']
    dob=get_birth(e)
    if dob:
        age=reference.year-dob.year-((reference.month,reference.day)<(dob.month,dob.day))
        if 16<=age<=55:p['birthDate']=dob.isoformat();p['age']=age
    p['clubAppearances']=get_apps(e,club['id'])
pack['ageReference']='2027-01-01'
pack['notes'].append('Age computed at ageReference only from exact Wikidata date-of-birth statements. Club appearances reflect an explicit unambiguous P1350 qualifier on Wikidata club membership, not necessarily 2026 season or latest career total. Missing facts stay null.')
pack['wikidataEnrichment']={'licence':'CC0-1.0','url':'https://www.wikidata.org/wiki/Wikidata:Licensing','matched':sum(bool(p['wikidataId']) for c,p in players),'birthDates':sum(bool(p['birthDate']) for c,p in players),'clubAppearances':sum(p['clubAppearances'] is not None for c,p in players),'failedQueries':len(failed)}
mod.write(pack)
print(pack['wikidataEnrichment'])

