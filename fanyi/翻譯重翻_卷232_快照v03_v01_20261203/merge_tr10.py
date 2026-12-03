# -*- coding: utf-8 -*-
"""查詢介面 10.0：卷232 翻譯 v02（快照 v03）組裝。v01。程式只做格 ID 與字串。
沿用句（trmap 已驗：格 ID 連續、檢索字相同、不跨新段）＋重翻句（缺口內依序切格）→ 依新字流排好，
驗：①全部 4,694 格不漏不重 ②每句不跨段 ③每句原文＝新字流該範圍。輸出每位譯者 翻譯_232_<代號>_v02.json。"""
import json, re, sys, hashlib, datetime
from zoneinfo import ZoneInfo
U = '/mnt/user-data/uploads/daozang/raw/_試點_道法會元卷232-240/_查詢介面'
L = json.load(open(f'{U}/資料包_v02_快照v03_20261203/字流_232_gnt_v02.json'))['格']
S = json.load(open(f'{U}/資料包_v02_快照v03_20261203/分段_232_gnt_v02.json'))['段']
M = json.load(open(f'{U}/翻譯重翻_卷232_快照v03_v01_20261203/trmap_v01.json'))
segof = {}
for s in S:
    for i in range(s['s'], s['e']): segof[i] = s['id']
def tk(s): return re.findall(r'〔[^〕]*〕|.', s.replace('（', '').replace('）', ''))
def sha(p): return hashlib.sha256(open(p, 'rb').read()).hexdigest()
now = datetime.datetime.now(ZoneInfo('Asia/Taipei')).strftime('%Y-%m-%d %H:%M:%S')
for who in ('甲1', '甲2'):
    R = [json.loads(l) for l in open(f'/home/claude/rt/重翻_{who}.jsonl')]
    G = M[who]['需重翻範圍']; assert len(R) == len(G)
    sent = []
    for k in M[who]['沿用句']:
        sent.append(dict(s=k['s'], e=k['e'], 原=k['原'], 譯=k['譯'], 術語=k['術語'], 沒把握=k['沒把握'], 說明=k['說明'], 來源='沿用（試跑 v01，快照 v02）'))
    for g, r in zip(G, R):
        assert r['缺口'] == f'{who}-G{G.index(g) + 1:03d}'
        p = g['s']
        for y in r['句']:
            n = len(tk(y['原'])); sent.append(dict(s=p, e=p + n, 原=y['原'], 譯=y['譯'], 術語=y.get('術語', []), 沒把握=y['沒把握'], 說明=y.get('說明', ''), 來源='重翻 v01（快照 v03）')); p += n
        assert p == g['e'], (who, r['缺口'])
    sent.sort(key=lambda x: x['s'])
    assert sent[0]['s'] == 0 and sent[-1]['e'] == len(L) and all(a['e'] == b['s'] for a, b in zip(sent, sent[1:]))
    for x in sent:
        assert ''.join(c[1] for c in L[x['s']:x['e']]) == ''.join(tk(x['原'])), x
        assert len({segof[i] for i in range(x['s'], x['e'])}) == 1, x
        x['段'] = segof[x['s']]; x['起格'] = L[x['s']][0]; x['訖格'] = L[x['e'] - 1][0]
    out = {'檔頭': {'名稱': f'翻譯_232_{who}', '版本': 'v02', '快照': '判匡判字38.0 定本快照 v03', '字流': '資料包_v02_快照v03 字流_232_gnt_v02.json',
                   '字流sha256': sha(f'{U}/資料包_v02_快照v03_20261203/字流_232_gnt_v02.json'), '產生程式': 'merge_tr10.py v01', '時間(台北)': now,
                   '句數': len(sent), '沿用': sum(x['來源'].startswith('沿用') for x in sent), '重翻': sum(x['來源'].startswith('重翻') for x in sent),
                   '沒把握': sum(x['沒把握'] for x in sent)},
           '句': [{k: x[k] for k in ('段', '起格', '訖格', 's', 'e', '原', '譯', '術語', '沒把握', '說明', '來源')} for x in sent]}
    json.dump(out, open(f'/home/claude/rt/翻譯_232_{who}_v02.json', 'w'), ensure_ascii=False, indent=0)
    print(who, out['檔頭'])
