#!/usr/bin/env python3
"""存版本前的秒級檢查（git pre-commit 呼叫）。沒過就擋下，不存進版本庫。
檢查：1 語法（py、js、json、sh、index.html 內嵌程式）  2 校勘台同名函式重複定義只減不增
      3 寫死路徑每檔只減不增（新檔 0）  4 不收資料、影像、壓縮檔與 5MB 以上的檔  5 新增的行不准有密碼或金鑰
      6 快速測試（tools/checks/quick/ 下的 test_*.py，每支限 20 秒）
用法：python3 -I tools/checks/precheck.py          （檢查暫存區，給 pre-commit 用）
      python3 -I tools/checks/precheck.py --all    （檢查整個工作目錄，給手動或 GitHub 用）"""
import os, re, sys, json, time, subprocess, tempfile
T0 = time.time()
ROOT = subprocess.run(['git','rev-parse','--show-toplevel'],capture_output=True,text=True).stdout.strip() or os.getcwd()
os.chdir(ROOT)
ALL = '--all' in sys.argv
MAXB = 5*1024*1024
BLOCK_EXT = {'.png','.jpg','.jpeg','.tif','.tiff','.webp','.gif','.bmp','.pdf','.psd','.tgz','.tar','.gz','.zip','.7z','.bundle','.jsonl','.part','.bin','.sqlite','.db'}
PATH_RE = re.compile(r'(/home/claude\b|/Volumes/|/Users/|/sessions/|/mnt/user-data|/mnt/project-files)')
SECRET_RE = re.compile(r'(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-ant-[A-Za-z0-9-]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----|(?i:password|passwd|token)\s*[:=]\s*["\'][^"\']{6,}["\'])')
PATH_EXEMPT = ('config/',)            # 路徑只准寫在 config/ 的設定檔
SITE = 'jiaokantai/site_5c08/'
errs = []
def git(*a, text=True):
    return subprocess.run(['git',*a],capture_output=True,text=text).stdout
def staged_files():
    if ALL:
        return [f for f in git('ls-files','-co','--exclude-standard','-z').split('\0') if f and os.path.isfile(f)]
    return [f for f in git('diff','--cached','--name-only','--diff-filter=ACMR','-z').split('\0') if f]
def content(f, rev=None):
    if ALL: return open(f,'rb').read()
    r = subprocess.run(['git','show',(rev+':' if rev else ':')+f],capture_output=True)
    return r.stdout if r.returncode==0 else None
def added_lines():
    """回傳 [(檔, 行號, 內容)]：新加或改過的行。"""
    out=[]
    if ALL:
        for f in staged_files():
            try: s=open(f,encoding='utf-8').read()
            except Exception: continue
            out += [(f,i+1,l) for i,l in enumerate(s.split('\n'))]
        return out
    f=None; ln=0
    for l in git('diff','--cached','-U0','--no-color','--diff-filter=ACMR').split('\n'):
        if l.startswith('+++ '): f=l[6:] if l.startswith('+++ b/') else None; continue
        m=re.match(r'@@ -\S+ \+(\d+)',l)
        if m: ln=int(m.group(1)); continue
        if l.startswith('+') and f:
            out.append((f,ln,l[1:])); ln+=1
    return out
# ---- 1 語法
def check_syntax(files):
    node = subprocess.run(['sh','-c','command -v node'],capture_output=True,text=True).stdout.strip()
    tmp = tempfile.mkdtemp(prefix='precheck_')
    for f in files:
        b = content(f)
        if b is None: continue
        e = os.path.splitext(f)[1].lower()
        try:
            if e=='.py': compile(b, f, 'exec')
            elif e=='.json': json.loads(b.decode('utf-8'))
            elif e in ('.sh','.command'):
                p=os.path.join(tmp,'x.sh'); open(p,'wb').write(b)
                r=subprocess.run(['bash','-n',p],capture_output=True,text=True)
                if r.returncode: errs.append(f'語法 {f}: {r.stderr.strip()[:200]}')
            elif e in ('.js','.html'):
                srcs = [b.decode('utf-8','replace')] if e=='.js' else [m.group(1) for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', b.decode('utf-8','replace'), re.S)]
                if not srcs: continue
                if not node: errs.append(f'語法 {f}: 這台電腦沒有 node，無法檢查 js（請先安裝 node 再存版本）'); continue
                for i,s in enumerate(srcs):
                    p=os.path.join(tmp,f'x{i}.js'); open(p,'w',encoding='utf-8').write(s)
                    r=subprocess.run([node,'--check',p],capture_output=True,text=True)
                    if r.returncode: errs.append(f'語法 {f}' + (f'（第 {i+1} 段內嵌程式）' if e=='.html' else '') + ': ' + next((x for x in r.stderr.split('\n') if 'Error' in x), r.stderr.strip()[:200])[:200] + next((' @'+x.strip() for x in r.stderr.split('\n') if x.startswith(p)), ''))
        except SyntaxError as x: errs.append(f'語法 {f}: 第 {x.lineno} 行 {x.msg}')
        except Exception as x: errs.append(f'語法 {f}: {type(x).__name__} {str(x)[:150]}')
# ---- 2 重複定義只減不增
DEF_RES = [re.compile(r'^\s*function\s+([A-Za-z_$][\w$]*)\s*\(', re.M),
           re.compile(r'^\s*(?:window\.)?([A-Za-z_$][\w$]*)\s*=\s*(?:async\s+)?function\b', re.M),
           re.compile(r'^\s*(?:window\.)?([A-Za-z_$][\w$]*)\s*=\s*(?:async\s*)?\([^()\n]*\)\s*=>', re.M)]
def dup_count(getter, names):
    from collections import Counter
    c = Counter()
    for f in names:
        b = getter(f)
        if b is None: continue
        s = b.decode('utf-8','replace')
        if f.endswith('.html'):
            s = '\n'.join(m.group(1) for m in re.finditer(r'<script(?![^>]*\bsrc=)[^>]*>(.*?)</script>', s, re.S))
        for r in DEF_RES: c.update(r.findall(s))
    return sum(v-1 for v in c.values() if v>1), sorted(k for k,v in c.items() if v>1)
def site_list(rev):
    if rev is None and ALL: fs = git('ls-files','-co','--exclude-standard',SITE).split('\n')
    elif rev is None: fs = git('ls-files','--cached',SITE).split('\n')
    else: fs = git('ls-tree','-r','--name-only',rev,SITE).split('\n')
    return [f for f in fs if f.endswith(('.js','.html'))]
def check_dups(files):
    if ALL or not any(f.startswith(SITE) for f in files): return None
    has_head = subprocess.run(['git','rev-parse','--verify','-q','HEAD'],capture_output=True).returncode==0
    new_n, new_names = dup_count(lambda f: content(f), site_list(None))
    if not has_head: return new_n
    old_n, old_names = dup_count(lambda f: content(f,'HEAD'), site_list('HEAD'))
    if new_n > old_n:
        add = sorted(set(new_names)-set(old_names))
        errs.append(f'重複定義 校勘台同名函式重複從 {old_n} 增為 {new_n}（只准減不准增）；新出現重複的名稱：{", ".join(add[:15]) or "（同名次數增加）"}')
    return new_n
# ---- 3、5 新增行
IMPORT = os.environ.get('PRECHECK_IMPORT') == '1'   # 只有第一次收錄舊程式時用，寫進存版本說明
def path_count(b):
    return 0 if b is None else sum(1 for l in b.decode('utf-8','replace').split('\n') if PATH_RE.search(l))
def check_paths(files):
    """寫死路徑：每個檔只准減不准增；新檔一律 0。"""
    if IMPORT or ALL: return
    for f in files:
        if f.startswith(PATH_EXEMPT) or f.startswith('tools/checks/'): continue
        new, old = path_count(content(f)), path_count(content(f,'HEAD'))
        if new > old:
            hit = [l.strip()[:100] for l in content(f).decode('utf-8','replace').split('\n') if PATH_RE.search(l)][:3]
            errs.append(f'寫死路徑 {f}：{old} 處增為 {new} 處（只准減不准增；路徑請寫進 config/ 的設定檔）例：' + ' ｜ '.join(hit))
def check_lines(lines):
    for f,ln,l in lines:
        if SECRET_RE.search(l):
            errs.append(f'疑似密碼或金鑰 {f}:{ln}（不准存進版本庫）')
# ---- 4 不收資料
def check_kinds(files):
    for f in files:
        e=os.path.splitext(f)[1].lower()
        if e in BLOCK_EXT: errs.append(f'不收的檔案類型 {f}（資料、影像、壓縮檔只放 NAS）'); continue
        b=content(f)
        if b is not None and len(b)>MAXB: errs.append(f'檔案太大 {f}（{len(b)//1024} KB；超過 5 MB 的資料只放 NAS）')
# ---- 6 快速測試
def quick_tests():
    d='tools/checks/quick'
    if not os.path.isdir(d): return 0
    n=0
    for t in sorted(os.listdir(d)):
        if not (t.startswith('test_') and t.endswith('.py')): continue
        n+=1
        try:
            r=subprocess.run([sys.executable,'-I',os.path.join(d,t)],capture_output=True,text=True,timeout=20,cwd=ROOT)
            if r.returncode: errs.append(f'快速測試 {t} 沒過：{(r.stdout+r.stderr).strip()[-300:]}')
        except subprocess.TimeoutExpired: errs.append(f'快速測試 {t} 超過 20 秒')
    return n
if __name__=='__main__':
    files = staged_files()
    check_kinds(files); check_syntax(files); check_paths(files); check_lines(added_lines())
    dn = check_dups(files); qn = quick_tests()
    sec = time.time()-T0
    if errs:
        print(f'✗ 秒級檢查沒過（{len(errs)} 項，{sec:.1f} 秒），這次不存：'); [print('  -',e) for e in errs[:60]]
        if len(errs)>60: print(f'  …另有 {len(errs)-60} 項')
        sys.exit(1)
    print(('（收錄模式：寫死路徑不檢查）' if IMPORT else '') + f'✓ 秒級檢查通過：{len(files)} 檔、快速測試 {qn} 支' + (f'、校勘台重複定義 {dn}' if dn is not None else '') + f'，{sec:.1f} 秒')
