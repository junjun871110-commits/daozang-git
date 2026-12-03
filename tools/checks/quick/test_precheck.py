# 快速測試：確認秒級檢查本身會擋該擋的、放該放的。
import os, sys, importlib.util
here = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('pc', os.path.join(here, '..', 'precheck.py'))
pc = importlib.util.module_from_spec(spec); spec.loader.exec_module(pc)
bad = 0
def ok(c, msg):
    global bad
    if not c: print('失敗：', msg); bad += 1
src = {'a.js': b'function foo(){}\nfunction bar(){}\n', 'b.js': b'foo = function(){};\nwindow.baz = (x) => x;\n',
       'c.html': b'<script src="a.js"></script><script>\nfunction bar(){}\n</script>'}
n, names = pc.dup_count(lambda f: src[f], list(src))
ok(n == 2 and names == ['bar', 'foo'], f'重複定義計數 {n} {names}')
for s in ['x="/home/claude/w27"', "open('/Volumes/daozang/raw')", 'p="/Users/jun/x"', 'q="/sessions/abc/mnt"']:
    ok(pc.PATH_RE.search(s), '應擋寫死路徑：' + s)
for s in ['a = b / c', 'url="https://claude.ai/x"', 'rel="../raw/x"']:
    ok(not pc.PATH_RE.search(s), '不該擋：' + s)
for s in ['tok="ghp_' + 'A'*30 + '"', 'pass'+'word = "abcdefg1"', '-----BEGIN OPENSSH PRI'+'VATE KEY-----']:
    ok(pc.SECRET_RE.search(s), '應擋金鑰：' + s[:20])
ok(not pc.SECRET_RE.search('token = getToken()'), '不該擋 token 變數')
import subprocess, tempfile
node = subprocess.run(['sh','-c','command -v node'],capture_output=True,text=True).stdout.strip()
ok(node, '這台電腦沒有 node：js 語法檢查無法執行')
if node:
    t = tempfile.NamedTemporaryFile('w', suffix='.js', delete=False); t.write('x=(;'); t.close()
    ok(subprocess.run([node,'--check',t.name],capture_output=True).returncode != 0, 'node 沒抓到壞掉的 js')
sys.exit(1 if bad else 0)
