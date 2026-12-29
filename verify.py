import build as b, json,sys
from unittest.mock import patch
from urllib.error import HTTPError
d=b.valid(json.loads(b.ref.read_text()))
def response(slug,name):
 row={'status':'ok','model_id':'a','entities':[{'name':name},{'name':name}]}
 return {'question':{'slug':slug},'week_start':d['date'],'responses':[row,row,dict(row,status='failed',model_id='b'),dict(row,model_id='x',week_start='2025-01-05')]}
a=response(b.slugs[0],'성심조림');c=response(b.slugs[1],'몽탄')
new=b.combine([a,c])
assert new['counts']=={'9':1,'10':1} and new['groups']==[[9],[10]]
assert b.refresh(d,'')[1]
for err in [TimeoutError(),HTTPError('https://example.org',429,'limit',{},None),HTTPError('https://example.org',503,'failure',{},None),[a,dict(c,responses=[])],[a,dict(c,week_start='2025-01-05')],[a,a]]:
 with patch.object(b,'get',side_effect=err):
  old,w=b.refresh(d,'dummy')
  assert old==d and w
with patch.object(b,'get',side_effect=[a,c]):
 assert b.refresh(d,'dummy')==(new,'')
for i,m in enumerate(b.menus):
 assert m['id']==i and m['url'].startswith('https://') and m['price']>0 and len(m['phone'])>=11
assert 'GENRANK_API_KEY' not in b.render(d)
print('PASS data validation, cache fallback, aliases, duplicates, stale week, error cases')
