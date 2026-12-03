#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""校勘台答案匯出程式 v01（校勘台系統 29.0，2026-12-03）

唯讀：只讀輸入檔，不連雲端、不寫雲端（沒有 db_write），不改校勘台程式。
輸入：校勘台「匯出 ▾ → JSON 備份」檔（app=道藏校勘台，data={coll,jdg,log,fix,...}）。
輸出（新資料夾，已存在就停，不覆寫）：
  1_校字答案.csv / .json      每題最後答案＋時間＋改法
  2_修框紀錄.csv / .json      整頁修框每一筆（新增、刪除、移動、改大小、改種類…）＋時間
  3_校框卡答案.csv / .json    每張卡最後答案＋時間
  4_比對_合併表.csv           校框卡答案與修框紀錄合併：一致的只算一筆
  5_比對_不一致清單.csv       不一致（候選，要人看）
  6_修框無校框卡.csv          有修框、沒有對應校框卡答案的頁
  manifest.json / SHA256SUMS  筆數、輸入輸出校驗碼
用法：python3 -I export_answers_v01.py <備份.json> <輸出上層資料夾> [標籤]
"""
import csv, hashlib, json, os, sys, datetime, collections

VER = "export_answers_v01"
ED = {"gnt": "宮內廳", "byg": "白雲觀", "zh": "中華", "hfl": "涵芬樓", "sj": "三家本"}
TZ = datetime.timezone(datetime.timedelta(hours=8))
SLACK = 60_000  # 毫秒：作答與修框寫入時間的容許差（同一操作分次寫入）


def tpe(ms):
    if not isinstance(ms, (int, float)):
        return ""
    return datetime.datetime.fromtimestamp(ms / 1000, TZ).strftime("%Y-%m-%d %H:%M:%S")


def ed_of(pg):
    return ED.get(str(pg).split("-")[0], "")


def jdump(o):
    return json.dumps(o, ensure_ascii=False, separators=(",", ":")) if o not in (None, "") else ""


def kind_change(a):
    """由 from/to 算改法（不靠 act 文字）。"""
    f, t = a.get("from"), a.get("to")
    if f is None and t is None:
        return "標記"
    if f is None:
        return "新增"
    if t is None:
        return "刪除"
    parts = []
    if f[0:2] != t[0:2]:
        parts.append("移動")
    if f[2:4] != t[2:4]:
        parts.append("改大小")
    if len(f) > 4 and len(t) > 4 and f[4] != t[4]:
        parts.append("改種類")
    return "＋".join(parts) or "無變化"


def layout_of(act):
    for k in ("claude2", "claude", "prog"):
        if act.startswith(f"換成{k}版面"):
            return k
    return None


MANUAL_SKIP = ("修訂包", "整頁看完", "還原被蓋的框")


def page_of_task(key):
    p = key.split("#")[0]
    if p.startswith("t-"):
        p = p[2:]
    if p.startswith("k") and "#q-" in key and p[1:].isdigit():
        p = key.split("#q-")[1]
    return p


def write_csv(path, header, rows):
    with open(path, "w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(header)
        w.writerows(rows)


def sha(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def main():
    src, outroot = sys.argv[1], sys.argv[2]
    raw = json.load(open(src, encoding="utf-8"))
    if raw.get("app") != "道藏校勘台":
        sys.exit("輸入不是校勘台 JSON 備份")
    d = raw["data"]
    tag = sys.argv[3] if len(sys.argv) > 3 else datetime.datetime.fromtimestamp(raw["at"] / 1000, TZ).strftime("%Y%m%d_%H%M")
    out = os.path.join(outroot, f"答案匯出_{tag}_rev{raw.get('rev')}")
    if os.path.exists(out):
        sys.exit(f"已存在，不覆寫：{out}")
    os.makedirs(out + ".tmp", exist_ok=False)
    tmp = out + ".tmp"
    qno = d.get("qno", {})
    log = d.get("log", [])

    # ① 校字答案（每題最後答案）＋校字歷程筆數
    coll_hist = collections.Counter(a["id"] for a in log if "id" in a)
    r1 = []
    for k, v in sorted(d.get("coll", {}).items()):
        pg = k.split("@")[0]
        r1.append([k, ed_of(pg), pg, qno.get(k, ""), v.get("v", ""), v.get("to", ""), jdump(v.get("ver")),
                   jdump(v.get("ok")), jdump(v.get("more")), v.get("moreWhy", ""), v.get("at", ""), tpe(v.get("at")),
                   coll_hist.get(k, 0)])
    h1 = ["題id", "本", "頁", "題號", "答案", "定本字to", "該本讀法ver", "確認ok", "要更多more", "原因", "時間ms", "時間(台北)", "歷程筆數"]

    # ② 修框紀錄（整頁）
    r2, by_page = [], collections.defaultdict(list)
    for i, a in enumerate(log):
        if "pg" not in a:
            continue
        a2 = dict(a, _i=i)
        by_page[a["pg"]].append(a2)
        r2.append([i, a.get("at", ""), tpe(a.get("at")), a.get("ed", ""), a["pg"], a.get("r", ""), a.get("act", ""),
                   kind_change(a), jdump(a.get("from")), jdump(a.get("to")), a.get("mig16", "")])
    h2 = ["序", "時間ms", "時間(台北)", "本", "頁", "框號", "原動作", "改法", "改前", "改後", "舊頁搬移"]

    # ③ 校框卡答案
    r3, cards = [], []
    for k, v in sorted(d.get("jdg", {}).items()):
        pg = page_of_task(k)
        cards.append((k, pg, v))
        r3.append([k, ed_of(pg), pg, qno.get(k, ""), v.get("v", ""), v.get("pick", ""), v.get("note", ""),
                   v.get("ver", ""), v.get("why", ""), v.get("at", ""), tpe(v.get("at"))])
    h3 = ["卡id", "本", "頁", "題號", "答案", "選哪個pick", "備註", "版本", "原因", "時間ms", "時間(台北)"]

    # ④⑤ 比對
    fix = d.get("fix", {})
    merged, bad, used_pages = [], [], set()
    for k, pg, v in cards:
        at, pick = v.get("at", 0), v.get("pick")
        logs = by_page.get(pg, [])
        used_pages.add(pg)
        before = [a for a in logs if a.get("at", 0) <= at + SLACK]
        # 作答後的改框：同頁若有更晚作答的卡，算那張卡的；只有「同頁最後一張卡之後」仍有改框才算這張卡答後又改
        last_card = max(c[2].get("at", 0) for c in cards if c[1] == pg)
        after = [a for a in logs if a.get("at", 0) > at + SLACK and a.get("at", 0) > last_card + SLACK
                 and not a.get("act", "").startswith(MANUAL_SKIP)] if at == last_card else []
        reasons = []
        if not pick:
            status = "無選項（舊題型或自動答案），不比對"
        elif pick == "all":
            status = "選「全部」，程式不判"
            reasons.append("選全部")
        else:
            for p in pick.replace("edit:", "").split("+"):
                if p == "mine":
                    man = [a for a in before if not layout_of(a.get("act", "")) and not a.get("act", "").startswith(MANUAL_SKIP)]
                    fx = fix.get(pg, {})
                    if not man and not (fx.get("e") or fx.get("a")):
                        reasons.append("選你的框，但這頁沒有修框紀錄（可能原框就對、沒有修）")
                else:
                    if not [a for a in before if layout_of(a.get("act", "")) == p]:
                        reasons.append(f"選{p}，但這頁沒有換成{p}版面的紀錄（可能 {p} 框和原框相同、沒有變動）")
            if after:
                reasons.append(f"這頁最後一張卡作答後又改框{len(after)}筆")
            status = "不一致" if reasons else "一致"
        nb = len([a for a in before if not a.get("act", "").startswith(MANUAL_SKIP)])
        row = [k, ed_of(pg), pg, qno.get(k, ""), v.get("v", ""), pick or "", tpe(at), status, len(logs), nb, len(after), "；".join(reasons)]
        merged.append(row)
        if status == "不一致" or reasons:
            bad.append(row)
    hm = ["卡id", "本", "頁", "題號", "答案", "pick", "作答時間(台北)", "比對結果", "該頁修框筆數", "作答前修框筆數", "作答後修框筆數", "原因"]

    # ⑥ 有修框、沒有校框卡答案的頁
    r6 = []
    for pg, logs in sorted(by_page.items()):
        if pg in used_pages:
            continue
        r6.append([pg, ed_of(pg), len(logs), tpe(min(a.get("at", 0) for a in logs)), tpe(max(a.get("at", 0) for a in logs)),
                   "、".join(sorted(collections.Counter(kind_change(a) for a in logs)))])
    h6 = ["頁", "本", "修框筆數", "最早", "最晚", "改法種類"]

    files = {
        "1_校字答案": (h1, r1), "2_修框紀錄": (h2, r2), "3_校框卡答案": (h3, r3),
        "4_比對_合併表": (hm, merged), "5_比對_不一致清單": (hm, bad), "6_修框無校框卡": (h6, r6),
    }
    for name, (h, rows) in files.items():
        write_csv(os.path.join(tmp, name + ".csv"), h, rows)
        if name[0] in "123":
            json.dump([dict(zip(h, r)) for r in rows], open(os.path.join(tmp, name + ".json"), "w", encoding="utf-8"),
                      ensure_ascii=False, indent=0)

    cnt = collections.Counter(r[7] for r in merged)
    man = {
        "程式": VER, "執行時間(台北)": datetime.datetime.now(TZ).strftime("%Y-%m-%d %H:%M:%S"),
        "輸入": os.path.basename(src), "輸入sha256": sha(src), "備份rev": raw.get("rev"), "備份時間(台北)": tpe(raw.get("at")),
        "筆數": {"校字答案": len(r1), "修框紀錄": len(r2), "校框卡答案": len(r3), "修框頁數": len(by_page),
                 "比對_一致": cnt.get("一致", 0), "比對_不一致": cnt.get("不一致", 0),
                 "比對_不比對": sum(v for k, v in cnt.items() if k not in ("一致", "不一致")),
                 "不一致清單列數": len(bad), "修框無校框卡頁數": len(r6)},
        "修框各本筆數": dict(collections.Counter(r[3] for r in r2)),
        "修框改法筆數": dict(collections.Counter(r[7] for r in r2)),
        "最後一筆時間": {"校字": tpe(max((v.get("at", 0) for v in d.get("coll", {}).values()), default=0)),
                       "校框卡": tpe(max((v.get("at", 0) for v in d.get("jdg", {}).values()), default=0)),
                       "修框": tpe(max((a.get("at", 0) for a in log if "pg" in a), default=0))},
    }
    json.dump(man, open(os.path.join(tmp, "manifest.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    with open(os.path.join(tmp, "SHA256SUMS"), "w", encoding="utf-8") as f:
        for fn in sorted(os.listdir(tmp)):
            if fn != "SHA256SUMS":
                f.write(f"{sha(os.path.join(tmp, fn))}  {fn}\n")
    os.rename(tmp, out)
    print(json.dumps(man, ensure_ascii=False, indent=1))
    print("OUT", out)


if __name__ == "__main__":
    main()
