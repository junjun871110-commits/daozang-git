# v02（15:3x）：「不明」與「要更多資料」在校勘台是同一種類，比對時視為相同（39.0 對帳指出）。
# 總監12.0 獨立核：Jun 整頁修框的最後框，是否都在新定本（v03 run2）同頁出現（座標＋種類完全相同）
import json,sys,glob,os,collections,re
EQ={'不明':'要更多資料'}
nk=lambda k: EQ.get(k,k)
bk,defdir,out=sys.argv[1:4]
F=json.load(open(bk))['data']['fix']
pages=collections.defaultdict(list)
for f in glob.glob(os.path.join(defdir,'**','*.jsonl'),recursive=True):
    pg=re.sub(r'_定_v\d+\.jsonl$','',os.path.basename(f))
    for l in open(f,encoding='utf-8'):
        r=json.loads(l); pages[pg].append((tuple(r['框']),nk(r['種類'])))
res=collections.Counter(); miss=[]
for p,v in F.items():
    if not re.match(r'(byg|gnt|zh)-',p): res['不入定本頁(他本)']+=1; continue
    tp=p[:-1] if p.endswith('r') else p
    if tp not in pages: res['定本無此頁']+=1; miss.append((p,'無頁')); continue
    S=set(pages[tp]); Sxy=set(b for b,k in pages[tp])
    items=[]
    for i,e in v.get('e',{}).items():
        fin=((e['x'],e['y'],e['w'],e['h']),nk(e['kind']))
        if e.get('del'): items.append(('刪',i,(tuple(e['o'][:4]),e['o'][4])))
        elif list(fin[0])+[fin[1]]!=e['o']: items.append(('改',i,fin))
    for a in v.get('a',[]):
        if a.get('del'): continue
        items.append(('增',a.get('r'),((a['x'],a['y'],a['w'],a['h']),nk(a['kind']))))
    for t,i,b in items:
        if t=='刪':
            ok = b[0] not in Sxy
        else:
            ok = b in S
        res[t+('_對' if ok else '_不對')]+=1
        if not ok: miss.append((p,t,i,b))
json.dump({'計數':res,'不對':miss},open(out,'w'),ensure_ascii=False,indent=0,default=list)
print(dict(res)); print('不對頁',collections.Counter(m[0] for m in miss).most_common(20))
