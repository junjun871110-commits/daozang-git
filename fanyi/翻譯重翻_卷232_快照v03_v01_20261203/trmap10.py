# 查詢介面 10.0：卷232 試跑翻譯對到資料包 v02（快照 v03）。程式只做格 ID 與字串。v01
# 輸出每位譯者：沿用句（格 ID 起訖）、需重翻範圍（缺口：改字／新收／刪除造成）、跨新段界的句。
import json,re,sys,collections as C
OP,NP,TRD,OUT=sys.argv[1:5]
oL=json.load(open(f'{OP}/字流_232_gnt_v01.json'))['格']; oG={s['id']:s for s in json.load(open(f'{OP}/分段_232_gnt_v01.json'))['段']}
nL=json.load(open(f'{NP}/字流_232_gnt_v02.json'))['格']; nS=json.load(open(f'{NP}/分段_232_gnt_v02.json'))['段']
nidx={c[0]:i for i,c in enumerate(nL)}; segof=[None]*len(nL)
for s in nS:
    for i in range(s['s'],s['e']): segof[i]=s['id']
def tk(s): return re.findall(r'〔[^〕]*〕|.', s.replace('（','').replace('）',''))
res={}
for who in ('甲1','甲2'):
    T=[json.loads(l) for l in open(f'{TRD}/{who}.jsonl')]; keep=[]; cov=[False]*len(nL); cross=[]
    for x in T:
        p=oG[x['段']]['s']
        for y in x['句']:
            n=len(tk(y['原'])); cells=oL[p:p+n]; p+=n; ids=[c[0] for c in cells]
            ok=all(g in nidx and nL[nidx[g]][1]==c[1] for g,c in zip(ids,cells)) and [nidx[g] for g in ids]==list(range(nidx[ids[0]],nidx[ids[0]]+n))
            if not ok: continue
            a=nidx[ids[0]]; b=a+n
            if len({segof[i] for i in range(a,b)})>1: cross.append([a,b]); continue
            for i in range(a,b): cov[i]=True
            keep.append({'起格':ids[0],'訖格':ids[-1],'s':a,'e':b,'段':segof[a],'原':y['原'],'譯':y['譯'],'術語':y.get('術語',[]),'沒把握':y['沒把握'],'說明':y.get('說明',''),'來源':f'{who} 試跑 v01（快照v02）'})
    gaps=[];i=0
    while i<len(nL):
        if not cov[i]:
            j=i
            while j<len(nL) and not cov[j] and segof[j]==segof[i]: j+=1
            gaps.append({'s':i,'e':j,'段':segof[i],'起格':nL[i][0],'訖格':nL[j-1][0],'原':''.join(c[1] for c in nL[i:j]),'格數':j-i}); i=j
        else: i+=1
    res[who]={'沿用句':keep,'需重翻範圍':gaps,'跨新段界句數':len(cross)}
    print(who,'沿用',len(keep),'跨段界',len(cross),'需重翻範圍',len(gaps),'格',sum(g['格數'] for g in gaps))
json.dump(res,open(OUT,'w'),ensure_ascii=False,indent=0)
