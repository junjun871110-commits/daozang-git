E = []
try:
    pg.set_viewport_size({'width': 1440, 'height': 2400}); flow['註'] = '作答流程用 1440×2400（整頁上方頁籤佔滿 900 高，圖在畫面外滑鼠點不到）'
    # t_cardbox27.py 用 exec 載入（已有 pg、flow、time）：Jun 那張卡（宮內廳 3637-0009 西斗）作答流程
    TID = 't-gnt-3637-0009#q34-F000'
    J = lambda s, a=None: pg.evaluate(s, a) if a is not None else pg.evaluate(s)
    J("(id) => { const S = P(); S.view='cards'; S.catf='框'; S.jf2='all'; S.edf='全部'; S.pv10K='全部'; S.pvVol='全部'; S.curT=id; S.sel3=null; UI.prefChanged(); UI.rerender(null); }", TID); time.sleep(2)
    # 卡片上先記：你的框（卡）框數
    n_card0 = J("() => document.querySelectorAll('#main .ver3[data-v=\"mine\"] svg.csv g.m15b rect.jb, #main .ver3[data-v=\"mine\"] svg.csv > rect.jb:not(.jbn)').length")
    pg.click('#main [data-a="editFrom"][data-v="mine"]'); time.sleep(2)
    st = J("() => ({ view: P().view, edit: !!P().edit, task: P().task, page: P().page })"); flow['進修框'] = st
    if not (st['view'] == 'pages' and st['edit'] and st['task'] == TID): E.append('從你的框改 沒進整頁修框')
    PGID = st['page']
    # 選兩個在題目範圍內的大字框（本頁原框）：r1 拖、r2 刪
    pick = J("""(id) => { const t = taskById(id), p = PG[t.page], A = eff(p), [X, Y, W, H] = taskRegion(t);
      const ks = A.refs.map((r, k) => [r, A.boxes[k]]).filter(([r, b]) => KINDS[b[4]] === "大字" && b[0] >= X && b[1] >= Y && b[0] + b[2] <= X + W && b[1] + b[3] <= Y + H && !r.startsWith("a"));
      return { r1: ks[0][0], b1: ks[0][1].slice(0, 4), r2: ks[3][0], b2: ks[3][1].slice(0, 4), n: A.boxes.length, reg: [X, Y, W, H] }; }""", TID)
    flow['選框'] = pick
    def svgxy(x, y):
        return J("([x, y]) => { const sv = document.querySelector('#pgbox svg'), M = sv.getScreenCTM(); return [M.a * x + M.e, M.d * y + M.f, M.a]; }", [x, y])
    # 1 拖框：選 r1，拖框身 +40,+30 原圖 px
    J("([pid, r]) => { P().selp = pid; P().selr = r; P().multi = null; UI.prefChanged(); UI.rerender(null); }", [PGID, pick['r1']]); time.sleep(1)
    x, y, w, h0 = pick['b1']; sx, sy, k = svgxy(x + w / 2, y + h0 / 2)
    J("() => { const e = document.querySelector('#pgbox svg .eb[data-h=move]'); if (e) scrollBy(0, e.getBoundingClientRect().y - 1500); }"); time.sleep(.8)
    sx, sy, k = svgxy(x + w / 2, y + h0 / 2); flow['拖點'] = [sx, sy, k, J("([x, y]) => { const e = document.elementFromPoint(x, y); return e && (e.getAttribute('class') + '|' + (e.dataset.h || '')); }", [sx, sy])]
    pg.mouse.move(sx, sy); pg.mouse.down();
    for i in range(1, 9): pg.mouse.move(sx + 40 * k * i / 8, sy + 30 * k * i / 8); time.sleep(.03)
    pg.mouse.up(); time.sleep(1)
    b1n = J("([pid, r]) => getBox(PG[pid], r)", [PGID, pick['r1']]); flow['拖框後'] = b1n
    if not b1n or abs(b1n['x'] - (x + 40)) > 2 or abs(b1n['y'] - (y + 30)) > 2 or b1n['w'] != w or b1n['h'] != h0: E.append('拖框位置不對')
    # 2 加框：畫新框（在範圍左上角外側空白：用範圍內一個框的右下方 60×60）
    J("() => { P().selr = null; UI.prefChanged(); UI.rerender(null); }"); time.sleep(.5)
    pg.click('[data-a="drawNew"]'); time.sleep(.8)
    X, Y, W, H = pick['reg']; ax, ay = X + W + 30, Y + 40
    na0 = J("(pid) => (((D().fix||{})[pid]||{}).a||[]).filter(a => !a.del).length", PGID)
    J("([x, y]) => { const sv = document.querySelector('#pgbox svg'), M = sv.getScreenCTM(), v = document.getElementById('pgv'); const px = M.a * x + M.e, py = M.d * y + M.f; if (py > innerHeight - 300 || py < 1000) scrollBy(0, py - 1500); }", [ax, ay]); time.sleep(.5)
    s0 = svgxy(ax, ay); s1 = svgxy(ax + 120, ay + 120)
    pg.mouse.move(s0[0], s0[1]); pg.mouse.down()
    for i in range(1, 9): pg.mouse.move(s0[0] + (s1[0] - s0[0]) * i / 8, s0[1] + (s1[1] - s0[1]) * i / 8); time.sleep(.03)
    pg.mouse.up(); time.sleep(1)
    adds = J("(pid) => (((D().fix||{})[pid]||{}).a||[]).filter(a => !a.del)", PGID); flow['加框後'] = adds[-1] if adds else None
    if len(adds) != na0 + 1 or abs(adds[-1]['x'] - ax) > 3 or abs(adds[-1]['y'] - ay) > 3 or abs(adds[-1]['w'] - 120) > 3: E.append('加框不對')
    if J("() => !!P().drawing"): pg.click('[data-a="drawNew"]'); time.sleep(.5)
    # 3 刪框：選 r2，按 Delete
    J("([pid, r]) => { P().selp = pid; P().selr = r; P().multi = null; UI.prefChanged(); UI.rerender(null); }", [PGID, pick['r2']]); time.sleep(.8)
    pg.keyboard.press('Delete'); time.sleep(1)
    d2 = J("([pid, r]) => getBox(PG[pid], r)", [PGID, pick['r2']]); flow['刪框後'] = d2
    if d2 is not None: E.append('刪框沒刪')
    nE = J("(pid) => eff(PG[pid]).boxes.length", PGID); flow['框數'] = [pick['n'], nE]
    if nE != pick['n']: E.append(f'框數應不變（加1刪1）：{pick["n"]}→{nE}')
    # 4 確定（修好了・下一題）
    flow['確定前'] = J("() => ({ view: P().view, edit: !!P().edit, task: P().task, n: document.querySelectorAll('[data-a=taskDone]').length, drawing: !!P().drawing, bc: !!P().bnCol, mob: typeof MOB === 'function' && MOB() })")
    pg.click('[data-a="taskDone"]', timeout=8000); time.sleep(1.5)
    jd = J("(id) => taskById(id).cards.map(c => (D().jdg||{})[c.id] || null)", TID); flow['確定後'] = jd
    if not jd or not jd[0] or jd[0].get('v') != '修': E.append('確定沒記成 修')
    # 5 ↶：撤回確定 → 題目回待決定；再 ↶ 撤回刪框 → 框回來
    J("() => { P().view = 'cards'; P().curT = %r; UI.prefChanged(); UI.rerender(null); }" % TID); time.sleep(.8)
    pg.click('header [data-a="undo"], [data-a="undo"]'); time.sleep(1)
    u1 = J("(id) => taskById(id).cards.map(c => (D().jdg||{})[c.id] || null)", TID); flow['↶1後'] = u1
    if u1 and u1[0] and u1[0].get('v') == '修': E.append('↶ 沒撤回確定')
    pg.click('[data-a="undo"]'); time.sleep(1)
    u2 = J("([pid, r]) => getBox(PG[pid], r)", [PGID, pick['r2']]); flow['↶2後_刪的框'] = u2
    if not u2: E.append('↶ 沒撤回刪框')
    # 6 ↷ 兩次回到答完狀態，再存檔、重整，檢查存檔
    pg.click('[data-a="redo"]'); time.sleep(.8); pg.click('[data-a="redo"]'); time.sleep(.8)
    want = J("([pid, id]) => ({ fix: JSON.stringify((D().fix||{})[pid]), jdg: taskById(id).cards.map(c => ((D().jdg||{})[c.id]||{}).v) })", [PGID, TID])
    J("() => UI.cloud && UI.cloud.ev && UI.cloud.ev.flush && UI.cloud.ev.flush()"); time.sleep(4)
    pg.reload(); h.wait_ready(pg); time.sleep(3)
    got = J("([pid, id]) => ({ fix: JSON.stringify((D().fix||{})[pid]), jdg: taskById(id).cards.map(c => ((D().jdg||{})[c.id]||{}).v) })", [PGID, TID])
    flow['重整後存檔一致'] = got == want; flow['重整後jdg'] = got['jdg']
    if got != want: E.append('重整後存檔和作答後不同')
    if want['jdg'] != ['修']: E.append('↷ 後沒回到已修')
    flow['錯項'] = E; flow['錯'] = len(E)
except Exception as ex:
    E.append('例外：' + str(ex)[:200]); flow['錯項'] = E; flow['錯'] = len(E)
