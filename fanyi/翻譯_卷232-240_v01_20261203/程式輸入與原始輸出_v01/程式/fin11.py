# 查詢介面 11.0：每卷收尾：比對判定合併（字串相同＝程式判同）、清單、數字、校驗碼。v01
import json,sys,hashlib,os,shutil,csv
V=sys.argv[1]; O=f'/mnt/user-data/outputs/翻譯_卷232-240_v01_20261203/卷{V}'; os.makedirs(O,exist_ok=True)
U=json.load(open(f'cmp/比對單位_{V}_v01.json')); J={j['id']:j for j in map(json.loads,open(f'cmp/比對判定_{V}_v01.jsonl'))}
todo=[json.loads(l)['id'] for l in open(f'cmp/待比_{V}_v01.jsonl')]
assert set(J)==set(todo) and len(J)==len(todo), '判定 id 不合'
for u in U:
    u['判']=J[u['id']] if u['id'] in J else {'id':u['id'],'判':'同','依據':'程式：兩份譯文字串完全相同'}
diff=[u for u in U if u['判']['判']=='不同']
json.dump(U,open(f'{O}/比對單位與判定_{V}_v01.json','w'),ensure_ascii=False,indent=0)
json.dump([{k:u[k] for k in ('id','段','起格','訖格','原','甲1','甲2')}|{'較貼近':u['判'].get('較貼近',''),'差異':u['判'].get('差異','')} for u in diff],open(f'{O}/意思不同清單_{V}_v01.json','w'),ensure_ascii=False,indent=0)
H={}
for w in ('甲1','甲2'):
    T=json.load(open(f'cmp/翻譯_{V}_{w}_v01.json')); shutil.copy(f'cmp/翻譯_{V}_{w}_v01.json',O)
    H[w]=T['檔頭']
    json.dump([{k:x[k] for k in ('段','起格','訖格','原','譯','說明')} for x in T['句'] if x['沒把握']],open(f'{O}/沒把握清單_{V}_{w}_v01.json','w'),ensure_ascii=False,indent=0)
use={r[2]:r for r in csv.reader(open('分身用量_v01.csv'))}
g=lambda k:(int(use[k][4]),float(use[k][5])) if k in use else (None,None)
N={'卷':V,'快照':'v03','格數':H['甲1']['格數'],'段數':H['甲1']['段數'],
   '甲1':{'句':H['甲1']['句數'],'沒把握':H['甲1']['沒把握'],'tokens':g(f'翻譯{V}甲1')[0],'分':g(f'翻譯{V}甲1')[1]},
   '甲2':{'句':H['甲2']['句數'],'沒把握':H['甲2']['沒把握'],'tokens':g(f'翻譯{V}甲2')[0],'分':g(f'翻譯{V}甲2')[1]},
   '比對':{'單位':len(U),'程式判同（字串相同）':len(U)-len(todo),'分身判':len(todo),'意思不同':len(diff),
          '較貼近':{k:sum(u['判'].get('較貼近')==k for u in diff) for k in ('甲1','甲2','都不確定')},'tokens':g(f'比對{V}')[0],'分':g(f'比對{V}')[1]},
   '關卡':'每句格 ID 全卷不漏不重、不跨段、原文逐字＝字流：通過（asm11.py）'}
json.dump(N,open(f'{O}/數字_{V}_v01.json','w'),ensure_ascii=False,indent=1)
os.chdir(O)
with open('SHA256SUMS.txt','w') as f:
    for fn in sorted(os.listdir('.')):
        if fn!='SHA256SUMS.txt': f.write(hashlib.sha256(open(fn,'rb').read()).hexdigest()+'  '+fn+'\n')
print(json.dumps(N,ensure_ascii=False))
