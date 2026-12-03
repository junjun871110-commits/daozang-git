# 查詢介面 11.0：卷233–240 意思不同句裁定收尾。v01
# 規則：依據層級不是【原文】而裁定不是待判 → 改待判（不硬選）；「」引文不在該卷原文 → 標記並改待判。
import json,re,os,hashlib,glob,sys
from collections import Counter
B='/mnt/user-data/outputs/翻譯_卷232-240_v01_20261203'
tot={}
for v in range(233,241):
    parts=sorted(glob.glob(f'裁定輸入_{v}*_v01.jsonl'))
    I=[];J=[]
    for p in parts:
        n=p[len('裁定輸入_'):-len('_v01.jsonl')]
        i=[json.loads(l) for l in open(p)]; j=[json.loads(l) for l in open(f'cmp/裁定_{n}_v02.jsonl') if l.strip()]
        assert [x['id'] for x in i]==[x['id'] for x in j], (n,'id 不合'); I+=i; J+=j
    allt=''.join(l.rstrip('\n').split('\t')[2] for l in open(f'in/卷{v}_原文_分段v02_快照v03.txt')).replace('（','').replace('）','')
    out=[]
    for i,j in zip(I,J):
        r=dict(i); r.update({'裁定原':j['裁定'],'定譯':j.get('定譯',''),'依據':j.get('依據',''),'兩讀':j.get('兩讀',''),'依據層級':j.get('依據層級','')}); r['裁定']=j['裁定']; why=[]
        miss=[q for q in re.findall(r'「([^」]+)」',r['依據']) if q.replace('（','').replace('）','').replace('……','') not in allt and not all(s in allt for s in re.split(r'…+',q.replace('（','').replace('）','')) if s)]
        r['引文不在原文']=miss
        if j['裁定']!='待判' and r['依據層級']!='【原文】': why.append('依據只到'+(r['依據層級'] or '未標'))
        if j['裁定']!='待判' and miss: why.append('「」引文與原文不合')
        if j['裁定']!='待判' and ('未讀錯' in r['依據'] or '沒有讀錯' in r['依據']): why.append('分身自述另一份沒有讀錯，選擇是取捨（咒語譯不譯），不是原文證明')
        if why: r['裁定']='待判'; r['說明']='；'.join(why)+'→ 照規則改待判，不硬選；分身建議見「裁定原」'
        out.append(r)
    c=Counter(r['裁定'] for r in out); tot[v]=dict(c,改待判=sum(r['裁定']!=r['裁定原'] for r in out),引文不合=sum(bool(r['引文不在原文']) for r in out),單位=len(out))
    O=f'{B}/卷{v}'
    json.dump(out,open(f'{O}/裁定_{v}_意思不同_v02.json','w'),ensure_ascii=False,indent=0)
    json.dump({'卷':v,'快照':'v03','譯文':f'翻譯_{v}_甲1_v01／甲2_v01','意思不同單位':len(out),'裁定':tot[v],'規則':'同卷232 裁定法（派工包_裁定_v02）；只到【個人推論】或引文不合→待判'},open(f'{O}/數字_{v}_裁定_v02.json','w'),ensure_ascii=False,indent=1)
    with open(f'{O}/SHA256SUMS_v02.txt','w') as f:
        for fn in sorted(os.listdir(O)):
            if fn.startswith('SHA256SUMS'): continue
            f.write(hashlib.sha256(open(f'{O}/{fn}','rb').read()).hexdigest()+'  '+fn+'\n')
for v,t in tot.items(): print(v,t)
s=Counter()
for t in tot.values(): s.update({k:t.get(k,0) for k in ('定甲1','定甲2','定新譯','待判','改待判','引文不合','單位')})
print('合計',dict(s))
json.dump({'卷233-240':tot,'合計':dict(s)},open(f'{B}/總表_裁定_v02.json','w'),ensure_ascii=False,indent=1)
