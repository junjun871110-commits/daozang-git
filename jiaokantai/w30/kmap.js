const fs=require("fs"); global.window=global;
const site=process.argv[2]; const files=fs.readdirSync(site).filter(f=>/^pv8_2\d\d\.js$/.test(f)); files.forEach(f=>eval(fs.readFileSync(site+"/"+f,"utf8")));
const pages={}; for (const f of fs.readdirSync(site).filter(f=>/^batch\d+\.js$/.test(f))) { const s=fs.readFileSync(site+"/"+f,"utf8"); let i=0; while((i=s.indexOf("{\"id\": \"",i))>=0||false){ break; } }
// collect page objects using regex on both spacing styles
for (const f of fs.readdirSync(site).filter(f=>/^batch\d+\.js$/.test(f))) { const s=fs.readFileSync(site+"/"+f,"utf8"); const re=/\{"id": ?"((?:gnt|byg|zh)-[0-9-]+)", ?"ed"/g; let m; while((m=re.exec(s))){ let d=0,k=m.index; for(;k<s.length;k++){const c=s[k]; if(c=="\""){k++; while(s[k]!="\""){ if(s[k]=="\\")k++; k++;} continue;} if(c=="{")d++; if(c=="}"){d--; if(d==0)break;}} try{const p=JSON.parse(s.slice(m.index,k+1)); if(p.boxes) pages[p.id]=p;}catch(e){} } }
const M={}; let n=0, miss=0;
for (const v of Object.keys(PV8D)) { const D=PV8D[v]; for (const e of D.eds) { (D.pages[e]||[]).forEach((pid,pi)=>{ const pg=pages[pid]; if(!pg) return; const bySeq={}; pg.boxes.forEach(b=>bySeq[b[7]]=b);
  D.T[e].filter(r=>r[0]===pi).forEach(r=>{ const b=bySeq[r[9]]; if(!b){miss++;return;} const key=r[6]+"|"+r[7]; M[key]=M[key]||{}; M[key][b[4]]=(M[key][b[4]]||0)+1; n++; });
  (D.IMG[e]||[]).filter(r=>r[1]===pi).forEach(r=>{ const b=bySeq[r[7]]; if(!b){miss++;return;} const key="IMG"; M[key]=M[key]||{}; M[key][b[4]]=(M[key][b[4]]||0)+1; n++; }); }); } }
console.log(Object.keys(pages).length, n, miss, JSON.stringify(M));
