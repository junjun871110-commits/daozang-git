#!/usr/bin/env python3
"""把 main 同步成「GitHub 用」分支 github（去掉 config/github_exclude.txt 列的檔），再推到 GitHub 私人存放處。
- 每次 main 存版本後由 post-commit 呼叫；本機 main 不受影響。
- 遠端名稱 github；沒設定遠端或沒有權杖時，只更新本機 github 分支並提示，不報錯。
- 權杖由 Jun 自己存在 .git/github_credential（不在版本庫裡、不推送）；Claude 不讀不寫。"""
import os, sys, subprocess, tempfile, fnmatch
def g(*a, env=None, check=True, inp=None):
    r = subprocess.run(['git',*a],capture_output=True,text=True,env=env,input=inp)
    if check and r.returncode: raise SystemExit(f'⚠ GitHub 同步失敗：git {a[0]} {r.stderr.strip()[-200:]}')
    return r
ROOT = g('rev-parse','--show-toplevel').stdout.strip(); os.chdir(ROOT)
def excludes():
    p='config/github_exclude.txt'
    return [l.strip() for l in open(p,encoding='utf-8') if l.strip() and not l.startswith('#')] if os.path.exists(p) else []
def main():
    head = g('rev-parse','HEAD').stdout.strip()
    ex = excludes()
    env = dict(os.environ, GIT_INDEX_FILE=os.path.join(tempfile.mkdtemp(prefix='ghidx_'),'index'))
    g('read-tree', head, env=env)
    files = g('ls-files','-z', env=env).stdout.split('\0')
    drop = [f for f in files if f and any(f==e or (e.endswith('/') and f.startswith(e)) or fnmatch.fnmatch(f,e) for e in ex)]
    if drop: g('rm','--cached','-q','--pathspec-from-file=-','--pathspec-file-nul', env=env, inp='\0'.join(drop))
    tree = g('write-tree', env=env).stdout.strip()
    prev = g('rev-parse','-q','--verify','refs/heads/github', check=False).stdout.strip()
    if prev and g('rev-parse', prev+'^{tree}').stdout.strip() == tree:
        new = prev
    else:
        msg = g('log','-1','--format=%B',head).stdout.rstrip() + f'\n\n（同步自本機 main {head[:12]}；不推的檔 {len(drop)} 個，見 config/github_exclude.txt）\n'
        new = g('commit-tree', tree, *(['-p',prev] if prev else []), '-m', msg).stdout.strip()
        g('update-ref','refs/heads/github', new)
    if not g('remote', check=False).stdout.split().count('github'):
        print(f'· GitHub 分支已更新（{new[:12]}，不推 {len(drop)} 檔）；尚未設定 GitHub 遠端，沒有推送'); return 0
    cred = os.path.join(g('rev-parse','--absolute-git-dir').stdout.strip(),'github_credential')
    if not os.path.exists(cred):
        print('· 尚未存 GitHub 權杖（.git/github_credential），這次沒有推送'); return 0
    r = subprocess.run(['git','push','-q','github','refs/heads/github:refs/heads/main'],capture_output=True,text=True,timeout=120)
    if r.returncode: print('⚠ 推送 GitHub 失敗（本機版本已存好，下次存版本會再推）：', r.stderr.strip()[-200:]); return 1
    print(f'✓ 已推送 GitHub（{new[:12]}，不推 {len(drop)} 檔）'); return 0
if __name__=='__main__':
    try: sys.exit(main())
    except subprocess.TimeoutExpired: print('⚠ 推送 GitHub 超過 2 分鐘，跳過；下次再推'); sys.exit(1)
