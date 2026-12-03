import sys, json, time; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port = sys.argv[1], int(sys.argv[2]); IDS = sys.argv[3].split(',')
srv = h.serve(site, port); out = []
with h.sync_playwright() as p:
    b = h.browser(p); ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE); A = ctx.new_page(); A.goto(f"http://localhost:{port}/index.html"); h.wait_ready(A); time.sleep(1)
    for cid in IDS:
        V = 'z' and ('卷' + cid[1:4])
        A.evaluate("([V, id]) => { P().view = 'cards'; P().pvVol = V; P().catf = '字'; P().jf2 = 'todo'; P().ccur = id; const K = D().coll = D().coll || {}; K[id] = { ...(K[id]||{}), ver: { 中華: '測' + id.slice(-2) } }; UI.changed(); UI.prefChanged(); UI.rerender(null); }", [V, cid]); time.sleep(.8)
        info = A.evaluate("""() => { const b = document.querySelector('[data-a="cfu"]'); if (!b) return {btn: false}; b.scrollIntoView({block: 'center'}); const r = b.getBoundingClientRect(); const cx = r.left + r.width / 2, cy = r.top + r.height / 2; const top = document.elementFromPoint(cx, cy);
          const cs = getComputedStyle(b); return { btn: true, text: b.textContent.trim().slice(0, 20), rect: [r.left, r.top, r.width, r.height].map(Math.round), disabled: b.disabled, vis: cs.visibility, disp: cs.display, pe: cs.pointerEvents, op: cs.opacity, topIs: top === b || b.contains(top), topTag: top ? (top.tagName + '.' + top.className).slice(0, 80) : null, inp: !!document.querySelector('#cfuin') }; }""")
        try: A.locator('#cfuin').first.fill('甲乙', timeout=3000); info['fill'] = 'ok'
        except Exception as e: info['fill'] = str(e)[:300]
        n0 = A.evaluate("() => { window.__rr = 0; const m = new MutationObserver(l => { for (const x of l) for (const n of x.removedNodes) if (n.nodeType === 1 && (n.matches?.('[data-a=cfu]') || n.querySelector?.('[data-a=cfu]'))) window.__rr++; }); m.observe(document.body, {childList: true, subtree: true}); window.__mo = m; return 1; }")
        time.sleep(3); info['3秒內按鈕被換掉次數'] = A.evaluate("() => { window.__mo.disconnect(); return window.__rr; }")
        try: A.click('[data-a="cfu"]', timeout=4000); info['locator點擊'] = 'ok'
        except Exception as e: info['locator點擊'] = str(e)[:1500]
        out.append([cid, info])
    b.close()
srv.terminate(); print(json.dumps(out, ensure_ascii=False, indent=1))
