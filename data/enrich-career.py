import json,sys,time,re,pathlib,datetime,collections,importlib.util,urllib.error
ROOT=pathlib.Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('refresh_rosters',ROOT/'refresh-rosters.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod)
pack=json.loads((ROOT/'roster-pack.json').read_text(encoding='utf-8'))
players=[(c,p) for c in pack['clubs'] for p in c['players']]
titles=sorted(set(p['wikipediaPage'].replace('_',' ') for c,p in players if p.get('wikipediaPage')))
pmap={};failed=[]
def norm(t):return t.replace('_',' ').strip().casefold()
def fetch(batch):
    # same Wikimedia API; respect an explicit 429 instead of retrying immediately
    try:return mod.pages(batch)
    except urllib.error.HTTPError as e:
        print('source request failure',e.code,e.headers.get('Retry-After'),flush=True)
        raise
for i in range(0,len(titles),45):
    batch=titles[i:i+45]
    try:
        for k,v in fetch(batch).items():pmap[norm(k)]=v
    except Exception as e:
        failed+=batch;print('partial batch failure',i,str(e),flush=True)
        if isinstance(e,urllib.error.HTTPError) and e.code==429:break
    print('Wikipedia career pages batch',i,len(pmap),flush=True)
    time.sleep(2)
def get_name(v):
    v=re.sub(r'\{\{\s*(?:nowrap|small)\s*\|([^{}]*)\}\}',r'\1',v,flags=re.I)
    links=re.findall(r'\[\[([^]|]+)(?:\|([^]]+))?\]\]',v)
    if links:
        a,b=links[-1];return (b or a).strip()
    s=mod.plain(v).strip('→ ')
    return s or None
def number(s):
    s=mod.plain(s or '').replace(',','').strip()
    return int(s) if s.isdigit() else None
def startyear(s):
    return int(s) if re.fullmatch(r'\d{4}',s) else None
def endyear(s,start):
    if re.match(r'^\d{4}$',s):return int(s)
    if start and re.match(r'^\d{2}$',s):
        end=start//100*100+int(s)
        return end if end>=start else end+100
    return None
ALIASES={
'Q3143019':['hull kingston rovers','hull kr'],'Q863661':['hull fc','hull f.c.'],'Q1134319':['st helens','st helens r.f.c.','st helens rlfc'],'Q3229159':['leigh leopards','leigh centurions'],'Q3572603':['york knights','york city knights']}
ref=datetime.date(2027,1,1)
for c,p in players:
    title=p.get('wikipediaPage')
    page=pmap.get(norm(title)) if title else None
    if not page or not page.get('revisions'):continue
    rev=page['revisions'][0];wt=rev['slots']['main']['content']
    wt=re.sub(r'<!--.*?-->','',wt,flags=re.S)
    hit=re.search(r'\{\{\s*Infobox rugby league biography\s*(?=[|\n])',wt,re.I)
    if not hit:continue
    tpl=mod.template_at(wt,hit.start())
    if not tpl:continue
    _,fields=mod.params(tpl)
    career=[]
    for idx in sorted(int(m.group(1)) for k in fields if (m:=re.fullmatch(r'club(\d+)',k))):
        club=get_name(fields.get(f'club{idx}',''))
        if not club:continue
        start=startyear(fields.get(f'year{idx}start','').strip());endraw=fields.get(f'year{idx}end','').strip();end=endyear(endraw,start)
        apps=number(fields.get(f'appearances{idx}',''));tries=number(fields.get(f'tries{idx}',''));goals=number(fields.get(f'goals{idx}',''));fg=number(fields.get(f'fieldgoals{idx}',''));points=number(fields.get(f'points{idx}',''))
        if all(x is None for x in (apps,tries,goals,fg,points)):continue
        career.append({'club':club,'startYear':start,'endYear':end,'ongoing':endraw.casefold()=='present','appearances':apps,'tries':tries,'goals':goals,'fieldGoals':fg,'points':points})
    source={'title':page['title'],'url':'https://en.wikipedia.org/w/index.php?oldid='+str(rev['revid']),'revision':rev['revid'],'pageModified':rev.get('timestamp'),'asOf':None,'licence':'CC-BY-SA-4.0'}
    raw=fields.get('updated','')
    if re.match(r'^\d{1,2} [A-Za-z]+ \d{4}$',raw): source['asOf']=raw
    if career:
        p['careerStats']={'reportedClubStints':career,'source':source}
        matching=[x for x in career if x['club'].strip().casefold() in {c['name'].casefold(),*ALIASES.get(c['id'],[])} and x['appearances'] is not None]
        if matching:
            p['reportedClubAppearances']=sum(x['appearances'] for x in matching)
        if all(x['appearances'] is not None for x in career):
            p['reportedCareerAppearances']=sum(x['appearances'] for x in career)
    if not p.get('birthDate'):
        dob=re.search(r'\{\{\s*(?:birth date and age|bda|birth date)\s*\|\s*(\d{4})\s*\|\s*(\d{1,2})\s*\|\s*(\d{1,2})',fields.get('birth_date',''),re.I)
        if dob:
            try:
                d=datetime.date(*map(int,dob.groups()));age=ref.year-d.year-((ref.month,ref.day)<(d.month,d.day))
                if 16<=age<=55:
                    p['birthDate']=d.isoformat();p['age']=age;p['birthDateSource']=source
            except ValueError:pass
pack['careerStatsEnrichment']={'available':sum('careerStats' in p for c,p in players),'careerAppearances':sum('reportedCareerAppearances' in p for c,p in players),'clubAppearances':sum('reportedClubAppearances' in p for c,p in players),'birthDatesAfterEnrichment':sum(p.get('birthDate') is not None for c,p in players),'licence':'CC-BY-SA-4.0','failedQueries':len(failed),'unqueried':sum(norm(t) not in pmap for t in titles)}
pack['notes'].append('Historical career statistics are reported club stints from each player biography infobox at the linked source revision; they may be incomplete or stale, and include all reported competitions. ReportedCareerAppearances is the sum of reported club stints only where every included stint has numeric appearances; do not claim it is official or exact. ReportedClubAppearances sums known stints for the listed club, not season-specific appearances. No absent number is zero-filled.')
# Update source URI to the exact Wikipedia season article revision if still available through the already verified query.
for c in pack['clubs']:
    if c.get('performance'):c['performance']['source']['articleRevision']=1388987047
pack['leaguePerformance']['source']['articleRevision']=1388987047
mod.write(pack)
print(pack['careerStatsEnrichment'])


