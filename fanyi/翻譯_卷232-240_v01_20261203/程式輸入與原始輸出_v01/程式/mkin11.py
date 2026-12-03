# 查詢介面 11.0：由資料包 v02（快照 v03）產生翻譯輸入「段ID\t類型\t原文」。v01。程式只做字串。
import json,sys
P=sys.argv[1]; vol=sys.argv[2]; out=sys.argv[3]
L=json.load(open(f'{P}/字流_{vol}_gnt_v02.json'))['格']; S=json.load(open(f'{P}/分段_{vol}_gnt_v02.json'))['段']
def tok(c): return c[1]
def _old(c):
    if c[3]=='圖內字' and '第一階段不校字' in c[4]: return '〔圖內字〕'
    return c[1]
with open(out,'w') as f:
    for s in S:
        t='';inn=False
        for c in L[s['s']:s['e']]:
            n=c[3]=='小注'
            if n and not inn: t+='（'
            if not n and inn: t+='）'
            inn=n; t+=tok(c)
        if inn: t+='）'
        f.write(f"{s['id']}\t{s['類型']}\t{t}\n")
print(vol,len(S),'段',len(L),'格')
