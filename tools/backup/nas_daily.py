#!/usr/bin/env python3
"""把整個版本庫打成一個 git bundle 存到 NAS `_版本庫/每日備份/`。
規則：一天一份、新檔名、不覆寫、不刪；先寫暫存名，驗過再改成正式名；附 sha256；在 `_版本庫/備份紀錄.tsv` 加一行。
平常由 post-commit 呼叫（當天已有備份就跳過）；加 --now 則另存一份「日期-時分」的備份。
還原：git clone <某份.bundle> 新資料夾名"""
import os, sys, subprocess, hashlib, datetime
ROOT = subprocess.run(['git','rev-parse','--show-toplevel'],capture_output=True,text=True).stdout.strip()
os.chdir(ROOT)
def nas_root():
    for l in open('config/nas_paths.txt',encoding='utf-8'):
        l=l.strip()
        if not l or l.startswith('#'): continue
        p=os.path.expandvars(os.path.expanduser(l))
        if os.path.isdir(os.path.join(p,'raw')): return p
    return None
def main():
    nas = nas_root()
    if not nas: print('⚠ 找不到 NAS（config/nas_paths.txt），這次沒有備份；NAS 掛上後下次存版本會補。'); return 0
    d = os.path.join(nas,'_版本庫','每日備份'); os.makedirs(d, exist_ok=True)
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8)))
    stem = 'daozang-git_' + (now.strftime('%Y%m%d-%H%M') if '--now' in sys.argv else now.strftime('%Y%m%d'))
    final = os.path.join(d, stem + '.bundle')
    if os.path.exists(final):
        if '--now' in sys.argv: print('⚠ 同一分鐘已有備份，跳過'); 
        return 0
    head = subprocess.run(['git','rev-parse','HEAD'],capture_output=True,text=True).stdout.strip()
    tmp = os.path.join(d, f'.{stem}.{os.getpid()}.partial')
    r = subprocess.run(['git','bundle','create',tmp,'--all'],capture_output=True,text=True)
    if r.returncode: print('⚠ 備份失敗：', r.stderr.strip()[-200:]); return 1
    v = subprocess.run(['git','bundle','verify',tmp],capture_output=True,text=True)
    if v.returncode: print('⚠ 備份驗證失敗，暫存檔留在', tmp); return 1
    os.rename(tmp, final)
    h = hashlib.sha256(open(final,'rb').read()).hexdigest()
    open(final+'.sha256','w').write(f'{h}  {stem}.bundle\n')
    log = os.path.join(nas,'_版本庫','備份紀錄.tsv'); new = not os.path.exists(log)
    with open(log,'a',encoding='utf-8') as f:
        if new: f.write('時間(台北)\t檔名\t位元組\tsha256\tHEAD\n')
        f.write(f'{now:%Y-%m-%d %H:%M}\t{stem}.bundle\t{os.path.getsize(final)}\t{h}\t{head}\n')
    print(f'✓ NAS 備份 {stem}.bundle（sha {h[:16]}）')
    return 0
if __name__=='__main__': sys.exit(main())
