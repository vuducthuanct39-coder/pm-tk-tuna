/* Nhận dạng chữ ngoại tuyến (Tesseract tiếng Việt) và dựng lại bảng từ ảnh biểu mẫu.
   Dùng trong trình duyệt (window.OCRX) và Node (module.exports) để kiểm thử. */
(function(root){
const BASE=()=>(root.OCRX_BASE||'ocr/');
let wk=null,wkP=null;
async function worker(onp){
  if(onp)worker.onp=onp;
  if(wk)return wk;
  if(wkP)return wkP;
  const T=root.Tesseract;if(!T)throw new Error('Chưa có bộ nhận dạng ngoại tuyến');
  wkP=T.createWorker(['vie','eng'],1,Object.assign(root.OCRX_OPTS||{workerPath:BASE()+'worker.min.js',corePath:BASE()+'core/',langPath:BASE()+'lang',gzip:true,cacheMethod:'none',workerBlobURL:false},{logger:m=>worker.onp&&worker.onp(m)}));
  wk=await wkP;await wk.setParameters({preserve_interword_spaces:'1',tessedit_pageseg_mode:'6'});return wk;
}
/* tiền xử lý: chuyển trắng đen (Otsu, bỏ nền màu), tìm và xóa đường kẻ bảng để chữ rõ hơn */
function prep(img){
  const {width:W,height:H,data:D}=img,N=W*H,g=new Uint8Array(N),hist=new Array(256).fill(0);
  for(let i=0,p=0;i<N;i++,p+=4){const v=Math.round(D[p]*.299+D[p+1]*.587+D[p+2]*.114);g[i]=v;hist[v]++}
  let sum=0;for(let i=0;i<256;i++)sum+=i*hist[i];let sB=0,wB=0,best=0,th=128;
  for(let t=0;t<256;t++){wB+=hist[t];if(!wB)continue;const wF=N-wB;if(!wF)break;sB+=t*hist[t];const mB=sB/wB,mF=(sum-sB)/wF,v=wB*wF*(mB-mF)*(mB-mF);if(v>best){best=v;th=t}}
  th=Math.min(th,170);
  const out=new Uint8ClampedArray(N*4);
  for(let i=0,p=0;i<N;i++,p+=4){const v=g[i]<=th?0:255;out[p]=out[p+1]=out[p+2]=v;out[p+3]=255}
  const bin={width:W,height:H,data:out};
  const L=lines(bin);
  // độ phủ đường kẻ theo từng đoạn: phát hiện ô gộp (đường kẻ bị khuyết)
  const dk=(x,y)=>x>=0&&y>=0&&x<W&&y<H&&out[(y*W+x)*4]===0;
  const near=(x,y,dx,dy)=>{for(let d=-2;d<=2;d++)if(dk(x+d*dx,y+d*dy))return 1;return 0};
  L.hcov=L.hy.map(y=>L.vx.slice(0,-1).map((x,c)=>{const a=Math.round(x)+4,b=Math.round(L.vx[c+1])-4;let n=0,t=0;for(let i=a;i<b;i+=2){t++;n+=near(i,Math.round(y),0,1)}return t?n/t:1}));
  L.vcov=L.vx.map(x=>L.hy.slice(0,-1).map((y,r)=>{const a=Math.round(y)+4,b=Math.round(L.hy[r+1])-4;let n=0,t=0;for(let i=a;i<b;i+=2){t++;n+=near(Math.round(x),i,1,0)}return t?n/t:1}));
  // xóa đường kẻ: chỉ xóa pixel đen nằm trên đường kẻ (độ dày ±3)
  const wipe=(x,y)=>{const p=(y*W+x)*4;out[p]=out[p+1]=out[p+2]=255};
  L.vx.forEach(x=>{for(let y=0;y<H;y++)for(let d=-3;d<=3;d++){const xx=Math.round(x)+d;if(xx>=0&&xx<W){const p=(y*W+xx)*4;if(!out[p]){const l=xx>0?out[p-4]:255,r=xx<W-1?out[p+4]:255;if(Math.abs(d)<=1||l===0||r===0)wipe(xx,y)}}}});
  L.hy.forEach(y=>{for(let x=0;x<W;x++)for(let d=-3;d<=3;d++){const yy=Math.round(y)+d;if(yy>=0&&yy<H){const p=(yy*W+x)*4;if(!out[p]&&Math.abs(d)<=1)wipe(x,yy)}}});
  return {img:bin,L};
}
/* tìm đường kẻ dọc/ngang của bảng */
function lines(img){
  const {width:W,height:H,data:D}=img,dark=new Uint8Array(W*H);
  for(let i=0,p=0;i<W*H;i++,p+=4)dark[i]=(D[p]*.3+D[p+1]*.59+D[p+2]*.11)<140?1:0;
  const vx=[],hy=[];
  const minV=Math.max(40,H*.06),minH=Math.max(60,W*.12);
  const best=(n,len,at)=>{let run=0,gap=0,b=0;for(let i=0;i<len;i++){if(at(n,i)){run+=gap+1;gap=0;if(run>b)b=run}else if(run&&gap<3)gap++;else{run=0;gap=0}}return b};
  for(let x=0;x<W;x++)if(best(x,H,(x,y)=>dark[y*W+x])>=minV)vx.push(x);
  for(let y=0;y<H;y++)if(best(y,W,(y,x)=>dark[y*W+x])>=minH)hy.push(y);
  const merge=a=>{const o=[];a.forEach(v=>{if(o.length&&v-o[o.length-1].e<=4)o[o.length-1].e=v;else o.push({s:v,e:v})});return o.map(g=>(g.s+g.e)/2)};
  return {vx:merge(vx),hy:merge(hy)};
}
function wordsOf(data){
  const out=[];
  (data.blocks||[]).forEach(b=>(b.paragraphs||[]).forEach(p=>(p.lines||[]).forEach(l=>(l.words||[]).forEach(w=>{const t=(w.text||'').trim();if(t)out.push({t,x0:w.bbox.x0,y0:w.bbox.y0,x1:w.bbox.x1,y1:w.bbox.y1,c:w.confidence})}))));
  return out;
}
/* dựng bảng theo lưới kẻ */
function gridTable(words,L){
  const xs=L.vx,ys=L.hy;
  if(xs.length<3||ys.length<3)return null;
  const R=ys.length-1,C=xs.length-1,cell=Array.from({length:R},()=>Array.from({length:C},()=>[]));
  let used=0;
  words.forEach(w=>{const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;
    const c=xs.findIndex((x,i)=>i<C&&cx>=x&&cx<xs[i+1]),r=ys.findIndex((y,i)=>i<R&&cy>=y&&cy<ys[i+1]);
    if(r>=0&&c>=0){cell[r][c].push(w);used++}});
  if(used<words.length*.4)return null;
  const T=cell.map(row=>row.map(ws=>{const ls=[];ws.slice().sort((a,b)=>a.y0-b.y0).forEach(w=>{const cy=(w.y0+w.y1)/2,h=w.y1-w.y0;const l=ls.find(l=>Math.abs(l.cy-cy)<h*.6);l?l.w.push(w):ls.push({cy,w:[w]})});ls.sort((a,b)=>a.cy-b.cy);return ls.map(l=>l.w.sort((a,b)=>a.x0-b.x0).map(w=>w.t).join(' ')).join(' ')}));
  const G=cell.map((row,ri)=>row.map((ws,ci)=>({x:xs[ci],y:ys[ri],w:xs[ci+1]-xs[ci],h:ys[ri+1]-ys[ri]})));
  // ô gộp theo chiều dọc: đường kẻ ngang bị khuyết -> nối chữ vào ô phía trên
  if(L.hcov)for(let c=0;c<C;c++){let top=0;for(let r=1;r<R;r++){if((L.hcov[r]||[])[c]<.5){if(T[r][c]){T[top][c]=(T[top][c]+' '+T[r][c]).trim();T[r][c]=''}G[top][c].h+=G[r][c].h}else top=r}}
  // ô gộp theo chiều ngang: đường kẻ dọc bị khuyết -> nối chữ vào ô bên trái
  if(L.vcov)for(let r=0;r<R;r++){let left=0;for(let c=1;c<C;c++){if((L.vcov[c]||[])[r]<.5){if(T[r][c]){T[r][left]=(T[r][left]+' '+T[r][c]).trim();T[r][c]=''}}else left=c}}
  const rows=[];rows.geo=[];
  T.forEach((txt,ri)=>{if(txt.some(s=>s)){rows.push(txt);rows.geo.push(G[ri])}});
  return rows;
}
/* dựng bảng theo khoảng trắng khi không có đường kẻ */
function gapTable(words){
  const ws=words.slice().sort((a,b)=>a.y0-b.y0);
  const grp=[];
  ws.forEach(w=>{const h=w.y1-w.y0,cy=(w.y0+w.y1)/2;const g=grp.find(g=>Math.abs(g.cy-cy)<h*.55);if(g){g.w.push(w);g.cy=(g.cy*(g.w.length-1)+cy)/g.w.length}else grp.push({cy,w:[w]})});
  grp.sort((a,b)=>a.cy-b.cy);
  return grp.map(g=>{g.w.sort((a,b)=>a.x0-b.x0);const h=g.w.reduce((a,w)=>a+(w.y1-w.y0),0)/g.w.length;const cells=[];let end=-1e9;
    g.w.forEach(w=>{if(!cells.length||w.x0-end>h*1.1)cells.push(w.t);else cells[cells.length-1]+=' '+w.t;end=w.x1});return cells});
}
/* sửa lỗi nhận dạng hay gặp trong ô số */
function fixNum(s){
  const t=String(s).trim();
  if(!/\d/.test(t)||/[a-zà-ỹ]{3,}/i.test(t))return t;
  let u=t.replace(/[Oo](?=[\d.,])|(?<=[\d.,])[Oo]/g,'0').replace(/(?<=\d)[lI|](?=\d)/g,'1').replace(/\s+(?=[\d.,]*\d{3}\b)/g,'').replace(/^[^\d\-(]+(?=\d)/,'');
  return u;
}
async function recognize(src,onp){
  const w=await worker(onp);
  const r=await w.recognize(src,{},{blocks:true,text:true});
  const words=wordsOf(r.data);
  return {text:r.data.text,words,conf:r.data.confidence};
}
function tableFrom(words,img,L0){
  let rows=null,mode='gap';
  if(img||L0){try{const L=L0||lines(img);rows=gridTable(words,L);if(rows)mode='grid'}catch(e){}}
  if(!rows)rows=gapTable(words);
  const C=Math.max(0,...rows.map(r=>r.length));
  const geo=rows.geo;rows=rows.map(r=>{const x=r.map(c=>fixNum(String(c).replace(/(?<=\d)[.,:;]+$/,'').replace(/^[\s\[\]|()!{}~—_-]+|[\s\[\]|()!{}~—_]+$/g,'')));while(x.length<C)x.push('');return x});
  return {rows,mode,geo};
}
/* đọc lại từng ô có số bằng chế độ một dòng, chỉ nhận chữ số: chính xác hơn với ô số nhỏ, số dài */
const okNum=t=>/^-?\(?\d{1,3}([.,]\d{3})*([.,]\d{1,3})?\)?%?$/.test(String(t).trim());
const isNumCell=t=>/\d/.test(t)&&!/[A-Za-zÀ-ỹ]{2,}/.test(t)&&t.length<=24;
async function refine(tb,crop,onp){
  if(!tb.geo)return tb;
  const w=await worker();
  await w.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.,%-()'});
  const jobs=[];tb.rows.forEach((r,i)=>r.forEach((c,j)=>{if(isNumCell(c)&&tb.geo[i]&&tb.geo[i][j])jobs.push([i,j])}));
  let n=0;
  try{for(const [i,j] of jobs){const g=tb.geo[i][j];if(g.w<6||g.h<6)continue;
    const im=await crop(g.x+1,g.y+1,g.w-2,g.h-2,12);const r=await w.recognize(im);const t=(r.data.text||'').replace(/\s+/g,'').trim(),o=tb.rows[i][j];
    if(t&&/\d/.test(t)&&(okNum(t)||!okNum(o))&&r.data.confidence>=30)tb.rows[i][j]=t;
    if(onp)onp({status:'refine',progress:++n/jobs.length});}}
  finally{await w.setParameters({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''})}
  return tb;
}
/* chuỗi số kiểu Việt/Anh -> số */
function toNumber(t){
  let s=String(t??'').trim().replace(/\s/g,'');if(!s)return null;
  const neg=/^\(.*\)$/.test(s)||/^-/.test(s);s=s.replace(/^[-(]+|\)+$/g,'').replace(/%$/,'');
  if(/^\d{1,3}([.,]\d{3})+$/.test(s))s=s.replace(/[.,]/g,'');
  else if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'').replace(',','.');
  else if(/^\d{1,3}(,\d{3})+\.\d+$/.test(s))s=s.replace(/,/g,'');
  else if(/^\d+,\d+$/.test(s))s=s.replace(',','.');
  if(!/^\d+(\.\d+)?$/.test(s))return null;
  const v=parseFloat(s);return neg?-v:v;
}
/* Trình duyệt: nhận dạng một ảnh (Blob/File) thành văn bản + bảng */
async function readImage(blob,onp){
  const bm=await createImageBitmap(blob);
  const k=Math.max(1,Math.min(2.2,2400/Math.max(bm.width,bm.height)));
  const c=document.createElement('canvas');c.width=Math.round(bm.width*k);c.height=Math.round(bm.height*k);
  const x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);
  const P=prep(x.getImageData(0,0,c.width,c.height));
  x.putImageData(new ImageData(P.img.data,c.width,c.height),0,0);
  onp&&onp({status:'recognizing text',progress:0});
  const r=await recognize(c,onp);
  const tb=tableFrom(r.words,null,P.L);
  if(tb.mode==='grid')await refine(tb,(X,Y,W,H,pad)=>{const o=document.createElement('canvas');o.width=Math.max(1,Math.round(W+2*pad));o.height=Math.max(1,Math.round(H+2*pad));const g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.drawImage(c,X,Y,W,H,pad,pad,W,H);return o},onp);
  return {text:r.text,rows:tb.rows,mode:tb.mode,conf:r.conf};
}
async function terminate(){if(wk){await wk.terminate();wk=null;wkP=null}}
const api={readImage,toNumber,okNum,refine,prep,recognize,tableFrom,lines,gridTable,gapTable,fixNum,terminate,ready:()=>!!root.Tesseract};
if(typeof module!=='undefined')module.exports=api;else root.OCRX=api;
})(typeof window!=='undefined'?window:globalThis);
