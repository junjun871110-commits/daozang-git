/* pg30.js（校勘台系統 30.0 m22）：判匡判字 34.0 出的 3 張校框卡（gnt-3638-0007#q34-D1、#q34-F022、gnt-3642-0008#q34-F138）的頁 id 是檔號，
   台上這兩張影像用舊 id（gnt-3636-0007＝檔號 3638-0007 驗收頁、gnt-3640-0008＝檔號 3642-0008 盲測2），頁表查不到，卡片開台時被丟掉、Jun 看不到也答不了。
   這裡把卡片的頁改指到同一張影像的舊 id（原 id 留在 page0），卷別記在 vol30（pv4 卷列用）。卡片 id、答案鍵都不變。必須在建頁表 PG、建 CARDS 之前載入。 */
(function(){var M={"gnt-3638-0007": ["gnt-3636-0007", "卷233"], "gnt-3642-0008": ["gnt-3640-0008", "卷239"]};var P=window.PAGES||[],has=function(id){return P.some(function(p){return p&&p.id===id;});},n=0;
if(window.JUDGE&&JUDGE.items)JUDGE.items.forEach(function(c){var m=M[c.page];if(m&&!has(c.page)&&has(m[0])){c.page0=c.page;c.page=m[0];c.vol30=m[1];n++;}});window.__PG30=n;})();
