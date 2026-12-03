# 總監12.0 快照驗收程式 v01（B4）。只讀，不改任何檔。
# 用法：python3 check_snap.py <新快照資料夾> <對照表tsv(舊格ID→新格ID)> <輸出報告.json> [允許的G1例外，如 中:gnt-3637-0010:12]
# 對照表需有欄：舊格ID、新格ID、變動（同／改字／改狀態／拆／合／刪／新增…）
import sys,os,csv,json,hashlib,glob,collections
snap,mapf,outf=sys.argv[1:4]; allow=set(sys.argv[4].split(',')) if len(sys.argv)>4 else set()
R={'錯':{}, '數':{}}
def err(k,v):
    R['錯'].setdefault(k,[]).append(v)
# 1 校驗碼
sums=os.path.join(snap,'SHA256SUMS.txt')
for line in open(sums,encoding='utf-8'):
    h,_,fn=line.strip().partition('  ')
    p=os.path.join(snap,fn)
    if not os.path.exists(p): err('校驗碼_缺檔',fn); continue
    hh=hashlib.sha256(open(p,'rb').read()).hexdigest()
    if hh!=h: err('校驗碼_不符',fn)
R['數']['校驗碼檔數']=sum(1 for _ in open(sums,encoding='utf-8'))
# 2 格表
tf=[f for f in glob.glob(os.path.join(snap,'格表_*.tsv'))]
if len(tf)!=1: err('格表數量',len(tf))
rows=list(csv.DictReader(open(tf[0],encoding='utf-8'),delimiter='\t'))
ids=collections.Counter(r['格ID'] for r in rows)
for k,n in ids.items():
    if n>1: err('格ID重複',k)
for r in rows:
    if r['格ID']!=f"{r['本']}:{r['葉ID']}:{r['框ID']}": err('格ID組成不符',r['格ID'])
    if not r['卷']: err('缺卷',r['格ID'])
R['數']['格數']=len(rows)
# 3 每卷數字 vs 快照 json
jf=[f for f in glob.glob(os.path.join(snap,'定本快照_*.json'))]
J=json.load(open(jf[0],encoding='utf-8'))
byv=collections.defaultdict(collections.Counter)
for r in rows:
    c=byv[r['卷']]; c['格']+=1; c['狀:'+r['狀態']]+=1
    if r['狀態']=='定本文字': c['定本文字']+=1
    if '未確認' in r['狀態'] or r['狀態']=='不明': c['未確認']+=1  # 口徑同快照json：未確認*、頂撇未確認、不明
for v,d in J.get('每卷',{}).items():
    for k in ('格','定本文字','未確認'):
        if k in d and d[k]!=byv[v][k]: err('每卷數字不符',f"{v}:{k} json={d[k]} 實算={byv[v][k]}")
R['數']['每卷']={v:{'格':c['格'],'定本文字':c['定本文字'],'未確認':c['未確認']} for v,c in sorted(byv.items())}
# 4 對照表完整
M=list(csv.DictReader(open(mapf,encoding='utf-8'),delimiter='\t'))
new=set(ids); old=collections.Counter(m['舊格ID'] for m in M if m['舊格ID'])
for k,n in old.items():
    if n>1 and not any(m['變動'].startswith('拆') for m in M if m['舊格ID']==k): err('舊格ID重複出現',k)
mapped_new=set()
for m in M:
    for x in (m['新格ID'] or '').split('|'):
        if x: mapped_new.add(x)
        if x and x not in new: err('對照表新格ID不在格表',x)
for k in new-mapped_new: err('格表有、對照表沒對到',k)
R['數']['對照表變動']=dict(collections.Counter(m['變動'] for m in M))
# 5 讀序關卡
gf=glob.glob(os.path.join(snap,'讀序關卡_*.json'))
G=json.load(open(gf[0],encoding='utf-8'))
for o,d in G.get('G1',{}).items():
    for kind in ('區','搬'):
        for a in d.get(kind,[]):
            key=f"{o}:{a[0]}:{a[1]}"
            if key not in allow: err('讀序G1',f"{kind}:{key}")
if G.get('G2'): err('讀序G2行號倒退',len(G['G2']))
for k,v in (G.get('G3') or {}).items():
    if v: err('讀序G3_'+k,len(v))
R['錯數']={k:len(v) for k,v in R['錯'].items()}
R['錯']={k:v[:50] for k,v in R['錯'].items()}
R['結論']='全0通過' if not R['錯數'] else '有錯'
json.dump(R,open(outf,'w',encoding='utf-8'),ensure_ascii=False,indent=1)
print(R['結論'],R['錯數'],'格',R['數']['格數'],'對照',R['數']['對照表變動'])
