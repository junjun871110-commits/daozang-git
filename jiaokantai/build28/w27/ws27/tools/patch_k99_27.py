# 27.0：版本 s27b（s27a＝bc6b；s27b 加 m11 圖上他本補）
import sys, os, json, re
D = sys.argv[1]; f = os.path.join(D, 'n7ver.json'); j = json.loads(open(f, encoding='utf-8').read())
assert j['build'] in ('n7-v06-s26a', 'n7-v06-s27a', 'n7-v06-s27b', 'n7-v06-s27c', 'n7-v06-s27d', 'n7-v06-s27e'), j['build']; j['build'] = 'n7-v06-s27e'
j['note'] = os.environ.get('VERNOTE', '校勘台系統 27.0（s27e）：清單列可橫滑、搜尋合一、清單只列待確認')
open(f, 'w', encoding='utf-8').write(json.dumps(j, ensure_ascii=False))
g = os.path.join(D, 'n7.js'); t = open(g, encoding='utf-8').read(); t2 = re.sub(r's2[67][abcde]', 's27e', t)
if t2 == t: assert 's27e' in t
open(g, 'w', encoding='utf-8').write(t2); print('k99_27 ok')
