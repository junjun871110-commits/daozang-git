/* v02 11/20 16:20：同字只差鬆緊（包含比≥0.8）不論種類都配成一對、種類同才算對；兩邊的框都先切到接縫上。寫到 save/x-score2。原： 正確率計算（2026-11-20）：開頁後等雲端同步，拿你現在的框（eff）跟 Claude 分工（V16）、程式（V15）比，結果寫到 save/x-score，只讀不改你的框 */
(function(){
var PAGES6=["byg-8901","byg-8936","hfl-040","hfl-084","gnt-3635-0003","gnt-3639-0010","sj-450","sj-470","zh-320","zh-326","byg-8820","byg-8976","hfl-050","hfl-b070","gnt-3638-0006","gnt-3641-0004","sj-466","sj-486","zh-335","zh-345","byg-8861","byg-8895","hfl-034","hfl-b046","gnt-3638-0018","gnt-3641-0014","sj-475","sj-483","zh-328","zh-342"];
function iou(a,b){var x0=Math.max(a[0],b[0]),y0=Math.max(a[1],b[1]),x1=Math.min(a[0]+a[2],b[0]+b[2]),y1=Math.min(a[1]+a[3],b[1]+b[3]);var i=Math.max(0,x1-x0)*Math.max(0,y1-y0);var u=a[2]*a[3]+b[2]*b[3]-i;return u>0?i/u:0;}
function cont(a,b){var x0=Math.max(a[0],b[0]),y0=Math.max(a[1],b[1]),x1=Math.min(a[0]+a[2],b[0]+b[2]),y1=Math.min(a[1]+a[3],b[1]+b[3]);var i=Math.max(0,x1-x0)*Math.max(0,y1-y0);return i/Math.max(1,Math.min(a[2]*a[3],b[2]*b[3]));}
function sc(R,J){var pr=[];for(var r=0;r<R.length;r++)for(var j=0;j<J.length;j++){var v=iou(R[r],J[j]);if(v<.5&&cont(R[r],J[j])>=.8)v=.5;if(v>=.5)pr.push([v,r,j]);}
 pr.sort(function(a,b){return b[0]-a[0];});var ur={},uj={},m=0,ok=0;pr.forEach(function(t){if(ur[t[1]]||uj[t[2]])return;ur[t[1]]=1;uj[t[2]]=1;m++;if(R[t[1]][4]===J[t[2]][4])ok++;});return [ok,J.length+R.length-m,J.length];}
async function run(){
 var tries=0;while((typeof eff!=="function"||typeof PG==="undefined"||!(window.claude&&window.claude.use))&&tries<60){await new Promise(function(r){setTimeout(r,500)});tries++;}
 await new Promise(function(r){setTimeout(r,9000)});
 var out={at:Date.now(),pages:{}};
 PAGES6.forEach(function(id){var p=PG[id];if(!p)return;var CL=function(B){var L=nbCut(p,"L"),R=nbCut(p,"R");return B.map(function(b){var x0=Math.max(b[0],L),x1=Math.min(b[0]+b[2],R);return [x0,b[1],x1-x0,b[3],b[4]];}).filter(function(b){return b[2]>=4&&b[3]>0;});};var J=CL(eff(p).boxes).filter(function(b){return b[2]>0&&b[3]>0;});
  var F=((window.V16||{}).pages||{})[id],P=((window.V15||{}).pages||{})[id];F=CL(F?F.b:[]);P=CL(P?P.b:[]);
  var done=!!(((typeof D==="function"&&D().done)||{})[id]);
  out.pages[id]={claude:sc(F,J),prog:sc(P,J),n:J.length,done:done};});
 var d=await window.claude.use("db");await d.doc("save/x-score2").set(out);
 try{console.log("[x-score] 已寫入",JSON.stringify(out).length);}catch(e){}
}
run().catch(function(e){try{console.log("[x-score] 失敗",String(e));}catch(_){}});
})();
