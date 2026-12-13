import pymupdf,json,re,subprocess,os
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
r=Path('/tmp/plotwise-corpus')
pdf='/tmp/plotwise-corpus/repaired.pdf'
pymupdf.TOOLS.mupdf_display_errors(False)
doc=pymupdf.open(pdf); n=doc.page_count; print('pages',n,flush=True)
pages=[]; errors=[]; low=[]
for i in range(n):
 try: t=doc[i].get_text('text',sort=True)
 except Exception: t=''; errors.append(i+1)
 pages.append(t)
 if len(re.sub(r'\W','',t))<40: low.append(i)
 if i%1000==0: print('text',i,flush=True)
(r/'pages.json').write_text(json.dumps(pages,ensure_ascii=False))
print('low',len(low),'errors',len(errors),flush=True)
def ocr(i):
 f=r/f'ocr-{i+1}.png'
 try: pymupdf.open(pdf)[i].get_pixmap(dpi=150).save(str(f))
 except Exception: return i,''
 p=subprocess.run(['tesseract',str(f),'stdout','-l','rus+kaz+eng'],capture_output=True,text=True,env={**os.environ,'OMP_THREAD_LIMIT':'1'})
 f.unlink(missing_ok=True); return i,p.stdout if p.returncode==0 else ''
ocrd=[]; failed=[]
with ThreadPoolExecutor(3) as ex:
 for k,(i,t) in enumerate(ex.map(ocr,low)):
  if len(re.sub(r'\W','',t))>=40: pages[i]=t; ocrd.append(i+1)
  else: failed.append(i+1)
  if k%50==0: print('ocr',k,flush=True)
(r/'pages.json').write_text(json.dumps(pages,ensure_ascii=False))
(r/'extraction.json').write_text(json.dumps({'pages':n,'textPages':n-len(low),'ocrPages':ocrd,'unreadableOrBlank':failed,'readErrors':errors}))
print(json.dumps({'pages':n,'textPages':n-len(low),'ocr':len(ocrd),'unreadableOrBlank':len(failed),'readErrors':errors[:20]}),flush=True)
