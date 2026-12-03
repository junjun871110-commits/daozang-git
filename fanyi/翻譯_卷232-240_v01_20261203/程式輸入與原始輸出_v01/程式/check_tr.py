import json,sys
inp,out=sys.argv[1:3]
I=[l.rstrip('\n').split('\t') for l in open(inp)]
try: O=[json.loads(l) for l in open(out) if l.strip()]
except Exception as e: print('JSON 錯',e); sys.exit(1)
st=lambda s:s.replace('（','').replace('）','')
bad=[]
if len(O)!=len(I): print('段數不合',len(O),'應為',len(I))
for k,(a,b) in enumerate(zip(I,O)):
    if b.get('段')!=a[0]: bad.append((k+1,'段ID不合')); continue
    j=''.join(st(y['原']) for y in b['句'])
    if j!=st(a[2]): 
        i=next((n for n,(x,y) in enumerate(zip(j,st(a[2]))) if x!=y),min(len(j),len(st(a[2]))))
        bad.append((k+1,a[0],'原文不合，第%d字起：譯者「%s」／原文「%s」'%(i,j[i:i+12],st(a[2])[i:i+12])))
    for y in b['句']:
        if not all(x in y for x in ('原','譯','術語','沒把握','說明')): bad.append((k+1,'欄位缺'));break
for x in bad[:30]: print(*x)
print('OK' if not bad and len(O)==len(I) else f'不合 {len(bad)} 段')
