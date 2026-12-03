# 27.0 分身2：他本補淡綠底看得見關卡
# 用法：t_tbvis27.py <站台> <埠> <輸出.json>
# 卷232–240：從資料層列出每個他本補格（宮內廳格帶 b 標記，或宮內廳沒有字、非退回的補字欄），
# 在「三本有差異」開、關兩種狀態下，用實際算出的樣式檢查淡綠底看不看得到：
#   ①該格捲進畫面，取中心點 elementsFromPoint；②從最上層往下找，第一個有不透明底色的元素必須是該格（或其子元素）且底色是淡綠；
#   ③該格自己 getComputedStyle 的 background-color 是淡綠（#d1fae5／深色 #064e3b）。
# 畫面上沒有這格、而且它在某張圖記號的 data-cov 裡 → 「被圖收進去」（m11 後應為 0）。
# v02（m11）：圖內字＋他本補的格要疊在圖上看得到：字＝他本補的字、字級 ≥6px、淡綠底、最上層；「圖上他本補」另計（三本有差異關那輪）。
import sys, json, time, subprocess; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
VOLS = ['卷%d' % v for v in range(232, 241)]
def memwait():
    while True:
        a = int(subprocess.run("free -m | awk '/Mem:/{print $7}'", shell=True, capture_output=True, text=True).stdout.strip() or 0)
        if a >= 3500: return a
        print('記憶體 available', a, '< 3500，30 秒後再查', flush=True); time.sleep(30)
LIST = r"""(v) => { const R = window.__PV8.prep(v), pg = R.d.pages['宮內廳'], o = []; let last = null;
  R.M.forEach((mm, j) => { const g = mm.t[0];
    if (g) { last = { pid: pg[g[0]], g8: g[8] }; if (/b/.test(g[7] || '')) o.push({ j, z: String(mm.ch), pid: last.pid, seq: g[8], kind: '宮內廳格b' }); return; }
    if (!last) return; if (R.d.X && R.d.X[j]) return;
    o.push({ j, z: String(mm.ch), pid: last.pid, seq: last.g8, kind: '補字欄' }); });
  return o; }"""
CHK = r"""(j) => { const root = document.querySelector('#pv10'), el = root && root.querySelector('.pv10full .c[data-c="' + j + '"]');
  const GREEN = ['rgb(209, 250, 229)', 'rgb(6, 78, 59)'];
  if (!el) { const figs = [...document.querySelectorAll('.pv10full .c.fig[data-cov]')].filter(f => f.dataset.cov.split(',').includes(String(j)));
    return { drawn: false, fig: figs.map(f => f.dataset.fig) }; }
  el.scrollIntoView({ block: 'center', inline: 'center' });
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el), x = r.left + r.width / 2, y = r.top + r.height / 2;
  const opaque = c => { const m = c.match(/rgba?\(([^)]+)\)/); if (!m) return false; const p = m[1].split(',').map(Number); return p.length < 4 || p[3] > 0.02; };
  const stack = document.elementsFromPoint(x, y); let top = null;
  for (const e of stack) { const s = getComputedStyle(e); if (opaque(s.backgroundColor) || (s.backgroundImage && s.backgroundImage !== 'none' && !el.contains(e) && e !== el && !e.contains(el))) { top = e; break; } }
  const own = cs.backgroundColor, img = cs.backgroundImage;
  const topIs = top && (top === el || el.contains(top));
  const txt = (el.querySelector('.cp') ? '' : el.textContent || '').trim(), fs = parseFloat(cs.fontSize) || 0;
  const figUnder = stack.filter(e => e.classList && e.classList.contains('fig')).map(e => e.dataset.fig);
  const ok = GREEN.includes(own) && !!topIs && cs.visibility !== 'hidden' && cs.display !== 'none' && +cs.opacity > 0.5;
  return { drawn: true, ok, txt, fs, figUnder, cls: el.className, bg: own, bgi: img, outline: cs.outline, shadow: cs.boxShadow, top: top ? (top.className || top.tagName) : null, topBg: top ? getComputedStyle(top).backgroundColor : null, inView: r.width > 0 && r.height > 0 }; }"""
srv = h.serve(site, port); R = {}; errs = []; ex = []; T = {'他本補': 0, '看不到': 0, '被圖收進去': 0, '沒畫也不在圖裡': 0, '檢查次數': 0}
with h.sync_playwright() as p:
    print('free available', memwait(), flush=True)
    b = h.browser(p); ctx = b.new_context(viewport={'width': 1440, 'height': 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on('pageerror', lambda e: errs.append(str(e)[:200]))
    pg.goto(f'http://localhost:{port}/index.html'); h.wait_ready(pg); time.sleep(1.5)
    for v in VOLS:
        rv = {'他本補': 0, '看不到': 0, '被圖收進去': 0, '沒畫也不在圖裡': 0}
        for dOn in (False, True):
            pg.evaluate("([v, dOn]) => { P().view = 'text'; P().pvVol = v; P().pv10C = Object.assign({}, P().pv10C || {}, { d: dOn, tb: true }); UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }", [v, dOn]); time.sleep(2.5)
            for _ in range(20):
                if pg.evaluate("() => !!document.querySelector('#pv10 .pv10full .c')"): break
                time.sleep(1)
            for _ in range(400):   # 定本窗只畫看得到的頁（IntersectionObserver）：逐頁捲到，讓每頁都填好字
                n = pg.evaluate("() => { const e = document.querySelector('#pv10 .pv10full .fpg[data-lz]'); if (!e) return 0; e.scrollIntoView({ block: 'center', inline: 'center' }); return document.querySelectorAll('#pv10 .pv10full .fpg[data-lz]').length; }")
                if not n: break
                time.sleep(.15)
            assert pg.evaluate("() => document.querySelectorAll('#pv10 .pv10full .fpg[data-lz]').length") == 0, '有頁沒填字'
            cn = pg.evaluate("() => document.querySelector('#pv10').className")
            assert ('no-d' in cn) == (not dOn), cn
            L = pg.evaluate(LIST, v)
            if not dOn: rv['他本補'] = len(L)
            for it in L:
                c = pg.evaluate(CHK, it['j']); T['檢查次數'] += 1
                tag = dict(it, 卷=v, 三本有差異='開' if dOn else '關')
                if not c['drawn']:
                    if dOn: continue   # 被圖收進去只在「關」那輪記一次
                    if c['fig']: rv['被圖收進去'] += 1; ex.append(dict(tag, 結果='被圖收進去', 圖=c['fig']))
                    else: rv['沒畫也不在圖裡'] += 1; ex.append(dict(tag, 結果='沒畫也不在圖裡'))
                    continue
                if c['ok'] and c['txt'] != it['z']: c['ok'] = False; c['cls'] += ' 字不符:' + c['txt']
                if c['ok'] and c['fs'] < 6: c['ok'] = False; c['cls'] += ' 字太小'
                if c['ok'] and c['figUnder']: rv['圖上他本補'] = rv.get('圖上他本補', 0) + (0 if dOn else 1)
                if not c['ok']: rv['看不到'] += 1; ex.append(dict(tag, 結果='看不到', **{k: c[k] for k in ('cls', 'bg', 'outline', 'top', 'topBg')}))
                else: ex.append(dict(tag, 結果='看得到', **{k: c[k] for k in ('cls', 'bg', 'outline', 'shadow', 'txt', 'fs', 'figUnder')}))
        R[v] = rv; print(v, json.dumps(rv, ensure_ascii=False), flush=True)
        for k in rv: T[k] = T.get(k, 0) + rv[k]
    b.close()
srv.terminate()
R['合計'] = T; R['例'] = ex; R['頁面錯誤'] = errs[:5]
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1)
print('合計', json.dumps(T, ensure_ascii=False))
for e in ex:
    if e['結果'] != '看得到': print(' ', json.dumps(e, ensure_ascii=False))
print('頁面錯誤', errs[:2])
