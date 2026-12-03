# 27.0 m17 t_search27：兩個搜尋欄合成一欄（找字｜找題號）
# t_search27.py <舊站> <新站> <埠> <輸出json>
# 1. 舊「搜字或字根」(#csrch，校字清單) 20 個輸入 vs 新欄「找字」：清單題目（collNav 與畫面列）要一樣。
# 2. 舊第二欄 (#pv15q) 20 個輸入 vs 新欄「找題號」：校字清單、校框清單都比（visibleTasks／collNav 與畫面列）。
# 3. 校框清單「找字」＝舊第二欄的比對（10 個輸入）。
# 4. 新站：切換模式保留已輸入字並重搜、重整後模式保持、Esc（有字→清空留焦點；空→離開）、最近看過還在、「找到 N 題」、頁面頂端「搜尋定本與三本」還在。
# 印「合計 {...}」
import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
OLD, NEW, port, out = sys.argv[1], sys.argv[2], int(sys.argv[3]), sys.argv[4]
R = {'找字不同': 0, '找題號不同': 0, '校框找字不同': 0, '畫面列不同': 0, '切換錯': 0, '重整模式錯': 0, 'Esc錯': 0, '少功能': 0}; ex = []; errs = []
GO = """([c, v]) => { const S = P(); S.view = 'cards'; S.catf = c; S.pvVol = v; S.jf2 = 'all'; S.edf = '全部'; S.pv10K = '全部'; S.pv10Z = '全部'; S.pv15q = ''; if (typeof CSQ !== 'undefined') CSQ = ''; UI.prefChanged(); UI.rerender(null); }"""
IDS = """(c) => { const fn = c === '字' ? collNav().map(x => x.id) : (() => { window.__PV15COUNT = true; try { return visibleTasks().map(t => t.id); } finally { window.__PV15COUNT = false; } })();
  const n = document.querySelector('#main nav.col.list'); const dom = n ? [...n.querySelectorAll(c === '字' ? '.ci[data-a=cpick]' : '[data-a=pickT].ci')].filter(e => !e.closest('.pv15top')).map(e => e.dataset.id) : [];
  return { fn, dom }; }"""
def open_site(b, site, prt):
    ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200]))
    pg.goto(f"http://localhost:{prt}/index.html"); h.wait_ready(pg); time.sleep(1.5)
    pg.evaluate("() => new Promise(r => { if (!window.COMP || COMP.ready()) return r(); COMP.load(() => r()); })"); time.sleep(.5)
    return ctx, pg
MISS = {'old': 0, 'new': 0}
def typein(pg, sel, v, who='old'):
    if v == '' and not pg.query_selector(sel):   # 0 題時欄不見了（舊站校框清單）：記一筆，直接清狀態
        MISS[who] += 1; pg.evaluate("() => { P().pv15q = ''; if (typeof CSQ !== 'undefined') CSQ = ''; UI.prefChanged(); UI.rerender(null); }"); time.sleep(1); return
    try: pg.fill(sel, v, timeout=8000)
    except Exception as e:
        print('FILL失敗', sel, v, pg.evaluate("() => ({ catf: P().catf, vol: P().pvVol, view: P().view, nav: (document.querySelector('#main nav.col.list') || {}).ariaLabel, top: !!document.querySelector('.pv15top'), q: !!document.querySelector('#pv15q'), m: document.querySelector('#main').textContent.slice(0, 120) })"), flush=True); raise
    time.sleep(1.0)
def pick_inputs(pg):
    return pg.evaluate("""() => { const cnt = new Map(); collAll().forEach(c => Object.values(c.v || {}).forEach(r => { const ch = r && r.c; if (ch && ch !== '不明' && [...ch].length === 1) cnt.set(ch, (cnt.get(ch) || 0) + 1); }));
      const top = [...cnt.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1)).map(x => x[0]);
      const Z = top.slice(0, 6).concat(top.slice(40, 44)).concat(['鬼', '雨鬼', '⿺鬼', '氵', '口', '爲', '為', '真', '不明', 'ㄅㄆ']);
      const no = window.__PV15NO, T = TL(), C = collAll(); const t0 = T[0], t5 = T.find(t => t.page !== T[0].page && String(t.page).slice(0, 3) !== String(T[0].page).slice(0, 3)) || T[Math.min(5, T.length - 1)], c0 = C[0], c9 = C[Math.min(9, C.length - 1)];
      const N = [no(c0.id), no(c9.id), no(t0.id), no(t5.id), no(c0.id).slice(0, 6), no(t0.id).slice(0, 7), '232-00', '237-0', t0.page, t5.page, String(t0.page).split('-').slice(-1)[0],
        '宮內廳', '白雲觀', '三本讀法不同', '框：', '卷235', '從整頁轉來', '鬼', '0002', 'zzz'];
      return { Z: Z.slice(0, 20), N: N.slice(0, 20) }; }""")
def run_old(b, I):
    srv = h.serve(OLD, port); ctx, pg = open_site(b, OLD, port); O = {'字': {}, '號字': {}, '號框': {}}
    for vol in ['卷232', '卷237']:
        pg.evaluate(GO, ['字', vol]); time.sleep(1)
        for q in I['Z']: typein(pg, '#csrch', q); O['字'][vol + '|' + q] = pg.evaluate(IDS, '字'); typein(pg, '#csrch', '')
        for q in I['N']: typein(pg, '#pv15q', q); O['號字'][vol + '|' + q] = pg.evaluate(IDS, '字'); typein(pg, '#pv15q', '')
        pg.evaluate(GO, ['框', vol]); time.sleep(1)
        for q in I['N']: typein(pg, '#pv15q', q); O['號框'][vol + '|' + q] = pg.evaluate(IDS, '框'); typein(pg, '#pv15q', '')
    O['pv12q'] = pg.evaluate("() => !!document.querySelector('#pv12q')")
    ctx.close(); srv.terminate(); return O
def setmode(pg, m):
    pg.click(f'#main nav.col.list .m17mode [data-v="{m}"]'); time.sleep(.8)
def cmp(a, b): return a['fn'] == b['fn'], a['dom'] == b['dom']
with h.sync_playwright() as p:
    b = h.browser(p)
    srv0 = h.serve(OLD, port); ctx, pg = open_site(b, OLD, port); I = pick_inputs(pg); ctx.close(); srv0.terminate(); time.sleep(.5)
    R['輸入'] = I; print('輸入', json.dumps(I, ensure_ascii=False), flush=True)
    O = run_old(b, I); time.sleep(.5)
    srv = h.serve(NEW, port + 1); ctx, pg = open_site(b, NEW, port + 1)
    n = {'字': 0, '號': 0, '框字': 0}
    for vol in ['卷232', '卷237']:
        pg.evaluate(GO, ['字', vol]); time.sleep(1); setmode(pg, '字')
        for q in I['Z']:
            typein(pg, '#m17q', q); r = pg.evaluate(IDS, '字'); f, d = cmp(r, O['字'][vol + '|' + q]); n['字'] += 1
            if not f: R['找字不同'] += 1; ex.append(['找字', vol, q, len(r['fn']), len(O['字'][vol + '|' + q]['fn'])])
            if not d: R['畫面列不同'] += 1; ex.append(['找字畫面', vol, q, len(r['dom']), len(O['字'][vol + '|' + q]['dom'])])
            typein(pg, '#m17q', '', 'new')
        setmode(pg, '號')
        for q in I['N']:
            typein(pg, '#m17q', q); r = pg.evaluate(IDS, '字'); f, d = cmp(r, O['號字'][vol + '|' + q]); n['號'] += 1
            if not f: R['找題號不同'] += 1; ex.append(['找題號字', vol, q, len(r['fn']), len(O['號字'][vol + '|' + q]['fn'])])
            if not d: R['畫面列不同'] += 1; ex.append(['找題號字畫面', vol, q, len(r['dom']), len(O['號字'][vol + '|' + q]['dom'])])
            typein(pg, '#m17q', '', 'new')
        pg.evaluate(GO, ['框', vol]); time.sleep(1); setmode(pg, '號')
        for q in I['N']:
            typein(pg, '#m17q', q); r = pg.evaluate(IDS, '框'); f, d = cmp(r, O['號框'][vol + '|' + q]); n['號'] += 1
            if not f: R['找題號不同'] += 1; ex.append(['找題號框', vol, q, len(r['fn']), len(O['號框'][vol + '|' + q]['fn'])])
            if not d: R['畫面列不同'] += 1; ex.append(['找題號框畫面', vol, q, len(r['dom']), len(O['號框'][vol + '|' + q]['dom'])])
            typein(pg, '#m17q', '', 'new')
        setmode(pg, '字')
        for q in I['N'][:10]:
            typein(pg, '#m17q', q); r = pg.evaluate(IDS, '框'); f, d = cmp(r, O['號框'][vol + '|' + q]); n['框字'] += 1
            if not f: R['校框找字不同'] += 1; ex.append(['校框找字', vol, q, len(r['fn']), len(O['號框'][vol + '|' + q]['fn'])])
            typein(pg, '#m17q', '', 'new')
    R['比對數'] = n
    # 4. 切換、重整、Esc、功能
    pg.evaluate(GO, ['字', '卷232']); time.sleep(1); setmode(pg, '字'); typein(pg, '#m17q', '鬼')
    s = pg.evaluate("() => ({ v: document.querySelector('#m17q').value, csq: CSQ, q: P().pv15q || '', leg: (document.querySelector('.m17leg') || {}).textContent || '' })")
    if not (s['csq'] == '鬼' and s['q'] == '' and '找到' in s['leg']): R['切換錯'] += 1; ex.append(['找字狀態', s])
    setmode(pg, '號'); s = pg.evaluate("() => ({ v: document.querySelector('#m17q').value, csq: CSQ, q: P().pv15q || '', ae: document.activeElement.id, ids: collNav().map(c => c.id) })")
    if not (s['v'] == '鬼' and s['csq'] == '' and s['q'] == '鬼' and s['ids'] == O['號字']['卷232|鬼']['fn']): R['切換錯'] += 1; ex.append(['字→號', {k: v for k, v in s.items() if k != 'ids'}, len(s['ids']), len(O['號字']['卷232|鬼']['fn'])])
    if s['ae'] != 'm17q': R['切換錯'] += 1; ex.append(['切換後焦點不在欄內', s['ae']])
    setmode(pg, '字'); s = pg.evaluate("() => ({ v: document.querySelector('#m17q').value, csq: CSQ, q: P().pv15q || '', ids: collNav().map(c => c.id) })")
    if not (s['v'] == '鬼' and s['csq'] == '鬼' and s['q'] == '' and s['ids'] == O['字']['卷232|鬼']['fn']): R['切換錯'] += 1; ex.append(['號→字', {k: v for k, v in s.items() if k != 'ids'}])
    typein(pg, '#m17q', '', 'new')
    for m in ['號', '字', '號']:
        setmode(pg, m); pg.reload(); h.wait_ready(pg); time.sleep(1.5); pg.evaluate(GO, ['字', '卷232']); time.sleep(1)
        s = pg.evaluate("() => ({ m: __M17.mode(), p: (document.querySelector('#main nav.col.list .m17mode [aria-pressed=\"true\"]') || {}).dataset })")
        if s['m'] != m or not s['p'] or s['p'].get('v') != m: R['重整模式錯'] += 1; ex.append(['重整', m, s])
    # Esc：有字→清空、留焦點；空→離開
    setmode(pg, '號'); pg.click('#m17q'); pg.keyboard.type('232'); time.sleep(1)
    pg.keyboard.press('Escape'); time.sleep(1); s = pg.evaluate("() => ({ v: (document.querySelector('#m17q') || {}).value, q: P().pv15q || '', ae: document.activeElement.id, n: collNav().length })")
    if not (s['v'] == '' and s['q'] == '' and s['ae'] == 'm17q'): R['Esc錯'] += 1; ex.append(['Esc1', s])
    pg.keyboard.press('Escape'); time.sleep(.6); s = pg.evaluate("() => ({ ae: document.activeElement.id })")
    if s['ae'] == 'm17q': R['Esc錯'] += 1; ex.append(['Esc2', s])
    setmode(pg, '字'); pg.click('#m17q'); pg.keyboard.type('鬼'); time.sleep(1.2); pg.keyboard.press('Escape'); time.sleep(1)
    s = pg.evaluate("() => ({ v: (document.querySelector('#m17q') || {}).value, csq: CSQ, ae: document.activeElement.id })")
    if not (s['v'] == '' and s['csq'] == '' and s['ae'] == 'm17q'): R['Esc錯'] += 1; ex.append(['Esc字', s])
    # 功能還在：最近看過、頂端搜尋、舊 csrch 只藏
    s = pg.evaluate("() => ({ rec: !!document.querySelector('#main nav.col.list .pv15rec'), pv12q: !!document.querySelector('#pv12q'), one: [...document.querySelectorAll('#main nav.col.list input[type=search]')].filter(e => e.offsetParent).length, oldq: !!document.querySelector('#pv15q') })")
    if not s['rec']: R['少功能'] += 1; ex.append(['最近看過不見'])
    if s['pv12q'] != O['pv12q']: R['少功能'] += 1; ex.append(['頂端搜尋不同', s['pv12q'], O['pv12q']])
    if s['one'] != 1: R['少功能'] += 1; ex.append(['清單搜尋欄不是一欄', s['one']])
    R['新站檢查'] = s
    # 打字中途重繪：中文輸入（模擬 composition）不被打斷、焦點留住
    pg.evaluate(GO, ['框', '卷232']); time.sleep(1); setmode(pg, '號'); pg.click('#m17q'); pg.keyboard.type('框232-00', delay=60); time.sleep(1.2)
    s = pg.evaluate("() => ({ v: document.querySelector('#m17q').value, ae: document.activeElement.id, q: P().pv15q })")
    if not (s['v'] == '框232-00' and s['ae'] == 'm17q' and s['q'] == '框232-00'): R['切換錯'] += 1; ex.append(['逐字打', s])
    typein(pg, '#m17q', '', 'new')
    ctx.close(); srv.terminate(); b.close()
tot = {k: R[k] for k in ['找字不同', '找題號不同', '校框找字不同', '畫面列不同', '切換錯', '重整模式錯', 'Esc錯', '少功能']}; tot['頁面錯誤'] = len(errs)
tot['0題時欄消失（新）'] = MISS['new']; R['0題時欄消失（舊）'] = MISS['old']; R['合計'] = tot; R['例'] = ex[:40]; R['頁面錯誤'] = errs[:5]
json.dump(R, open(out, 'w'), ensure_ascii=False, indent=1); print('合計', json.dumps(tot, ensure_ascii=False), '比對數', json.dumps(R['比對數'], ensure_ascii=False))
