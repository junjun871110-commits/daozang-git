# 收錄程式：從 NAS 現行位置複製到版本庫，產生收錄清單。只讀 NAS。
import os, sys, hashlib, tarfile, io, json, re
NAS, SRC, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
P = os.path.join(NAS, 'raw/_試點_道法會元卷232-240')
rows, data_rows = [], []
CODE_EXT = {'.py','.sh','.js','.css','.html','.md','.command','.json','.csv','.diff'}
def sha(b): return hashlib.sha256(b).hexdigest()
def put(dst, b, src):
    p = os.path.join(OUT, dst); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p,'wb').write(b); rows.append((dst, src, len(b), sha(b)))
def is_code_name(n, maxkb=300):
    e = os.path.splitext(n)[1].lower()
    return e in CODE_EXT
def bigratio(b):
    t=len(b); return (sum(len(l) for l in b.split(b'\n') if len(l)>2000)/t) if t else 0
# 1 校勘台 5c08 站台（s30p）
s30 = os.path.join(SRC,'w30/s30p'); src30='NAS _工作區備份/_分割_校勘台系統30.0_v01/*.part_0*（a6f268fc06c3f5de）: w30/s30p/'
allf=sorted(os.path.relpath(os.path.join(r_,f_),s30) for r_,_,fs_ in os.walk(s30) for f_ in fs_)
for n in allf:
    b=open(os.path.join(s30,n),'rb').read(); r=bigratio(b); nf=b.count(b'function')
    if '/' in n and n.endswith('.json'):
        data_rows.append((n,len(b),sha(b),f'{r:.2f}',nf)); continue
    if r>=0.5 and nf<=2:
        data_rows.append((n,len(b),sha(b),f'{r:.2f}',nf)); continue
    put('jiaokantai/site_5c08/'+n, b, src30+n)
# 2 校勘台 30.0 工作區的程式（不含結果、影像）
w30=os.path.join(SRC,'w30')
for root,ds,fs in os.walk(w30):
    rel=os.path.relpath(root,w30)
    if rel.startswith(('s30p','r30','ex')) : continue
    for n in fs:
        if not n.endswith(('.py','.sh','.js','.md')) or n.endswith('.log'): continue
        if rel.startswith('kit') and '/site' in '/'+rel: continue
        b=open(os.path.join(root,n),'rb').read()
        put('jiaokantai/w30/'+os.path.normpath(os.path.join(rel,n)), b, 'NAS _分割_校勘台系統30.0_v01: w30/'+os.path.normpath(os.path.join(rel,n)))
# 3 建站工具（28.0 工具補 v08）
t28=os.path.join(P,'_工作區備份/校勘台系統28.0_工具與測試補_v08_20261202.tgz')
with tarfile.open(t28) as tf:
    for m in tf.getmembers():
        if not m.isfile(): continue
        if not m.name.endswith(('.py','.sh','.md','.v01','.js')) and not (m.name.endswith('.json') and m.size<200000): continue
        if m.name.endswith('.log') or '/t27/r/' in m.name: continue   # 測試結果（可重跑產生）不收
        b=tf.extractfile(m).read()
        put('jiaokantai/build28/'+m.name, b, 'NAS _工作區備份/校勘台系統28.0_工具與測試補_v08_20261202.tgz: '+m.name)
# 4 查詢台、查詢介面資料層程式
Q=os.path.join(P,'_查詢介面')
for root,ds,fs in os.walk(Q):
    rel=os.path.relpath(root,Q)
    if '提問_' in rel or '問答紀錄' in rel: continue
    for n in fs:
        ok = n.endswith('.py') or n.endswith('.sh') or ('規則' in n and n.endswith('.md')) or (n=='說明.md')
        if not ok: continue
        b=open(os.path.join(root,n),'rb').read()
        top = 'chaxuntai' if rel.startswith('查詢台') else ('fanyi' if '翻譯' in rel else 'chaxun_jiemian')
        put(f'{top}/{rel}/{n}', b, f'NAS _查詢介面/{rel}/{n}')
# 5 翻譯程式（tgz 內）
F=os.path.join(Q,'翻譯_卷232-240_v01_20261203')
for t in sorted(f for f in os.listdir(F) if f.endswith('.tgz')):
    with tarfile.open(os.path.join(F,t)) as tf:
        for m in tf.getmembers():
            if m.isfile() and m.name.endswith(('.py','.md','.csv')):
                b=tf.extractfile(m).read()
                put(f'fanyi/翻譯_卷232-240_v01_20261203/{t[:-4]}/{m.name}', b, f'NAS _查詢介面/翻譯_卷232-240_v01_20261203/{t}: {m.name}')
# 6 總監驗收
Z=os.path.join(P,'_工作區備份/總監12.0_快照驗收_v01_20261203')
for n in sorted(os.listdir(Z)):
    if n.endswith('.py'):
        b=open(os.path.join(Z,n),'rb').read()
        put('zongjian_yanshou/'+n, b, 'NAS _工作區備份/總監12.0_快照驗收_v01_20261203/'+n)
with open(os.path.join(OUT,'收錄清單.tsv'),'w') as f:
    f.write('版本庫路徑\t來源\t位元組\tsha256\n')
    for r in rows: f.write('\t'.join(map(str,r))+'\n')
with open(os.path.join(OUT,'jiaokantai/site_5c08_資料清單.tsv'),'w') as f:
    f.write('檔名\t位元組\tsha256\t長行比例\tfunction字數\n')
    for r in data_rows: f.write('\t'.join(map(str,r))+'\n')
print('收錄',len(rows),'檔',sum(r[2] for r in rows),'位元組；資料只列清單',len(data_rows),'檔',sum(r[1] for r in data_rows))
from collections import Counter
print(Counter(r[0].split('/')[0] for r in rows))
