import sys,json,time; sys.path.insert(0,'/home/claude/w17/ws15/test'); import h
site,port=sys.argv[1],int(sys.argv[2]); J=json.load(open('/home/claude/w27/m19_ids.json'))
srv=h.serve(site,port)
with h.sync_playwright() as p:
    b=h.browser(p); ctx=b.new_context(); ctx.add_init_script(h.FAKE); pg=ctx.new_page(); pg.goto(f"http://localhost:{port}/index.html"); h.wait_ready(pg); time.sleep(1)
    R=pg.evaluate("""(A)=>{const T=new Set(TL().map(t=>t.id)),C=new Set(),Z=new Set(collAll().map(c=>c.id));TL().forEach(t=>t.cards.forEach(c=>C.add(c.id)));
      const miss=A.filter(([i,k])=>k==='校框'?!(T.has(i)||C.has(i)):!Z.has(i));
      return {T:T.size,C:C.size,Z:Z.size,miss:miss.length,ex:miss.slice(0,8),inT:A.filter(([i,k])=>k==='校框'&&T.has(i)).length,inC:A.filter(([i,k])=>k==='校框'&&C.has(i)).length,ex2:TL().slice(0,2).map(t=>[t.id,t.cards.map(c=>c.id)])}}""",J['all'])
    print(json.dumps(R,ensure_ascii=False)); b.close()
