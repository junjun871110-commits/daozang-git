import json,collections
def readorder(rows):
    # 序順（檔案順）走；有「排在」的格插在那一格之後（可串接；同一格後多個照序）
    base=[r for r in rows if r.get('排在') is None]
    ch=collections.defaultdict(list)
    for r in rows:
        if r.get('排在') is not None: ch[r['排在']].append(r)
    for k in ch: ch[k].sort(key=lambda r:r['序'])
    out=[]; seen=set()
    def emit(r):
        if id(r) in seen: return
        seen.add(id(r)); out.append(r)
        if r['序'] is not None:
            for c in ch.get(r['序'],[]): emit(c)
    for c in ch.get(0,[]): emit(c)
    for r in base: emit(r)
    assert len(out)==len(rows),(len(out),len(rows))
    return out
