# 27.0 全套判準（v02 見 run() 註解）：每項 log 最後一行；當掉（Error/Traceback/空）＝錯；錯誤類欄位 >0 或非空清單＝錯。用法：gate27.py <reg夾> [基準reg夾]
import sys, os, glob, json, re
BAD = ['錯', '跳卷', '淡色別卷', '數字不一致', '沒提示', '錯位', '重排', '看不見', '多捲', '遮住', '捲清單帶動', '捲外面帶動', '捲不動', '壓字', '壓圖', '壓藍點', '超出頁', '沒畫', '舊畫法',
       '切成兩張', '錯接', '落錯', '沒清', '沒跳過去', '不在第一列', '答完沒算完成', '狀態錯', '自動填答', '疊字', '錯位', '畫不出', '頁面錯誤', '失敗', '消失', '漏畫', '誤畫', '404', '載不到',
       'overlap', 'dotDot', 'outPage', 'crooked', 'gapUneven', 'dup', 'missing', 'noteSide', 'figCut', 'seamText', '別列移動', '清單捲動', '高度變', '有標記', '不是一條', '對比不足', '沒轉成', '轉回', '晚於現在', '時間是文字', '仍未答', 'bad', 'errs', '舊頁號', '頁表沒有', '放不下', '不見', '不一致', '沒換題', '捲走', '兩個框', '變高', '整頁捲動', '上下動', '縮放變', '沒置中', '沒上下', '卻左右', '沒左右', '手動捲動換句', '被擠', '沒出現', 'mix']
OKK = {'錯接縫', '沒畫出'}  # 用 BAD 規則
def last(f):
    t = open(f, encoding='utf-8', errors='replace').read().strip().splitlines(); return t[-1] if t else ''
def walk(o, p=''):
    if isinstance(o, dict):
        for k, v in o.items(): yield from walk(v, p + '/' + str(k))
    else: yield p, o
def check(name, line):
    if not line or 'Error' in line or 'Traceback' in line: return ['當掉或空：' + line[:120]]
    m = re.search(r'[\{\[]', line); out = []
    if not m: return []
    s = line[m.start():]
    try: o = json.loads(s)
    except Exception:
        try: o = eval(s, {}, {})
        except Exception: return []
    for p, v in walk(o):
        k = p.split('/')[-1]
        if '例' in p.split('/')[-1] or k in ('n', 'skip', 'byNo'): continue
        if any(b in k for b in BAD):
            if (isinstance(v, (int, float)) and not isinstance(v, bool) and v > 0) or (isinstance(v, list) and v) or v is False: out.append(f'{p}={json.dumps(v, ensure_ascii=False)[:80]}')
    return out
# v02（12/01，總監驗收）：只讀最後一行會把「沒跑完」算成通過（fub 當掉、keys_字 逾時）。改成：每項必須有完成證據——
#   測試指令有輸出 json 的，該 json 必須存在、可解析、有「合計」或至少一個鍵；沒有 json 的（idc、ref、seam24、gate_nb），最後一行必須是完整可解析的結果。缺 log＝沒跑＝失敗。
RUNSH = os.environ.get('RUNSH', '/home/claude/w27/t27/run_reg27.sh')
def expected():
    E = {}
    for s in range(3): E['next%d' % s] = 'next%d.json' % s
    for v in ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']: E['next3_' + v] = 'next3_%s.json' % v
    for m in re.finditer(r'TESTS\+=\("([^|"]+)\|(.*)"\)\s*$', open(RUNSH, encoding='utf-8').read(), re.M):
        nm, cmd = m.group(1), m.group(2)
        if '$' in nm: continue
        if 'keys_merge27' in cmd: E[nm] = nm + '.json'; continue
        j = re.findall(r'\$O/([^ ]+\.json)', cmd)
        E[nm] = j[0] if j and nm not in ('gate_nb',) else None
    return E
LOGNAME = {'cs22': 'cs', 'ls22': 'ls', 'gap24': 'gap', 'pg24': 'pg', 'seam24': 'seam', 'rvat24': 'rvat', 'nbfull24': 'nbfull', 'collr24': 'collr', 'dot1440': 'dot_1440', 'dot390': 'dot_390'}
def run(d):
    R = {}
    for nm, js in expected().items():
        lg = os.path.join(d, LOGNAME.get(nm, nm) + '.log')
        if not os.path.exists(lg): R[nm] = ['沒跑（沒有 log）']; continue
        L = last(lg); errs = []
        if js:
            jf = os.path.join(d, js)
            try: J = json.load(open(jf, encoding='utf-8'))
            except Exception: R[nm] = ['沒跑完（沒有 ' + js + '）：' + L[:80]]; continue
            if not J: R[nm] = ['沒跑完（' + js + ' 是空的）']; continue
            if L == '}' or not L or not re.search(r'[\{\[]', L): L = json.dumps(J.get('合計', J), ensure_ascii=False)
        else:
            m = re.search(r'[\{\[]', L or '')
            ok = False
            if m:
                try: json.loads(L[m.start():]); ok = True
                except Exception:
                    try: eval(L[m.start():], {}, {}); ok = True
                    except Exception: ok = False
            if not ok: R[nm] = ['沒跑完（最後一行不是完整結果）：' + (L or '')[:80]]; continue
        R[nm] = [x for x in check(nm, L) if not (nm == 'smoke' and x.startswith('/std/dup='))]
    return R
def runm(ds):
    R = {}
    for d in ds.split(','):
        for k, v in run(d).items():
            if k not in R or v != ['沒跑（沒有 log）']: R[k] = v
    return R
A = runm(sys.argv[1]); B = run(sys.argv[2]) if len(sys.argv) > 2 else {}
bad = {k: v for k, v in A.items() if v}
print('項數', len(A), '有錯', len(bad))
for k, v in bad.items(): print(' ', k, '｜', '；'.join(v)[:300], '｜基準：', ('同' if B.get(k) == v else ('；'.join(B.get(k) or ['0'])[:120])) if B else '')
