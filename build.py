"""Build a local-first static meal planner. Network is opt-in and only used with server credentials."""
from pathlib import Path
from datetime import date,datetime,timezone,timedelta
import html,json,re,os,sys,unicodedata
from urllib.request import Request,build_opener,HTTPRedirectHandler
from urllib.error import HTTPError
root=Path(__file__).resolve().parent
ref=root/'reference.json'
saved=root/'weekly.json'
menus=json.loads((root/'menus.json').read_text())
slugs=['places-dining--jeju','dining-best-general-2']
def today():return datetime.now(timezone(timedelta(hours=9))).date()
def norm(s):return re.sub(r'[^가-힣0-9a-z]','',unicodedata.normalize('NFKC',s).lower())
lookup=[{norm(a):m['id'] for m in menus if (m['id']>=10)==(k==1) for a in m['aliases']} for k in range(2)]
class NoRedirect(HTTPRedirectHandler):
 def redirect_request(self,*a,**kw):return None
def get(slug,key):
 req=Request('https://www.genrank.com/api/v2/questions/'+slug+'/results?language=ko',headers={'Authorization':'Bearer '+key,'Accept':'application/json'})
 with build_opener(NoRedirect()).open(req,timeout=12) as res:return json.load(res)
def valid(d):
 dt=date.fromisoformat(d['date'])
 if dt.weekday()!=6 or dt>today() or d['origin'] not in ['api','public'] or len(d['groups'])!=2:raise ValueError
 for k,group in enumerate(d['groups']):
  if not group or len(set(group))!=len(group) or any(type(i)!=int or i not in lookup[k].values() for i in group):raise ValueError
 return d
def combine(results):
 if len(results)!=2:raise ValueError
 week=results[0]['week_start']; groups=[];numbers={}
 for k,r in enumerate(results):
  if r['question']['slug']!=slugs[k] or r['week_start']!=week:raise ValueError
  seen={}
  for a in r['responses']:
   if a['status']!='ok' or a.get('week_start',week)!=week or not a.get('model_id'):continue
   for ent in a['entities']:
    i=lookup[k].get(norm(ent['name']))
    if i is not None:seen.setdefault(i,set()).add(a['model_id'])
  if any(len(x)>6 for x in seen.values()):raise ValueError
  groups.append(sorted(seen,key=lambda i:(-len(seen[i]),i)))
  numbers.update({str(i):len(v) for i,v in seen.items()})
 return valid(dict(date=week,origin='api',groups=groups,counts=numbers))
def refresh(old,key,force=False):
 if not force and old['origin']=='api' and (today()-date.fromisoformat(old['date'])).days<7:return old,''
 if not key:return old,'갱신 설정이 없어 저장된 자료를 사용해요.'
 try:
  new=combine([get(s,key) for s in slugs])
  if new['date']<old['date']:raise ValueError
  return new,''
 except HTTPError as e:return old,'API 오류 '+str(e.code)+'로 저장된 자료를 사용해요.'
 except (TimeoutError,OSError):return old,'연결이 늦어 저장된 자료를 사용해요.'
 except (ValueError,TypeError,KeyError,AttributeError,IndexError):return old,'받은 응답이 비었거나 주차와 식당을 대조하지 못해 저장된 자료를 사용해요.'
def render(d,msg=''):
 valid(d)
 data=dict(d,menus=menus,slugs=slugs,notice=msg)
 return (root/'page.html').read_text().replace('@@STYLE@@',(root/'theme.css').read_text()).replace('@@SCRIPT@@',(root/'logic.js').read_text()).replace('@@DATA@@',json.dumps(data,ensure_ascii=False).replace('<','\\u003c'))
if __name__=='__main__':
 d=valid(json.loads((saved if saved.exists() else ref).read_text()));msg=''
 if '--refresh' in sys.argv:
  d,msg=refresh(d,os.environ.get('GENRANK_API_KEY'),'--force' in sys.argv)
  if not msg:
   p=saved.with_suffix('.tmp');p.write_text(json.dumps(d));p.replace(saved)
 out=root/'dist';out.mkdir(exist_ok=True)
 (out/'index.html').write_text(render(d,msg))
 print(d['origin'],d['date'],msg)
