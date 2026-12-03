# 27.0 t_fub27（v03：輸入框改點＋打字；v02：改用 locator 點擊，每次動作重新找元素；12/01 實測：是符鈕可見、在最上層、locator 點得到，ElementHandle 逾時是舊元素被延遲重畫換掉——測試寫法問題，不是程式錯）：同 t_fub20；「轉回」鈕點擊前若被重畫（舊元素脫離畫面）就重抓再點（最多 5 次），並記「重抓鈕」次數與原因；重抓後仍點不到才算錯。
# 第九節：是符 → 轉回 → 重整 → 換裝置：回到校字、原填內容都在；第四節：轉成的校框題三本都有圖（缺圖 0）
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
site, port, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 2; DO_REV = (sys.argv[5] if len(sys.argv) > 5 else '1') == '1'
RETRY = []; STAB = []
srv = h.serve(site, port); errs = []; toasts = []
COPY = "() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith('fk:')) o[k] = localStorage.getItem(k); } return o; }"
def dev(b, fk):
    ctx = b.new_context(viewport={"width": 1440, "height": 900}); ctx.add_init_script(h.FAKE)
    ctx.add_init_script("(o => { if (!sessionStorage.__fk) { for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.__fk = 1; } })(%s)" % json.dumps(fk))
    pg = ctx.new_page(); pg.on("pageerror", lambda e: errs.append(str(e)[:200])); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1); pg.evaluate("() => { window.__T = []; const o = UI.toast; UI.toast = (m, x) => { __T.push(String(m)); return o(m, x); }; }"); return ctx, pg
VS = ['卷232','卷233','卷234','卷235','卷236','卷237','卷238','卷239','卷240']
import os
if os.environ.get('VS'): VS = os.environ['VS'].split(',')
SNAP = "(id) => { const o = (D().coll||{})[id] || {}; return { todo: !cok(o), inList: (P().pvVol = '全部', P().catf = '字', P().jf2 = 'todo', collNav().some(c => c.id === id)), to: o.to || null, fu: o.fu || null, ver: JSON.stringify(o.ver || {}), fuTask: TL().some(t => t.cards.some(c => c.id.endsWith('#fu-' + id))) }; }"
R = []; SEEN_ID = set()
with h.sync_playwright() as p:
    b = h.browser(p); cA, A = dev(b, {})
    for V in VS:
        L = A.evaluate("([V, n]) => { P().view = 'cards'; P().pvVol = V; P().catf = '字'; P().jf2 = 'todo'; const K = D().coll || {}; return collNav().filter(c => !cok(K[c.id])).slice(0, n).map(c => c.id); }", [V, N])
        for cid in [x for x in L if x not in SEEN_ID]:
            SEEN_ID.add(cid)
            A.evaluate("([V, id]) => { P().view = 'cards'; P().pvVol = V; P().catf = '字'; P().jf2 = 'todo'; P().ccur = id; const K = D().coll = D().coll || {}; K[id] = { ...(K[id]||{}), ver: { 中華: '測' + id.slice(-2) } }; UI.changed(); UI.prefChanged(); UI.rerender(null); }", [V, cid]); time.sleep(.25)
            def _act(sel, fn, tries=5):
                for _k in range(tries):
                    if not A.query_selector(sel): return None
                    try: fn(A.locator(sel).first); return True
                    except Exception as _e:
                        RETRY.append([cid, sel, str(_e).split('\n')[0][:80]]); time.sleep(.3)
                return False
            STAB.append([cid, A.evaluate("() => new Promise(res => { const a = document.querySelector('#cfuin'), b = document.querySelector('[data-a=cfu]'); setTimeout(() => res([!!a, a ? a.isConnected : null, !!b, b ? b.isConnected : null]), 2000); })")])
            time.sleep(1.5)   # v03：等 UI.changed 之後的延遲重畫（實測輸入框 2 秒內被換掉 1 次）
            if _act('#cfuin', lambda e: e.click(timeout=3000)): A.keyboard.type('甲乙', delay=30)   # v03：照真人操作點輸入框再打字（實測 fill 逾時、點＋打字正常，值保留）
            r_ = _act('[data-a="cfu"]', lambda e: e.click(timeout=3000))
            if r_ is None: R.append([V, cid, '沒有是符鈕']); continue
            if r_ is False: R.append([V, cid, '是符鈕點不到']); continue
            time.sleep(.2)
            A.evaluate("(id) => { const s = __PV4.SEEN; s.set(id, new Set(['宮內廳','白雲觀','中華','涵芬樓','三家本'])); }", cid)
            for _k in range(5):
                try: A.query_selector('[data-a="cok"]').click(timeout=3000); break
                except Exception: time.sleep(.4)
            time.sleep(.5)
            conv = A.evaluate("(id) => { const t = TL().find(t => t.cards.some(c => c.id.endsWith('#fu-' + id))); if (!t) return null; const cd = t.cards.find(c => /#fu-/.test(c.id)); const pe = cd.peers || []; return { tid: t.id, cur: P().curT === t.id, peers: pe.map(x => [x.ed, !!x.page, x.why || '']), toast: (window.__T || []).filter(m => /校框/.test(m)).pop() || '' }; }", cid)
            before = A.evaluate(SNAP, cid)
            rec = {"卷": V, "id": cid, "轉成": bool(conv), "三本": conv and conv['peers'], "提示": conv and conv['toast'][:60]}
            if conv and DO_REV:
                A.evaluate("(tid) => { P().view = 'cards'; P().catf = '框'; P().jf2 = 'all'; P().curT = tid; UI.prefChanged(); UI.rerender(null); }", conv['tid']); time.sleep(.3)
                rb = A.query_selector('[data-a="fuRevert"]')
                if not rb: rec["轉回"] = '沒有轉回鈕'
                else:
                    ok = False; rec["重抓鈕"] = 0
                    for _k in range(5):
                        try: rb.click(timeout=3000); ok = True; break
                        except Exception as _e:
                            rec["重抓鈕"] += 1; rec.setdefault("重抓原因", str(_e).split('\n')[0][:80]); time.sleep(.3); rb = A.query_selector('[data-a="fuRevert"]')
                            if not rb: break
                    if not ok: rec["轉回"] = '轉回鈕點不到'
                    else: time.sleep(.3); rec["轉回後"] = A.evaluate(SNAP, cid); rec["轉回前"] = before
            R.append(rec)
    time.sleep(4); A.reload(); h.wait_ready(A); time.sleep(2)
    for r in R:
        if isinstance(r, dict) and "轉回後" in r: r["A重整"] = A.evaluate(SNAP, r["id"]); r["log"] = A.evaluate("(id) => (D().log||[]).filter(x => x.id === id || (x.id||'').endsWith(id)).map(x => [x.at % 100000, x.act]).concat([['coll', JSON.stringify((D().coll||{})[id])], ['fu', JSON.stringify(Object.keys((D().fuTasks||{})[id]||{}))+String(((D().fuTasks||{})[id]||{}).back)]])", r["id"])
    cC, C = dev(b, A.evaluate(COPY))
    for r in R:
        if isinstance(r, dict) and "轉回後" in r: r["換裝置"] = C.evaluate(SNAP, r["id"])
    b.close()
srv.terminate()
def ok(s, r0): return s and s['todo'] and s['inList'] and not s['fuTask'] and s['to'] == r0['to'] and s['fu'] == r0['fu'] and s['ver'] == r0['ver']
D_ = [r for r in R if isinstance(r, dict)]
res = {"題數": len(D_), "沒轉成": sum(1 for r in D_ if not r['轉成']), "轉成缺圖本數": sum(sum(1 for x in (r['三本'] or []) if not x[1]) for r in D_ if r['轉成']), "缺圖有寫原因": sum(sum(1 for x in (r['三本'] or []) if not x[1] and x[2]) for r in D_ if r['轉成']),
       "提示沒寫轉回": sum(1 for r in D_ if r['轉成'] and '轉回校字' not in (r['提示'] or '')),
       "轉回失敗": sum(1 for r in D_ if DO_REV and r['轉成'] and not ok(r.get('轉回後'), r.get('轉回前') or {})), "重整後失敗": sum(1 for r in D_ if DO_REV and r['轉成'] and not ok(r.get('A重整'), r.get('轉回前') or {})),
       "換裝置失敗": sum(1 for r in D_ if DO_REV and r['轉成'] and not ok(r.get('換裝置'), r.get('轉回前') or {})), "例": [r for r in D_ if DO_REV and r["轉成"] and not (ok(r.get("轉回後"), r.get("轉回前") or {}) and ok(r.get("A重整"), r.get("轉回前") or {}) and ok(r.get("換裝置"), r.get("轉回前") or {}))][:3], "頁面錯誤": errs[:5]}
res["重抓"] = len(RETRY); res["重抓例"] = RETRY[:8]; res["元素2秒後被換掉"] = sum(1 for x in STAB if (x[1][0] and x[1][1] is False) or (x[1][2] and x[1][3] is False)); res["穩定檢查"] = len(STAB)
print(json.dumps(res, ensure_ascii=False)[:2500]); json.dump(res, open(out, "w"), ensure_ascii=False, indent=1)
