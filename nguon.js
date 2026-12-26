/* Đọc mọi loại tệp nguồn (Excel, Word, PDF có chữ, PDF scan, ảnh) về cùng một dạng bảng tính.
   Mỗi ô giữ được vị trí trên trang gốc để người dùng đối chiếu. */
(function(root){
const ext=n=>(String(n).split('.').pop()||'').toLowerCase();
const isX=n=>/^(xlsx?|xlsm|xlsb|csv|ods)$/.test(ext(n)),isW=n=>/^docx$/.test(ext(n)),isP=n=>ext(n)==='pdf',isI=n=>/^(jpe?g|png|webp|bmp|gif|jfif|tiff?|heic)$/.test(ext(n));
const kind=n=>isX(n)?'Excel':isW(n)?'Word':isP(n)?'PDF':isI(n)?'Ảnh':'';
const skip=n=>/^~\$|^\.|^thumbs\.db$|^desktop\.ini$/i.test(n);
const ocrOK=()=>!!(root.OCRX&&OCRX.ready());

/* số viết kiểu Việt (1.234,5) hay kiểu Anh (1,234.5): xét cả bảng rồi mới đổi */
function numberize(aoa,keepCol0){
  let vn=0,en=0;
  aoa.forEach(r=>r.forEach(c=>{if(typeof c!=='string')return;const t=c.trim().replace(/^[-(]+|[)%]+$/g,'');if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t))vn+=/(\.\d{3}){2}|,/.test(t)?3:1;else if(/^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t))en+=/(,\d{3}){2}|\./.test(t)?3:1;else if(/^\d+,\d{1,2}$/.test(t))vn++;else if(/^\d+\.\d{1,2}$/.test(t))en++}));
  const EN=en>vn;
  return aoa.map(r=>r.map((c,j)=>{if(typeof c!=='string'||(keepCol0&&j===0))return c;
    let t=c.trim().replace(/\s+(?=\d{3}\b)/g,'');if(!/\d/.test(t)||/[^\d.,()\-%]/.test(t))return c;if(/^\(\d{1,2}\)$/.test(t)||/%$/.test(t))return c;
    const neg=/^\(.+\)$|^-/.test(t);t=t.replace(/[()\-]/g,'');
    t=EN?t.replace(/,/g,''):t.replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.');
    if(!/^\d+(\.\d+)?$/.test(t)||(/^0\d/.test(t)))return c;const v=parseFloat(t);return neg?-v:v}));
}

async function readWord(file){
  const {value}=await mammoth.convertToHtml({arrayBuffer:await file.arrayBuffer()});
  const doc=new DOMParser().parseFromString(value,'text/html');
  const wb={SheetNames:[],Sheets:{}},imgs=[];let title='';
  const tabs=[...doc.querySelectorAll('table')].filter(t=>!t.parentElement.closest('table'));
  const before=t=>{const a=[];let e=t.previousElementSibling;while(e&&e.tagName!=='TABLE'&&a.length<8){const x=e.textContent.trim();if(x)a.unshift(x.slice(0,160));e=e.previousElementSibling}return a};
  tabs.forEach((t,i)=>{
    const g=[],mg=[];
    [...t.rows].forEach((tr,r)=>{g[r]=g[r]||[];let c=0;[...tr.cells].forEach(td=>{while(g[r][c]!==undefined)c++;const cs=td.colSpan||1,rs=td.rowSpan||1,tx=[...td.querySelectorAll('p')].map(p=>p.textContent.trim()).filter(Boolean).join(' ')||td.textContent.trim();
      for(let a=0;a<rs;a++)for(let b=0;b<cs;b++){(g[r+a]=g[r+a]||[])[c+b]=a||b?'':tx}
      if(cs>1||rs>1)mg.push({s:{r,c},e:{r:r+rs-1,c:c+cs-1}});c+=cs})});
    const w=Math.max(0,...g.map(r=>r.length));if(g.length<2||w<2)return;
    const cap=before(t),aoa=numberize(g.map(r=>Array.from({length:w},(_,j)=>r[j]??'')),true);
    // khung quốc hiệu, chữ ký không phải bảng số liệu
    if(w<=3&&g.length<=3){title+=' '+g.flat().join(' ');return}
    const n=`Bảng ${i+1}`,rows=cap.map(x=>[x]).concat(aoa),off=cap.length;
    const ws=XLSX.utils.aoa_to_sheet(rows);ws['!merges']=mg.map(m=>({s:{r:m.s.r+off,c:m.s.c},e:{r:m.e.r+off,c:m.e.c}}));
    wb.SheetNames.push(n);wb.Sheets[n]=ws;
  });
  for(const im of doc.querySelectorAll('img')){const s=im.getAttribute('src')||'';if(s.startsWith('data:image')&&s.length>40000){try{imgs.push(await (await fetch(s)).blob())}catch(e){}}}
  const text=(title+'\n'+[...doc.body.children].filter(e=>e.tagName!=='TABLE').map(e=>e.textContent.trim()).filter(Boolean).join('\n')).trim();
  return {wb,imgs,text,title,prose:[...doc.body.children].filter(e=>e.tagName!=='TABLE').flatMap(e=>/^(UL|OL)$/.test(e.tagName)?[...e.querySelectorAll('li')].map(l=>'- '+[...l.childNodes].filter(n=>!/^(UL|OL)$/.test(n.nodeName)).map(n=>n.textContent).join('').trim()):[(/^H\d$/.test(e.tagName)&&!/^\s*[\dIVX]+[.)]/.test(e.textContent)&&!/\d/.test(e.textContent)?'1. ':'')+e.textContent.trim()]).filter(Boolean).join('\n')};
}

/* ghép các trang của cùng một biểu: bỏ tiêu đề lặp lại, căn cột theo trang đầu */
const nd=s=>root.BM07.nd(s);
function joinPages(pages){
  const aoa=[],meta={},warn=[];let base=null;
  const hdr=rows=>{const f=root.BM07.findHeader(rows);if(!f)return -1;return f.h};
  pages.forEach((p,pi)=>{
    let rows=p.rows,geo=p.geo;if(!rows||!rows.length)return;
    let from=0,mapc=null;const C=Math.max(0,...rows.map(r=>r.length));
    (p.head||[]).forEach(t=>{if(!aoa.length||pi===0)aoa.push([t])});
    if(base){
      const h=hdr(rows);
      if(h>=0){from=h+1;for(let i=h+1;i<Math.min(h+7,rows.length);i++){const v=rows[i].map(x=>String(x??'').trim()).filter(Boolean);if(v.length>=5&&v.filter(x=>/^\(?\d{1,2}\)?$/.test(x)).length>=v.length*.6){from=i+1;break}
          if(/^[A-F]$|^\d+$/.test(String(rows[i][0]??'').trim())){from=i;break}from=i+1}}
      if(C!==base.C&&p.xs&&base.xs){
        const a=p.xs,b=base.xs,sc=(b[b.length-1]-b[0])/(a[a.length-1]-a[0]);
        mapc=a.slice(0,-1).map((x,i)=>{const m=b[0]+((x+a[i+1])/2-a[0])*sc;let k=b.findIndex((y,j)=>m>=y&&m<b[j+1]);return k<0?i:k});
        warn.push(`Trang ${pi+1} có ${C} cột, trang đầu có ${base.C} cột; phần mềm đã căn theo vị trí cột, cần xem lại`);
      }
    }else base={C,xs:p.xs};
    for(let i=from;i<rows.length;i++){
      const o=[],r=aoa.length;
      rows[i].forEach((v,j)=>{const c=mapc?mapc[j]:j;if(v===''||v==null){if(o[c]===undefined)o[c]=''}else if(o[c]===undefined||o[c]==='')o[c]=v;
        const g=geo&&geo[i]&&geo[i][j];if(g&&(v!==''||g.d)&&!meta[r+','+c])meta[r+','+c]={p:pi,x:g.x,y:g.y,w:g.w,h:g.h,c:g.c,d:g.d,alt:g.alt,n:g.n}});
      for(let c=0;c<o.length;c++)if(o[c]===undefined)o[c]='';
      aoa.push(o);
    }
  });
  return {aoa,meta,warn};
}
const toBlob=(c,t='image/jpeg',q=.82)=>new Promise(r=>c.toBlob(r,t,q));

/* PDF: trang có chữ thì lấy chữ gốc (không sai số), trang scan thì trả ảnh để nhận dạng */
async function openPdf(file){return pdfjsLib.getDocument({data:new Uint8Array(await file.arrayBuffer())}).promise}
async function pdfScan(pdf){let n=0;const k=Math.min(3,pdf.numPages);for(let i=1;i<=k;i++){const t=await (await pdf.getPage(i)).getTextContent();n+=t.items.reduce((a,x)=>a+x.str.trim().length,0)}return n<60*k}
async function pageCanvas(pg,max){const v0=pg.getViewport({scale:1}),s=Math.min(300/72,max/Math.max(v0.width,v0.height)),vp=pg.getViewport({scale:s});const c=OCRmk(vp.width,vp.height);await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;return {c,vp}}
const OCRmk=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c};
async function pdfTextPage(pg,X){
  const {c,vp}=await pageCanvas(pg,3600),tc=await pg.getTextContent();
  const P=X.prep(c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,c.width,c.height)),L=P.L;
  const it=[];tc.items.forEach(i=>{const s=i.str;if(!s||!s.trim())return;const m=pdfjsLib.Util.transform(vp.transform,i.transform),h=Math.hypot(m[2],m[3]),ang=Math.abs(Math.atan2(m[1],m[0]));
    const w=i.width*vp.scale;if(ang>.8){it.push({t:s.trim(),x0:m[4]-h,x1:m[4],y0:m[5]-w,y1:m[5],v:1});return}
    let q=0;s.split(/(\s{2,})/).forEach(t=>{if(t.trim())it.push({t:t.trim(),x0:m[4]+w*q/s.length,x1:m[4]+w*(q+t.length)/s.length,y0:m[5]-h*.8,y1:m[5]+h*.15});q+=t.length})});
  it.sort((a,b)=>a.y0-b.y0||a.x0-b.x0);
  // nối các mẩu chữ liền nhau (PDF hay tách một số thành nhiều mẩu)
  const ws=[];it.sort((a,b)=>Math.abs(a.y1-b.y1)<2?a.x0-b.x0:a.y1-b.y1).forEach(w=>{const l=ws[ws.length-1],h=w.y1-w.y0;
    if(l&&!w.v&&!l.v&&Math.abs(l.y1-w.y1)<h*.25&&w.x0-l.x1<h*.14&&w.x0-l.x1>-h*.3&&!L.vx.some(x=>x>=l.x1-1&&x<=w.x0+1)){l.t+=w.t;l.x1=w.x1}else ws.push(w)});
  let rows=X.gridTable(ws,L),geo=null,xs=null,head=[];
  if(rows){geo=rows.geo;xs=rows.xs;const top=L.hy[0];const hd=X.gapTable(ws.filter(w=>w.y1<top));head=hd.map(r=>r.join(' '))}
  else rows=X.gapTable(ws);
  const text=X.gapTable(ws).map(r=>r.join('  ')).join('\n');
  return {rows,geo,xs,head,text,...X.prose(ws,geo),view:c,W:c.width,H:c.height,grid:!!geo};
}
async function finish(pages,isOcr){
  const J=joinPages(pages);let aoa=J.aoa;
  aoa=isOcr?aoa.map(r=>r.map((c,j)=>{if(j===0||typeof c!=='string')return c;if(/^-?[\d.,]+[.,\-]+$/.test(c))c=c.replace(/[.,\-]+$/,'');const v=OCRX.okNum(c)&&!/^\(\d{1,2}\)$/.test(c)?OCRX.toNumber(c):null;return v!=null?v:c})):numberize(aoa,true);
  if(isOcr)aoa.forEach(r=>{const c=String(r[0]??'').trim(),t=String(r[1]??'').trim();if(t.length>4&&t.length<34&&!/\d/.test(c)&&c.length<4){const q=root.BM07.secOf(t);if(q&&root.BM07.SECTIONS.some(([L,n])=>L===q&&nd(t).slice(0,7)===nd(n).slice(0,7)))r[0]=q}
    if(!c&&!/\d/.test(t)&&t.length<16&&/^t.{0,2}ng c.{0,2}ng$/.test(nd(t)))r[1]='TỔNG CỘNG'});
  const ws=XLSX.utils.aoa_to_sheet(aoa.length?aoa:[['']]);
  if(!aoa[0]||!aoa[0].length)ws['!ref']='A1:'+XLSX.utils.encode_cell({r:Math.max(0,aoa.length-1),c:Math.max(0,...aoa.map(r=>r.length))});
  const vs=[];for(const p of pages){vs.push({url:p.vb||p.view?URL.createObjectURL(p.vb||await toBlob(p.view)):null,W:p.W,H:p.H});if(p.view)p.view.width=0;p.view=null}
  const N=isOcr?'Nhận dạng':'Bảng PDF';
  return {wb:{SheetNames:[N],Sheets:{[N]:ws}},meta:{[N]:J.meta},pages:vs,warn:J.warn,text:pages.map(p=>p.text).join('\n\n'),prose:pages.map(p=>p.prose??p.text??'').join('\n'),wrap:true,nums:pages.flatMap((p,i)=>(p.nums||[]).map(n=>({...n,p:i}))),grid:pages.some(p=>p.geo)};
}
async function readPdfText(pdf,onp){
  const out=[],n=Math.min(pdf.numPages,60);
  for(let i=1;i<=n;i++){onp&&onp(`Đang đọc trang ${i}/${n}`);out.push(await pdfTextPage(await pdf.getPage(i),OCRX))}
  return finish(out,false);
}
/* nhận dạng danh sách ảnh trang */
async function readOcr(getPages,onp){
  const out=[];let i=0;const n=getPages.length;
  for(const g of getPages){i++;const im=await g();
    const r=await OCRX.readImage(im,m=>onp&&onp(`Trang ${i}/${n}: ${m.status==='refine'?'đọc lại từng ô số':m.status==='prep'?'nắn thẳng ảnh':'đọc chữ'} ${Math.round((m.progress||0)*100)}%`));
    const rows=r.rows;out.push({...r,rows,head:r.head||[],vb:r.view?await toBlob(r.view):null})}
  return out;
}
const pdfImages=(pdf,max=20)=>Array.from({length:Math.min(pdf.numPages,max)},(_,i)=>async()=>{const {c}=await pageCanvas(await pdf.getPage(i+1),5000);const b=await toBlob(c,'image/png');c.width=0;return b});

/* Biểu đúng mẫu 48 cột nhưng chữ tiêu đề đọc không rõ: ghép cột theo thứ tự của mẫu */
function posMap(B,p,ncol){
  if(ncol!==B.KEYS.length)return null;
  const hit=Object.keys(p.map).filter(k=>p.map[k]!=null),same=hit.filter(k=>p.map[k]===B.KEYS.indexOf(k));
  if(hit.length>8&&same.length<hit.length*.8)return null;
  if(p.map.ten!==1)return null;
  const o={};let n=0;B.KEYS.forEach((k,i)=>{if(p.map[k]!==i){o[k]=i;n++}});
  return n?{map:o,n}:null;
}

/* ảnh cắt đúng ô số trên trang gốc */
const cache={};
async function cellImage(pages,m,opt={}){
  const pg=pages&&pages[m.p];if(!pg||!pg.url)return null;
  const im=cache[pg.url]||(cache[pg.url]=await new Promise((r,j)=>{const x=new Image();x.onload=()=>r(x);x.onerror=j;x.src=pg.url}));
  const px=opt.wide?m.w*3+60:8,py=opt.wide?m.h*1.2+10:5;
  let x=Math.max(0,m.x-px),y=Math.max(0,m.y-py),w=Math.min(pg.W-x,m.w+2*px),h=Math.min(pg.H-y,m.h+2*py),s=Math.min(3,(opt.max||360)/w);
  if(!opt.wide&&m.h>m.w*.5){ /* ô cao: cắt sát dòng chữ để số hiện to */
    const W=Math.max(4,Math.round(m.w*.84)),H=Math.max(4,Math.round(m.h*.9)),q=OCRmk(W,H),k=q.getContext('2d');k.filter='blur(1px)';k.drawImage(im,m.x+m.w*.08,m.y+m.h*.05,W,H,0,0,W,H);
    const d=k.getImageData(0,0,W,H).data,hs=new Uint32Array(256);for(let i=0;i<d.length;i+=4)hs[d[i+1]]++;let a=0,md=0;for(;md<255&&(a+=hs[md])<W*H/2;md++);
    let t=-1,b=-1;for(let r=0;r<H;r++){let n=0;for(let i=0;i<W;i++)if(d[(r*W+i)*4+1]<md-48)n++;if(n>1){if(t<0)t=r;b=r}}
    if(t>=0){const p=Math.max(8,(b-t)*.6),y0=Math.max(0,m.y+m.h*.05+t-p);h=Math.min(pg.H-y0,b-t+2*p);y=y0;s=Math.min(4,(opt.max||360)/w,130/h)}
  }
  const c=OCRmk(w*s,h*s),g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(im,x,y,w,h,0,0,w*s,h*s);
  if(opt.wide){g.strokeStyle='#d32f2f';g.lineWidth=3;g.strokeRect((m.x-x)*s,(m.y-y)*s,m.w*s,m.h*s)}
  return c.toDataURL('image/png');
}
/* bản chép kết quả nhận dạng để lưu lại, lần sau khỏi đọc ảnh */
const keepOcr=P=>P.map(({view,i,...p})=>({...p,rows:(p.rows||[]).map(r=>Array.from(r)),geo:p.geo?p.geo.map(r=>r.map(g=>({...g}))):null,xs:p.xs?Array.from(p.xs):null}));
root.NGUON={keepOcr,kind,ext,isX,isW,isP,isI,skip,ocrOK,numberize,readWord,openPdf,pdfScan,readPdfText,readOcr,pdfImages,finish,cellImage,posMap};
})(window);
