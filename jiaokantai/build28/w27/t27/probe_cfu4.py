import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, cid = sys.argv[1], int(sys.argv[2]), sys.argv[3]
srv = h.serve(site, port)
ST = """() => { const i = document.querySelector('#cfuin'), b = document.querySelector('[data-a="cfu"]'); const f = e => { if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); let p = e, hid = null; while (p && p !== document.body) { const s = getComputedStyle(p); if (s.display === 'none' || s.visibility === 'hidden') { hid = (p.tagName + '.' + p.className + '#' + p.id).slice(0, 80); break; } p = p.parentElement; } return { rect: [r.left, r.top, r.width, r.height].map(Math.round), disp: c.display, vis: c.visibility, dis: e.disabled, ro: e.readOnly, hidAnc: hid }; }; return { inp: f(i), btn: f(b), ae: document.activeElement && (document.activeElement.id || document.activeElement.tagName) }; }"""
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); A = ctx.new_page(); A.goto(f"http://localhost:{port}/index.html"); h.wait_ready(A); time.sleep(1)
    A.evaluate("([V, id]) => { P().view = 'cards'; P().pvVol = V; P().catf = '字'; P().jf2 = 'todo'; P().ccur = id; const K = D().coll = D().coll || {}; K[id] = { ...(K[id]||{}), ver: { 中華: '測' + id.slice(-2) } }; UI.changed(); UI.prefChanged(); UI.rerender(null); }", ['卷' + cid[1:4], cid]); time.sleep(1)
    print('前', json.dumps(A.evaluate(ST), ensure_ascii=False))
    print('2秒內輸入框被換掉', A.evaluate("() => new Promise(r => { let n = 0; const m = new MutationObserver(l => { for (const x of l) for (const d of x.removedNodes) if (d.nodeType === 1 && (d.id === 'cfuin' || d.querySelector?.('#cfuin'))) n++; }); m.observe(document.body, {childList: true, subtree: true}); setTimeout(() => { m.disconnect(); r(n); }, 2000); })"))
    try: A.locator('#cfuin').first.click(timeout=3000); print('點輸入框 ok')
    except Exception as e: print('點輸入框失敗', str(e)[:700])
    A.keyboard.type('甲乙', delay=80); time.sleep(.5)
    print('打字後', A.evaluate("() => { const i = document.querySelector('#cfuin'); return [i && i.value, document.activeElement && document.activeElement.id]; }"))
    print('fill後', json.dumps(A.evaluate(ST), ensure_ascii=False))
    try: A.locator('[data-a="cfu"]').first.click(timeout=3000); print('click ok')
    except Exception as e: print('click 失敗', str(e)[:900])
    time.sleep(.5); print('click後', json.dumps(A.evaluate(ST), ensure_ascii=False), A.evaluate("(id) => JSON.stringify((D().coll||{})[id]).slice(0,200)", cid))
    b.close()
srv.terminate()
