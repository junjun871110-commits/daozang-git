/* ===== 道藏校勘台 正式台 n7（n7.js v01，2026-11-27，校勘台系統 12.0 上線）=====
 * 1. N7DEV：裝置代號（這台＋這個分頁＋這次開頁），store.js 規定每個分頁只寫自己的事件文件。
 * 2. N7IMP：讀舊台答案匯入檔 imp/<區>.json，逐檔核對 SHA-256（imp/manifest.json）；不符就不用、停在錯誤，不會寫雲端。
 * 3. 介面版本標示：同步狀態列後面加「正式台 n7 v04」。
 * 4. 有新版提示：n7ver.json 的 build 和這頁不同 → 頂端藍條提示，不強制重整。
 */
(function () {
  const VER = "正式台 n7 v04（介面＝預覽頁 v16）";
  window.N7VER = VER;
  window.N7DEV = function (tab) {
    let d = null; try { d = localStorage.getItem("jkt-n7-dev"); if (!d) { d = "d" + Math.random().toString(36).slice(2, 8); localStorage.setItem("jkt-n7-dev", d); } } catch (e) { d = "d" + Math.random().toString(36).slice(2, 8); }
    const load = Math.random().toString(36).slice(2, 6);   // 每次開頁一個：複製分頁（sessionStorage 跟著複製）也不會兩頁寫同一份文件
    return (d + "-" + String(tab || "t").replace(/[^A-Za-z0-9]/g, "").slice(0, 8) + "-" + load).slice(0, 40);
  };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  window.N7IMP = async function () {
    const r = await fetch("imp/manifest.json", { cache: "no-store" }); if (!r.ok) throw new Error("讀不到舊答案匯入清單");
    const M = await r.json(), out = {};
    await Promise.all(Object.entries(M.vols || {}).map(async ([v, m]) => {
      const t = await (await fetch("imp/" + v + ".json", { cache: "no-store" })).text();
      const h = hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(t)));
      if (h !== m.sha256) throw new Error("舊答案匯入檔校驗碼不符：" + v);
      out[v] = JSON.parse(t);
    }));
    window.N7IMPMAN = M; return out;
  };
  function tag() { const bar = document.querySelector(".syncbar"); if (!bar || bar.querySelector(".n7ver")) return; const s = document.createElement("span"); s.className = "n7ver"; s.textContent = " · 正式台 n7 v06"; s.style.cssText = "opacity:.7;font-size:12px;margin-left:6px"; bar.appendChild(s); }
  /* 4. 有新版提示（Jun 11/27 18:23）：每 60 秒看 n7ver.json；版本不同就在頂端提示「有新版，存好後重新整理」，不強制重整 */
  const BUILD = "n7-v06-s30a";   /* VER-20.0：和 n7ver.json 的 build 同一字串 */
  async function verCheck() {
    try { const r = await fetch("n7ver.json", { cache: "no-store" }); if (!r.ok) return; const j = await r.json(); if (!j || !j.build || j.build === BUILD || document.getElementById("n7new")) return;
      const b = document.createElement("div"); b.id = "n7new"; b.setAttribute("role", "status");
      b.style.cssText = "position:fixed;left:50%;top:6px;transform:translateX(-50%);z-index:99998;background:#1d4ed8;color:#fff;padding:6px 14px;border-radius:8px;font:14px system-ui;box-shadow:0 2px 8px rgba(0,0,0,.25)";
      b.textContent = "有新版（" + String(j.note || j.build).slice(0, 60) + "）：答案存好（狀態列顯示已更新）後，重新整理即可。";
      const x = document.createElement("button"); x.type = "button"; x.textContent = "知道了"; x.style.cssText = "margin-left:10px;background:#fff;color:#1d4ed8;border:0;border-radius:6px;padding:2px 8px;cursor:pointer"; x.onclick = () => b.remove(); b.appendChild(x);
      document.body.appendChild(b);
    } catch (e) {}
  }
  document.addEventListener("DOMContentLoaded", () => { tag(); setTimeout(tag, 1500); setInterval(verCheck, 60000); });
})();
