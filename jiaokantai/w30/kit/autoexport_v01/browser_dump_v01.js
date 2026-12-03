/* 校勘台雲端原始紀錄 唯讀抓取 v01（校勘台系統 30.0）：在內建瀏覽器開「道藏校勘台（正式）」artifact 頁（claude.ai），用 javascript_tool 執行本段。
   只用 verb:"query"（讀）；程式裡沒有任何寫入動詞。token 與標頭取自校勘台自己的下一次讀取（每幾秒一次）。
   結果：下載「道藏校勘台_雲端原始紀錄_YYYYMMDD_HHMM.json」到下載資料夾；回傳各分區份數。登入頁或拿不到 token → 回傳 {stop:原因}，不下載。 */
(async () => {
  if (/\/login|\/logout/.test(location.pathname) || !/\/artifact\//.test(location.pathname)) return { stop: '不是校勘台頁（可能是登入頁）：' + location.pathname };
  const of = window.__dzOF || window.fetch; window.__dzOF = of; let H = null, TOK = null, URL0 = null;
  window.fetch = function (u, o) { try { const s = String(u && u.url || u); if (/\/api\/frame\/db\//.test(s) && o && o.body && !H) { const b = JSON.parse(o.body); if (b.verb === 'query') { H = o.headers; TOK = b.token; URL0 = s; } } } catch (e) {} return of.apply(this, arguments); };
  for (let i = 0; i < 90 && !H; i++) await new Promise(r => setTimeout(r, 1000));
  window.fetch = of; if (!H) return { stop: '90 秒內沒看到校勘台讀雲端（可能沒登入或頁沒載入）' };
  const q = async (collection, cursor) => { const b = { token: TOK, verb: 'query', collection, where: [], limit: 1000 }; if (cursor) b.cursor = cursor;
    const r = await of(URL0, { method: 'POST', headers: H, body: JSON.stringify(b), credentials: 'same-origin' }); return { st: r.status, j: await r.json().catch(() => null) }; };
  const P = ['kv', 'klog', 'p-byg', 'p-gnt', 'p-hfl', 'p-sj', 'p-zh', 'p-x'], out = { at: Date.now(), src: 'n7/ev', slug: '241c0036-4f4e-4f9f-93a7-6bcef780d7e7', tool: 'browser_dump_v01', parts: {} }, st = {};
  for (const p of P) { const docs = []; let cur = null, n = 0; do { const r = await q('n7/ev/' + p, cur); if (r.st !== 200) return { stop: p + ' 讀取失敗 HTTP ' + r.st }; (r.j.docs || []).forEach(d => docs.push(d)); cur = r.j.nextCursor || null; n++; } while (cur && n < 500);
    out.parts[p] = docs; st[p] = docs.length; }
  const s = JSON.stringify(out), d = new Date(out.at + 8 * 3600e3).toISOString(), name = '道藏校勘台_雲端原始紀錄_' + d.slice(0, 10).replace(/-/g, '') + '_' + d.slice(11, 16).replace(':', '') + '.json';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove();
  return { ok: true, name, chars: s.length, docs: st };
})()
