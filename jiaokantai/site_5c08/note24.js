/* 2026-11-24 note24.js v01（判匡判字 13.0 分身）：Jun 14:23「每題直接在整頁上修框，修好的框就是答案」。
   舊校框題說明裡叫 Jun「選一個」版面的字句，改成「直接修框」（只改顯示的說明文字；題目 id、框、答案都不動）。要在所有 batch 檔之後載入。 */
if(window.JUDGE)window.JUDGE.items.forEach(function(c){if(c.cat==="字")return;["note","ask","what"].forEach(function(k){if(typeof c[k]!=="string")return;c[k]=c[k].replace(/選一個，或從任一版直接修框/g,"直接在整頁修框（可從任一版開始改），修好的框就是答案").replace(/選一個，或直接修框/g,"直接在整頁修框，修好的框就是答案").replace(/若選這個，/g,"若照這個修，");});});
