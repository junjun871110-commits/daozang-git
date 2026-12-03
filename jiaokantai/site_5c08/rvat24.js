/* 24.0 rvat24.js（gen_rvat24.py 產生）：需重看時間 rv.at 是文字的，載入時換成毫秒（無時區照台北 +08:00）；晚於開台當下的改成開台當下；原值存 rv.at0。不改答案。 */
(function () { const W = window; let n = 0, bad = 0;
  const ms = x => { if (typeof x === "number") return x; const s = String(x || ""); const t = Date.parse(/[zZ]$|[+-]\d\d:?\d\d$/.test(s) ? s : s + (/T\d\d:\d\d$/.test(s) ? ":00" : "") + "+08:00"); return Number.isFinite(t) ? t : NaN; };
  const now = Date.now(); let fut = 0;
  const fix = o => { const r = o && o.rv; if (!r || typeof r !== "object") return; if (typeof r.at !== "number") { const t = ms(r.at); if (Number.isFinite(t)) { r.at0 = r.at; r.at = t; n++; } else { bad++; return; } } if (r.at > now) { if (r.at0 === undefined) r.at0 = r.at; r.at = now; fut++; } };
  [((W.JUDGE || {}).items) || [], W.CARDS || [], W.COLL || []].forEach(L => { if (Array.isArray(L)) L.forEach(fix); });
  W.RVAT24 = { n, bad, fut }; })();
