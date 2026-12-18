import collections, json
cnt=collections.Counter(); root={}; pos=collections.defaultdict(collections.Counter); first={}
for line in open('morph.txt',encoding='utf8'):
  loc,form,p,tags=line.rstrip('\n').split('\t')
  t=tags.split('|')
  L=[x[4:] for x in t if x.startswith('LEM:')]
  if not L or 'PREF' in t or 'SUFF' in t: continue
  l=L[0]; cnt[l]+=1
  R=[x[5:] for x in t if x.startswith('ROOT:')]
  if R: root.setdefault(l,R[0])
  tag=t[0] if t[0] not in('ACT_PCPL','PASS_PCPL','VN','PN','PRON','DEM','REL','ADJ') else t[0]
  pos[l][p if p!='N' else ('PN' if 'PN' in t else 'N')]+=1
  first.setdefault(l,':'.join(loc.split(':')[:3]))
rows=[]
for i,(l,c) in enumerate(sorted(cnt.items(),key=lambda x:(-x[1],x[0]))):
  rows.append([i,l,root.get(l,''),'/'.join(k for k,_ in pos[l].most_common()),c,first[l]])
json.dump(rows,open('lemmas.json','w'),ensure_ascii=False)
print(len(rows), sum(1 for r in rows if r[4]==1), sum(1 for r in rows if r[4]>=10))
