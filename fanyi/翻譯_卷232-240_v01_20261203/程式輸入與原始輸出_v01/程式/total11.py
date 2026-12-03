# 查詢介面 11.0：全部卷收齊後產生總表與說明。v01
import json,os,hashlib,shutil,glob
B='/mnt/user-data/outputs/翻譯_卷232-240_v01_20261203'
rows=[]
for v in range(233,241):
    rows.append(json.load(open(f'{B}/卷{v}/數字_{v}_v01.json')))
k232=json.load(open(f'{B}/卷232/數字_232_裁定_v01.json'))
tok=sum(r['甲1']['tokens']+r['甲2']['tokens'] for r in rows)+sum(r['比對']['tokens'] or 0 for r in rows)
T={'卷233-240':[{'卷':r['卷'],'段':r['段數'],'格':r['格數'],'甲1句':r['甲1']['句'],'甲1沒把握':r['甲1']['沒把握'],'甲2句':r['甲2']['句'],'甲2沒把握':r['甲2']['沒把握'],
     '比對單位':r['比對']['單位'],'意思不同':r['比對']['意思不同'],'較貼近':r['比對']['較貼近']} for r in rows],
   '合計':{'格':sum(r['格數'] for r in rows),'單位':sum(r['比對']['單位'] for r in rows),'意思不同':sum(r['比對']['意思不同'] for r in rows)},
   '卷232裁定':k232['裁定'],'用量csv':'程式/分身用量_v01.csv'}
json.dump(T,open(f'{B}/總表_v01.json','w'),ensure_ascii=False,indent=1)
os.makedirs(f'{B}/程式',exist_ok=True); os.makedirs(f'{B}/輸入',exist_ok=True)
for f in ['mkin11.py','check_tr.py','asm11.py','fin11.py','total11.py','派工包_翻譯_v01.md','派工包_比對_v01.md','派工包_裁定232_v01.md','裁定輸入_232_v01.jsonl','分身用量_v01.csv']: shutil.copy(f,f'{B}/程式/')
for f in glob.glob('in/*.txt'): shutil.copy(f,f'{B}/輸入/')
os.makedirs(f'{B}/原始譯者輸出',exist_ok=True)
for f in glob.glob('out/*.jsonl'): shutil.copy(f,f'{B}/原始譯者輸出/')
for f in glob.glob('cmp/比對判定_*_v01.jsonl')+['cmp/裁定_232_v01.jsonl']: shutil.copy(f,f'{B}/原始譯者輸出/')
os.chdir(B)
with open('SHA256SUMS_全部.txt','w') as o:
    for p in sorted(glob.glob('**/*',recursive=True)):
        if os.path.isfile(p) and p!='SHA256SUMS_全部.txt': o.write(hashlib.sha256(open(p,'rb').read()).hexdigest()+'  ./'+p+'\n')
print(json.dumps(T['合計'],ensure_ascii=False), hashlib.sha256(open('SHA256SUMS_全部.txt','rb').read()).hexdigest()[:16])
