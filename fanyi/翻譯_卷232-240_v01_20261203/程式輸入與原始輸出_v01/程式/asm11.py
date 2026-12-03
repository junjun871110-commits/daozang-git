# 查詢介面 11.0：譯者輸出 → 句級譯文（格 ID）＋比對單位。v01。程式只做格 ID 與字串。
# 用法：python3 -I asm11.py <資料包> <卷>  （讀 out/<卷>_甲1.jsonl、out/<卷>_甲2.jsonl）
# 關卡：①每句對得回字流格 ID，全卷格不漏不重 ②每句不跨段 ③每句原文（去（ ））逐字＝字流檢索字。
import json,re,sys,hashlib,datetime
from zoneinfo import ZoneInfo
P,V=sys.argv[1:3]
fz=f'{P}/字流_{V}_gnt_v02.json'; L=json.load(open(fz))['格']; S=json.load(open(f'{P}/分段_{V}_gnt_v02.json'))['段']
seg={s['id']:s for s in S}
def tk(s): return re.findall(r'〔[^〕]*〕|.', s.replace('（','').replace('）',''))
sha=lambda p:hashlib.sha256(open(p,'rb').read()).hexdigest()
now=datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S')
res={}
for who in ('甲1','甲2'):
    T=[json.loads(l) for l in open(f'out/{V}_{who}.jsonl') if l.strip()]
    assert [x['段'] for x in T]==[s['id'] for s in S], '段序不合'
    sent=[]
    for x in T:
        g=seg[x['段']]; p=g['s']
        for y in x['句']:
            n=len(tk(y['原']))
            if n==0: continue
            assert [c[1] for c in L[p:p+n]]==tk(y['原']), (who,x['段'],y['原'])
            sent.append({'段':x['段'],'起格':L[p][0],'訖格':L[p+n-1][0],'s':p,'e':p+n,'原':y['原'],'譯':y['譯'],'術語':y.get('術語',[]),'沒把握':bool(y.get('沒把握')),'說明':y.get('說明','')}); p+=n
        assert p==g['e'], (who,x['段'],'段尾不合')
    assert sent[0]['s']==0 and sent[-1]['e']==len(L) and all(a['e']==b['s'] for a,b in zip(sent,sent[1:])), '格有漏或重'
    hd={'名稱':f'翻譯_{V}_{who}','版本':'v01','快照':'判匡判字38.0 定本快照 v03','字流':f'資料包_v02_快照v03 字流_{V}_gnt_v02.json','字流sha256':sha(fz),
        '產生程式':'asm11.py v01','時間(台北)':now,'段數':len(S),'格數':len(L),'句數':len(sent),'沒把握':sum(x['沒把握'] for x in sent),'關卡':'格ID 全卷不漏不重、不跨段、原文逐字＝字流：通過'}
    json.dump({'檔頭':hd,'句':sent},open(f'cmp/翻譯_{V}_{who}_v01.json','w'),ensure_ascii=False,indent=0)
    res[who]=sent
A,B=res['甲1'],res['甲2']; cuts=sorted({x['e'] for x in A}&{x['e'] for x in B}); U=[];ia=ib=0
for k in cuts:
    sa=[];sb=[]
    while ia<len(A) and A[ia]['e']<=k: sa.append(A[ia]); ia+=1
    while ib<len(B) and B[ib]['e']<=k: sb.append(B[ib]); ib+=1
    U.append({'id':f'{V}-U{len(U)+1:04d}','段':sa[0]['段'],'起格':sa[0]['起格'],'訖格':sa[-1]['訖格'],'s':sa[0]['s'],'e':k,
              '原':''.join(y['原'] for y in sa),'甲1':' '.join(y['譯'] for y in sa),'甲2':' '.join(y['譯'] for y in sb),
              '斷句同':len(sa)==1 and len(sb)==1,'沒把握':any(y['沒把握'] for y in sa+sb)})
json.dump(U,open(f'cmp/比對單位_{V}_v01.json','w'),ensure_ascii=False,indent=0)
# 程式先判：兩份譯文字串完全相同 → 同（100% 可信）；其餘交比對分身
todo=[{k:u[k] for k in ('id','原','甲1','甲2')} for u in U if u['甲1']!=u['甲2']]
with open(f'cmp/待比_{V}_v01.jsonl','w') as f:
    for u in todo: f.write(json.dumps(u,ensure_ascii=False)+'\n')
print(V,'甲1句',len(A),'沒把握',sum(x['沒把握'] for x in A),'甲2句',len(B),'沒把握',sum(x['沒把握'] for x in B),'單位',len(U),'字串相同',len(U)-len(todo),'待比',len(todo))
