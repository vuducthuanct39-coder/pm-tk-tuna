/* Vẽ biểu đồ ra ảnh để chèn vào Excel, Word (nền trắng, in được) */
(function(root){
const C={a:'#0b4d2a',b:'#f2b705',ok:'#12924a',mid:'#f2b705',low:'#d32f2f',ink:'#0c1a12',mute:'#4f5f55',line:'#dfe7e1'};
const f0=v=>Math.round(v||0).toLocaleString('vi-VN'),f1=v=>(Math.round((v||0)*10)/10).toLocaleString('vi-VN');
const FN='"Segoe UI",Arial,"Liberation Sans",sans-serif';
function cv(w,h){const s=2,c=document.createElement('canvas');c.width=w*s;c.height=h*s;const g=c.getContext('2d');g.scale(s,s);g.fillStyle='#fff';g.fillRect(0,0,w,h);g.textBaseline='middle';return [c,g]}
const T=(g,t,x,y,o={})=>{g.font=`${o.b?'700 ':''}${o.s||13}px ${FN}`;g.fillStyle=o.c||C.ink;g.textAlign=o.al||'left';if(o.max){let q=t;while(q.length>3&&g.measureText(q).width>o.max)q=q.slice(0,-1);if(q!==t)t=q.trim()+'…'}g.fillText(t,x,y)};
const bar=(g,x,y,w,h,c)=>{g.fillStyle=c;const r=Math.min(3,w/2);g.beginPath();g.moveTo(x,y);g.lineTo(x+w-r,y);g.quadraticCurveTo(x+w,y,x+w,y+r);g.lineTo(x+w,y+h-r);g.quadraticCurveTo(x+w,y+h,x+w-r,y+h);g.lineTo(x,y+h);g.fill()};
const out=(c,w,h)=>({png:c.toDataURL('image/png').split(',')[1],w,h});
function pair(rows,la,lb,title,w=760){
  const rh=34,top=66,h=top+rows.length*rh+12,[c,g]=cv(w,h),x0=190,x1=w-150,mx=Math.max(1,...rows.flatMap(r=>[r.a||0,r.b||0]));
  T(g,title,12,20,{b:1,s:16});bar(g,12,40,12,12,C.a);T(g,la,30,46,{c:C.mute});g.font=`13px ${FN}`;const q=30+g.measureText(la).width+18;bar(g,q,40,12,12,C.b);T(g,lb+' (tỷ đồng)',q+18,46,{c:C.mute});
  rows.forEach((r,i)=>{const y=top+i*rh;g.strokeStyle=C.line;g.beginPath();g.moveTo(12,y-3);g.lineTo(w-12,y-3);g.stroke();T(g,r.name,12,y+13,{max:x0-24});
    bar(g,x0,y+2,Math.max(1,(r.a||0)/mx*(x1-x0)),11,C.a);bar(g,x0,y+15,Math.max(1,(r.b||0)/mx*(x1-x0)),11,C.b);T(g,f0((r.a||0)/1000),w-78,y+13,{b:1,al:'right'});T(g,f0((r.b||0)/1000),w-14,y+13,{b:1,al:'right'})});
  T(g,la,w-78,54,{s:11,c:C.mute,al:'right',max:70});T(g,lb,w-14,54,{s:11,c:C.mute,al:'right',max:60});
  return out(c,w,h);
}
function pct(rows,title,w=760){
  rows=rows.filter(r=>r.p!=null);const rh=26,top=66,h=top+rows.length*rh+12,[c,g]=cv(w,h),x0=190,x1=w-80,mx=Math.max(120,Math.min(200,...[Math.max(...rows.map(r=>r.p),120)])),X=v=>x0+Math.min(v,mx)/mx*(x1-x0);
  T(g,title,12,20,{b:1,s:16});let q=12;[[C.ok,'Đạt, vượt kế hoạch'],[C.mid,'Đạt 80–100%'],[C.low,'Dưới 80%']].forEach(([k,t])=>{bar(g,q,40,12,12,k);T(g,t,q+18,46,{c:C.mute});g.font=`13px ${FN}`;q+=g.measureText(t).width+36});T(g,'Vạch đen: mốc 100%',q,46,{c:C.mute});
  rows.forEach((r,i)=>{const y=top+i*rh;T(g,r.name,12,y+10,{max:x0-24});g.fillStyle='#f1f6f2';g.fillRect(x0,y+3,x1-x0,14);bar(g,x0,y+3,Math.max(1,X(Math.max(0,r.p))-x0),14,r.p>=100?C.ok:r.p>=80?C.mid:C.low);T(g,f1(r.p)+'%',w-14,y+10,{b:1,al:'right'})});
  g.fillStyle=C.ink;g.fillRect(X(100)-1,top-2,2,rows.length*rh);
  return out(c,w,h);
}
/* biểu đồ thanh cho biểu bất kỳ: một hoặc hai chỉ tiêu */
function bars(sp,w=760){
  const two=!!sp.lb,rows=sp.rows.slice(0,24),rh=two?34:26,top=two?66:48,h=top+rows.length*rh+12,[c,g]=cv(w,h),x0=230,vw=two?170:100,x1=w-vw,mx=Math.max(1e-9,...rows.flatMap(r=>[r.a||0,r.b||0])),fm=v=>v==null?'–':v.toLocaleString('vi-VN',{maximumFractionDigits:Math.abs(v)<100?1:0});
  T(g,sp.title,12,20,{b:1,s:16,max:w-24});
  if(two){bar(g,12,40,12,12,C.a);T(g,sp.la,30,46,{c:C.mute});g.font=`13px ${FN}`;const q=30+g.measureText(sp.la).width+18;bar(g,q,40,12,12,C.b);T(g,sp.lb,q+18,46,{c:C.mute});const sh=t=>t.replace(/^Tháng /,'T');T(g,sh(sp.la),w-96,54,{s:11,c:C.mute,al:'right',max:72});T(g,sh(sp.lb),w-14,54,{s:11,c:C.mute,al:'right',max:72})}
  rows.forEach((r,i)=>{const y=top+i*rh;g.strokeStyle=C.line;g.beginPath();g.moveTo(12,y-3);g.lineTo(w-12,y-3);g.stroke();T(g,r.name,12,y+(two?13:10),{max:x0-24});
    if(r.a>0)bar(g,x0,y+2,Math.max(1,r.a/mx*(x1-x0)),two?11:15,two?C.a:C.ok);if(two&&r.b>0)bar(g,x0,y+15,Math.max(1,r.b/mx*(x1-x0)),11,C.b);
    if(two){T(g,fm(r.a),w-96,y+13,{b:1,al:'right'});T(g,fm(r.b),w-14,y+13,{b:1,al:'right'})}else T(g,fm(r.a),w-14,y+10,{b:1,al:'right'})});
  return out(c,w,h);
}
root.BD={pair,pct,bars};
})(typeof window!=='undefined'?window:globalThis);
