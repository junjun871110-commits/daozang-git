/* ===== 預覽頁 v08 修正（pv8fix.js v01，Jun 11/26 18:39）=====
 * 1. 舊選項題（看圖二選一，QIMG）只在「其他題」裡出現：原因＝qimgHTML() 被校字頁（renderCards 的校字分支 qh）與校框頁（qOld）直接嵌進畫面，
 *    「已確認／已完成」篩選時就把「已完成的舊題」表放到校字頁頂端。改在 qimgHTML 這一層：不是「其他題」檢視（defs）一律回空字串；
 *    舊選項題（待答＋已完成唯讀表）改放到「其他題」檢視的最下面。
 * 2. 校字左側清單跳動：原因＝(1) 上面那張舊題表只在「已確認」時出現，清單整塊被往下推；(2) 篩選鈕在窄欄換成 2–3 行，數字一變行數就變。
 *    改：(1) 同上不再出現；(2) 篩選鈕固定一行（不換行、可橫捲），黏在清單頂端；清單重繪後捲到並標出目前題（pv7 syncList）。
 */
(function () {
  if (typeof UI === "undefined") return;
  const oQ = window.qimgHTML, oD = window.renderDefs;
  if (typeof oQ === "function") window.qimgHTML = function (cat, ro) { return (P().view || "cards") === "defs" ? oQ(cat, ro) : ""; };
  if (typeof oD === "function" && typeof oQ === "function") window.renderDefs = function () {
    oD();
    const m = UI.$("main"), keep = P().jf2; P().jf2 = "all";
    let todo = "", done = ""; try { todo = oQ("全部"); done = oQ("全部", true); } finally { P().jf2 = keep; }
    if (todo || done) { const d = document.createElement("div"); d.className = "pv8old"; d.innerHTML = `<h2 class="tgh">舊選項題（11/21 看圖選一個；以後不再出）</h2>` + todo + done; m.append(d); }
  };
  // 校字清單頂端：搜尋框＋篩選鈕固定（黏在清單頂端，捲不捲動 y 都一樣）
  function pin() { const nav = document.querySelector('#main nav.col.list[aria-label="校字清單"]'); if (!nav) return;
    const inp = nav.querySelector("#csrch"), f = nav.querySelector(".cflt"); if (!f) return;
    nav.classList.add("pv8pin"); if (inp) f.style.top = inp.offsetHeight + "px"; }
  let q = false; new MutationObserver(() => { if (q) return; q = true; requestAnimationFrame(() => { q = false; try { pin(); } catch (e) {} }); }).observe(document.getElementById("main"), { childList: true, subtree: true });
})();
