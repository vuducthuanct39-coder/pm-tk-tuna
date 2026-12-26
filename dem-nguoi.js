/* Đếm người trong ảnh, xếp theo màu quần áo. Chạy ngay trên máy, không cần mạng.
   Chỉ tìm hình người và màu áo, quần; không nhận mặt, không nhận danh tính.
   Tìm người: YOLOX-tiny (Apache-2.0). Tách vùng quần áo: MediaPipe selfie multiclass (Apache-2.0). */
window.DN=(()=>{
const S=416,DIR='nguoi/';let ready=null,det=null,seg=null;
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=()=>no(new Error('Không mở được phần nhận dạng người'));document.head.appendChild(s)});
async function init(){
  if(!window.ort)await script(DIR+'ort.wasm.min.js');
  ort.env.wasm.numThreads=1;ort.env.logLevel='error';ort.env.wasm.wasmPaths=new URL(DIR,document.baseURI).href;
  const get=async f=>{const r=await fetch(DIR+f);if(!r.ok)throw new Error('Thiếu tệp nhận dạng người, Anh nối mạng rồi mở lại phần mềm');return new Uint8Array(await r.arrayBuffer())};
  const o={executionProviders:['wasm'],graphOptimizationLevel:'all'};
  det=await ort.InferenceSession.create(await get('nguoi.onnx'),o);seg=await ort.InferenceSession.create(await get('ao.onnx'),o);
}
const load=()=>ready||(ready=init().catch(e=>{ready=null;throw e}));
const tick=()=>new Promise(r=>setTimeout(r,0));
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);return c};
async function open(file,max=3200){
  let b;try{b=await createImageBitmap(file,{imageOrientation:'from-image'})}catch{b=await new Promise((ok,no)=>{const i=new Image(),u=URL.createObjectURL(file);i.onload=()=>{URL.revokeObjectURL(u);ok(i)};i.onerror=()=>no(new Error('Không mở được ảnh'));i.src=u})}
  const w=b.width,h=b.height,k=Math.min(1,max/Math.max(w,h)),c=cv(w*k,h*k);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close&&b.close();return c;
}

/* ---------- tìm người: xem cả ảnh, rồi xem từng mảnh để thấy người ở xa ---------- */
const grid=(()=>{const g=[];for(const s of [8,16,32]){const n=S/s;for(let y=0;y<n;y++)for(let x=0;x<n;x++)g.push([x,y,s])}return g})();
const work=cv(S,S),wx=work.getContext('2d',{willReadFrequently:true});
async function tile(img,x0,y0,w,h){
  const r=Math.min(S/w,S/h);wx.fillStyle='rgb(114,114,114)';wx.fillRect(0,0,S,S);wx.imageSmoothingQuality='high';wx.drawImage(img,x0,y0,w,h,0,0,w*r,h*r);
  const d=wx.getImageData(0,0,S,S).data,n=S*S,t=new Float32Array(3*n);for(let i=0;i<n;i++){t[i]=d[i*4+2];t[n+i]=d[i*4+1];t[2*n+i]=d[i*4]}
  const o=(await det.run({images:new ort.Tensor('float32',t,[1,3,S,S])})).output.data,L=[],W=img.width,H=img.height,m=4/r;
  for(let i=0;i<grid.length;i++){const q=i*85,s=o[q+4]*o[q+5];if(s<.22)continue;const [gx,gy,st]=grid[i],cx=(o[q]+gx)*st/r+x0,cy=(o[q+1]+gy)*st/r+y0,bw=Math.exp(o[q+2])*st/r,bh=Math.exp(o[q+3])*st/r;
    const b=[Math.max(0,cx-bw/2),Math.max(0,cy-bh/2),Math.min(W,cx+bw/2),Math.min(H,cy+bh/2)];
    // khung bị cắt ở mép mảnh (không phải mép ảnh): mảnh bên cạnh sẽ thấy đủ
    const cut=(x0>0&&b[0]<x0+m)||(y0>0&&b[1]<y0+m)||(x0+w<W-1&&b[2]>x0+w-m)||(y0+h<H-1&&b[3]>y0+h-m);
    L.push({b,s:cut?s*.6:s,cut})}
  return L;
}
const area=b=>Math.max(0,b[2]-b[0])*Math.max(0,b[3]-b[1]),inter=(a,b)=>Math.max(0,Math.min(a[2],b[2])-Math.max(a[0],b[0]))*Math.max(0,Math.min(a[3],b[3])-Math.max(a[1],b[1]));
function nms(L){const K=[];L.sort((a,b)=>b.s-a.s);for(const x of L){const A=area(x.b);if(!K.some(k=>{const i=inter(x.b,k.b),B=area(k.b),u=i/(A+B-i);return u>.45||i/Math.min(A,B)>.82&&(Math.min(A,B)/Math.max(A,B)>.3||x.cut)}))K.push(x)}return K}
function tiles(W,H){
  const L=[[0,0,W,H]],M=Math.max(W,H),add=T=>{const at=n=>{if(n<=T)return [0];const k=Math.ceil((n-T)/(T*.72))+1;return Array.from({length:k},(_,i)=>Math.round(i*(n-T)/(k-1)))};for(const y of at(H))for(const x of at(W))L.push([x,y,Math.min(T,W),Math.min(T,H)])};
  if(M>700)add(Math.round(M/2));if(M>1500)add(Math.max(600,Math.round(M/4.6)));return L;
}

/* ---------- màu ---------- */
const lin=Array.from({length:256},(_,i)=>{const v=i/255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4});
const f=t=>t>.008856?Math.cbrt(t):7.787*t+16/116;
function lab(r,g,b){const R=lin[r],G=lin[g],B=lin[b],x=f((.4124*R+.3576*G+.1805*B)/.95047),y=f(.2126*R+.7152*G+.0722*B),z=f((.0193*R+.1192*G+.9505*B)/1.08883);return [116*y-16,500*(x-y),200*(y-z)]}
const COL=[['Trắng','#ffffff'],['Kem, be','#e3d3b0'],['Xám','#9a9da1'],['Đen, sẫm','#1d1f22'],['Đỏ','#c8322b'],['Hồng','#ee8fb0'],['Cam','#ee7d22'],['Vàng','#f0c419'],['Nâu','#7a4b2a'],['Xanh lá','#2f9e4f'],['Xanh rêu','#5d6b3a'],['Xanh dương','#2f6fc4'],['Xanh đen','#1d2b4d'],['Tím','#8450a8'],['Chưa rõ','']];
function nameOf(L,a,b){
  const C=Math.hypot(a,b),h=(Math.atan2(b,a)*180/Math.PI+360)%360;
  if(L<24||L<34&&C<9)return h>=250&&h<310&&C>=10?'Xanh đen':h<45&&C>=16?'Đỏ':'Đen, sẫm';
  if(C<(L>70?8:7))return L>=74?'Trắng':L<38?'Đen, sẫm':'Xám';
  if(L>=84&&C<11&&!(h>55&&h<110&&C>8))return 'Trắng';
  if(h>=335||h<22)return L>=56&&C<58||L>66?'Hồng':C<14?(L<45?'Đen, sẫm':'Xám'):'Đỏ';
  if(h<48)return C<16&&L>=50?'Kem, be':L>=64&&C<38?'Hồng':C>=26?'Đỏ':'Nâu';
  if(h<72)return L>=58&&C<30?'Kem, be':L>=54&&C>=42?'Cam':'Nâu';
  if(h<108)return C<30&&L>=(C<24?42:52)?'Kem, be':L>=55?'Vàng':C<13?'Xám':L<42?'Nâu':'Xanh rêu';
  if(h<128)return L<50||C<22?'Xanh rêu':'Xanh lá';
  if(h<195)return 'Xanh lá';
  if(h<308)return L<33?'Xanh đen':C<11?'Xám':'Xanh dương';
  return 'Tím';
}
/* màu chính của một vùng: gộp theo tên màu, lấy nhóm lớn nhất; vùng áo có bóng đổ nên độ sáng lấy phần sáng hơn trung vị */
function main(P){
  if(P.length<12)return null;const med=(i,q=.5)=>{const s=P.map(p=>p[i]).sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(s.length*q))]};
  const n={};P.forEach(p=>{const k=nameOf(p[0],p[1],p[2]);n[k]=(n[k]||0)+p[3]});const t=Object.values(n).reduce((a,b)=>a+b,0),L=Object.entries(n).sort((a,b)=>b[1]-a[1]);
  const whole=nameOf(med(0,.65),med(1),med(2)),top=L[0][0],near=[['Trắng','Kem, be','Xám'],['Đen, sẫm','Xanh đen','Xám'],['Hồng','Đỏ'],['Nâu','Đỏ','Kem, be']];
  const same=near.some(g=>g.includes(whole)&&g.includes(top)),name=n[whole]>t*.25||same?whole:top,q=(L.filter(x=>x[0]===name||near.some(g=>g.includes(name)&&g.includes(x[0]))).reduce((a,x)=>a+x[1],0))/t;
  return {name,q};
}
const s2=cv(256,256),sx=s2.getContext('2d',{willReadFrequently:true});
async function clothes(img,p,all){
  const [x0,y0,x1,y1]=p.b,w=x1-x0,h=y1-y0,s=Math.max(w,h)*1.15,cx=(x0+x1)/2,cy=(y0+y1)/2,k=256/s;
  sx.fillStyle='#777';sx.fillRect(0,0,256,256);sx.imageSmoothingQuality='high';sx.drawImage(img,cx-s/2,cy-s/2,s,s,0,0,256,256);
  const d=sx.getImageData(0,0,256,256).data,t=new Float32Array(256*256*3);for(let i=0;i<65536;i++){t[i*3]=d[i*4]/255;t[i*3+1]=d[i*4+1]/255;t[i*3+2]=d[i*4+2]/255}
  const o=Object.values(await seg.run({[seg.inputNames[0]]:new ort.Tensor('float32',t,[1,256,256,3])}))[0].data;
  const bw=w*k,bh=h*k,X0=Math.max(0,128-bw/2),Y0=Math.max(0,128-bh/2),full=h/w>1.75,oth=all.filter(q=>q!==p&&inter(q.b,p.b)>0&&q.b[3]>p.b[3]-h*.02).map(q=>[(q.b[0]-cx)*k+128,(q.b[1]-cy)*k+128,(q.b[2]-cx)*k+128,(q.b[3]-cy)*k+128]);
  const up=[],lo=[],alt=[];let head=0,nb=0,cl=0;
  for(let y=Math.ceil(Y0);y<Math.min(256,Y0+bh);y+=2)for(let x=Math.ceil(X0);x<Math.min(256,X0+bw);x+=2){
    const i=y*256+x,u=(x-X0)/bw,v=(y-Y0)/bh;nb++;let c=0,m=-1e9;for(let j=0;j<6;j++)if(o[i*6+j]>m){m=o[i*6+j];c=j}
    if(c===1||c===2||c===3){head++;continue}
    if(oth.some(q=>x>q[0]&&x<q[2]&&y>q[1]&&y<q[3]))continue;
    const W=Math.exp(-((u-.5)**2)/.09),L=lab(d[i*4],d[i*4+1],d[i*4+2]);
    if(c===4||c===5){cl++;(full&&v>.58?lo:up).push([...L,W])}
    if(u>.25&&u<.75&&(full?v>.2&&v<.48:v>.52&&v<.95))alt.push([...L,W])}
  const share=cl/nb;let A=share>.09&&up.length>nb*.05?main(up):null,by=A?1:0;if(!A){A=main(alt)}
  const Q=full&&lo.length>nb*.05?main(lo):null;
  p.ao=A?A.name:'Chưa rõ';p.aoOk=!!(A&&by&&A.q>=.6);p.quan=Q&&Q.q>.5?Q.name:'';p.body=(cl+head)/nb;
}

/* ---------- chạy ---------- */
async function run(file,prog=()=>{}){
  prog(0,'Đang mở phần nhận dạng người');await load();const img=await open(file),T=tiles(img.width,img.height);let L=[];
  for(let i=0;i<T.length;i++){prog(i/T.length*.75,`Đang tìm người, phần ${i+1}/${T.length}`);L=L.concat(await tile(img,...T[i]));await tick()}
  let P=nms(L).filter(p=>p.s>=.3);
  for(let i=0;i<P.length;i++){prog(.75+i/P.length*.25,`Đang xem màu áo, người ${i+1}/${P.length}`);await clothes(img,P[i],P);await tick()}
  // hình cây, cột, đồ vật: không thấy tóc, da hay quần áo và điểm thấp thì bỏ
  P=P.filter(p=>p.s>=.5||p.body>.04||p.s>=.36);
  P.sort((a,b)=>(a.b[0]+a.b[2])-(b.b[0]+b.b[2]));
  return {w:img.width,h:img.height,img,people:P.map(p=>({b:p.b.map(v=>Math.round(v)),s:p.s,sure:p.s>=.5,ao:p.ao,aoOk:p.aoOk,quan:p.quan}))};
}
async function color(img,b,all){await load();const p={b};await clothes(img,p,(all||[]).map(x=>x));return p}
return {run,color,open,COL,load,nameOf,lab};
})();
