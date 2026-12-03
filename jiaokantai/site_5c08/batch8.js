/* v02 11/20 16:20：同字只差鬆緊（包含比≥0.8）不論種類都配成一對、種類同才算對；兩邊的框都先切到接縫上。寫到 save/x-diff2。原： 2026-11-20 13:35：分析 Jun 的修改（只讀）：20 頁 Jun 的框 vs Claude 分工，逐框列出不同處＋待決定的答案，寫到 save/x-diff */
(function(){
var PAGES=["byg-8901","byg-8936","hfl-040","hfl-084","gnt-3635-0003","gnt-3639-0010","sj-450","sj-470","zh-320","zh-326","byg-8820","byg-8976","hfl-050","hfl-b070","gnt-3638-0006","gnt-3641-0004","sj-466","sj-486","zh-335","zh-345","byg-8861","byg-8895","hfl-034","hfl-b046","gnt-3638-0018","gnt-3641-0014","sj-475","sj-483","zh-328","zh-342"];
var KN=["大字","小注","圖像","不明","版心","標點","圖內字","頁碼","校記"];
function iou(a,b){var x0=Math.max(a[0],b[0]),y0=Math.max(a[1],b[1]),x1=Math.min(a[0]+a[2],b[0]+b[2]),y1=Math.min(a[1]+a[3],b[1]+b[3]);var i=Math.max(0,x1-x0)*Math.max(0,y1-y0);var u=a[2]*a[3]+b[2]*b[3]-i;return u>0?i/u:0;}
function cont(a,b){var x0=Math.max(a[0],b[0]),y0=Math.max(a[1],b[1]),x1=Math.min(a[0]+a[2],b[0]+b[2]),y1=Math.min(a[1]+a[3],b[1]+b[3]);var i=Math.max(0,x1-x0)*Math.max(0,y1-y0);return i/Math.max(1,Math.min(a[2]*a[3],b[2]*b[3]));}
function diff(C,J){var pr=[];for(var r=0;r<C.length;r++)for(var j=0;j<J.length;j++){var v=iou(C[r],J[j]);if(v<.5&&cont(C[r],J[j])>=.8)v=.5;if(v>=.5)pr.push([v,r,j]);}
 pr.sort(function(a,b){return b[0]-a[0];});var ur={},uj={},out=[];pr.forEach(function(t){if(ur[t[1]]||uj[t[2]])return;ur[t[1]]=1;uj[t[2]]=1;if(C[t[1]][4]!==J[t[2]][4])out.push(["種類",J[t[2]].slice(0,4),KN[C[t[1]][4]],KN[J[t[2]][4]]]);});
 C.forEach(function(b,i){if(!ur[i])out.push(["Claude多",b.slice(0,4),KN[b[4]],""]);});J.forEach(function(b,i){if(!uj[i])out.push(["Jun多",b.slice(0,4),"",KN[b[4]]]);});return out;}
async function run(){
 var tries=0;while((typeof eff!=="function"||typeof PG==="undefined"||!(window.claude&&window.claude.use))&&tries<60){await new Promise(function(r){setTimeout(r,500)});tries++;}
 await new Promise(function(r){setTimeout(r,11000)});
 var out={at:Date.now(),pages:{},jdg:{}};
 PAGES.forEach(function(id){var p=PG[id];if(!p)return;var CL=function(B){var L=nbCut(p,"L"),R=nbCut(p,"R");return B.map(function(b){var x0=Math.max(b[0],L),x1=Math.min(b[0]+b[2],R);return [x0,b[1],x1-x0,b[3],b[4]];}).filter(function(b){return b[2]>=4&&b[3]>0;});};var J=CL(eff(p).boxes).filter(function(b){return b[2]>0&&b[3]>0;});
  var F=((window.V16||{}).pages||{})[id];F=CL(F?F.b:[]);out.pages[id]=diff(F,J);});
 try{var jd=(typeof D==="function"&&D().jdg)||{};Object.keys(jd).forEach(function(k){if(/#q|#r/.test(k))out.jdg[k]=jd[k];});}catch(e){}
 var d=await window.claude.use("db");await d.doc("save/x-diff2").set(out);
}
run().catch(function(e){try{console.log("[x-diff] 失敗",String(e));}catch(_){}});
})();
