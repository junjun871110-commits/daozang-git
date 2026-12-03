/* 校勘台雲端原始紀錄 唯讀「先查有沒有變動，有變才抓」v02（校勘台系統 30.0，Jun 12/03 15:00：沒改字改框就不匯出）。
   用法：在內建瀏覽器開「道藏校勘台（正式）」artifact 頁，先用 javascript_tool 設 window.__DZPREV = {各分區最後時間}（上一份原始紀錄算出），再執行本段。
   只用 verb:"query"（讀）；沒有任何寫入動詞。
   1. 每個分區只問「at 大於上次最後時間」的文件（很便宜）。都沒有 → 回 {changed:false}，不下載。
   2. 有 → 抓全部文件、下載「道藏校勘台_雲端原始紀錄_YYYYMMDD_HHMM.json」，回 {changed:true, name, docs, maxAt, newDocs}。
   3. 登入頁、90 秒抓不到 token、讀取失敗 → 回 {stop:原因}。 */
(async () => {
  if (/\/login|\/logout/.test(location.pathname) || !/\/artifact\//.test(location.pathname)) return { stop: '不是校勘台頁（可能是登入頁）：' + location.pathname };
  const PREV = window.__DZPREV || null; if (!PREV) return { stop: '沒有設 window.__DZPREV（上一份的各分區最後時間）' };
  const of = window.__dzOF || window.fetch; window.__dzOF = of; let H = null, TOK = null, URL0 = null;
  window.fetch = function (u, o) { try { const s = String(u && u.url || u); if (/\/api\/frame\/db\//.test(s) && o && o.body && !H) { const b = JSON.parse(o.body); if (b.verb === 'query') { H = o.headers; TOK = b.token; URL0 = s; } } } catch (e) {} return of.apply(this, arguments); };
  for (let i = 0; i < 90 && !H; i++) await new Promise(r => setTimeout(r, 1000));
  window.fetch = of; if (!H) return { stop: '90 秒內沒看到校勘台讀雲端（可能沒登入或頁沒載入）' };
  const q = async (collection, where, cursor) => { const b = { token: TOK, verb: 'query', collection, where, limit: 1000 }; if (cursor) b.cursor = cursor;
    const r = await of(URL0, { method: 'POST', headers: H, body: JSON.stringify(b), credentials: 'same-origin' }); return { st: r.status, j: await r.json().catch(() => null) }; };
  const P = ['kv', 'klog', 'p-byg', 'p-gnt', 'p-hfl', 'p-sj', 'p-zh', 'p-x'], newDocs = {}; let any = 0;
  for (const p of P) { const r = await q('n7/ev/' + p, [{ field: 'at', op: 'gt', value: +(PREV[p] || 0) }]); if (r.st !== 200) return { stop: p + ' 讀取失敗 HTTP ' + r.st }; newDocs[p] = (r.j.docs || []).length; any += newDocs[p]; }
  if (!any) return { changed: false, checkedAt: Date.now() };
  const out = { at: Date.now(), src: 'n7/ev', slug: '241c0036-4f4e-4f9f-93a7-6bcef780d7e7', tool: 'browser_check_dump_v02', parts: {} }, st = {}, maxAt = {};
  for (const p of P) { const docs = []; let cur = null, n = 0; do { const r = await q('n7/ev/' + p, [], cur); if (r.st !== 200) return { stop: p + ' 讀取失敗 HTTP ' + r.st }; (r.j.docs || []).forEach(d => docs.push(d)); cur = r.j.nextCursor || null; n++; } while (cur && n < 500);
    out.parts[p] = docs; st[p] = docs.length; maxAt[p] = docs.reduce((m, d) => Math.max(m, +((d.data || {}).at || 0)), 0); }
  const s = JSON.stringify(out), d = new Date(out.at + 8 * 3600e3).toISOString(), name = '道藏校勘台_雲端原始紀錄_' + d.slice(0, 10).replace(/-/g, '') + '_' + d.slice(11, 16).replace(':', '') + '.json';
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([s], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove();
  return { changed: true, name, chars: s.length, docs: st, newDocs, maxAt };
})()
