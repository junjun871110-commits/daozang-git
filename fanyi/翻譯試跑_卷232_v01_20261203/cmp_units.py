# 查詢介面 10.0：甲1、甲2 斷句對齊成比對單位（程式）。單位＝兩人都在該處斷句的最小區段。
import json,sys
def strip(s): return s.replace('（','').replace('）','')
A=[json.loads(l) for l in open('甲1.jsonl')]; B=[json.loads(l) for l in open('甲2.jsonl')]
U=[];same_cut=0
for a,b in zip(A,B):
    def cuts(x):
        p=0;c=[]
        for y in x['句']: p+=len(strip(y['原']));c.append(p)
        return c
    ca,cb=cuts(a),cuts(b); common=sorted(set(ca)&set(cb))
    ia=ib=0;prev=0
    for k in common:
        sa=[];sb=[]
        while ia<len(ca) and ca[ia]<=k: sa.append(a['句'][ia]);ia+=1
        while ib<len(cb) and cb[ib]<=k: sb.append(b['句'][ib]);ib+=1
        U.append({'id':f"U{len(U)+1:04d}",'段':a['段'],'原':''.join(strip(y['原']) for y in sa),'甲1':' '.join(y['譯'] for y in sa),'甲2':' '.join(y['譯'] for y in sb),
                  '斷句同':len(sa)==1 and len(sb)==1,'沒把握':any(y['沒把握'] for y in sa+sb)})
        same_cut+= len(sa)==1 and len(sb)==1
json.dump(U,open('比對單位_v01.json','w'),ensure_ascii=False,indent=0)
print('單位',len(U),'斷句相同單位',same_cut,'字',sum(len(u['原']) for u in U))
