# 預覽頁 v08 逐字資料：各本定本 jsonl → 三本對齊（宮內廳為主本，difflib，同卷線1 align_234_v01.py 的做法）→ 句
import json,glob,difflib,hashlib,os,re,itertools
import sys; OUT=sys.argv[1] if len(sys.argv)>1 else '/home/claude/pv/v16/out_data'; os.makedirs(OUT,exist_ok=True)
CFG=json.load(open(sys.argv[2],encoding='utf-8'))   # 26.0：{"groups":[{"dir":…,"suf":…,"label":…,"vols":[…]}…],"pagevol":頁表檔}
PV=json.load(open(CFG['pagevol'],encoding='utf-8'))
DEFROOT=CFG.get('root','/home/claude')
SRC={}
for g in CFG['src']:
    for v in g['vols']: SRC[v]=(g['dir'],g['suf'],g['label'])
EDK={'gnt':'宮內廳','byg':'白雲觀','zh':'中華'}
SKIP_T={'版心','頁碼','標點','校記','圖像'}
def key(p):
    n=re.findall(r'\d+',p); return [int(x) for x in n]
ST={'定本文字':0,'定本文字（頂撇未確認）':0,'未確認':1,'不明':2}
log={}
CURV=None; DROP28={}
def v28drop(p,rows):
    if not CURV or len(CURV)!=1: return rows
    V=CURV[0]; x=PV.get(p) or {}; mp=x.get('map') or []
    if V not in mp or len(mp)<2 or sorted(mp)[0]==V: return rows
    s=''.join(str(r['字']) if len(str(r['字']))==1 else '\x00' for r in rows)
    m=re.search('道法會元[卷巻]之'+volnum(int(V[1:])),s)
    if not m: raise SystemExit('28.0 跨卷頁找不到本卷卷首：'+p+' '+V)
    k=m.start()
    if k: DROP28[p]={'卷':V,'去掉格數':k,'去掉的字':''.join(str(r['字']) for r in rows[:k])[:80]}
    return rows[k:]
def load(d,suf,ed):
    fs=sorted(glob.glob(d+ed+'-*'+suf+'.jsonl'),key=lambda f:key(os.path.basename(f)))
    pages=[];toks=[];punct={};allb=[];global IMG_;IMG_=[]
    for f in fs:
        p=os.path.basename(f)[:-len(suf+'.jsonl')]; pi=len(pages); pages.append(p)
        log[os.path.relpath(f,DEFROOT)]=hashlib.sha256(open(f,'rb').read()).hexdigest()
        rows=reorder([json.loads(l) for l in open(f,encoding='utf-8')])
        rows=v28drop(p,rows)   # 28.0：單卷資料夾裡、頁表記兩卷的頁（例 zh-328＝卷233＋卷234），前一卷那段在前一卷自己的資料夾已有，這裡去掉（記進紀錄）
        for r in rows:
            gate_row(ed,p,r)
            z=str(r['字']); t=r['種類']; mk=r.get('標記') or []
            if isinstance(r.get('他本補'),dict) and r['他本補'].get('字'): z=str(r['他本補']['字']); r=dict(r,狀態='定本文字',字=z,_tb=1)   # 34.0：宮內廳不明、照他本補（Jun 11/30 決定 2-3）
            bst=ST.get(r['狀態'],3)
            if z=='不明' or '不明' in mk: bst=max(bst,0)
            bfl=''.join(c for k,c in [('跨縫','k'),('重疊','o'),('IDS','d'),('不明','u'),('符頭','f'),('殘','s'),('異體','y'),('新框','w')] if k in mk)+('c' if r.get('抄補') else '')+('U' if (z=='不明' or r['狀態']=='不明') else '')
            allb.append([pi]+list(r['框'])+[t,z,bst,bfl,-1,r.get('序')])
            if t=='標點':
                if toks and toks[-1][0]==pi: punct.setdefault(len(toks)-1,'')
                if toks: punct[len(toks)-1]=punct.get(len(toks)-1,'')+z
                continue
            if t=='圖像' and '重疊' not in mk: IMG_.append([len(toks),pi]+list(r['框'])+[r['行'],r['序']])
            if t in SKIP_T or z.startswith('〔跨縫') or z.startswith('〔重疊') or z=='〔圖〕' or z.startswith('〔併上框'): continue
            st=ST.get(r['狀態'],3)
            if z=='不明': st=2
            fl=''
            if '跨縫' in mk: fl+='k'
            if '重疊' in mk: fl+='o'
            if r.get('抄補'): fl+='c'
            if t=='小注': fl+='n'
            if t=='圖內字': fl+='i'
            if '頂撇' in r['狀態']: fl+='t'
            if '殘' in mk: fl+='s'
            if 'IDS' in mk: fl+='d'
            if '雙行右' in mk: fl+='R'
            if '雙行左' in mk: fl+='L'
            if '他本補' in mk or r.get('_tb'): fl+='b'
            if '中華自排' in mk: fl+='Z'   # 34.0：中華自排段，對齊只用宮、白   # 26.0：Jun 11/30 決定 2-3，宮內廳不明照他本補
            note=(r.get('依據') or '')[:80]
            x,y,w,h=r['框']
            toks.append([pi,x,y,w,h,z,st,fl,r['行'],r['序'],note]); allb[-1][9]=len(toks)-1
    return pages,toks,punct,allb,IMG_

# 24.0 匯入關卡（判匡判字 30.0 收件 2.2）：定本格貼影像邊（離邊 ≤3px）、寬或高 <40px、還記了字（不是〔…〕記號、不是標點版心頁碼）→ 整批不匯入
import json as _j
_PW=_j.load(open('/home/claude/w24/pv8/page_wh.json'))
GATE=[];GATEW=[]
def gate_row(ed,p,r):
    wh=_PW.get(p); z=str(r['字']); t=r['種類']
    if not wh or t in SKIP_T or z.startswith('〔'): return
    if z=='不明':   # 26.0：記「不明」不是猜字，不擋；列進報表給判匡判字
        x,y,w,h=r['框']; W,H=wh
        if (x<=3 or y<=3 or x+w>=W-3 or y+h>=H-3) and (w<40 or h<40): GATEW.append([p,r.get('序'),z,[x,y,w,h]])
        return
    x,y,w,h=r['框']; W,H=wh
    edge = x<=3 or y<=3 or x+w>=W-3 or y+h>=H-3
    if edge and (w<40 or h<40): GATE.append([p,r.get('序'),z,[x,y,w,h]])

# 26.0（判匡判字 33.0 收件 2.3）：所有格都認「排在」：序順（檔案順）走；有「排在」的格插在那一格之後（可串接；同一格後多個照序；排在 0＝本頁最前）。寫法照 ord33.py
REORD={'排在格':0,'檔':0}
def reorder(rows):
    import collections as _c
    if not any(r.get('排在') is not None for r in rows): return rows
    base=[r for r in rows if r.get('排在') is None]; ch=_c.defaultdict(list)
    for r in rows:
        if r.get('排在') is not None: ch[r['排在']].append(r)
    for k in ch: ch[k].sort(key=lambda r:r['序'])
    REORD['排在格']+=sum(len(v) for v in ch.values()); REORD['檔']+=1
    out=[]; seen=set()
    def emit(r):
        if id(r) in seen: return
        seen.add(id(r)); out.append(r)
        if r.get('序') is not None:
            for c in ch.get(r['序'],[]): emit(c)
    for c in ch.get(0,[]): emit(c)
    for r in base: emit(r)
    if len(out)!=len(rows): raise SystemExit('排在指不到：'+str(sorted({k for k in ch} - {r.get('序') for r in rows} - {0})))
    return out
def pairmap(X,Y):
    sm=difflib.SequenceMatcher(None,[t[5] for t in X],[t[5] for t in Y],autojunk=False)
    pair={};ins={}
    for op,i1,i2,j1,j2 in sm.get_opcodes():
        if op=='equal':
            for k in range(i2-i1): pair[i1+k]=j1+k
        elif op=='replace':
            n=min(i2-i1,j2-j1)
            for k in range(n): pair[i1+k]=j1+k
            if j2-j1>n: ins.setdefault(i2,[]).extend(range(j1+n,j2))
        elif op=='insert': ins.setdefault(i1,[]).extend(range(j1,j2))
    return pair,ins
SUMM={}
CN='〇一二三四五六七八九'
def volnum(n): # 239 → 二百三十九
    return CN[n//100]+'百'+(CN[n//10%10]+'十' if n//10%10>1 else '十' if n//10%10==1 else '')+(CN[n%10] if n%10 else '')
VOLSPLIT={}
def tokvols(ed,pages,toks,vols):
    """26.0：每個字的卷。單卷資料夾＝該卷；合卷資料夾照頁表（PV）；一頁跨兩卷 → 從「道法會元卷之…」那一行起算下一卷；頁表查不到 → 跟前一頁"""
    if len(vols)==1: return [vols[0]]*len(toks)
    out=[]; last=vols[0]
    byp={}
    for i,t in enumerate(toks): byp.setdefault(t[0],[]).append(i)
    pv={}
    for pi,p in enumerate(pages):
        x=PV.get(p); vv=[v for v in ((x or {}).get('map') or ([x['full']] if x and x.get('full') else [])) if v in vols]
        if not vv: vv=[last]
        if len(vv)>1:
            vv=sorted(vv); idx=byp.get(pi,[]); s=''.join(toks[i][5] for i in idx); cut=None
            nxt=int(vv[1][1:]); key='道法會元卷之'+volnum(nxt)
            mm=re.search('道法會元[卷巻]之'+volnum(nxt),s); k=mm.start() if mm else -1
            if k<0: raise SystemExit('跨卷頁找不到卷首：'+p+' '+key)
            cut=idx[k]; VOLSPLIT[p]=[vv[0],vv[1],toks[cut][8]]
            for i in idx: pv[i]=vv[0] if i<cut else vv[1]
            last=vv[1]
        else:
            for i in byp.get(pi,[]): pv[i]=vv[0]
            last=vv[0]
    return [pv[i] for i in range(len(toks))]
def loadvols(vols):
    """多卷合起來對齊（卷界附近中華頁跨卷），每個字記卷別"""
    E={}
    dirs=[]
    for v in vols:
        if SRC[v][:2] not in dirs: dirs.append(SRC[v][:2])
    for ed in EDK:
        pages=[];toks=[];punct={};AB=[];IM=[]
        for d,suf in dirs:
            dv=[v for v in vols if SRC[v][:2]==(d,suf)]
            CURV=dv; globals()['CURV']=dv
            pg,tk,pu,ab,im=load(d,suf,ed); off=len(pages); n0=len(toks)
            tv=tokvols(ed,pg,tk,dv)
            for x in im: IM.append([x[0]+n0,x[1]+off]+x[2:])
            for b in ab: b[0]+=off; b[9]=b[9]+n0 if b[9]>=0 else -1; AB.append(b)
            for p in pg:
                if p in pages: raise SystemExit('重複頁 '+p)
            pages+=pg
            for t,v in zip(tk,tv): t[0]+=off; t.append(v); toks.append(t)
            for k,x in pu.items(): punct[k+n0]=x
        E[ed]=(pages,toks,punct,AB,IM)
    return E
GROUPS=CFG['align']
ALL={};TRIM={};REP=[];XCG={};ZSN={}
for grp in GROUPS:
    E=loadvols(grp)
    G=E['gnt'][1]; B=E['byg'][1]; Z=E['zh'][1]
    pb,ib=pairmap(G,B)
    ZI=[i for i,t in enumerate(Z) if 'Z' not in t[7]]; ZS=[i for i,t in enumerate(Z) if 'Z' in t[7]]
    pz0,iz0=pairmap(G,[Z[i] for i in ZI]); pz={g:ZI[z] for g,z in pz0.items()}; iz={g:[ZI[z] for z in L] for g,L in iz0.items()}
    cols=[]
    for gi in range(len(G)+1):
        for b,z in itertools.zip_longest(ib.get(gi,[]),iz.get(gi,[]),fillvalue=-1): cols.append([-1,b,z])
        if gi<len(G): cols.append([gi,pb.get(gi,-1),pz.get(gi,-1)])
    if ZS:   # 中華自排的字：放在中華前一個字那欄之後，自成一欄（宮、白空）
        pos={c[2]:q for q,c in enumerate(cols) if c[2]>=0}; add={}
        for zi in ZS:
            p=zi-1
            while p>=0 and p not in pos: p-=1
            add.setdefault(pos[p] if p>=0 else -1,[]).append(zi)
        nc=[[-1,-1,z] for z in add.get(-1,[])]
        for q,c in enumerate(cols): nc.append(c); nc+=[[-1,-1,z] for z in add.get(q,[])]
        cols=nc; ZSN[' '.join(grp)]=len(ZS)
    for k,ed in enumerate(['gnt','byg','zh']):
        seq=[c[k] for c in cols if c[k]>=0]; assert seq==list(range(len(E[ed][1]))),(grp,ed)
    # 卷界：最前、最後只有中華的欄＝中華頁跨到鄰卷的字（卷231 末、卷235 起或下一組），不屬這幾卷，去掉
    gb=[i for i,c in enumerate(cols) if c[0]>=0 or c[1]>=0]; lo,hi=gb[0],gb[-1]+1
    TRIM[' '.join(grp)]={'前面去掉中華字':lo,'後面去掉中華字':len(cols)-hi,'前面去掉的字':''.join(Z[c[2]][5] for c in cols[:lo])[:60],'後面去掉的字':''.join(Z[c[2]][5] for c in cols[hi:])[:60]}
    cols=cols[lo:hi]
    # 26.0 三之5：宮內廳沒有字、他本有字的欄（補字）分兩種：
    #   dup＝他本這幾個字在宮內廳前後已經有（讀序不一致或多記）→ 不自動補進定本，列報表退判匡判字
    #   tb ＝宮內廳真的沒有 → 定本照他本補，標「他本補」
    xc=['']*len(cols); i=0
    def gnext(k):
        for q in range(k,len(cols)):
            if cols[q][0]>=0: return cols[q][0]
        return len(G)
    while i<len(cols):
        if cols[i][0]>=0: i+=1; continue
        j=i
        while j<len(cols) and cols[j][0]<0: j+=1
        gi=gnext(j); dup=False; why=[]
        for k,(ed,TT) in enumerate([('byg',B),('zh',Z)],1):
            ss=''.join(TT[cols[q][k]][5] for q in range(i,j) if cols[q][k]>=0 and not str(TT[cols[q][k]][5]).startswith('〔'))
            if not ss: continue
            lo2,hi2=max(0,gi-60-len(ss)),min(len(G),gi+60+len(ss)); win=''.join(str(G[q][5]) for q in range(lo2,hi2))
            cov=sum(1 for q in range(len(ss)) if (q+1<len(ss) and ss[q:q+2] in win) or (q>0 and ss[q-1:q+1] in win))   # 總監 10.0 巡查同一法：大半（≥60%）的字以兩字組在鄰近宮內廳出現
            if (len(ss)>=2 and (ss in win or cov>=max(2,len(ss)*.6))) or (len(ss)==1 and any(0<=q<len(G) and G[q][5]==ss for q in (gi-1,gi))):
                dup=True; why.append([EDK[ed],ss])
        zs=all(cols[q][1]<0 and cols[q][2]>=0 and 'Z' in Z[cols[q][2]][7] for q in range(i,j))
        for q in range(i,j): xc[q]='zs' if zs else 'dup' if dup else 'gap'
        if not zs:
            g0=G[gi-1] if gi>0 else G[0]
            REP.append({'卷組':' '.join(grp),'接在宮內廳':E['gnt'][0][g0[0]]+' 行'+str(g0[8])+' 序'+str(g0[9]),'類':'鄰近已有（讀序或多記）' if dup else '宮內廳沒有（缺拍或漏記）','他本':why or [[EDK[ed],''.join(TT[cols[q][k]][5] for q in range(i,j) if cols[q][k]>=0)] for k,(ed,TT) in enumerate([('byg',B),('zh',Z)],1)],'宮內廳前後':''.join(str(G[q][5]) for q in range(max(0,gi-12),min(len(G),gi+12)))})
        i=j
    XCG[' '.join(grp)]=xc
    # 欄的卷別：宮內廳或白雲觀那個字的卷；只有中華的欄跟前一欄
    cv=[];last=grp[0]
    for c in cols:
        v=G[c[0]][11] if c[0]>=0 else B[c[1]][11] if c[1]>=0 else None
        if v is None and c[2]>=0 and Z[c[2]][11]!=last and False: v=Z[c[2]][11]
        last=v or last; cv.append(last)
    for vol in grp: ALL[vol]=(E,cols,cv)
if GATE:
    json.dump(GATE,open(OUT+'/匯入關卡_擋下.json','w'),ensure_ascii=False); raise SystemExit('匯入關卡擋下 %d 格（見 匯入關卡_擋下.json）'%len(GATE))
for vol,(d,suf,label) in SRC.items():
    E0,cols0,cv=ALL[vol]
    keep=[i for i,v in enumerate(cv) if v==vol]
    # 這卷用到的各本字（重編號）
    E={};remap={};BX={};IMG={}
    for k,ed in enumerate(['gnt','byg','zh']):
        used=sorted({cols0[i][k] for i in keep if cols0[i][k]>=0}); m={o:n for n,o in enumerate(used)}; remap[ed]=m
        pg_used=sorted({E0[ed][1][o][0] for o in used}); pm={o:n for n,o in enumerate(pg_used)}
        toks=[]
        for o in used:
            t=list(E0[ed][1][o]); t[0]=pm[t[0]]; toks.append(t[:11])
        punct={m[o]:x for o,x in E0[ed][2].items() if o in m}
        E[ed]=([E0[ed][0][i] for i in pg_used],toks,punct)
        IMG[ed]=[[m[x[0]],pm[x[1]]]+x[2:] for x in E0[ed][4] if x[0] in m and x[1] in pm]
        BX[ed]=[[pm[b[0]]]+b[1:9]+[m.get(b[9],-1) if b[9]>=0 else -1,b[10]] for b in E0[ed][3] if b[0] in pm and not (b[9]>=0 and b[9] not in m)]   # 卷界去掉的字所在的框也不列
    cols=[[remap[ed].get(cols0[i][k],-1) if cols0[i][k]>=0 else -1 for k,ed in enumerate(['gnt','byg','zh'])] for i in keep]
    xc0=XCG[' '.join(next(g for g in GROUPS if vol in g))]; XC={str(n):xc0[i] for n,i in enumerate(keep) if xc0[i] in ('dup','gap','zs')}; TB=[n for n,i in enumerate(keep) if cols0[i][0]>=0 and 'b' in E0['gnt'][1][cols0[i][0]][7]]
    # 檢查：每本每個字都恰好出現一次、順序遞增
    for k,ed in enumerate(['gnt','byg','zh']):
        seq=[c[k] for c in cols if c[k]>=0]; n=len(E[ed][1])
        assert seq==list(range(n)),(vol,ed,len(seq),n)
    # 句：中華標點（。：；？！）後斷句；逗號處若句已長則斷
    zcol={c[2]:i for i,c in enumerate(cols) if c[2]>=0}; P=E['zh'][2]
    ends=set(); 
    brk={}
    for zi,pz_ in P.items():
        if zi in zcol: brk[zcol[zi]]=pz_
    S=[];st=0
    for i in range(len(cols)):
        p=brk.get(i,'')
        if re.search('[。：；？！]',p) or (re.search('[，、]',p) and i-st>=24) or i-st>=60 or i==len(cols)-1:
            S.append([st,i+1]); st=i+1
    diff=sum(1 for c in cols if len({(E[ed][1][c[k]][5] if c[k]>=0 else None) for k,ed in enumerate(['gnt','byg','zh'])})>1)
    data={'vol':vol,'src':label,'eds':['宮內廳','白雲觀','中華'],
      'pages':{EDK[ed]:E[ed][0] for ed in EDK},
      'T':{EDK[ed]:[t[:10] for t in E[ed][1]] for ed in EDK},
      'N':{EDK[ed]:{str(i):t[10] for i,t in enumerate(E[ed][1]) if t[10] and t[10]!='A、B 一致'} for ed in EDK},
      'C':cols,'X':XC,'TB':TB,'S':S,'P':{str(k):v for k,v in brk.items()},'IMG':{EDK[ed]:IMG[ed] for ed in EDK}}
    js='window.PV8D=window.PV8D||{};PV8D['+json.dumps(vol,ensure_ascii=False)+']='+json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n'
    fn=f'{OUT}/pv8_{vol[1:]}.js'; open(fn,'w',encoding='utf-8').write(js)
    TY=['大字','小注','圖像','圖內字','不明','版心','頁碼','標點','校記']
    d9={'vol':vol,'TY':TY,'B':{EDK[ed]:[[b[0],b[1],b[2],b[3],b[4],TY.index(b[5]) if b[5] in TY else 4]+b[6:] for b in BX[ed]] for ed in EDK}}
    js9='window.PV9B=window.PV9B||{};PV9B['+json.dumps(vol,ensure_ascii=False)+']='+json.dumps(d9,ensure_ascii=False,separators=(',',':'))+';\n'
    open(f'{OUT}/pv9_{vol[1:]}.js','w',encoding='utf-8').write(js9)
    SUMM[vol]={'定本':label,'補字_退回':len(XC),'補字_他本補':len(TB),'字':{EDK[e]:len(E[e][1]) for e in EDK},'頁':{EDK[e]:len(E[e][0]) for e in EDK},'對齊欄':len(cols),'有差異欄':diff,'句':len(S),'檔':os.path.basename(fn),'大小':len(js.encode()),'sha256':hashlib.sha256(js.encode()).hexdigest()}
json.dump(REP,open(OUT+'/報表_補字讀序不一致_v01.json','w'),ensure_ascii=False,indent=1)
json.dump({'中華自排字':ZSN,'關卡_不明貼邊（不擋）':GATEW,'跨卷頁':VOLSPLIT,'排在重排':REORD,'摘要':SUMM,'卷界去掉的中華字':TRIM,'28.0_單卷資料夾去掉前一卷格':DROP28,'來源檔校驗碼':log},open(OUT+'/pv8data_紀錄.json','w'),ensure_ascii=False,indent=1)
print(json.dumps(SUMM,ensure_ascii=False,indent=1))
