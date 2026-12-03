# 27.0 m12：拖拉目錄欄寬度後跑畫面回讀。用法同 t_readback27＋第 5 參數＝拖到的寬度方向（min／max）。
# 做法：包一層 h.wait_ready——開頁就緒後，切到逐字、真的用滑鼠拖分隔線到最窄或最寬（寬度記進 localStorage），再交回 t_readback27 原流程逐卷回讀。
import sys, time, json; sys.path.insert(0, '/home/claude/w17/ws15/test'); import h
mode = sys.argv.pop(5) if len(sys.argv) > 5 else 'min'; _wr = h.wait_ready; INFO = {}
def wr(pg, t=180):
    r = _wr(pg, t); time.sleep(1)
    pg.evaluate("() => { P().view = 'text'; P().pvVol = '卷232'; UI.prefChanged(); const r = document.querySelector('#pv10'); if (r) r.dataset.key = ''; UI.rerender(null); }"); time.sleep(2)
    s = pg.evaluate("() => { const r = document.querySelector('.pv27tw').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }")
    pg.mouse.move(*s); pg.mouse.down(); dx = -400 if mode == 'min' else 1200
    for i in range(1, 13): pg.mouse.move(s[0] + dx * i / 12, s[1])
    pg.mouse.up(); time.sleep(1.5)
    INFO['拖後寬'] = pg.evaluate("() => [Math.round(document.querySelector('.pv10toc').getBoundingClientRect().width), localStorage.getItem('pv27tocw')]"); print('拖後寬', INFO['拖後寬'], flush=True)
    return r
h.wait_ready = wr
sys.argv = sys.argv[:5] if len(sys.argv) > 5 else sys.argv
exec(compile(open('/home/claude/w27/t27/t_readback27.py', encoding='utf-8').read(), 't_readback27.py', 'exec'))
