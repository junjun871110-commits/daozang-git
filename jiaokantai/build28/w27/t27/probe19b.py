import sys,json,time; sys.path.insert(0,'/home/claude/w17/ws15/test'); import h
srv=h.serve('/home/claude/w27/s_f',8894); J=json.load(open('/home/claude/w27/m19_ids.json'))
with h.sync_playwright() as p:
    b=h.browser(p); ctx=b.new_context(); ctx.add_init_script(h.FAKE); pg=ctx.new_page(); pg.goto("http://localhost:8894/index.html"); h.wait_ready(pg); time.sleep(1)
    print(pg.evaluate("""(A)=>{const cards=new Map();TL().forEach(t=>t.cards.forEach(c=>cards.set(c.id,[c,t])));const ids=A.filter(([i,k])=>k==='校框'&&__M19.CJ.has(i)).map(x=>x[0]);
     const r={n:ids.length,dec:0,jdg:0,samp:[]};ids.forEach(i=>{const x=cards.get(i);if(!x)return;if(decided(i))r.dec++;if((D().jdg||{})[i])r.jdg++;});
     const i0=ids[0],x=cards.get(i0);r.samp=[i0,JSON.stringify((D().jdg||{})[i0]).slice(0,300),JSON.stringify(decided(i0)).slice(0,200),Object.keys(x[0]).join(','),x[1].id,x[1].cards.length];return r;}""",J['all']))
    b.close()
