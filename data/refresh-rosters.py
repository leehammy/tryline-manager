import json,re,urllib.parse,urllib.request,urllib.error,time,pathlib,hashlib,unicodedata
ROOT=pathlib.Path(__file__).resolve().parent
UA='TrylineManagerResearch/0.1 (noncommercial prototype; data licence attribution included)'
WIKI='https://en.wikipedia.org/w/api.php'
CLUBS=[
('Q2352689','Bradford Bulls','Bradford','Bradford Bulls'),
('Q2941467','Castleford Tigers','Castleford','Template:Castleford Tigers current squad'),
('Q862384','Catalans Dragons','Catalans','Template:Catalans Dragons current squad'),
('Q3142169','Huddersfield Giants','Huddersfield','Template:Huddersfield Giants current squad'),
('Q863661','Hull FC','Hull FC','Template:Hull F.C. current squad'),
('Q3143019','Hull KR','Hull KR','Template:Hull Kingston Rovers current squad'),
('Q1202117','Leeds Rhinos','Leeds','Template:Leeds Rhinos current squad'),
('Q3229159','Leigh Leopards','Leigh','Template:Leigh Leopards current squad'),
('Q863469','London Broncos','London','London Broncos'),
('Q1134319','St Helens','St Helens','Template:St Helens R.F.C. current squad'),
('Q3532920','Toulouse Olympique','Toulouse','Toulouse Olympique'),
('Q3565244','Wakefield Trinity','Wakefield','Template:Wakefield Trinity current squad'),
('Q2549837','Warrington Wolves','Warrington','Template:Warrington Wolves current squad'),
('Q1210267','Wigan Warriors','Wigan','Template:Wigan Warriors current squad'),
('Q3572603','York Knights','York','Template:York Knights current squad')]
POSITIONS=set('FB WG CE SO SH PR HK SR LF'.split())
COUNTRIES={'ENG':'England','AUS':'Australia','NZL':'New Zealand','NZ':'New Zealand','FRA':'France','WAL':'Wales','SCO':'Scotland','IRE':'Ireland','IRL':'Ireland','SAM':'Samoa','TON':'Tonga','PNG':'Papua New Guinea','FIJ':'Fiji','COK':'Cook Islands','USA':'United States','JAM':'Jamaica','SRB':'Serbia','TUR':'Turkey','LEB':'Lebanon','NGA':'Nigeria','ITA':'Italy','GBR':'Great Britain','GB':'Great Britain'}
SEASON=2027
ASOF='2026-12-31'
def api(endpoint,params,tries=3):
    req=urllib.request.Request(endpoint+'?'+urllib.parse.urlencode(params),headers={'User-Agent':UA,'Accept':'application/json'})
    for attempt in range(tries):
        try:
            with urllib.request.urlopen(req,timeout=40) as r:return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code not in (429,503,502) or attempt+1==tries:raise
            time.sleep(max(5,min(int(e.headers.get('Retry-After','10') or '10'),60)))
def pages(titles):
    r=api(WIKI,{'action':'query','titles':'|'.join(titles),'prop':'revisions','rvprop':'ids|timestamp|content','rvslots':'main','redirects':'1','format':'json','formatversion':'2'})
    pmap={p['title']:p for p in r['query']['pages']}
    for k in ('normalized','redirects'):
        for e in r['query'].get(k,[]):
            if e['to'] in pmap:pmap[e['from']]=pmap[e['to']]
    return pmap
def split_top(text):
    out=[];last=brace=link=i=0
    while i<len(text):
        d=text[i:i+2]
        if d=='{{':brace+=1;i+=2;continue
        if d=='}}':brace-=1;i+=2;continue
        if d=='[[':link+=1;i+=2;continue
        if d==']]':link-=1;i+=2;continue
        if text[i]=='|' and brace==0 and link==0:out.append(text[last:i]);last=i+1
        i+=1
    out.append(text[last:]);return out
def template_at(w,start):
    balance=0;i=start
    while i<len(w):
        d=w[i:i+2]
        if d=='{{':balance+=1;i+=2;continue
        if d=='}}':
            balance-=1;i+=2
            if balance==0:return w[start:i]
            continue
        i+=1
    return None
def params(t):
    fields=split_top(t[2:-2]);vals={}
    for f in fields[1:]:
        if '=' in f:
            k,v=f.split('=',1);vals[k.strip().lower()]=v.strip()
    return fields[0].strip().lower(),vals
def plain(s):
    s=re.sub(r'<ref\b[^>]*>.*?</ref>','',s,flags=re.I|re.S)
    s=re.sub(r'<[^>]*>','',s)
    s=re.sub(r'\{\{[^{}]*\}\}','',s)
    s=re.sub(r'\[\[([^]|]+)(?:\|([^]]+))?\]\]',lambda m:m.group(2) or m.group(1),s)
    s=re.sub(r'\s*\((?:gk|c|vc|captain|vice-captain)\)\s*',' ',s,flags=re.I)
    return ' '.join(s.replace("'''","").replace("''","").split()).strip()
def parse_squad(page,expect):
    rev=page.get('revisions',[{}])[0];title=page['title'];wt=rev.get('slots',{}).get('main',{}).get('content','')
    wt=re.sub(r'<!--.*?-->','',wt,flags=re.S)
    templates=[]
    for hit in re.finditer(r'\{\{\s*(?:Rls|Rugby league squad)\s*(?=[|\n])',wt,re.I):
        t=template_at(wt,hit.start())
        if t:templates.append(params(t)[1])
    if not templates:return None
    choices=[t for t in templates if str(expect) in t.get('squadname','')] or templates
    t=max(choices,key=lambda t:len([k for k in t if k.startswith('list')]))
    sm=re.search(r'20\d\d',t.get('squadname',''));listed=int(sm.group()) if sm else None
    url='https://en.wikipedia.org/w/index.php?oldid='+str(rev['revid'])
    section=t.get('date','').strip() or None; rows=[]
    for k,v in t.items():
        if not k.startswith('list'):continue
        hit=re.search(r'\{\{\s*(?:Rls player|Rugby league squad player)\s*(?=[|\n])',v,re.I)
        if not hit:continue
        temp=template_at(v,hit.start())
        if not temp:continue
        _,d=params(temp);raw=d.get('name','');name=plain(raw)
        if not name or name in ('–','-','N/A','TBC'):continue
        links=re.findall(r'\[\[([^]|]+)(?:\|[^]]+)?\]\]',raw)
        article=links[-1].strip().replace(' ','_') if links else None
        flags=re.findall(r'\{\{\s*(?:flag ?icon|rlicon)\s*\|\s*([^|}]+)',v,re.I)
        nation=COUNTRIES.get(flags[0].strip().upper(),flags[0].strip()) if flags else None
        no=d.get('no','').strip();number=int(no) if no.isdigit() else None
        pp=[]
        for p in [d.get('pos',''),d.get('pos2',''),d.get('pos3',''),d.get('pos4',''),d.get('pos5','')]:
            p=p.strip().upper()
            if p in POSITIONS and p not in pp:pp.append(p)
        slug=article or unicodedata.normalize('NFKD',name).casefold()
        ident='wiki-'+hashlib.sha256(slug.encode()).hexdigest()[:15]
        rows.append({'id':ident,'name':name,'number':number,'positions':pp,'nationality':nation,'birthDate':None,'age':None,
            'captain':bool(d.get('captain','').lower() in ['y','yes','1','true'] or re.search(r'\(c\)',raw,re.I)),
            'goalKicker':bool(re.search(r'\(gk\)',v,re.I) or d.get('goalkicker','').lower() in ['y','yes','1','true']),
            'wikidataId':None,'clubAppearances':None,'sourcePage':url,'wikipediaPage':article})
    return {'source':{'title':title,'revision':rev['revid'],'url':url,'pageModified':rev.get('timestamp'),'asOf':section,'listedSeason':listed,'licence':'CC-BY-SA-4.0'},'players':rows}
def write(pack):
    compact=json.dumps(pack,ensure_ascii=False,separators=(',',':'))
    (ROOT/'roster-pack.json').write_text(compact+'\n',encoding='utf-8')
    (ROOT/'roster-pack.js').write_text('/* CC BY-SA 4.0; attribution and sources bundled. */\n(function(root){const data='+compact+';if(typeof module!=="undefined"&&module.exports)module.exports=data;root.TrylineRosterPack=data;})(typeof globalThis!=="undefined"?globalThis:this);\n',encoding='utf-8')
def main():
    pmap=pages([c[3] for c in CLUBS]+['2026 Wigan Warriors season'])
    clubs=[]
    for cid,name,short,title in CLUBS:
        parsed=parse_squad(pmap[title],SEASON)
        if not parsed or not parsed['players']:
            if cid=='Q1210267':
                parsed=parse_squad(pmap['2026 Wigan Warriors season'],2026)
                parsed['source']['fallbackReason']='The 2027 squad is not yet populated in the source template; 2026 squad is a dated provisional fallback.'
            else:raise ValueError(f'No parsed roster: {name}')
        clubs.append({'id':cid,'name':name,'shortName':short,**parsed})
    by={}
    for c in clubs:
        for p in c['players']:by.setdefault(p['id'],[]).append((c,p))
    conflicts=[]
    for key,group in by.items():
        if len(group)==1:continue
        current=[(c,p) for c,p in group if c['source']['listedSeason']==SEASON]
        if len(current)==1:
            keep=current[0]
            for c,p in group:
                if (c,p)!=keep:c['players'].remove(p)
            conflicts.append({'playerId':key,'name':group[0][1]['name'],'clubs':[c['name'] for c,p in group],'resolution':'Current-season membership preferred over dated fallback.'})
        else:
            for c,p in group:c['players'].remove(p)
            conflicts.append({'playerId':key,'name':group[0][1]['name'],'clubs':[c['name'] for c,p in group],'resolution':'Ambiguous simultaneous membership omitted pending verification.'})
    pack={'schemaVersion':1,'season':SEASON,'retrieved':ASOF,'licence':'CC-BY-SA-4.0','licenceUrl':'https://creativecommons.org/licenses/by-sa/4.0/',
    'attribution':'Adapted from English Wikipedia rugby league squad tables by their contributors; links to source revisions per club. Wikidata structured facts, if present, CC0. Names, roster rows, position codes and sporting country affiliations normalised to JSON; missing facts are null, not imputed. Database contains no game ratings or emblems.',
    'notes':['Provisional pre-season 2027 snapshot; squad revisions and dates differ. Confirm with clubs before claiming definitive 2027 squads.','Sporting nationality reflects the squad-table flag, not citizenship. Blank means not published.','Some clubs may list 2026 squad as an explicitly labelled fallback. No age or appearances guessed.','Club and player identity facts are separated from all simulated game traits.'],
    'clubs':clubs,'membershipConflicts':conflicts}
    write(pack)
    print('Clubs:',len(clubs),'Players:',sum(len(c['players']) for c in clubs),'Conflicts:',len(conflicts))
    for c in clubs:print(c['name'],c['source']['listedSeason'],len(c['players']),sum(bool(p['positions']) for p in c['players']),c['source']['revision'])
if __name__=='__main__':main()

