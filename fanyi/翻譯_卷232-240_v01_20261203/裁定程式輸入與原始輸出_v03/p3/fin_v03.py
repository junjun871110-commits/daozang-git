# 查詢介面 11.0：裁定 v03＝Jun 17:01「咒語先照抄」。v01
# 只動「待判」且分身確認爭點只有咒語照抄或意譯的單位 → 定照抄那份；程式再驗照抄那份逐字含原文（去標點、去〔咒語，不譯〕），不合就留待判。
import json,re,os,hashlib,glob,datetime
from zoneinfo import ZoneInfo
from collections import Counter
B='/mnt/user-data/outputs/翻譯_卷232-240_v01_20261203'
now=datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M')
K={}
for f in glob.glob('cmp/咒確認_*_v03.jsonl'):
    for l in open(f):
        if l.strip(): j=json.loads(l); K[j['id']]=j
I={}
for f in glob.glob('咒確認輸入_*_v01.jsonl'):
    for l in open(f): j=json.loads(l); I[j['id']]=j
assert set(K)==set(I), ('確認不齊', len(K), len(I))
st=lambda s:re.sub(r'〔咒語，?不譯〕|[，。、；：「」『』！？\s（）()〔〕…—]','',s)
src={'232':f'{B}/卷232/裁定_232_意思不同_v01.json'}|{str(v):f'{B}/卷{v}/裁定_{v}_意思不同_v02.json' for v in range(233,241)}
chg=[];tot={}
for v,f in src.items():
    D=json.load(open(f))
    for r in D:
        k=K.get(r['id'])
        if not k or r['裁定']!='待判' or k['只咒']!='是' or k['照抄方'] not in ('甲1','甲2'): continue
        side=r[k['照抄方']]; o=st(r['原'])
        if o not in st(side) or len(st(side))>len(o)+4:
            r['v03說明']='分身判只咒，但照抄那份與原文不逐字相同 → 留待判'; continue
        old=r['裁定']; r['裁定']='定'+k['照抄方']; r['定譯']=side; r['依據v03']='Jun 2026-12-03 17:01「咒語先照抄原文」；分身確認爭點只有照抄或意譯：'+k['理由']; r['依據層級v03']='【Jun 決定】'
        chg.append({'卷':v,'id':r['id'],'前':old,'後':r['裁定'],'照抄方':k['照抄方'],'理由':k['理由']})
    c=Counter(x['裁定'] for x in D); tot[v]=dict(c,單位=len(D),v03改定=sum(1 for x in chg if x['卷']==v))
    O=f'{B}/卷{v}'
    json.dump(D,open(f'{O}/裁定_{v}_意思不同_v03.json','w'),ensure_ascii=False,indent=0)
    json.dump({'卷':v,'版本':'v03','依據':'收件_總監_查詢介面_查詢台_20261203-1702_咒語先照抄','裁定':tot[v],'時間(台北)':now},open(f'{O}/數字_{v}_裁定_v03.json','w'),ensure_ascii=False,indent=1)
    with open(f'{O}/SHA256SUMS_v03.txt','w') as s:
        for fn in (f'裁定_{v}_意思不同_v03.json',f'數字_{v}_裁定_v03.json'): s.write(hashlib.sha256(open(f'{O}/{fn}','rb').read()).hexdigest()+'  '+fn+'\n')
S=Counter()
for t in tot.values(): S.update(t)
nk=Counter(k['只咒'] for k in K.values())
json.dump({'版本':'v03','時間(台北)':now,'各卷':tot,'合計':dict(S),'咒確認':{'候選':len(K),**nk},'改動':chg},open(f'{B}/改動清單_裁定_v03.json','w'),ensure_ascii=False,indent=1)
for v,t in tot.items(): print(v,t)
print('合計',dict(S),'候選',len(K),dict(nk),'改定',len(chg))
