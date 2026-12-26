/* Màn hình ô "Yêu cầu": nhận câu, hiện phần mềm hiểu thế nào, kết quả, tải tệp; soát người trong ảnh */
window.YC=(()=>{
const $=id=>document.getElementById(id),esc=s=>GU.esc(s),low=s=>s.charAt(0).toLocaleLowerCase('vi')+s.slice(1);
let txt='',pick=null,H=null,R=[],photo={},run=null,adding='',show=6,sig='';const imgs=new Map();
const fold=s=>LV.fold(s.normalize('NFC'));
const wantsPhoto=()=>!!txt&&YCX.isPhoto({src:txt});
const kindOf=n=>/\.(jpe?g|png|webp|bmp|heic)$/i.test(n);
const ctx=()=>{const c={G:GU.G,bm:H.bm,dt:H.dt,Y:H.Y,all:H.all,photo:1,pick,per:window.KY&&KY.cur?KY.cur.per:null,kys:window.KY&&KY.list?KY.list.filter(k=>!KY.cur||k.id!==KY.cur.id):[],fileNames:[...new Set(H.src.map(e=>e.name))]};
  c.subset=ok=>YCX.sources({...c,G:GU.subset(ok),bm:H.bm.filter(u=>ok({name:u.file.split('/').pop(),kind:u.kind})),dt:H.dt.map(u=>{const o={...u};['kq','kh'].forEach(k=>{if(o[k]&&!ok({name:String(o[k].file).split('/').pop(),kind:'Excel'}))delete o[k]});return o})});return c};

/* ---------- ảnh có người ---------- */
const pk=e=>e.path+'|'+e.f.name+'|'+e.f.size,pics=a=>H.src.filter(e=>e.kind==='Ảnh'&&(!a||!a.files||a.files.includes(e.name))).flatMap(e=>(e.files||e.x.files||[e.x.f]).map(f=>({path:e.path,f,name:f.name})));
async function count(a){
  const L=pics(a).filter(e=>!photo[pk(e)]);if(!L.length||run)return;run=1;const my=txt;
  try{for(let i=0;i<L.length;i++){const e=L[i];$('yMsg').textContent='Đang mở ảnh…';const r=await DN.run(e.f,(p,m)=>{$('yMsg').textContent=(L.length>1?`Ảnh ${i+1}/${L.length}: `:'')+m});
      imgs.set(pk(e),r.img);photo[pk(e)]={name:e.name,w:r.w,h:r.h,people:r.people.map(p=>({b:p.b,s:Math.round(p.s*100)/100,st:p.sure?'ok':'?',ao:p.ao,q:p.aoOk?0:1,quan:p.quan}))};H.touch();if(txt!==my)break;draw()}}
  catch(e){$('yMsg').textContent='';H.toast(e.message||'Không đếm được người trong ảnh');photo._err=String(e.message||e);console.error(e)}
  run=null;$('yMsg').textContent='';draw();
}
async function img(k){if(imgs.has(k))return imgs.get(k);const e=pics().find(z=>pk(z)===k);if(!e)return null;const c=await DN.open(e.f);imgs.set(k,c);return c}
const live=p=>p.people.filter(x=>x.st!=='no'),pos=(p,x)=>{const c=(x.b[0]+x.b[2])/2/p.w;return c<.36?'bên trái':c>.64?'bên phải':'ở giữa'};
const num=p=>{let n=0;p.people.forEach(x=>x.n=x.st==='no'?0:++n)};
async function paint(cv,k,max=1400){const p=photo[k],im=await img(k);if(!im||!cv)return;const z=Math.min(1,max/im.width);cv.width=Math.round(im.width*z);cv.height=Math.round(im.height*z);const c=cv.getContext('2d');c.drawImage(im,0,0,cv.width,cv.height);const q=cv.width/(p.w),fs=Math.max(15,Math.round(cv.width/62),cv.clientWidth?Math.round(13*cv.width/cv.clientWidth):0);c.lineWidth=Math.max(2,cv.width/460);c.font=`700 ${fs}px "Segoe UI",Arial,sans-serif`;c.textBaseline='middle';
  p.people.forEach(x=>{if(x.st==='no')return;const [a,b,d,e]=x.b.map(v=>v*q),u=x.st==='?';c.strokeStyle=u?'#f5b400':'#12b04c';c.setLineDash(u?[8,6]:[]);c.strokeRect(a,b,d-a,e-b);const t=String(x.n)+(u?'?':''),w=c.measureText(t).width+8,h=fs*1.25;const y=b>=h?b-h:b;c.setLineDash([]);c.fillStyle=u?'#f5b400':'#0f7a3d';c.fillRect(a-1,y,w,h);c.fillStyle=u?'#1d1f22':'#fff';c.fillText(t,a+3,y+h/2+1)})}
const sw=n=>{const c=DN.COL.find(x=>x[0]===n);return `<i class="ysw" style="background:${c&&c[1]||'transparent'}"></i>`};
function sumP(ps){const g={};ps.forEach(p=>live(p).forEach(x=>{if(x.st==='?')return;(g[x.ao]=g[x.ao]||[]).push({p,x})}));return Object.entries(g).sort((a,b)=>(a[0]==='Chưa rõ')-(b[0]==='Chưa rõ')||b[1].length-a[1].length)}
const where=(l,many)=>{const c={};l.forEach(({p,x})=>{const k=many?p.name:pos(p,x);c[k]=(c[k]||0)+1});return Object.entries(c).map(([k,n])=>`${n} ${k}`).join(', ')};
const PH=(a)=>pics(a).map(pk).filter((k,i,L)=>photo[k]&&L.indexOf(k)===i);
function photoPack(r){ // cùng khuôn với các biểu khác để xuất Excel, Word
  const ks=PH(r.photo),ps=ks.map(k=>photo[k]);ps.forEach(num);const S=sumP(ps),ok=ps.reduce((a,p)=>a+live(p).filter(x=>x.st!=='?').length,0),un=ps.reduce((a,p)=>a+live(p).filter(x=>x.st==='?').length,0),many=ps.length>1;
  const recs=ps.flatMap(p=>live(p).map(x=>({T:{file:p.name,kind:'Ảnh'},org:'',name:`Người số ${x.n}`,v:[`Người số ${x.n}`,p.name,x.ao,x.quan||'',pos(p,x),1,x.st==='?'?'Chưa chắc là người, cần xem lại':x.q?'Màu áo cần xem lại':'']})));
  const P=YCX.mk({id:'anh',name:'Số người trong ảnh theo màu áo',cols:[{name:'Người',t:'t',key:1},{name:'Ảnh',t:'t'},{name:'Màu áo',t:'t'},{name:'Màu quần, váy',t:'t'},{name:'Vị trí trong ảnh',t:'t'},{name:'Số người'},{name:'Ghi chú',t:'t'}],recs,mainI:5,tabs:ps.map((p,i)=>({id:-900-i,file:p.name,kind:'Ảnh',title:'',rows:[],cols:[],map:{},D:[]}))});
  const rows=S.map(([n,l],i)=>({ty:'d',c:[i+1,n,l.length,ok?l.length/ok*100:null,l.map(({p,x})=>(many?`${p.name}: `:'')+x.n).join(', '),where(l,many)],rs:[]}));if(rows.length)rows.push({ty:'tot',c:['','TỔNG CỘNG',ok,100,'',''],rs:[],kids:rows.map((_,i)=>i)});
  P.fixV={kind:'anh',cols:[{name:'TT',t:'i'},{name:'Màu áo',t:'t'},{name:'Số người',t:'n'},{name:'Tỷ lệ (%)',t:'n',pct:true},{name:'Số ghi trên ảnh',t:'t'},{name:many?'Ở ảnh nào':'Vị trí trong ảnh',t:'t'}],rows,per:null,cut:0,unit:'',main:P.main,miss:'',n:ok};
  P.rem=[`Đếm được ${ok} người${many?` trong ${ps.length} ảnh`:' trong ảnh'}${un?`, chưa tính ${un} hình chưa chắc là người`:''}.`].concat(S.length>1?[`Nhiều nhất là áo màu ${low(S[0][0])} (${S[0][1].length} người).`]:[]);
  const qn=ps.reduce((a,p)=>a+live(p).filter(x=>x.q&&x.st!=='?').length,0);P.views=[['anh','Theo màu áo'],['ds','Từng người']];P.best='anh';P.issues=(un?[{lv:'warn',t:`${un} hình chưa chắc là người, chưa tính vào tổng`}]:[]).concat(qn?[{lv:'warn',t:`${qn} người ở xa, bị che hoặc thiếu sáng, màu áo cần xem lại`}]:[],[{lv:'info',t:'Người bị che khuất gần hết có thể chưa đếm được'}]);
  return {P,V:P.fixV,ks,ok,un,qn};
}
function photoHTML(r,i){
  const L=pics(r.photo);if(!L.length)return `<div class="yf"><p>Chưa có ảnh. Anh bấm "Chọn từng tệp" hoặc "Chụp ảnh", phần mềm đếm ngay khi nhận được ảnh.</p></div>`;
  const z=photoPack(r);if(!z.ks.length)return photo._err?`<div class="yf"><p>${esc(photo._err)}</p></div>`:'<p class="small">Đang đếm người trong ảnh, khoảng nửa phút một ảnh.</p>';
  const it=z.ks.flatMap(k=>photo[k].people.map((x,n)=>({k,n,x})).filter(o=>o.x.st!=='no')),q=it.filter(o=>o.x.st==='?'||o.x.q),card=o=>`<div class="yc1 ${o.x.st==='?'?'q':''}"><canvas data-yc="${esc(o.k)}" data-n="${o.n}" width="144" height="176"></canvas><div><b>Người số ${o.x.n}</b>${o.x.st==='?'?'<br><span class="small">Chưa chắc là người</span>':o.x.q?'<br><span class="small">Màu áo cần xem</span>':''}
    <select data-yao="${esc(o.k)}" data-n="${o.n}" aria-label="Màu áo người số ${o.x.n}">${DN.COL.map(c=>`<option ${c[0]===o.x.ao?'selected':''}>${c[0]}</option>`).join('')}</select><div class="row">${o.x.st==='?'||o.x.q?`<button class="pri" data-yok="${esc(o.k)}" data-n="${o.n}">Đúng</button>`:''}<button data-ynp="${esc(o.k)}" data-n="${o.n}">Bỏ</button></div></div></div>`;
  return `<div class="grm">${z.P.rem.map(x=>`<p>${esc(x)}</p>`).join('')}</div>
  <div class="box gtb"><table><thead><tr><th>TT</th><th>Màu áo</th><th class="n">Số người</th><th>${z.ks.length>1?'Ở ảnh nào':'Vị trí trong ảnh'}</th><th>Số ghi trên ảnh</th></tr></thead><tbody>${z.V.rows.map(x=>`<tr class="${x.ty==='tot'?'tot':''}"><td>${x.c[0]}</td><td>${x.ty==='tot'?'':sw(x.c[1])}${esc(x.c[1])}</td><td class="n">${x.c[2]}</td><td>${esc(x.c[5])}</td><td>${esc(x.c[4])}</td></tr>`).join('')}</tbody></table></div>
  ${z.ks.map(k=>`<div style="margin-top:14px">${z.ks.length>1?`<p><b>${esc(photo[k].name)}</b>: ${live(photo[k]).filter(x=>x.st!=='?').length} người</p>`:''}<div class="yp yps ${adding===k?'add':''}"><canvas data-yp="${esc(k)}" role="img" aria-label="Ảnh đã khoanh từng người"></canvas></div><div class="row"><button data-yadd="${esc(k)}" aria-pressed="${adding===k}">${adding===k?'Bấm vào người bị sót trên ảnh':'Thêm người bị sót'}</button><span class="small">Khung xanh: đã đếm. Khung vàng: chưa chắc.</span></div></div>`).join('')}
  ${q.length?`<h3 style="margin-top:16px">${q.length} người cần Anh xem lại</h3><div class="ycs">${q.slice(0,show*4).map(card).join('')}</div>${q.length>show*4?'<button data-ymore="1">Xem thêm</button>':''}`:''}
  ${it.length>q.length?`<details class="gx" data-yd="${i}"><summary>Sửa màu áo ${it.length-q.length} người còn lại</summary><div class="ycs">${it.filter(o=>!q.includes(o)).map(card).join('')}</div></details>`:''}
  <p class="small">Chỉ đếm người và xem màu quần áo, không nhận diện là ai. Ảnh được xử lý ngay trên máy này.</p>`;
}
async function photoPaint(){for(const c of document.querySelectorAll('#yV [data-yp]'))await paint(c,c.dataset.yp);
  for(const c of document.querySelectorAll('#yV [data-yc]')){const p=photo[c.dataset.yc],x=p&&p.people[+c.dataset.n],im=x&&await img(c.dataset.yc);if(!im||!c.isConnected)continue;const [a,b,d,e]=x.b,w=d-a,h=e-b,s=Math.max(w/144,h/176)*1.12;c.getContext('2d').drawImage(im,(a+d)/2-72*s,(b+e)/2-88*s,144*s,176*s,0,0,144,176)}}

/* ---------- vẽ kết quả ---------- */
const packs=r=>r.fail?[]:r.photo?(z=>z.ks.length?[{P:z.P,V:z.V,ks:z.ks,photo:1}]:[])(photoPack(r)):r.all?GU.G.topics.map(P=>({P,V:GOM.view(P,P.best,{hide:new Set(P.cols.filter(c=>P.lead.has(BM07.nd(c.show))).map(c=>c.i))})})):r.many?r.many:[{P:r.P,V:r.V,chart:r.chart}];
const spec=x=>{if(x.chart===0||x.photo)return null;if(x.P.lv)return GU.spec(x.P,x.V);const V={...x.V,rows:x.V.rows.filter(r=>r.ty==='d'||r.ty==='tot'||V0(x)&&r.ty==='g')};if(x.V.kind==='ds'&&x.V.rows.length>40)return null;try{return GU.spec(x.P,V)}catch{return null}},V0=x=>x.V.rows.some(r=>r.ty==='tot'&&r.kids&&r.kids.some(i=>x.V.rows[i]&&x.V.rows[i].ty==='g'));
function draw(){
  const el=$('yV');$('yNo').classList.toggle('hide',!txt);if(!txt){el.classList.add('hide');el.innerHTML='';return}
  const op=[...el.querySelectorAll('details[data-yd]')].filter(d=>d.open).map(d=>d.dataset.yd);el.classList.remove('hide');
  el.innerHTML=`<h2>Kết quả theo yêu cầu</h2>`+R.map((r,i)=>{const L=r.photo?[]:packs(r),has=r.photo?PH(r.photo).length:L.length,o=r.out||{};
    return `<div class="yr"><p class="yq">${esc(r.q)}</p>
    ${r.U.length?`<dl class="yu">${r.U.map(u=>`<dt>${esc(u.l)}</dt><dd>${esc(u.t)}</dd>`).join('')}</dl>`:''}
    ${r.warn.length?`<div class="yw"><b>Phần chưa làm được</b>${r.warn.map(w=>`<p>${esc(w)}.</p>`).join('')}</div>`:''}
    ${r.fail?`<div class="yf"><b>Chưa lập được kết quả</b><p>${esc(r.fail)}</p>${r.names&&r.names.length?`<p class="small">Đang có số liệu về: ${r.names.map(esc).join('; ')}.</p>`:''}</div>`:''}
    ${r.photo?photoHTML(r,i):L.map(x=>`${L.length>1?`<h3 style="margin-top:14px">${esc(x.P.name)}</h3>`:''}<div class="grm">${GOM.remarks(x.P).map(t=>`<p>${esc(t)}</p>`).join('')}</div>${x.V.unit?`<p class="small gdv">Đơn vị tính: ${esc(x.V.unit)}</p>`:''}<div class="box gtb">${x.V.rows.length?GU.tab(x.V):'<p class="small" style="padding:12px">Không có dòng nào khớp điều kiện.</p>'}</div>${x.V.miss?`<p class="note small">${esc(x.V.miss)}</p>`:''}${GU.chart(spec(x))}`).join('')}
    ${r.alt&&r.alt.length&&!r.many?`<p class="small">Nội dung này cũng có ở: ${r.alt.map(a=>`<button data-ypick="${esc(a.id)}">${esc(a.name)}</button>`).join(' ')}</p>`:''}
    ${has?`<div class="row" style="margin-top:14px"><button data-yx="${i}" class="${o.word&&!o.excel?'':'pri'}">Tải Excel</button><button data-yw="${i}" class="${o.excel&&!o.word?'':'pri'}">Tải báo cáo Word</button></div>`:''}</div>`}).join('');
  op.forEach(k=>{const d=el.querySelector(`details[data-yd="${k}"]`);if(d)d.open=true});if(R.some(r=>r.photo))photoPaint();
}
function calc(){if(!txt||!H){R=[];return}try{R=YCX.ask(txt,ctx())}catch(e){console.error(e);R=[{q:txt,U:[],warn:[],out:{},fail:'Phần mềm chưa xử lý được câu này. Anh viết ngắn lại giúp, mỗi dòng một yêu cầu.'}]}}
function render(h){H=h;const busy=h.busy();
  const s=busy?[]:h.src.length?YCX.samples(ctx()):[];if(h.src.some(e=>e.kind==='Ảnh')||!h.src.length)s.push('Đếm số người trong ảnh, phân loại theo màu quần áo');$('yEx').innerHTML=s.map(x=>`<button data-yex="${esc(x)}">${esc(x)}</button>`).join('');
  if(busy&&txt&&!wantsPhoto())return;calc();draw();const r=R.find(r=>r.photo);if(r)count(r.photo)}
async function go(){
  txt=$('yTxt').value.trim();pick=null;delete photo._err;if(!H)return;if(!txt){R=[];draw();H.touch();return}
  if(H.busy()&&!wantsPhoto()){H.toast('Phần mềm đang đọc tệp, xong sẽ tự thực hiện yêu cầu');return}
  calc();draw();H.touch();$('yV').scrollIntoView({behavior:'smooth',block:'start'});
  const st=R.find(r=>r.style);if(st){$('bStyle').value=st.style}
  const ph=R.find(r=>r.photo);if(ph){await count(ph.photo);return}
  // nêu rõ cần tệp gì và không vướng phần nào thì tải luôn
  const w=R.filter(r=>!r.fail),clean=w.length===R.length&&!R.some(r=>r.warn.length);if(clean&&w.some(r=>r.out.excel))await out(w,'x');if(clean&&w.some(r=>r.out.word))await out(w,'w');else if(!clean&&w.some(r=>r.out.word||r.out.excel))H.toast('Còn phần chưa làm được, Anh xem lại rồi bấm tải tệp');
}
async function out(rs,k){
  const L=[];for(const r of rs)for(const x of packs(r)){let chart=x.photo?null:GU.png(spec(x));if(x.photo){const c=document.createElement('canvas');await paint(c,x.ks[0],1200);chart={png:c.toDataURL('image/png').split(',')[1],w:c.width,h:c.height}}L.push({P:x.P,V:x.V,chart})}
  if(!L.length)return;const I=H.info(),nm=L.length>1?'Ket_qua_theo_yeu_cau':GU.fn(L[0].P.name),ph=L.every(x=>x.P.id==='anh');
  try{if(k==='x'){if(!window.ExcelJS)throw new Error('chưa tải được thư viện Excel');const wb=GOMX.xlsx(ExcelJS,L,{all:L.length>1,org:I.org||$('bOrg').value,files:H.src.length,cross:null,fixed:[],drop:[]});await H.save(`${nm}_${H.stamp()}.xlsx`,new Uint8Array(await wb.xlsx.writeBuffer()))}
    else{if(!window.docx)throw new Error('chưa tải được thư viện Word');const b=I.org!=null?I:{formal:$('bStyle').value==='f',org:$('bOrg').value,top:$('bTop').value,recv:$('bRecv').value,sign:$('bSign').value};await H.save(`Bao_cao_${nm}_${H.stamp()}.docx`,await GOMX.docx(window.docx,L,ph?{...b,intro:`Từ ${L[0].P.tabs.length} ảnh đã chụp, {org} tổng hợp số người và màu quần áo như sau:`,noTask:1,okText:'Các hình trong ảnh đều nhận rõ, không có người cần xem lại.'}:b))}}
  catch(e){H.toast(`Lỗi tạo ${k==='x'?'Excel':'Word'}: ${e.message}`);console.error(e)}
}
document.addEventListener('click',e=>{const t=e.target.closest('button,[data-yp]');if(!t)return;const d=t.dataset;
  if(t.id==='yGo')return go();if(t.id==='yNo'){txt='';$('yTxt').value='';R=[];adding='';draw();H&&H.touch();return}
  if(d.yex!=null){$('yTxt').value=d.yex;return go()}if(d.ypick!=null){pick=d.ypick;calc();return draw()}
  if(d.yx!=null)return out([R[+d.yx]],'x');if(d.yw!=null)return out([R[+d.yw]],'w');if(d.ymore){show+=6;return draw()}
  if(d.yadd!=null){adding=adding===d.yadd?'':d.yadd;return draw()}
  const k=d.yok||d.ynp;if(k){const x=photo[k].people[+d.n],y=scrollY;if(d.yok){x.st='ok';x.q=0}else x.st='no';H.touch();draw();scrollTo(0,y);return}
  if(d.yp&&adding===d.yp)addAt(e,t)});
async function addAt(e,cv){const k=cv.dataset.yp,p=photo[k],r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*p.w,y=(e.clientY-r.top)/r.height*p.h,L=live(p).map(o=>[o.b[2]-o.b[0],o.b[3]-o.b[1],Math.hypot((o.b[0]+o.b[2])/2-x,(o.b[1]+o.b[3])/2-y)]).sort((a,b)=>a[2]-b[2])[0],w=L?L[0]:p.w*.06,h=L?L[1]:p.w*.1;
  const b=[Math.max(0,x-w/2),Math.max(0,y-h/2),Math.min(p.w,x+w/2),Math.min(p.h,y+h/2)].map(Math.round);let c={ao:'Chưa rõ'};try{c=await DN.color(await img(k),b,live(p))}catch{}p.people.push({b,s:1,st:'ok',ao:c.ao,q:1,quan:c.quan||'',tay:1});H.touch();const Y=scrollY;draw();scrollTo(0,Y)}
document.addEventListener('change',e=>{const d=e.target.dataset;if(d&&d.yao!=null){const x=photo[d.yao].people[+d.n];x.ao=e.target.value;x.q=0;H.touch();const y=scrollY;draw();scrollTo(0,y)}});
$('yTxt').addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();go()}});
$('yTxt').addEventListener('change',()=>{if(!H||!H.src.length)txt=$('yTxt').value.trim()});
return {render,wantsPhoto(){if($('yTxt').value.trim()&&!txt)txt=$('yTxt').value.trim();return wantsPhoto()},state:()=>({txt,pick,photo:Object.fromEntries(Object.entries(photo).filter(([k])=>k!=='_err').map(([k,p])=>[k,{...p,people:p.people.map(({n,...x})=>x)}]))}),
  setState(s){if(!s)return;txt=s.txt||'';pick=s.pick??null;photo=JSON.parse(JSON.stringify(s.photo||{}));$('yTxt').value=txt},clear(){pick=null;photo={};imgs.clear();R=[];adding='';draw()},get R(){return R},get photo(){return photo}};
})();
