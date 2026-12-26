/* Nhận dạng chữ ngoại tuyến (Tesseract tiếng Việt) và dựng lại bảng từ ảnh biểu mẫu.
   Dùng trong trình duyệt (window.OCRX) và Node (module.exports) để kiểm thử. */
(function(root){
const BASE=()=>(root.OCRX_BASE||'ocr/');
let pool=null;
const mob=()=>/Android|iPhone|iPad/i.test((root.navigator&&navigator.userAgent)||'');
const poolSize=()=>Math.max(1,Math.min(mob()?2:4,((root.navigator&&navigator.hardwareConcurrency)||2)-1));
async function workers(){
  if(pool)return pool;
  const T=root.Tesseract;if(!T)throw new Error('Chưa có bộ nhận dạng ngoại tuyến');
  const mk=async()=>{const w=await T.createWorker(['vie','eng'],1,Object.assign({},root.OCRX_OPTS||{workerPath:BASE()+'worker.min.js',corePath:BASE()+'core/',langPath:BASE()+'lang',gzip:true,cacheMethod:'none',workerBlobURL:false}));
    await w.setParameters({preserve_interword_spaces:'1',tessedit_pageseg_mode:'6'});return w};
  pool=Promise.all(Array.from({length:poolSize()},mk));
  try{return await pool}catch(e){pool=null;throw e}
}
/* chia việc cho các bộ nhận dạng */
async function each(jobs,fn,onStep){
  const ws=await workers();let i=0,n=0;
  await Promise.all(ws.map(async w=>{while(i<jobs.length){const j=jobs[i++];await fn(w,j);n++;onStep&&onStep(n/jobs.length)}}));
}
async function setAll(o){for(const w of await workers())await w.setParameters(o)}

/* cân sáng: bỏ bóng đổ, nền màu, giấy ngả vàng */
function flatten(img){
  const {width:W,height:H,data:D}=img,N=W*H,g=new Uint8ClampedArray(N);
  for(let i=0,p=0;i<N;i++,p+=4)g[i]=D[p]*.299+D[p+1]*.587+D[p+2]*.114;
  const S=Math.max(16,Math.round(Math.max(W,H)/70)),cw=Math.ceil(W/S)+1,ch=Math.ceil(H/S)+1,bg=new Float32Array(cw*ch);
  for(let cy=0;cy<ch;cy++)for(let cx=0;cx<cw;cx++){
    const h=new Uint16Array(32);let n=0;const x0=Math.max(0,cx*S-S),x1=Math.min(W,cx*S+S),y0=Math.max(0,cy*S-S),y1=Math.min(H,cy*S+S);
    for(let y=y0;y<y1;y+=3)for(let x=x0;x<x1;x+=3){h[g[y*W+x]>>3]++;n++}
    let k=31,a=0;while(k>0&&(a+=h[k])<n*.25)k--;bg[cy*cw+cx]=Math.max(40,k*8+4);
  }
  for(let y=0;y<H;y++){const fy=y/S,iy=Math.floor(fy),ty=fy-iy,a=iy*cw,b=Math.min(ch-1,iy+1)*cw;
    for(let x=0;x<W;x++){const fx=x/S,ix=Math.floor(fx),tx=fx-ix,jx=Math.min(cw-1,ix+1);
      const v=(bg[a+ix]*(1-tx)+bg[a+jx]*tx)*(1-ty)+(bg[b+ix]*(1-tx)+bg[b+jx]*tx)*ty;g[y*W+x]=Math.min(255,g[y*W+x]*245/v)}}
  return {W,H,g};
}
/* nắn thẳng ảnh nghiêng, ảnh chụp lệch góc: đo độ nghiêng đường kẻ ở 4 phía rồi kéo về hình chữ nhật */
function straighten(G){
  const {W,H,g}=G,k=Math.max(1,Math.ceil(Math.max(W,H)/1300)),w=Math.floor(W/k),h=Math.floor(H/k),pts=[];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){let m=255;for(let b=0;b<k;b++)for(let a=0;a<k;a++){const v=g[(y*k+b)*W+x*k+a];if(v<m)m=v}if(m<150)pts.push([x,y])}
  if(pts.length<400)return G;
  const tilt=(P,ax)=>{ // ax=0: đường ngang; ax=1: đường dọc
    if(P.length<200)return null;const L=ax?w:h,off=Math.ceil((ax?h:w)*.13)+2,bins=new Float64Array(L+2*off);
    const sc=t=>{bins.fill(0);for(const p of P)bins[Math.round((ax?p[0]-p[1]*t:p[1]-p[0]*t))+off]++;let s=0;for(const b of bins)s+=b*b;return s};
    let bt=0,bs=sc(0)*1.0001;for(let a=-12;a<=12;a++){const t=a*.01,s=sc(t);if(s>bs){bs=s;bt=t}}
    for(const st of [.0025,.0006]){const c=bt;for(let a=-4;a<=4;a++){const t=c+a*st,s=sc(t);if(s>bs){bs=s;bt=t}}}
    return bt};
  const t1=tilt(pts.filter(p=>p[1]<h/3),0),t2=tilt(pts.filter(p=>p[1]>h*2/3),0),t0=tilt(pts,0);
  const v1=tilt(pts.filter(p=>p[0]<w/3),1),v2=tilt(pts.filter(p=>p[0]>w*2/3),1),v0=tilt(pts,1);
  const ext=(a,b,c)=>{a=a==null?c:a;b=b==null?c:b;const d=(b-a)/4;return [a-d,b+d]};
  const [T,B]=ext(t1,t2,t0||0),[Lf,Rt]=ext(v1,v2,v0||0);
  const mx=Math.max(...[T,B,Lf,Rt].map(Math.abs));if(mx<.0009)return G;
  // giao điểm 4 cạnh
  const X=(ty,y0,tx,x0)=>{const x=(x0+tx*(y0-ty*W/2-H/2))/(1-tx*ty);return [x,y0+ty*(x-W/2)]};
  const q=[X(T,0,Lf,0),X(T,0,Rt,W),X(B,H,Rt,W),X(B,H,Lf,0)];
  const [[ax,ay],[bx,by],[cx,cy],[dx,dy]]=q;
  const d1=bx-cx,d2=dx-cx,sx=ax-bx+cx-dx,e1=by-cy,e2=dy-cy,sy=ay-by+cy-dy,det=d1*e2-d2*e1;
  const G1=(sx*e2-d2*sy)/det,H1=(d1*sy-sx*e1)/det;
  const M=[bx-ax+G1*bx,dx-ax+H1*dx,ax,by-ay+G1*by,dy-ay+H1*dy,ay];
  const m=Math.ceil(mx*Math.max(W,H)/2),oW=W+2*m,oH=H+2*m,o=new Uint8ClampedArray(oW*oH).fill(255);
  for(let y=0;y<oH;y++){const v=(y-m)/H;for(let x=0;x<oW;x++){const u=(x-m)/W,z=G1*u+H1*v+1,X0=(M[0]*u+M[1]*v+M[2])/z,Y0=(M[3]*u+M[4]*v+M[5])/z;
    const ix=Math.floor(X0),iy=Math.floor(Y0);if(ix<0||iy<0||ix>=W-1||iy>=H-1)continue;const a=X0-ix,b=Y0-iy,i=iy*W+ix;
    o[y*oW+x]=(g[i]*(1-a)+g[i+1]*a)*(1-b)+(g[i+W]*(1-a)+g[i+W+1]*a)*b}}
  return {W:oW,H:oH,g:o,tilt:mx};
}
const toRGBA=G=>{const d=new Uint8ClampedArray(G.W*G.H*4);for(let i=0,p=0;i<G.g.length;i++,p+=4){d[p]=d[p+1]=d[p+2]=G.g[i];d[p+3]=255}return {width:G.W,height:G.H,data:d}};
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
  for(let x=0;x<W;x++)if(best(x,H,(x,y)=>dark[y*W+x]|(x?dark[y*W+x-1]:0)|(x<W-1?dark[y*W+x+1]:0))>=minV)vx.push(x);
  for(let y=0;y<H;y++)if(best(y,W,(y,x)=>dark[y*W+x]|(y?dark[(y-1)*W+x]:0)|(y<H-1?dark[(y+1)*W+x]:0))>=minH)hy.push(y);
  const merge=a=>{const o=[];a.forEach(v=>{if(o.length&&v-o[o.length-1].e<=4)o[o.length-1].e=v;else o.push({s:v,e:v})});return o.map(g=>(g.s+g.e)/2)};
  return {vx:merge(vx),hy:merge(hy)};
}
/* chữ nằm ngoài bảng kẻ khung: lời văn. Kèm vị trí các con số để đối chiếu với ảnh gốc */
function prose(words,geo){
  let W=words.filter(w=>!w.v);if(geo&&geo.length){const g=geo.flat(),x0=Math.min(...g.map(c=>c.x)),x1=Math.max(...g.map(c=>c.x+c.w)),y0=Math.min(...g.map(c=>c.y)),y1=Math.max(...g.map(c=>c.y+c.h));W=W.filter(w=>{const x=(w.x0+w.x1)/2,y=(w.y0+w.y1)/2;return y<y0||y>y1||x<x0||x>x1})}
  return {prose:gapTable(W).map(r=>r.join('  ')).filter(t=>!/^\s*(trang )?\d{1,3}(\s*\/\s*\d+)?\s*$/i.test(t)).join('\n'),nums:W.filter(w=>/\d/.test(w.t)).map(w=>({t:w.t,x:w.x0,y:w.y0,w:w.x1-w.x0,h:w.y1-w.y0,c:w.c}))};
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
  const CF=cell.map(r=>r.map(()=>100));
  words.forEach(w=>{const cx=(w.x0+w.x1)/2,cy=(w.y0+w.y1)/2;
    const c=xs.findIndex((x,i)=>i<C&&cx>=x&&cx<xs[i+1]),r=ys.findIndex((y,i)=>i<R&&cy>=y&&cy<ys[i+1]);
    if(r>=0&&c>=0){cell[r][c].push(w);used++;if(w.c!=null)CF[r][c]=Math.min(CF[r][c],w.c)}});
  if(used<words.length*.4)return null;
  const T=cell.map(row=>row.map(ws=>{const ls=[];ws.slice().sort((a,b)=>a.y0-b.y0).forEach(w=>{const cy=(w.y0+w.y1)/2,h=w.y1-w.y0;const l=ls.find(l=>Math.abs(l.cy-cy)<h*.6);l?l.w.push(w):ls.push({cy,w:[w]})});ls.sort((a,b)=>a.cy-b.cy);return ls.map(l=>l.w.sort((a,b)=>a.x0-b.x0).map(w=>w.t).join(' ')).join(' ')}));
  const G=cell.map((row,ri)=>row.map((ws,ci)=>({x:xs[ci],y:ys[ri],w:xs[ci+1]-xs[ci],h:ys[ri+1]-ys[ri],c:CF[ri][ci]})));
  // ô gộp theo chiều dọc: đường kẻ ngang bị khuyết -> nối chữ vào ô phía trên
  if(L.hcov)for(let c=0;c<C;c++){let top=0;for(let r=1;r<R;r++){if((L.hcov[r]||[])[c]<.5){if(T[r][c]){T[top][c]=(T[top][c]+' '+T[r][c]).trim();T[r][c]='';G[top][c].c=Math.min(G[top][c].c,G[r][c].c)}G[r][c].up=top;G[top][c].h+=G[r][c].h}else top=r}}
  // ô gộp theo chiều ngang: đường kẻ dọc bị khuyết -> nối chữ vào ô bên trái
  if(L.vcov)for(let r=0;r<R;r++){let left=0;for(let c=1;c<C;c++){if((L.vcov[c]||[])[r]<.5){if(T[r][c]){T[r][left]=(T[r][left]+' '+T[r][c]).trim();T[r][c]=''}G[r][c].lf=left;}else left=c}}
  const rows=[];rows.geo=[];rows.xs=xs;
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
function tableFrom(words,img,L0){
  let rows=null,mode='gap';
  if(img||L0){try{const L=L0||lines(img);rows=gridTable(words,L);if(rows)mode='grid'}catch(e){}}
  if(!rows)rows=gapTable(words);
  const C=Math.max(0,...rows.map(r=>r.length));
  const geo=rows.geo,xs=rows.xs;rows=rows.map(r=>{const x=r.map(c=>fixNum(String(c).replace(/(?<=\d)[.,:;]+$/,'').replace(/^[\s\[\]|()!{}~—_-]+|[\s\[\]|()!{}~—_]+$/g,'')));while(x.length<C)x.push('');return x});
  return {rows,mode,geo,xs};
}
/* đọc lại từng ô có số bằng chế độ một dòng, chỉ nhận chữ số: chính xác hơn với ô số nhỏ, số dài */
const okNum=t=>/^-?\(?\d{1,3}([.,]\d{3})*([.,]\d{1,3})?\)?%?$/.test(String(t).trim());
const isNumCell=t=>/\d/.test(t)&&!/[A-Za-zÀ-ỹ]{2,}/.test(t)&&t.length<=24&&!/\d\s*\/\s*\d/.test(t);
const digits=t=>String(t).replace(/\D/g,'');
async function refine(tb,crop,ink,onp,dash){
  if(!tb.geo)return tb;
  const R=tb.rows,C=Math.max(0,...R.map(r=>r.length)),numCol=[];
  for(let c=1;c<C;c++){const v=R.map(r=>r[c]).filter(x=>x);numCol[c]=v.length>1&&v.filter(isNumCell).length>=v.length*.5}
  // dòng đầu của phần số liệu: sau dòng (1)(2)(3)...
  let d0=0;for(let i=0;i<Math.min(12,R.length);i++){const v=R[i].filter(x=>x);if(v.length>=5&&v.filter(x=>/^\(?\d{1,2}\)?$/.test(x)).length>=v.length*.6)d0=i+1}
  const jobs=[];
  R.forEach((r,i)=>{if(i<d0)return;const tx=r.some(x=>x);r.forEach((c,j)=>{const g=tb.geo[i]&&tb.geo[i][j];if(!g||j===0||g.w<6||g.h<6||g.up!=null&&!c||g.lf!=null&&!c)return;
    if(c?isNumCell(c)||(numCol[j]&&!/[a-zà-ỹ]{3,}/i.test(c)):(tx&&numCol[j]&&ink(g)))jobs.push([i,j,g])})});
  if(!jobs.length)return tb;
  await setAll({tessedit_pageseg_mode:'7',tessedit_char_whitelist:'0123456789.,%-()'});
  try{await each(jobs,async(w,[i,j,g])=>{
    const r=await w.recognize(await crop(g)),t=(r.data.text||'').replace(/\s+/g,'').trim(),o=R[i][j],cf=r.data.confidence;
    const T=/\d/.test(t);g.raw=o;g.n=1;
    if(!T){g.c=Math.min(g.c,o?40:0);g.d=o?'Hai lần đọc cho kết quả khác nhau':'Ô có nét chữ nhưng chưa đọc được';return}
    const same=digits(t)===digits(o);
    if(same){g.c=Math.max(g.c,cf);if(okNum(t)||!okNum(o))R[i][j]=t;if(g.c<70)g.d='Chữ số mờ'}
    else{const use=okNum(t)&&cf>=30||!okNum(o);if(use)R[i][j]=t;g.alt=use?o:t;g.c=Math.min(60,cf);g.d=o?'Hai lần đọc cho kết quả khác nhau':'Chỉ đọc được ở lần thứ hai'}
    if(!okNum(R[i][j])&&!/^-?\d{1,3}$/.test(R[i][j])&&!g.d)g.d='Dấu phân cách số không rõ';
    if(dash&&/^[\d.,]+$/.test(R[i][j])&&dash(g)){g.alt=R[i][j];R[i][j]='-'+R[i][j];g.c=Math.min(g.c,60);g.d='Có dấu trừ mờ trước số'}
  },p=>onp&&onp({status:'refine',progress:p}))}
  finally{await setAll({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''})}
  return tb;
}
/* đọc lại từng ô chữ: đọc riêng một ô rõ hơn hẳn đọc cả trang nhiều cột nhỏ */
async function refineText(tb,crop,onp){
  if(!tb.geo)return tb;const jobs=[];
  tb.rows.forEach((r,i)=>r.forEach((c,j)=>{const g=tb.geo[i]&&tb.geo[i][j];if(g&&!g.n&&c&&g.w>12&&g.h>8&&!(g.lf!=null&&!c)&&/[A-Za-zÀ-ỹ]|\d\s*\/\s*\d/.test(c))jobs.push([i,j,g])}));
  if(!jobs.length)return tb;
  await setAll({tessedit_pageseg_mode:'6',tessedit_char_whitelist:''});
  await each(jobs,async(w,[i,j,g])=>{const r=await w.recognize(await crop(g)),t=(r.data.text||'').replace(/\s+/g,' ').replace(/^[\s|\[\]_~—;:.,'"‘’]+|[\s|\[\]_~—;'"‘’]+$/g,'').trim();
    if(t&&(r.data.confidence>=g.c||r.data.confidence>=45)){tb.rows[i][j]=t;g.c=r.data.confidence}},p=>onp&&onp({status:'text',progress:p}));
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
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w));c.height=Math.max(1,Math.round(h));return c};
async function readImage(blob,onp){
  let bm;try{bm=await createImageBitmap(blob,{imageOrientation:'from-image'})}catch(e){bm=await createImageBitmap(blob)}
  const big=Math.max(bm.width,bm.height),lim=mob()?3600:5000,k=big>lim?lim/big:Math.max(1,Math.min(2.2,2400/big));
  let c=mkc(bm.width*k,bm.height*k),x=c.getContext('2d',{willReadFrequently:true});x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(bm,0,0,c.width,c.height);bm.close&&bm.close();
  onp&&onp({status:'prep',progress:0});
  const G=straighten(flatten(x.getImageData(0,0,c.width,c.height))),gray=toRGBA(G);
  // ảnh đã nắn thẳng: giữ lại để người dùng đối chiếu từng ô
  const view=mkc(G.W,G.H);view.getContext('2d').putImageData(new ImageData(gray.data,G.W,G.H),0,0);
  const P=prep(gray),W=G.W,H=G.H,bd=P.img.data;
  c=mkc(W,H);x=c.getContext('2d',{willReadFrequently:true});x.putImageData(new ImageData(bd,W,H),0,0);
  // chia trang thành dải ngang theo đường kẻ, đọc song song
  const n=(await workers()).length,ys=P.L.hy,cuts=[0];
  if(ys.length>6)for(let i=1;i<n;i++){const t=H*i/n,b=ys.reduce((a,y)=>Math.abs(y-t)<Math.abs(a-t)?y:a,ys[0]);if(b-cuts[cuts.length-1]>H*.08&&H-b>H*.08)cuts.push(Math.round(b))}
  cuts.push(H);const bands=cuts.slice(0,-1).map((y,i)=>({i,y,h:cuts[i+1]-y})),res=[];
  onp&&onp({status:'recognizing text',progress:0});
  await each(bands,async(w,b)=>{const o=mkc(W,b.h+16),g=o.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,b.h+16);g.drawImage(c,0,b.y,W,b.h,0,8,W,b.h);
    const r=await w.recognize(o,{},{blocks:true,text:true});res[b.i]={text:r.data.text,words:wordsOf(r.data).map(q=>({...q,y0:q.y0+b.y-8,y1:q.y1+b.y-8}))}},p=>onp&&onp({status:'recognizing text',progress:p}));
  const words=res.flatMap(r=>r.words),text=res.map(r=>r.text).join('\n');
  const tb=tableFrom(words,null,P.L);
  let head=[];
  const hs=words.filter(w=>/\d/.test(w.t)).map(w=>w.y1-w.y0).sort((a,b)=>a-b),mh=hs[hs.length>>1]||24,sc=Math.max(1,Math.min(4,34/mh));
  if(tb.mode==='grid'){
    // hàng đánh số cột (1) (2) (3)...: đọc nhầm vài ô vẫn nhận ra và ghi lại cho đúng
    const numRow=()=>{for(let i=1;i<Math.min(14,tb.rows.length);i++){const r=tb.rows[i],v=r.filter(x=>x).length;if(v<5||r.filter(x=>/^\D*\d{1,2}\D*$/.test(x)).length<v*.55)continue;
      const sc=k=>r.filter((x,j)=>x&&digits(x)===String(j+1-k)).length;let k=0;[1,2,3].forEach(q=>{if(sc(q)>sc(k))k=q});if(sc(k)<v*.4)continue;
      // mép giấy bị nhận là đường kẻ: bỏ các cột thừa bên trái
      if(k){tb.rows.forEach(x=>x.splice(0,k));tb.geo.forEach(x=>{x.splice(0,k);x.forEach(g=>{if(g.lf!=null)g.lf-=k;if(g.lf<0)g.lf=null})});tb.xs=tb.xs.slice(k)}
      tb.rows[i]=tb.rows[i].map((x,j)=>`(${j+1})`);tb.geo[i].forEach(g=>{g.d=g.alt=undefined;g.c=100});
      for(let q=0;q<i;q++){const h=tb.rows[q];if(h.some(x=>x.length>2)){if(!/[a-zà-ỹ]{3}/i.test(h[0])&&h.length>8)h[0]=q===i-1||h.slice(1,3).some(x=>x.length>8)?'TT':''}}
      let W2=tb.rows[0].length;while(W2>8&&tb.rows.every((r,q)=>q===i||!r[W2-1]))W2--;
      if(W2===47||W2===48)W2=Math.min(48,tb.rows[0].length);tb.rows=tb.rows.map(r=>r.slice(0,W2));tb.geo=tb.geo.map(r=>r.slice(0,W2));tb.xs=tb.xs.slice(0,W2+1);
      return true}};
    // phần đầu trang (tên đơn vị, tên biểu) nằm trong khung giấy: tách khỏi bảng
    while(tb.rows.length>3&&tb.rows[0].length>6&&tb.rows[0].filter(x=>x).length<=2){tb.rows.shift();tb.geo.shift()}
    head=gapTable(words.filter(w=>w.y1<tb.geo[0][0].y+4)).map(r=>r.join(' ')).filter(t=>/[A-Za-zÀ-ỹ]{2}/.test(t));
    numRow();
    const box=g=>{const m=Math.min(3,g.w*.04);let x0=1e9,y0=1e9,x1=-1,y1=-1,n=0;for(let y=Math.round(g.y+m);y<g.y+g.h-m;y++)for(let q=Math.round(g.x+m);q<g.x+g.w-m;q++)if(bd[(y*W+q)*4]===0){n++;if(q<x0)x0=q;if(q>x1)x1=q;if(y<y0)y0=y;if(y>y1)y1=y}return {n,x0,y0,x1,y1}};
    const span=g=>{let w=g.w;const i=tb.geo.findIndex(r=>r.includes(g)),r=i>=0?tb.geo[i]:[],j=r.indexOf(g);for(let k=j+1;k<r.length&&r[k].lf===j;k++)w+=r[k].w;return {...g,w}};
    await refineText(tb,async g0=>{const g=span(g0),q0=box(g);if(q0.n<4)return mkc(20,20);const X=Math.max(g.x+1,q0.x0-2),Y=Math.max(g.y+1,q0.y0-2),w=Math.min(g.x+g.w,q0.x1+3)-X,h=Math.min(g.y+g.h,q0.y1+3)-Y,pad=12,o=mkc(w*sc+2*pad,h*sc+2*pad),q=o.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,o.width,o.height);q.imageSmoothingQuality='high';q.drawImage(view,X,Y,w,h,pad,pad,w*sc,h*sc);return o},onp);
    await refine(tb,async g=>{const b=box(g);if(b.n<4)return mkc(20,20);const X=Math.max(g.x+1,b.x0-2),Y=Math.max(g.y+1,b.y0-2),w=Math.min(g.x+g.w,b.x1+3)-X,h=Math.min(g.y+g.h,b.y1+3)-Y,pad=14,o=mkc(w*sc+2*pad,h*sc+2*pad),q=o.getContext('2d');q.fillStyle='#fff';q.fillRect(0,0,o.width,o.height);q.imageSmoothingQuality='high';q.drawImage(view,X,Y,w,h,pad,pad,w*sc,h*sc);return o},
      g=>{const b=box(g);return b.n>mh*1.2&&b.y1-b.y0>mh*.5&&b.x1-b.x0>mh*.2},onp,
      g=>{const b=box(g),hh=b.y1-b.y0+1;if(b.n<4||hh<6)return false;let y0=1e9,y1=-1,w=0,gap=0;for(let x=b.x0;x<=b.x1;x++){let k=0;for(let y=b.y0;y<=b.y1;y++)if(bd[(y*W+x)*4]===0){k++;if(y<y0)y0=y;if(y>y1)y1=y}if(k){w++;if(y1-y0+1>hh*.4)return false}else if(++gap>=1&&w>0)break}
        const m=((y0+y1)/2-b.y0)/hh;return w>=hh*.15&&w<=hh*.8&&m>.3&&m<.8});numRow();
  }
  return {text,...prose(words,tb.mode==='grid'?tb.geo:null),head,rows:tb.rows,geo:tb.geo||null,xs:tb.xs||null,mode:tb.mode,view,W,H};
}
async function terminate(){if(pool){const p=pool;pool=null;(await p).forEach(w=>w.terminate())}}
const api={prose,readImage,toNumber,okNum,refine,refineText,prep,mkc,flatten,straighten,tableFrom,lines,gridTable,gapTable,fixNum,terminate,ready:()=>!!root.Tesseract};
if(typeof module!=='undefined')module.exports=api;else root.OCRX=api;
})(typeof window!=='undefined'?window:globalThis);
