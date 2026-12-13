import json,re,collections,hashlib
from pathlib import Path
r=Path('/tmp/plotwise-corpus'); pages=json.loads((r/'pages.json').read_text())
report=json.loads((r/'extraction.json').read_text()) if (r/'extraction.json').exists() else {'pages':len(pages),'textPages':0,'ocrPages':[],'unreadableOrBlank':[]}
code_re=re.compile(r'(?:СП\s*РК|СН\s*РК|ҚР\s*ЕЖ|ҚР\s*ҚН|ГОСТ(?:\s*Р)?|СНиП(?:\s*РК)?|МСН|МСП|СТ\s*РК|НТП\s*РК|РДС\s*РК|ТР\s*РК)\s*(?:EN\s*)?\d[\d.]*(?:[-–][\d.]+)+(?:[-–]\d+)*\*?',re.I)
norm=lambda c:' '.join(c.split()).replace('–','-')
def codes(t): return [norm(x) for x in code_re.findall(t)]
def language(t): return 'kz' if len(re.findall('[әғқңөұүһіӘҒҚҢӨҰҮҺІ]',t))>10 else 'ru'

def canon(c):
 c=c.replace('*','')
 c=re.sub(r'^(МСН|МСП)(\d)',r'\1 \2',c); c=re.sub(r'^ҚР\s*ҚН','СН РК',c); c=re.sub(r'^ҚР\s*(ЕЖ|ҚЖ)','СП РК',c); return c
titles={}; years={}
LAT=str.maketrans('CPKHETOAMBX','СРКНЕТОАМВХ')
def header_code(lines):
 for l in lines[:3]+lines[-2:]:
  l2=l.translate(LAT).strip(' .')
  m=code_re.fullmatch(l2)
  if m: return canon(norm(l2))
 return None
KZW='НОРМАЛАРЫ|ИМАРАТТАР|КЕШЕНДЕР|КОНСТРУКЦИЯЛАРЫ|ЖОБАЛАУ|ЕРЕЖЕЛЕР|ЖИНАҒЫ'
def title_of(lines):
 idx=[k for k,l in enumerate(lines) if re.search(r'СТРОИТЕЛЬНЫЕ НОРМЫ|СВОД ПРАВИЛ',l)]
 out=[]
 if idx:
  for l in lines[idx[-1]+1:]:
   if re.search('РЕСПУБЛИКИ КАЗАХСТАН',l) and not out: continue
   if code_re.search(l.translate(LAT)) or l.upper()!=l or not re.search('[А-ЯЁ]{3}',l) or re.search('ИЗДАНИЕ|ОБЛАСТЬ ПРИМЕНЕНИЯ|[ӘҒҚҢӨҰҮҺІ]',l): break
   out.append(l)
 if not out:
  out=[l for l in lines if len(l)>6 and l.upper()==l and re.search('[А-ЯЁ]{4}',l) and not code_re.search(l.translate(LAT)) and not re.search('[ӘҒҚҢӨҰҮҺІ]|РЕСПУБЛИК|НОРМАТИВ|МИНИСТ|КОМИТЕТ|СВОД ПРАВИЛ|ГОСУДАРСТВ|СТРОИТЕЛЬНЫЕ НОРМЫ|ИЗДАНИЕ|ХОЗЯЙСТВА|ОБЛАСТЬ ПРИМЕН|'+KZW,l)]
 t=re.sub(r'\s+',' ',' '.join(out)).strip()
 t=re.sub(r'^(?:ПО )?ПРОЕКТИРОВАНИЮ И СТРОИТЕЛЬСТВУ ','',t); t=re.sub(r'\s*(?:\(МНТКС\)\s*)?(?:ПРЕДИСЛОВИЕ|ВВЕДЕНИЕ|СОДЕРЖАНИЕ).*$','',t)
 return t[:200]
raw=[]; start=set(); startcode={}
for i,text in enumerate(pages):
 lines=[s.strip() for s in text.splitlines() if s.strip()]
 hc=header_code(lines); raw.append(hc)
 allc=codes(text.translate(LAT))
 if re.search(r'Издание\s+официальное|Официальное\s+издание',text) and len(text)<3500 and allc:
  c=canon(allc[0]); t=title_of(lines)
  if t and (c not in titles or len(titles[c])<8): titles[c]=t
  y=re.findall(r'(?:Астана|Алматы|Нур-Султан)\s*(20\d\d)',text)
  if y: years.setdefault(c,set()).add(y[-1])
  raw[i]=c
 elif re.search(r'Система межгосударственных нормативных документов|МЕЖГОСУДАРСТВЕННЫЕ СТРОИТЕЛЬНЫЕ НОРМЫ','\n'.join(lines[:5]),re.I):
  start.add(i); raw[i]=None
  lc=[canon(norm(m.group(0))) for l in lines[:12] for m in [code_re.match(l.translate(LAT))] if m]
  if lc: startcode[i]=lc[0]
 elif not hc and i>0 and len(pages[i-1])<1200 and sum(bool(re.match(r'\d{1,2}\s+[А-ЯЁ][а-яё]+',l)) for l in lines[:6])>=3: start.add(i)
def near(a,b): return len(a)==len(b) and sum(x!=y for x,y in zip(a,b))==1
known=set(titles)
fix={}
for c in set(x for x in raw if x and x not in known):
 m=[k for k in known if near(c,k)]
 if len(m)==1: fix[c]=m[0]
raw=[fix.get(x,x) for x in raw]
# headerless runs: short ones inherit, long ones become their own automatically bounded document
i=0; n=len(raw)
while i<n:
 if raw[i] is None:
  j=i
  while j<n and raw[j] is None: j+=1
  cuts=sorted(set([i]+[k for k in start if i<k<j]))+[j]
  for a2,b2 in zip(cuts,cuts[1:]):
   ls=[s.strip() for s in pages[a2].splitlines() if s.strip()]
   pk=a2-1
   while pk>0 and raw[pk-1]==raw[a2-1]: pk-=1
   if a2==i and a2 not in start and i>0 and (j-i<4 or (j<n and raw[j]==raw[i-1]) or (i-pk<=2 and re.match('МСП|МСН|СНиП',raw[i-1]))): lab=raw[i-1]
   elif a2 in startcode: lab=startcode[a2]
   else:
    l3=[x.strip() for pg in pages[a2:min(a2+3,b2)] for x in pg.splitlines()[:6] if x.strip()]
    lc=[canon(norm(m.group(0))) for l in l3 for m in [code_re.match(l.translate(LAT))] if m and '«' in l]
    lab=lc[0] if lc else f'Документ без обозначения, PDF с. {a2+1}–{b2}'
   t=title_of(ls)
   if t and a2 in start: titles[lab]=t
   elif t: titles.setdefault(lab,t)
   for k in range(a2,b2): raw[k]=lab
  i=j
 else: i+=1
# merge short runs sandwiched inside one document (header typos)
runs=[]
for i,c in enumerate(raw):
 if runs and runs[-1][0]==c: runs[-1][2]=i+1
 else: runs.append([c,i,i+1])
for k in range(1,len(runs)-1):
 if runs[k][2]-runs[k][1]<=3 and runs[k-1][0]==runs[k+1][0] and 'PDF с.' not in runs[k][0]:
  for p in range(runs[k][1],runs[k][2]): raw[p]=runs[k-1][0]
docs=[]; meta=[]; postings=collections.defaultdict(list); seen={}; dup=[]
for i,text in enumerate(pages):
 lines=[s.strip() for s in text.splitlines() if s.strip()]
 if not docs or docs[-1]['code']!=raw[i]:
  if docs: docs[-1]['end']=i
  am=re.search(r'(?:Внесены изменения|С изменени).{0,400}?\d{4}\s*(?:г\.|года|\))',' '.join(' '.join(pages[i:i+6]).split()))
  ys=sorted(years.get(raw[i],[]))
  ed=(('Издание '+', '.join(ys)+' г. по титульному листу копии. ') if ys else 'Год издания не определён автоматически. ')+(am.group(0) if am else '')
  docs.append({'code':raw[i],'title':titles.get(raw[i],'Название не определено автоматически'),'auto':True,'edition':ed.strip()[:400],'start':i+1,'end':len(pages)})
 sec=re.search(r'^\s*(\d+\.\d+(?:\.\d+)*)\s+\S',text,re.M)
 foot=next((s for s in lines[:3]+lines[-2:] if re.fullmatch(r'\d{1,4}|[IVXivx]{1,6}',s)),'')
 meta.append({'page':i+1,'document':len(docs)-1,'lang':language(text),'printed':foot,'section':sec.group(1) if sec else ''})
 h=hashlib.sha256(re.sub(r'\s+',' ',text).encode()).hexdigest()
 if len(text)>200 and h in seen: dup.append([seen[h],i+1]); continue
 seen[h]=i+1
 cnt=collections.Counter(w.lower().replace('ё','е')[:5] for w in re.findall(r'[^\W\d_]+',text) if len(w)>=4)
 meta[-1]['len']=sum(cnt.values())
 for tok,c in cnt.items(): postings[tok]+=[i,min(c,9)]
 for cl in set(re.findall(r'^\s*(\d+\.\d+(?:\.\d+)*)\*?\s+\S',text,re.M)): postings['#'+cl]+=[i,1]
# drop terms on >35% pages (no ranking value) to keep the index small
postings={k:v for k,v in postings.items() if len(v)/2<=len(pages)*0.35 and (len(v)>2 or len(k)>=5)}
for o in range(0,len(pages),100): (r/f'pages-{o//100:03}.json').write_text(json.dumps(pages[o:o+100],ensure_ascii=False,separators=(',',':')))
(r/'index.json').write_text(json.dumps({'pages':meta,'documents':docs,'postings':postings,'report':report,'duplicatePages':dup},ensure_ascii=False,separators=(',',':')))
(r/'documents.json').write_text(json.dumps(docs,ensure_ascii=False,indent=1))
print(len(pages),'docs',len(docs),'unique codes',len(set(d['code'] for d in docs)),'index MB',round((r/'index.json').stat().st_size/1e6,1),'dups',len(dup),'kz pages',sum(m['lang']=='kz' for m in meta))
for d in docs: print(d['start'],d['end'],d['code'],'|',d['title'][:60],'|',d['edition'][:90])
