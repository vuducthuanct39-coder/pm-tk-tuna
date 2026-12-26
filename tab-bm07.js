{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=v=>v==null||v===''?'':Number(v).toLocaleString('vi-VN',{maximumFractionDigits:0});
const pct=(a,b)=>b?(a/b*100).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'';
const toast=(m)=>{const e=$('toast');e.textContent=m;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',4000)};
const B=window.BM07;
const U=[];          // các đơn vị đã đọc
const N=window.NGUON;
const SRC=[];        // mọi tệp đã nạp: loại, nhận ra biểu gì, trạng thái
const Q=[];          // bản scan, ảnh chờ nhận dạng
let qRun=false,qStop=false;
const DTM={};        // đấu thầu BM 10, BM 11 theo thư mục đơn vị
const DTP=window.DauThau?DauThau(B):null;
const DTL=()=>Object.values(DTM).filter(u=>u.kq||u.kh);
const isDT=n=>/dau thau|tiep thi|bm ?1[01]\b/.test(B.nd(n))&&!/^~\$/.test(n);
let sample=null,dl=null,uid=0,mapFor=null;
const offOK=()=>!sample&&!!(window.OCRX&&OCRX.ready());
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bm07_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bm07_'+k,JSON.stringify(v))}catch{}}};
const fixes=store.get('fixes',{});   // ô đã sửa, đã xác nhận theo tệp
const memo=store.get('units',{});   // tên, ĐVT, ghép cột đã sửa theo thư mục

const isBM=n=>{const s=B.nd(n);return /bm\s*-?\s*0?7\b|bm0?7|danh muc cong trinh/.test(s)&&!/^~\$/.test(n)};
const folderOf=p=>{const a=p.split('/').filter(Boolean);if(a.length>2)return a[1];return a.length>1&&B.unitInfo(a[0]).i!==999?a[0]:''};
const base=p=>p.split('/').pop();
const dirOf=p=>p.split('/').slice(0,-1).join('/');
const RANK={'Excel':4,'Word':3,'PDF':3,'PDF scan':1,'Ảnh':1};
const unitKey=u=>{const i=B.unitInfo(u.folder||'',u.folder?'':u.name).i;return i!==999?'u'+i:(u.folder||u.file)};
const cleanFolder=f=>f.replace(/^[\d.\-\s]+/,'').trim();
const years=()=>({Y0:+$('bY1').value-1,Y1:+$('bY1').value,Y2:+$('bY2').value});

/* ---------- nạp tệp ---------- */
async function walkEntry(entry,path,out){
  if(entry.isFile){await new Promise(r=>entry.file(f=>{out.push({f,path:path+f.name});r()},r));return}
  if(entry.isDirectory){
    const rd=entry.createReader();let batch;
    do{batch=await new Promise(r=>rd.readEntries(r,()=>r([])));for(const e of batch)await walkEntry(e,path+entry.name+'/',out)}while(batch.length);
  }
}
const wait0=()=>new Promise(r=>setTimeout(r,0));
function src(x,o={}){const e={id:++uid,path:x.path,name:x.f.name,kind:N.kind(x.f.name),role:'',state:'busy',msg:'Đang đọc',x,...o};SRC.push(e);return e}
const addFiles=list=>window.KY?KY.add(list):load(list);
/* bỏ một tệp khỏi phần đang mở */
function dropPath(p){for(let i=SRC.length-1;i>=0;i--)if(SRC[i].path===p){const o=SRC[i];SRC.splice(i,1);GU.removeFile(p);for(let j=U.length-1;j>=0;j--)if(U[j].file===p||U[j].file.startsWith(p+' ('))U.splice(j,1);const q=Q.findIndex(z=>z.s===o);if(q>=0)Q.splice(q,1)}
  Object.keys(DTM).forEach(k=>{const u=DTM[k];['kq','kh'].forEach(z=>{if(!u[z])return;const l=[];for(let q=u[z];q;q=q.prev)if(q.file!==p)l.push(q);l.forEach((q,i)=>{q.prev=l[i+1]||null;q.sup=q.prev?q.prev.file:''});if(l.length)u[z]=l[0];else delete u[z]});if(!u.kq&&!u.kh)delete DTM[k]})}
async function load(list,o={}){
  const bt=list.length?list[0].batch||0:0;
  const old=list.filter(x=>/\.(doc|rtf|ppt|pptx)$/i.test(x.f.name)&&!N.skip(x.f.name));
  list=list.filter(x=>N.kind(x.f.name)&&!N.skip(x.f.name));
  // nạp lại đúng tệp cũ thì thay bản cũ
  list.forEach(x=>dropPath(x.path));
  if(!list.length){toast(old.length?'Tệp Word đời cũ (.doc): Anh mở bằng Word, lưu thành .docx rồi nạp lại':'Không thấy tệp Excel, Word, PDF hoặc ảnh nào');return}
  old.forEach(x=>{for(let i=SRC.length-1;i>=0;i--)if(SRC[i].path===x.path)SRC.splice(i,1);src(x,{kind:/\.(doc|rtf)$/i.test(x.f.name)?'Word':'Khác',state:'err',msg:'Định dạng cũ, Anh mở tệp rồi lưu thành .docx, sau đó nạp lại'})});
  const few=o.few??list.length<=15;           // chọn ít tệp: xét nội dung từng tệp, không dựa vào tên
  $('bBar').classList.remove('hide');let done=0;
  const prog=(n,m)=>{$('bMsg').textContent=o.open?`Đang mở số liệu ${o.open}: ${m.replace(/^Đang (đọc|sàng lọc) /,'')}`:m;$('bBar').firstElementChild.style.width=(n*100)+'%'};
  const xl=list.filter(x=>N.isX(x.f.name)),docs=list.filter(x=>N.isW(x.f.name)||N.isP(x.f.name)),pics=list.filter(x=>N.isI(x.f.name));
  const main=xl.filter(x=>few?!isDT(x.f.name):isBM(x.f.name)),others=new Map();
  for(const x of main){
    prog(done++/list.length,`Đang đọc ${base(x.path)}`);await wait0();const e=src(x);
    try{await readUnit(x);e.role='BM 07';e.state='ok';e.msg='Đã đọc'}
    catch(err){SRC.splice(SRC.indexOf(e),1);if(isBM(x.f.name))e.bad=err.message||String(err);others.set(x,e.bad)}
  }
  // thư mục chưa có tệp BM 07 riêng: tìm sheet "BM 07" trong các tệp Excel khác của đơn vị (vd. Cty 665)
  const have=()=>new Set(U.filter(u=>!u.err&&(u.batch||0)>=bt).map(u=>u.folder).filter(Boolean));
  if(!few){let h=have();
    for(const x of xl.filter(x=>!isBM(x.f.name)&&!/dau thau|bm ?1\d|bm ?0?[1-689]\b|tong ?hop|ra ?soat|quan so|tien luong|ld ?tl|nld/.test(B.nd(x.f.name))&&x.f.size<15e6)){if(h.has(folderOf(x.path)))continue;
      try{const wb=XLSX.read(await x.f.arrayBuffer(),{type:'array',bookSheets:true});if(!wb.SheetNames.some(n=>/^bm ?0?7\b/.test(B.nd(n).trim())))continue;
        prog(done/list.length,`Đang đọc ${base(x.path)}`);await readUnit(x);src(x,{role:'BM 07',state:'ok',msg:'Đã đọc'});h=have()}catch(e){}}}
  await readBids(list,few);
  // mọi trang Excel còn lại: tìm bảng số liệu bất kỳ
  for(const x of xl){const e=SRC.find(z=>z.path===x.path)||src(x);prog(done/list.length,`Đang sàng lọc ${base(x.path)}`);await wait0();
    if(x.f.size>30e6){if(e.state!=='ok'){e.state='err';e.msg='Tệp lớn hơn 30 MB, chưa đọc'}continue}
    try{const u=U.find(z=>z.file===x.path&&z.wb),wb=u?u.wb:XLSX.read(await x.f.arrayBuffer(),{type:'array',cellDates:true});rest(wb,x,e,'Excel',usedSheets(wb,x.path))}
    catch(err){e.state='err';e.msg=/password|encrypt/i.test(err.message||'')?'Tệp có mật khẩu, chưa mở được':'Tệp hỏng hoặc không đúng định dạng';console.error(err)}
    if(e.state==='none'&&others.get(x))e.msg='Tên tệp là BM 07 nhưng '+others.get(x).replace(/^Không/,'không')}
  // Word, PDF
  for(const x of docs){
    done++;const f=folderOf(x.path),named=isBM(x.f.name)||isDT(x.f.name),kind=N.kind(x.f.name);
    if(!few&&f&&have().has(f)&&isBM(x.f.name)){src(x,{role:'BM 07',state:'skip',msg:'Đã có bản Excel của đơn vị'});continue}
    if(!few&&isDT(x.f.name)&&DTM[f]&&DTM[f].kq&&DTM[f].kh&&(DTM[f].kq.batch||0)>=bt){src(x,{role:'BM 10, 11',state:'skip',msg:'Đã có bản Excel của đơn vị'});continue}
    prog(done/list.length,`Đang đọc ${base(x.path)}`);await wait0();const e=src(x);
    try{
      if(kind==='Word'){const S=await N.readWord(x.f);if(!take(S,x,e,'Word')){
          if(S.imgs.length)hold(e,S.imgs.map(b=>async()=>b),'Ảnh',few||named)}}
      else{const pdf=await N.openPdf(x.f);
        if(await N.pdfScan(pdf)){e.kind='PDF scan';e.pages=pdf.numPages;hold(e,N.pdfImages(pdf),'PDF scan',few||named)}
        else{const S=await N.readPdfText(pdf,m=>prog(done/list.length,`${base(x.path)}: ${m}`));take(S,x,e,'PDF')}}
    }catch(err){e.state='err';e.msg=/Invalid PDF|corrupt|zip|central directory|password/i.test(err.message||'')?(/password/i.test(err.message)?'Tệp có mật khẩu, chưa mở được':'Tệp hỏng hoặc không đúng định dạng'):'Không đọc được: '+(err.message||err);console.error(err)}
  }
  // ảnh: các ảnh cùng thư mục, cùng lần chọn là các trang nối tiếp
  const G={};pics.filter(x=>!x.files).forEach(x=>(G[dirOf(x.path)]=G[dirOf(x.path)]||[]).push(x));
  Object.values(G).concat(pics.filter(x=>x.files).map(x=>{const l=x.files.map(f=>({f,path:(dirOf(x.path)?dirOf(x.path)+'/':'')+f.name,batch:x.batch}));l[0].ocr=x.ocr;l[0].path=x.path;return l})).forEach(l=>{if(l.length>1)l.sort((a,b)=>a.f.name.localeCompare(b.f.name,'vi',{numeric:true}));const f=folderOf(l[0].path),named=l.some(x=>isBM(x.f.name)||isDT(x.f.name));
    if(f&&have().has(f)&&!few&&l.every(x=>isBM(x.f.name))){src(l[0],{role:'BM 07',state:'skip',msg:'Đã có bản Excel của đơn vị'});return}
    if(l.length>1)l[0].files=l.map(x=>x.f);
    const e=src(l[0],{name:l.length>1?`${l.length} ảnh: ${l[0].f.name} … ${l[l.length-1].f.name}`:l[0].f.name,files:l.map(x=>x.f)});if(window.YC&&YC.wantsPhoto()&&!named&&!l[0].ocr){e.imgs=l.map(x=>async()=>x.f);e.state='none';e.role='';e.photo=1;e.msg='Ảnh để đếm người, không đọc số liệu';return}hold(e,l.map(x=>async()=>x.f),'Ảnh',few||named)});
  $('bBar').classList.add('hide');dedupe();
  $('bMsg').textContent='';if(old.length)toast(`${old.length} tệp Word đời cũ (.doc) chưa đọc được, Anh lưu thành .docx rồi nạp lại`,7000);
  render();if(offOK()||Q.some(q=>q.s.x.ocr))runQueue();
}
/* thư mục lớn: bản scan, ảnh không mang tên biểu thì chờ Anh bấm, tránh đọc hàng trăm trang không cần */
function hold(e,imgs,kind,now){if(now||e.x.ocr||SRC.filter(z=>z.state==='wait').reduce((a,z)=>a+(z.imgs?z.imgs.length:0),0)+imgs.length<=12)queue(e,imgs,kind);else{e.kind=kind;e.imgs=imgs;e.state='wait';e.msg=`${imgs.length} trang, chưa đọc`}}
/* trang đã dùng cho mẫu BM 07, 10, 11 (kể cả các trang BM 07 khác trong cùng tệp) */
function usedSheets(wb,path){const o=U.filter(u=>u.file===path&&!u.err).flatMap(u=>[u.sheet].concat((u.sheets||[]).filter(n=>n!==u.sheet&&bmSheet(wb,n))));DTL().forEach(d=>['kq','kh'].forEach(k=>{if(d[k]&&d[k].file===path)o.push(d[k].sheet)}));return o}
/* trang có tên hoặc tiêu đề của mẫu BM 07; trang phụ lục khung gần giống thì vẫn coi là bảng khác */
function bmSheet(wb,n){if(/bm ?0?7|danh muc/.test(B.nd(n)))return true;const w=wb.Sheets[n];if(!w||!w['!ref'])return true;return (XLSX.utils.sheet_to_json(w,{header:1,defval:'',range:0,blankrows:false}).slice(0,10)||[]).some(r=>r.some(c=>/danh muc cong trinh/.test(B.nd(String(c)))||/bm ?[:.]? ?0?7\b/.test(B.nd(String(c)))))}
/* phần còn lại của tệp: đưa vào bộ tự nhận biểu */
function rest(wb,x,e,kind,used,S){
  const q=GU.add(wb,x,kind,used,S),lv=S&&kind!=='Excel'?GU.addText(S,x,kind,folderOf(x.path)):{n:0};
  if(lv.n){e.lvn=(e.lvn||0)+lv.n;e.lvw=(e.lvw||0)+lv.w}
  if(q.n){if(e.state==='ok'&&e.role&&e.role!=='Bảng số liệu')e.msg+=`, thêm ${q.n} bảng khác`;else{e.role='Bảng số liệu';e.state='ok';e.msg=`${q.n} bảng`;e.gen=1}}
  else if(e.lvn&&(e.state!=='ok'||e.role==='Lời văn')){e.role='Lời văn';e.state='ok';e.msg=''}
  else if(e.state!=='ok'){e.role='';e.state='none';const t=(S&&S.text||'').trim();if(t)e.text=t;e.msg=kind==='Ảnh'||kind==='PDF scan'?'Không thấy bảng số liệu trong ảnh':t?((t.match(/\d[\d.,]*\s*(triệu|tỷ|đồng|người|%|công trình|gói|vụ|lớp)/gi)||[]).length>3?'Có con số trong lời văn nhưng không nhận ra chỉ tiêu nào':'Văn bản, không có bảng số liệu'):q.cells?'Không có bảng số liệu nhận ra được':'Tệp trống'}
  if(lv.n)e.msg=e.msg.replace(/(, )?\d+ số liệu trong lời văn.*$/,'')+`${e.msg.replace(/(, )?\d+ số liệu trong lời văn.*$/,'')?', ':''}${e.lvn} số liệu trong lời văn`+(e.lvw?` (${e.lvw} số cần xem)`:'');
  return q.n;
}
function queue(e,imgs,kind){e.kind=kind;e.imgs=imgs;e.state='wait';e.msg=`${imgs.length} trang, chờ nhận dạng`;Q.push({s:e,imgs})}
/* đưa bảng đọc được vào đúng chỗ: BM 07, hoặc đấu thầu BM 10, 11 */
function take(S,x,e,kind){
  const c=B.pickSheets(S.wb,XLSX);let ok=false;
  if(c.length){const u=makeUnit({wb:S.wb,file:x.path,folder:folderOf(x.path),mtime:x.f.lastModified,kind,meta:S.meta,pages:S.pages,text:S.text,size:x.f.size,batch:x.batch||0,ocr:kind==='PDF scan'||kind==='Ảnh',warn:S.warn},c);
    if(u.recs.length&&fits(u)){U.push(u);e.role='BM 07';e.uid=u.id;e.msg=`${u.recs.length} công trình`+(u.ocr&&u.todo.length?`, ${u.todo.length} ô cần soát`:'');ok=true}}
  if(!ok&&DTP){const n=takeBids(S.wb,x,S);if(n){e.role='BM 10, 11';e.msg=`${n} gói thầu`;ok=true}}
  if(ok)e.state='ok';return !!rest(S.wb,x,e,kind,usedSheets(S.wb,x.path),S)||ok;
}
/* đúng khung BM 07 mới dùng mẫu BM 07; danh mục công trình ngắn, ít cột thì là biểu khác */
const filled=u=>u.recs.some(r=>B.KEYS.some((k,i)=>B.COLS[i].t==='n'&&typeof r[k]==='number'&&r[k]));
const fits=u=>!u.ocr&&!filled(u)?false:u.ocr||isBM(u.file)||/bm ?0?7/.test(B.nd(u.sheet))||Object.values(u.p.map).filter(v=>v!=null).length>=12;
function takeBids(wb,x,S){
  const p=DTP.pickSheets(wb,XLSX,years());if(!p.kq&&!p.kh)return 0;
  const fo=folderOf(x.path)||x.f.name,nm=B.unitInfo(fo,S&&S.text?S.text.slice(0,400):'').name||cleanFolder(fo).replace(/\.\w+$/,'');let n=0;
  const u=DTM[fo]||(DTM[fo]={name:nm,folder:folderOf(x.path)||nm});
  for(const k of ['kh','kq'])if(p[k]&&(!u[k]||(u[k].batch||0)<(x.batch||0))){const other=u.kh&&!/mac dinh/.test(B.nd(u.kh.scale.unit))?u.kh.scale:null;const r=DTP.parseSheet(wb.Sheets[p[k].name],XLSX,k,{defScale:other});if(r&&r.recs.length){u[k]={sheet:p[k].name,file:x.path,batch:x.batch||0,prev:u[k]||null,sup:u[k]?u[k].file:'',...r};n+=r.recs.length}}
  if(!u.kq&&!u.kh)delete DTM[fo];return n;
}
async function runQueue(){
  if(qRun)return;qRun=true;qStop=false;
  while(Q.length&&!qStop){const qi=offOK()?0:Q.findIndex(z=>z.s.x.ocr);if(qi<0)break;const q=Q.splice(qi,1)[0],e=q.s;e.state='busy';let last=0;
    try{const pages=e.x.ocr&&e.x.ocr.length?N.keepOcr(e.x.ocr):await N.readOcr(q.imgs,m=>{e.msg=m;const t=Date.now();if(t-last>250){last=t;const el=document.querySelector(`[data-sm="${e.id}"]`);if(el)el.textContent=m}});
      if(!e.x.ocr){e.x.ocr=N.keepOcr(pages);if(window.KY)KY.ocr(e.x,e.path)}
      // tách bộ ảnh thành từng báo cáo: trang có tên biểu ở đầu mở một báo cáo mới
      const sets=[],own=p=>e.kind==='Ảnh'&&(!p.rows||!BANG.tables((p.head||[]).map(t=>[t]).concat(p.rows),[],{file:''}).length?2:(p.head||[]).some(t=>/bao cao|tong hop|danh sach|thong ke|tinh hinh|bieu|thang|quy|nam 20/.test(B.nd(t)))&&!B.findHeader(p.rows)?1:0);let prev=0;pages.forEach((p,i)=>{p.i=i;const t=B.nd((p.head||[]).join(' ')),o=own(p),tx=o===2&&prev===2&&!/cong hoa xa hoi|kinh gui|^\W*(bao cao|to trinh|thong bao)/.test(B.nd((p.text||'').slice(0,400))),cut=!tx&&(o===1||prev===2||o===2&&!(p.rows&&p.rows.length>3));prev=o;if(!sets.length||cut||(e.kind==='Ảnh'&&B.findHeader(p.rows)&&/danh muc|bao cao|dvt|don vi tinh/.test(t)))sets.push([]);sets[sets.length-1].push(p)});
      let n=0,bads=0;
      for(const s of sets){const S=await N.finish(s,true),x={...e.x},f=e.files&&e.files[s[0].i];if(f)x.f=f;if(sets.length>1)x.path=e.x.path+` (báo cáo ${++n})`;else n++;if(!take(S,x,e,e.kind))bads++}
      if(sets.length>1&&e.state==='ok'&&e.gen)e.msg=`${sets.length-bads} báo cáo`+(bads?`, ${bads} ảnh không có bảng số liệu`:'');
    }catch(err){e.state='err';e.msg='Không nhận dạng được: '+(err.message||err);console.error(err)}
    dedupe();render();
  }
  qRun=false;render();
}
/* đấu thầu: BM 10 kết quả năm Y1, BM 11 kế hoạch năm Y2 */
async function readBids(list,few){
  if(!DTP)return;
  const Y=years();
  const xl=list.filter(x=>/\.(xlsx?|xlsm)$/i.test(x.f.name)&&!/^~\$/.test(x.f.name)&&x.f.size<15e6&&!/tong ?hop|ra ?soat/.test(B.nd(x.f.name)));
  const order=xl.filter(x=>isDT(x.f.name)).concat(xl.filter(x=>!isDT(x.f.name)));
  for(const x of order){
    const fo=folderOf(x.path)||x.f.name,own=isDT(x.f.name);let u=DTM[fo];
    const bt=x.batch||0,ok=k=>u&&u[k]&&(u[k].batch||0)>=bt;if(ok('kq')&&ok('kh'))continue;
    if(!own&&(ok('kq')||ok('kh')))continue;
    try{
      const buf=await x.f.arrayBuffer();
      if(!own&&!few){const h=XLSX.read(buf,{type:'array',bookSheets:true});if(!h.SheetNames.some(n=>/bm ?1[01]\b|dau thau|tiep thi/.test(B.nd(n))))continue}
      $('bMsg').textContent=`Đang đọc biểu đấu thầu: ${x.f.name}`;await new Promise(r=>setTimeout(r,0));
      const wb=XLSX.read(buf,{type:'array'});const p=DTP.pickSheets(wb,XLSX,Y);
      if(!p.kq&&!p.kh)continue;
      u=DTM[fo]||(DTM[fo]={name:B.unitInfo(fo).name||cleanFolder(fo),folder:fo});
      for(const k of ['kh','kq'])if(p[k]&&!(u[k]&&(u[k].batch||0)>=bt)){
        const other=u.kh&&!/mac dinh/.test(B.nd(u.kh.scale.unit))?u.kh.scale:null;
        const r=DTP.parseSheet(wb.Sheets[p[k].name],XLSX,k,{defScale:other});
        if(r&&r.recs.length)u[k]={sheet:p[k].name,file:x.path,batch:bt,prev:u[k]||null,sup:u[k]?u[k].file:'',...r};
      }
      if((u.kq&&u.kq.file===x.path)||(u.kh&&u.kh.file===x.path)){if(!SRC.some(e=>e.path===x.path))src(x,{role:'BM 10, 11',state:'ok',msg:'Đã đọc'})}else if(!u.kq&&!u.kh)delete DTM[fo];
    }catch(e){console.error(e)}
  }
}
async function readUnit(x){
  const wb=XLSX.read(await x.f.arrayBuffer(),{type:'array',cellDates:true});
  const cands=B.pickSheets(wb,XLSX);
  if(!cands.length)throw new Error('Không thấy sheet có tiêu đề BM 07');
  const u=makeUnit({wb,file:x.path,folder:folderOf(x.path),mtime:x.f.lastModified,kind:'Excel',size:x.f.size,batch:x.batch||0},cands);if(!filled(u))throw new Error("Biểu BM 07 chưa điền số liệu");if(!fits(u))throw new Error('Không đúng khung biểu BM 07');U.push(u);
}
function makeUnit(o,cands){
  const u={id:++uid,on:true,fixed:{},sheets:cands.map(c=>c.name),sheet:cands[0].name,...o};
  const f0=base(u.file),m=u.kind==='Excel'?memo[u.folder||f0]||{}:{};
  if(m.sheet&&u.sheets.includes(m.sheet))u.sheet=m.sheet;
  u.scaleSel=m.scale??null;u.mapOv=m.map||{};
  if(!years.set&&u.ocr){const t=B.nd((u.text||'').slice(0,1500)),q=t.match(/nam (20\d\d)\D{0,25}ke ho\S{0,5}h? nam (20\d\d)/);if(q&&+q[2]===+q[1]+1){$('bY1').value=q[1];$('bY2').value=q[2]}}
  u.fixed={...((fixes[f0+'|'+u.size]||{})[u.sheet]||{})};
  parse(u);
  const nm=B.unitInfo(u.folder,u.p.unit).name||(u.ocr||!u.folder?B.unitInfo(f0).name:null)||(u.text?B.unitInfo(u.text.slice(0,500)).name:null);
  u.name=m.name||nm||niceName(u.p.unit)||cleanFolder(u.folder)||f0.replace(/\.\w+$/,'');
  if(!years.set&&!u.ocr){const y=u.p.years;$('bY1').value=y.Y1;$('bY2').value=y.Y2;years.set=true}
  return u;
}
function niceName(s){
  if(!s)return '';
  if(s!==s.toUpperCase())return s;
  const low=s.toLocaleLowerCase('vi');
  return low.replace(/(^|\s)(\S)/g,(a,b,c)=>b+c.toLocaleUpperCase('vi')).replace(/\bCông Ty\b/g,'Công ty').replace(/\bBan Điều Hành Dự Án\b/g,'Ban Điều hành dự án').replace(/\bTrung Tâm\b/g,'Trung tâm').replace(/\bTnhh Mtv\b/g,'TNHH MTV').replace(/\bĐhda\b/g,'ĐHDA').replace(/\b(\d+)([a-z])\b/gi,(a,b,c)=>b+c.toUpperCase());
}
function parse(u){
  const ws=u.wb.Sheets[u.sheet];
  Object.entries(u.fixed).forEach(([a,v])=>{if(v!==true)SOAT.setRaw(u,a,v)});
  const opt=map=>({years:years.set||u.ocr?years():undefined,map,scale:u.scaleSel??undefined,unitLabel:u.scaleSel!=null?({1:'triệu đồng',0.001:'nghìn đồng',0.000001:'đồng',1000:'tỷ đồng'}[u.scaleSel]||''):undefined,balance:$('bBal').checked});
  u.p=B.parseSheet(ws,XLSX,opt(u.mapOv));u.pos=0;
  if(u.kind!=='Excel'){const pm=N.posMap(B,u.p,u.p.paths.length);if(pm){u.pos=pm.n;u.p=B.parseSheet(ws,XLSX,opt({...pm.map,...u.mapOv}))}}
  u.recs=u.p.recs;u.auto=SOAT.settle(u);
  if(u.auto)u.p=B.parseSheet(ws,XLSX,opt(Object.assign({},u.p.map,u.mapOv)));
  u.recs=u.p.recs;u.adj=u.p.adj;u.issues=B.check(u.p);u.err=null;
  u.todo=SOAT.run(B,u);
  const rd=u.todo.filter(t=>t.t==='read').length,cl=u.todo.length-rd;
  if(rd)u.issues.unshift({lv:'warn',t:`${rd} ô số đọc từ ${u.kind==='Ảnh'?'ảnh':'bản scan'} chưa chắc chắn, cần soát với bản gốc`});
  if(cl)u.issues.push({lv:'info',t:`${cl} chỗ cộng ngang trong dòng công trình chưa khớp (số đơn vị báo cáo)`});
  if(u.pos)u.issues.push({lv:'info',t:'Tiêu đề cột đọc chưa rõ, đã ghép theo thứ tự 48 cột của mẫu BM 07'});
  {const S=k=>u.recs.concat(u.adj||[]).reduce((a,r)=>a+(+r[k]||0),0);if(S('dt_nam')>0&&!S('kh1_dt')){u.nokd=1;u.issues.push({lv:'warn',t:`Biểu chưa ghi kế hoạch doanh thu năm ${u.p.years.Y1}, chưa tính được tỷ lệ hoàn thành doanh thu`})}else u.nokd=0}
  (u.warn||[]).forEach(t=>u.issues.push({lv:'warn',t}));
}
const onSet={};
function dedupe(){
  const g={};U.forEach(u=>{u.dup=null;if(u.err)return;const k=unitKey(u);(g[k]=g[k]||[]).push(u)});
  Object.values(g).forEach(list=>{
    if(list.length<2){list[0].alone=true;return}
    list.sort((a,b)=>(b.batch||0)-(a.batch||0)||RANK[b.kind]-RANK[a.kind]||(b.mtime||0)-(a.mtime||0));
    // gửi lại bản scan, ảnh có số tổng khớp tệp gốc đã nạp: vẫn dùng tệp gốc
    if(RANK[list[0].kind]<=1){const a=list[0],q=list.findIndex(b=>RANK[b.kind]>1&&['sx_nam','kh2_sx'].every(k=>Math.abs(S(a.recs,k)-S(b.recs,k))<=Math.max(2,Math.abs(S(b.recs,k))*.005)));if(q>0)list.unshift(list.splice(q,1)[0])}
    const top=list[0];
    list.forEach((u,i)=>{u.on=i===0;
      if(i){const df=[['sx_nam','ước thực hiện'],['kh2_sx','kế hoạch năm sau']].map(([k,l])=>[l,S(top.recs,k),S(u.recs,k)]).filter(([,a,b])=>Math.abs(a-b)>Math.max(2,Math.abs(a)*.001));
        u.sup=(top.batch||0)>(u.batch||0)?top.file:'';u.dup=(u.sup?`Đơn vị đã gửi lại, đang dùng ${base(top.file)}`:`Cùng đơn vị với ${base(top.file)} (bản ${top.kind}), không cộng để tránh trùng`)+(df.length?'. Hai bản lệch nhau: '+df.map(([l,a,b])=>`${l} ${fmt(a)} và ${fmt(b)}`).join('; '):'. Số liệu hai bản khớp nhau')}
      else u.dup=`Có ${list.length} bản của đơn vị này, đang dùng bản ${u.kind}${list.some((v,j)=>j&&v.kind===u.kind)?' mới nhất':''}`});
  });
  // bản Anh tự chọn dùng hay không dùng, tới khi đơn vị gửi bản mới hơn
  Object.values(g).forEach(l=>{const mx=Math.max(...l.map(u=>u.batch||0));l.forEach(u=>{const o=onSet[u.file+'|'+u.sheet];if(o&&o.b>=mx)u.on=o.v})});
  // biểu đấu thầu: đơn vị gửi lại bằng tệp khác tên thì bỏ bản cũ
  const DK=Object.keys(DTM),un=k=>{const i=B.unitInfo(DTM[k].folder||'',DTM[k].name).i;return i!==999?i:DTM[k].name};DK.forEach(a=>DK.forEach(b=>{if(a===b||!DTM[a]||!DTM[b]||un(a)!==un(b))return;['kq','kh'].forEach(z=>{const p=DTM[a][z],q=DTM[b][z];if(p&&q&&(p.batch||0)>(q.batch||0)){let t=p;while(t.prev)t=t.prev;t.prev=q;p.sup=p.prev.file;delete DTM[b][z]}});
    // hai biểu của cùng đơn vị nằm ở hai tệp: ghép làm một
    const A=DTM[a],Z=DTM[b];if(!['kq','kh'].some(z=>A[z]&&Z[z])&&(A.kq||A.kh)&&(Z.kq||Z.kh)){['kq','kh'].forEach(z=>{if(Z[z])A[z]=Z[z]});delete DTM[b]}}));DK.forEach(k=>{if(DTM[k]&&!DTM[k].kq&&!DTM[k].kh)delete DTM[k]});
}
function saveMemo(u){const k=u.folder||u.file;memo[k]={name:u.name,scale:u.scaleSel,map:u.mapOv,sheet:u.sheet};store.set('units',memo)}

/* ---------- tính tổng ---------- */
const all=u=>u.recs.concat($('bBal').checked?u.adj:[]);
const S=(list,k)=>list.reduce((a,r)=>a+(Number(r[k])||0),0);
const active=()=>U.filter(u=>u.on&&!u.err);

/* ---------- giao diện ---------- */
/* các biểu ngoài mẫu: nhóm lại, chọn dạng biểu, vẽ */
const texts={};
function generic(){
  const Y=years(),act=active(),sum=k=>act.reduce((a,u)=>a+S(all(u),k),0),ex=act.length?[['sx_nam',`Ước thực hiện GTSX ${Y.Y1} (triệu đồng)`],['dt_nam',`Ước thực hiện doanh thu ${Y.Y1} (triệu đồng)`]].map(([k,n])=>({name:'BM 07: '+n,v:Object.fromEntries(act.map(u=>[B.unitInfo(u.name).name||u.name,S(all(u),k)]))})):[];
  const yk=y=>`${y}-Y0`,bm=act.flatMap(u=>{const o=B.unitInfo(u.name).name||u.name,L=all(u),x=(k,y,col,re,l)=>({org:o,per:yk(y),col,re,v:S(L,k),lab:`biểu BM 07, ${l}`}),g=/^(tong )?(gia tri san xuat|gtsx|san luong|gia tri san luong)$/,d=/^(tong )?doanh thu$/;
    return [x('kh1_sx',Y.Y1,'kh',g,'kế hoạch GTSX'),x('sx_nam',Y.Y1,'th',g,'ước thực hiện GTSX'),x('kh1_dt',Y.Y1,'kh',d,'kế hoạch doanh thu'),x('dt_nam',Y.Y1,'th',d,'ước thực hiện doanh thu'),x('kh2_sx',Y.Y2,'kh',g,'kế hoạch GTSX'),x('kh2_dt',Y.Y2,'kh',d,'kế hoạch doanh thu')].filter(z=>z.v)});
  GU.run(ex,bm);
  const live=new Set(GU.G.topics.flatMap(P=>P.tabs.map(t=>t.path))),why={};GU.G.drop.forEach(d=>why[d.T.path]=d.why);
  SRC.forEach(e=>{if(!e.gen||e.kind==='Ảnh')return;const p=e.path;if(!live.has(p)&&why[p]&&!e.lvn){e.state='none';e.msg0=e.msg0||e.msg;e.msg=why[p]}else if(live.has(p)&&e.msg0){e.state='ok';e.msg=e.msg0;e.msg0=''}});
  U.forEach(u=>{const e=SRC.find(z=>z.path===u.file);if(!e||e.role!=='BM 07')return;if(u.sup&&!u.on){e.msg1=e.msg1||e.msg;e.msg=`Đã thay bằng bản mới: ${base(u.sup)}`}else if(e.msg1){e.msg=e.msg1;e.msg1=''}});
  GU.render({touch(){window.KY&&KY.touch()},bm:act.length,bmv:act.length?`Ước TH GTSX: ${fmt(sum('sx_nam'))} triệu đồng`:'',dt:DTL().length,files:SRC.length,toast,save,stamp,rerun:render,
    bmRow:act.length?{name:'Danh mục công trình (BM 07)',per:`Năm ${Y.Y1}, ${Y.Y2}`,n:act.length,t:`Ước thực hiện GTSX ${fmt(sum('sx_nam'))} triệu đồng; xuất riêng theo đúng mẫu BM 07`}:null,
    none:()=>SRC.filter(e=>['none','err','skip','wait'].includes(e.state)&&!e.msg0).map(e=>({n:e.path,why:e.msg})),
    info:()=>({formal:$('bStyle').value==='f',...Object.fromEntries([['top','bTop'],['org','bOrg'],['no','bNo'],['place','bPlace'],['sign','bSign'],['name','bName'],['eval','bEval'],['task','bTask'],['recv','bRecv']].map(([k,i])=>[k,$(i).value.trim()]))}),
    swap(a,b){const g=x=>x==='bm'?'bm':'gen';if(g(a)===g(b))return;texts[g(a)]=[$('bEval').value,$('bTask').value];[$('bEval').value,$('bTask').value]=texts[g(b)]||['','']}});
}
function ycDraw(){if(window.YC)YC.render({Y:years(),bm:active(),dt:DTL(),all,src:SRC,toast,save,stamp,busy:()=>qRun||!$('bBar').classList.contains('hide'),info:()=>GU.info(),touch(){window.KY&&KY.touch()}})}
function render(){
  render0();ycDraw();
}
function render0(){
  const has=U.length>0||DTL().length>0;
  renderSrc();generic();const onBM=has&&GU.sel==='bm',any=has||GU.G.topics.length>0;
  ['bS2','bS3'].forEach(id=>$(id).classList.toggle('hide',!onBM));$('bS4').classList.toggle('hide',!any);$('bOpt').classList.toggle('hide',!U.length);$('bDashEmpty').classList.toggle('hide',any);$('bDash').classList.toggle('hide',!has);
  if(window.KY&&KY.on){$('bClear').classList.add('hide');KY.touch()}else $('bClear').classList.toggle('hide',!has&&!SRC.length);
  if(!has)return;
  const Y=years(),act=active();
  const todo=act.reduce((a,u)=>a+u.todo.filter(t=>t.t==='read').length,0);
  const warn=act.filter(u=>u.issues.some(i=>i.lv==='warn'||i.lv==='err')).length;
  $('bK').innerHTML=[[act.length,'Đơn vị đưa vào tổng hợp'],[act.reduce((a,u)=>a+u.recs.length,0),'Công trình, gói thầu'],[warn,'Đơn vị cần xem lại',1],[todo,'Ô số cần soát với bản gốc',1]]
    .map(([v,l,b])=>`<div class="kpi ${b&&v?'bad':''}"><b>${v.toLocaleString('vi-VN')}</b><span class="small">${l}</span></div>`).join('');
  const head=['','Đơn vị','Nguồn','ĐVT gốc','Số CT',`KH ${Y.Y1} GTSX`,`Ước TH ${Y.Y1} GTSX`,`KH ${Y.Y2} GTSX`,'Rà soát',''];
  U.splice(0,U.length,...B.sortUnits(U));
  $('bUnits').innerHTML=`<thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${U.map(u=>{
    const L=all(u),lv=u.err?'err':u.issues.some(i=>i.lv==='warn')?'warn':'ok';
    const iss=(u.dup?[{lv:'info',t:u.dup}]:[]).concat(u.issues);
    return `<tr>
    <td><input type="checkbox" data-on="${u.id}" ${u.on?'checked':''} ${u.err?'disabled':''} aria-label="Đưa vào tổng hợp"></td>
    <td><input type="text" data-name="${u.id}" value="${esc(u.name)}" aria-label="Tên đơn vị" style="min-width:190px"></td>
    <td class="small"><span class="kd k${RANK[u.kind]||4}">${esc(u.kind||'Excel')}</span> ${esc(base(u.file))}${u.sheets&&u.sheets.length>1?`<br><select data-sheet="${u.id}" aria-label="Chọn sheet" style="min-height:34px;margin-top:4px">${u.sheets.map(s=>`<option ${s===u.sheet?'selected':''}>${esc(s)}</option>`).join('')}</select>`:u.kind==='Excel'&&u.sheet?`<br>Sheet: ${esc(u.sheet)}`:''}</td>
    <td>${u.err?'':`<select data-scale="${u.id}" aria-label="Đơn vị tính gốc" style="min-height:34px;min-width:178px">${[[null,'Tự nhận: '+u.p.scale.unit],[1,'Triệu đồng'],[0.001,'Nghìn đồng'],[0.000001,'Đồng'],[1000,'Tỷ đồng']].map(([v,l])=>`<option value="${v}" ${String(u.scaleSel)===String(v)?'selected':''}>${esc(l)}</option>`).join('')}</select>`}</td>
    <td class="n">${u.recs.length}</td>
    <td class="n">${fmt(S(L,'kh1_sx'))}</td><td class="n">${fmt(S(L,'sx_nam'))}</td><td class="n">${fmt(S(L,'kh2_sx'))}</td>
    <td><span class="tag ${lv}">${lv==='ok'?'Khớp':lv==='warn'?'Cần xem':'Lỗi'}</span>${iss.length?`<details><summary class="small" style="cursor:pointer">${iss.length} ghi chú</summary><ul class="small" style="padding-left:18px;margin:6px 0">${iss.map(i=>`<li>${esc(i.t)}</li>`).join('')}</ul></details>`:''}</td>
    <td class="acts">${u.err?'':`<button data-det="${u.id}">Xem chi tiết</button>${u.wb?`<button data-map="${u.id}">Ghép cột</button>`:''}`}</td></tr>`}).join('')}</tbody>`;
  renderTodo();
  renderSum();
  if(mapFor)renderMap(U.find(u=>u.id===mapFor));
}
function renderSum(){
  const Y=years(),act=active();
  const tot=k=>act.reduce((a,u)=>a+S(all(u),k),0);
  const kh1=tot('kh1_sx'),th=tot('sx_nam'),kh2=tot('kh2_sx'),dt1=tot('kh1_dt'),dth=tot('dt_nam'),dt2=tot('kh2_dt');
  $('bK2').innerHTML=[[fmt(kh1),`KH ${Y.Y1} GTSX (triệu đồng)`],[fmt(th),`Ước TH ${Y.Y1} GTSX, đạt ${pct(th,kh1)}`],[fmt(dth),`Ước TH ${Y.Y1} doanh thu, đạt ${pct(dth,dt1)}`],[fmt(kh2),`KH ${Y.Y2} GTSX, bằng ${pct(kh2,th)} ước TH`],[fmt(dt2),`KH ${Y.Y2} doanh thu`]]
    .map(([v,l])=>`<div class="kpi"><b>${v}</b><span class="small">${esc(l)}</span></div>`).join('');
  const h=['TT','Đơn vị','Số CT',`KH ${Y.Y1} GTSX`,`Ước TH ${Y.Y1}`,'% TH/KH',`KH ${Y.Y1} DT`,`Ước TH DT`,'% DT',`KH ${Y.Y2} GTSX`,`KH ${Y.Y2} DT`];
  const rows=act.map((u,i)=>{const L=all(u);return [i+1,u.name,u.recs.length,S(L,'kh1_sx'),S(L,'sx_nam'),pct(S(L,'sx_nam'),S(L,'kh1_sx')),S(L,'kh1_dt'),S(L,'dt_nam'),pct(S(L,'dt_nam'),S(L,'kh1_dt')),S(L,'kh2_sx'),S(L,'kh2_dt')]});
  const tr=['','TỔNG CỘNG',act.reduce((a,u)=>a+u.recs.length,0),kh1,th,pct(th,kh1),dt1,dth,pct(dth,dt1),kh2,dt2];
  const cell=(c,j)=>`<td class="${j>1?'n':''}">${esc(typeof c==='number'&&j>2?fmt(c):c)}</td>`;
  $('bSum').innerHTML=`<thead><tr>${h.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(cell).join('')}</tr>`).join('')}<tr class="tot">${tr.map(cell).join('')}</tr></tbody>`;
  const allr=act.flatMap(all);
  const hs=['Mã','Lĩnh vực','Số CT',`KH ${Y.Y1} GTSX`,`Ước TH ${Y.Y1} GTSX`,'% TH/KH',`KH ${Y.Y2} GTSX`,`KH ${Y.Y2} DT`];
  renderDash();
  $('bSec').innerHTML=`<thead><tr>${hs.map(x=>`<th>${esc(x)}</th>`).join('')}</tr></thead><tbody>${B.SECTIONS.flatMap(([L,n])=>{const l=allr.filter(r=>r.sec===L);const Q=r=>B.kvOf(r)==='Q',H=r=>B.lhOf(r)==='H';const sub=L==='A'?[['I','Trong Quân đội',Q],['I.1','– Dân dụng công nghiệp',r=>Q(r)&&!H(r)],['I.2','– Hạ tầng kỹ thuật, giao thông',r=>Q(r)&&H(r)],['II','Ngoài Quân đội',r=>!Q(r)],['II.1','– Dân dụng công nghiệp',r=>!Q(r)&&!H(r)],['II.2','– Hạ tầng kỹ thuật, giao thông',r=>!Q(r)&&H(r)]]:L==='B'?[['I','Trong Quân đội',Q],['II','Ngoài Quân đội',r=>!Q(r)]]:[];const row=(c,t,x,b)=>`<tr${b?' style="font-weight:600"':''}>${[c,t,x.filter(r=>!r._adj).length,S(x,'kh1_sx'),S(x,'sx_nam'),pct(S(x,'sx_nam'),S(x,'kh1_sx')),S(x,'kh2_sx'),S(x,'kh2_dt')].map(cell).join('')}</tr>`;return [row(L,n,l,1)].concat(sub.map(([c,t,f])=>row(L+'.'+c,t,l.filter(f))))}).join('')}</tbody>`;
}
const dF={b:'',s:''};
const offTotal=u=>u.issues.some(i=>/chưa khớp dòng tổng/.test(i.t));
const dashUnits=()=>active().filter(u=>dF.b===''||B.unitInfo(u.name,u.folder||u.file).block===+dF.b).map(u=>{const f=r=>!dF.s||r.sec===dF.s;return {id:u.id,name:u.name,folder:u.folder,file:u.file,kind:u.kind,read:u.todo.filter(t=>t.t==='read').length,off:offTotal(u),nokd:u.nokd&&!dF.s,recs:u.recs.filter(f),adj:$('bBal').checked?u.adj.filter(f):[]}}).filter(u=>u.recs.length||u.adj.length);
/* biểu đồ dạng ảnh cho Excel, Word */
function charts(){
  const Y=years(),R=facts().rows,sh=n=>n.replace(/^Công ty CP Thành An /,'Cty CP ').replace(/^Công ty (Tư vấn )?Thành An /,'Cty ').replace(/^Ban ĐHDA /,'Ban ').replace(/^Trung tâm /,'TT ');
  if(!window.BD||!R.length)return [];
  return [BD.pct(R.map(r=>({name:sh(r.name),p:r.kh1?r.th/r.kh1*100:null})),`Mức hoàn thành kế hoạch GTSX năm ${Y.Y1}`),BD.pair(R.map(r=>({name:sh(r.name),a:r.th,b:r.kh2})),`Ước TH ${Y.Y1}`,`KH ${Y.Y2}`,`Ước thực hiện ${Y.Y1} và kế hoạch ${Y.Y2} theo đơn vị (GTSX)`)];
}
function renderDash(){
  if(!window.Dash)return;const act=active();const D=DTL();
  const sel=dashUnits(),miss=B.blockRows(act).filter(x=>x.type==='unit'&&!x.u&&(dF.b===''||x.block===+dF.b)).map(x=>x.name);
  const has2=act.some(u=>u.recs.length);
  $('bDash').innerHTML=(has2?`<div class="dflt"><span>Xem theo</span><select id="dfB" aria-label="Khối đơn vị"><option value="">Tất cả các khối</option>${B.BLOCKS.map(([c,n],i)=>`<option value="${i}" ${dF.b===String(i)?'selected':''}>${esc(n.charAt(0)+n.slice(1).toLowerCase().replace('thành an','Thành An'))}</option>`).join('')}</select><select id="dfS" aria-label="Lĩnh vực"><option value="">Tất cả lĩnh vực</option>${B.SECTIONS.map(([L,n])=>`<option value="${L}" ${dF.s===L?'selected':''}>${esc(n)}</option>`).join('')}</select></div>`:'')
    +(has2&&!sel.length?'<p class="note">Không có số liệu ở mục đang chọn.</p>':Dash.build(B,sel,dF.b===''&&dF.s===''?D:[],years(),{missing:dF.s?[]:miss,queue:SRC.filter(e=>e.state==='wait'||(e.state==='busy'&&qRun)).length}));
  $('bXlsxDT').classList.toggle('hide',!D.length);$('bDTNote').classList.toggle('hide',!D.length);
}
function renderMap(u){
  if(!u||u.err){$('bMap').classList.add('hide');mapFor=null;return}
  const p=u.p,Y=years();
  const opts=p.paths.map((x,i)=>[i,`${XLSX.utils.encode_col(i)}: ${x.join(' › ').replace(/\n/g,' ')}`.slice(0,140)]);
  $('bMap').classList.remove('hide');
  $('bMap').innerHTML=`<h3 style="font-size:18px">Ghép cột: ${esc(u.name)}</h3><p class="small">Bên trái là cột chuẩn của BM 07, bên phải là cột tương ứng trong tệp của đơn vị (dòng tiêu đề ${p.headerRow}, dữ liệu từ dòng ${p.dataRow}). Chọn "Không có" nếu đơn vị không báo cáo chỉ tiêu đó.</p>
  <div class="box" style="max-height:480px"><table><thead><tr><th>Cột chuẩn BM 07</th><th>Cột trong tệp đơn vị</th><th>Ví dụ giá trị</th></tr></thead><tbody>${B.COLS.map(c=>{const v=p.map[c.k];const ex=u.recs.find(r=>r[c.k]!=null&&r[c.k]!=='');return `<tr><td>${esc(B.label(c.k,Y))}</td><td><select data-mk="${c.k}" style="min-height:34px">${['<option value="">Không có</option>'].concat(opts.map(([i,l])=>`<option value="${i}" ${v===i?'selected':''}>${esc(l)}</option>`)).join('')}</select></td><td class="small">${esc(ex?(typeof ex[c.k]==='number'?fmt(ex[c.k]):String(ex[c.k]).slice(0,40)):'')}</td></tr>`}).join('')}</tbody></table></div>
  <div class="row" style="margin-top:10px"><button data-mapreset="${u.id}">Trả về tự nhận</button><button data-mapclose="1">Đóng</button></div>`;
}

/* ---------- danh sách nguồn ---------- */
function renderSrc(){
  const el=$('bSrc');el.classList.toggle('hide',!SRC.length);if(!SRC.length)return;
  const wait=SRC.filter(e=>e.state==='wait'),busy=SRC.some(e=>e.state==='busy');
  const cnt=k=>SRC.filter(e=>e.kind===k).length;
  const act=e=>(e.state==='wait'||e.photo&&e.state==='none'&&!YC.wantsPhoto())&&(sample||offOK())&&!qRun?`<button data-bocr="${e.id}">${sample?'Đọc bằng Claude':'Nhận dạng'}</button>`:e.state==='none'&&e.text&&sample?`<button data-gtext="${e.id}">Claude lấy số liệu trong lời văn</button>`:'',rm=e=>window.KY&&KY.on&&e.state!=='busy'?`<button class="rmf" data-rmf="${esc(e.path)}" aria-label="Bỏ tệp ${esc(e.name)}">Bỏ</button>`:'';
  const T={ok:['ok','Đã nhận'],busy:['warn','Đang đọc'],wait:['warn','Chờ'],skip:['','Không cần'],none:['','Không dùng'],err:['err','Lỗi']};
  const first=e=>({err:0,busy:1,wait:2,none:3,ok:4,skip:5}[e.state]);
  el.innerHTML=`<div class="srch"><b>Đã nạp ${SRC.length} tệp</b>${['Excel','Word','PDF','PDF scan','Ảnh'].filter(cnt).map(k=>`<span class="kd k${RANK[k]}">${k} ${cnt(k)}</span>`).join('')}
    <span style="flex:1"></span>${wait.length&&(sample||offOK())&&!qRun?`<button class="pri" data-ocrall="1">Nhận dạng ${wait.length} bản scan, ảnh</button>`:''}${qRun&&Q.length?'<button data-ocrstop="1">Dừng sau tệp này</button>':''}</div>
    ${wait.length&&!sample&&!offOK()?'<p class="note small">Bản scan, ảnh cần bộ nhận dạng chữ: dùng bản cài trên máy hoặc bản điện thoại.</p>':''}
    <details ${SRC.length<=8||busy||wait.length?'open':''}><summary class="small">Danh sách tệp</summary><ul class="files srcl">${SRC.slice().sort((a,b)=>first(a)-first(b)).map(e=>`<li><span class="kd k${RANK[e.kind]}">${esc(e.kind)}</span><span class="nm" title="${esc(e.path)}">${esc(e.name)}</span><span class="small">${esc(e.role)}</span><span class="small sm" data-sm="${e.id}">${esc(e.msg)}</span><span class="tag ${e.photo&&e.state==='none'?'ok':T[e.state][0]}">${e.photo&&e.state==='none'?'Đếm người':T[e.state][1]}</span>${act(e)}${rm(e)}</li>`).join('')}</ul></details>`;
}

/* ---------- soát ô số với bản gốc ---------- */
let tdU=0,tdT='read',tdPick=false,tdN=12;
function saveFix(u){const k=base(u.file)+'|'+u.size;(fixes[k]=fixes[k]||{})[u.sheet]=u.fixed;const ks=Object.keys(fixes);if(ks.length>200)delete fixes[ks[0]];store.set('fixes',fixes)}
const rawFmt=v=>v==null||(typeof v==='string'&&!/\d/.test(v))?'':typeof v==='string'&&/^-?\d{4,}$/.test(v)?(+v).toLocaleString('vi-VN'):typeof v==='number'?v.toLocaleString('vi-VN',{maximumFractionDigits:3}):String(v);
function todos(){return active().flatMap(u=>u.todo)}
async function renderTodo(){
  const el=$('bTodo'),all=todos(),rd=all.filter(t=>t.t==='read'),cl=all.filter(t=>t.t==='calc');
  el.classList.toggle('hide',!all.length);if(!all.length){el.innerHTML='';return}
  if(!tdPick)tdT='read';if(tdT==='read'&&!rd.length)tdT='calc';if(tdT==='calc'&&!cl.length)tdT='read';
  let L=tdT==='read'?rd:cl;const us=[...new Set(L.map(t=>t.u))];if(!us.some(u=>u.id===tdU))tdU=0;if(tdU)L=L.filter(t=>t.u.id===tdU);
  const main=new Set(B.CHECK);L=L.slice().sort((a,b)=>tdT==='calc'?b.w-a.w:(main.has(b.k)-main.has(a.k))||b.w-a.w);
  const show=L.slice(0,tdN);el._l=show;
  el.innerHTML=`<h3>${tdT==='read'?`Còn ${rd.length.toLocaleString('vi-VN')} ô số cần đối chiếu với bản gốc`:'Phép cộng trong biểu của đơn vị chưa khớp'}</h3>
  <p class="small">${tdT==='read'?'Bên trái là ảnh cắt từ bản gốc, ở giữa là số phần mềm đọc được. Đúng thì bấm Đúng (hoặc Enter), sai thì sửa số rồi bấm. Các ô khác đã đọc hai lần giống nhau hoặc khớp phép cộng.':'Số do đơn vị tự ghi trong biểu: cột cộng không bằng các cột thành phần. Phần mềm giữ nguyên số đơn vị báo cáo; dùng danh sách này để yêu cầu đơn vị kiểm tra lại.'}</p>
  <div class="row chips">${rd.length?`<button data-tt="read" aria-pressed="${tdT==='read'}">Đọc chưa chắc (${rd.length})</button>`:''}${cl.length?`<button data-tt="calc" aria-pressed="${tdT==='calc'}">Đơn vị cộng lệch (${cl.length})</button>`:''}${us.length>1?`<select id="tdUnit" aria-label="Lọc theo đơn vị"><option value="0">Tất cả đơn vị</option>${us.map(u=>`<option value="${u.id}" ${u.id===tdU?'selected':''}>${esc(u.name)}</option>`).join('')}</select>`:''}</div>
  <div class="tdl">${show.map((t,i)=>t.t==='read'?`<div class="td1"><div class="tdi" data-ti="${i}"></div><div class="tdx"><b>${esc(t.label)}</b><span class="small">${esc(t.u.name)} · ${esc((t.r.ten||'').slice(0,90))}</span><span class="small why">${esc(t.why)}${t.m&&t.m.alt?`. Lần đọc khác: ${esc(t.m.alt)}`:''}</span>${t.hint!=null&&t.hint!==t.raw?`<button class="lk" data-hint="${i}">Theo phép cộng trong dòng: ${esc(rawFmt(t.hint))}</button>`:''}</div>
    <input type="text" inputmode="decimal" data-tv="${i}" placeholder="trống" value="${esc(rawFmt(t.raw))}" aria-label="Số đúng: ${esc(t.label)}"><div class="tdb"><button class="pri" data-tok="${i}">Đúng</button><button data-tsee="${i}">Xem cả dòng</button></div></div>`
    :`<div class="td1 calc"><div class="tdx"><b>${esc(t.label)}</b><span class="small">${esc(t.u.name)} · ${esc((t.r.ten||'').slice(0,110))}</span><span class="small why">Ghi ${esc(rawFmt(t.raw))}, cộng ${esc(t.parts)} được ${esc(rawFmt(Math.round(t.s*100)/100))}; lệch ${fmt(Math.abs(t.diff))} triệu đồng</span></div><span class="small">${t.u.kind==='Excel'?`Sheet ${esc(t.u.sheet)}, ô ${t.p.a}`:esc(t.u.kind)}</span><div class="tdb"><button data-tsee="${i}">Xem cả dòng</button></div></div>`).join('')}</div>
  <div class="row" style="margin-top:10px">${L.length>tdN?`<button data-tmore="1">Xem thêm (còn ${L.length-tdN})</button>`:''}${tdT==='read'&&show.length>1?`<button data-tall="1">Đã xem, ${show.length} ô trên đây đều đúng</button>`:''}</div>`;
  for(const d of el.querySelectorAll('.tdi')){const t=show[+d.dataset.ti];if(t.m&&t.u.pages){const im=await N.cellImage(t.u.pages,t.m,{max:300}).catch(()=>null);if(im&&d.isConnected)d.innerHTML=`<img alt="Ảnh ô số trên bản gốc" src="${im}">`}else d.innerHTML='<span class="small">Không có ảnh</span>'}
}
function fixCell(t,txt){
  const s=String(txt).trim();let v=true;const P=x=>/^-?[1-9]\d{0,2}(,\d{3})+$/.test(x)?+x.replace(/,/g,''):B.num(x)??OCRX.toNumber(x);
  if(s!==rawFmt(t.raw)){v=s===''?null:P(s);if(v==null&&s!==''){toast('Số chưa đúng dạng, ví dụ: 1.234,5');return false}}
  else if(s==='')v=null;
  else if(typeof t.raw==='string'){v=P(t.raw);if(v==null){toast('Ô này chưa đọc ra số, Anh nhập số đúng hoặc xóa trống');return false}}
  t.u.fixed[t.p.a]=v;return true;
}
function applyFix(us){new Set(us).forEach(u=>{saveFix(u);parse(u)});render()}

/* ---------- xem chi tiết một đơn vị, bấm vào số để xem nguồn ---------- */
const DK=['gt_hd','kh1_sx','sx_11t','sx_t12','sx_nam','dt_nam','do_dang','kh2_sx','kh2_dt'];
let dtU=null,dtAll=false;
function openDetail(u,r,k){
  if(!u)return;dtU=u;const ks=dtAll?B.COLS.filter(c=>c.t==='n').map(c=>c.k):DK,Y=years();
  $('dTitle').textContent=u.name;$('dSub').textContent=`${u.kind}: ${base(u.file)} · ${u.recs.length} công trình · triệu đồng`;
  $('dBody').innerHTML=`<table><thead><tr><th>TT</th><th>Công trình, gói thầu</th>${ks.map(x=>`<th>${esc(B.label(x,Y))}</th>`).join('')}</tr></thead><tbody>${u.recs.map((x,i)=>`<tr data-ri="${i}"><td>${esc(x.tt)}</td><td>${esc(x.ten)}</td>${ks.map(q=>{const d=x._doubt&&x._doubt[q];return `<td class="n${d?' dbt':''}"><button class="cel" data-ck="${q}" ${d?`title="${esc(d)}"`:''}>${fmt(x[q])||'·'}</button></td>`}).join('')}</tr>`).join('')}
   ${$('bBal').checked?u.adj.map(x=>`<tr class="adj"><td></td><td>${esc(x.ten)}</td>${ks.map(q=>`<td class="n">${fmt(x[q])}</td>`).join('')}</tr>`).join(''):''}</tbody></table>`;
  $('dAll').textContent=dtAll?'Chỉ các cột chính':'Xem đủ các cột';
  $('dSrc').innerHTML='<p class="small">Bấm vào một số trong bảng để xem số đó nằm ở đâu trên bản gốc.</p>';
  $('bDet').classList.remove('hide');document.body.style.overflow='hidden';
  if(r){const i=u.recs.findIndex(x=>x._row===r._row),tr=$('dBody').querySelector(`[data-ri="${i}"]`);if(tr){tr.classList.add('hit');tr.scrollIntoView({block:'center'});const cb=tr.querySelector(`[data-ck="${k}"]`);if(cb){cb.classList.add('sel');cb.scrollIntoView({block:'center',inline:'center'})}showSrc(u.recs[i],k)}}
  else $('dClose').focus();
}
async function showSrc(r,k){
  const u=dtU,p=SOAT.at(u,r,k),m=p&&SOAT.metaOf(u,p),el=$('dSrc'),raw=p?SOAT.rawOf(u,p):null,f=esc(base(u.file));
  let h=`<p><b>${esc(B.label(k,years()))}</b><br><span class="small">${esc((r.ten||'').slice(0,140))}</span></p><p>Số trên biểu: <b>${esc(rawFmt(raw))||'trống'}</b> <span class="small">(${esc(u.p.scale.unit)})</span>${r[k]!=null?`<br>Đưa vào tổng hợp: <b>${fmt(r[k])}</b> triệu đồng`:''}</p>`;
  if(p)h+=`<p class="small">${u.kind==='Excel'?`Tệp ${f}, sheet ${esc(u.sheet)}, ô <b>${p.a}</b>`:u.kind==='Word'?`Tệp ${f}, ${esc(u.sheet.toLowerCase())}, dòng ${p.r+1}, cột ${p.c+1}`:`Tệp ${f}${m?`, trang ${m.p+1}`:''}`}${u.fixed[p.a]===true?'. Đã xác nhận':u.fixed[p.a]!==undefined?'. Đã sửa tay':''}</p>`;
  if(r._doubt&&r._doubt[k])h+=`<p class="note small">${esc(r._doubt[k])}</p>`;
  el.innerHTML=h+'<div id="dImg"></div>';
  if(m&&u.pages){const im=await N.cellImage(u.pages,m,{wide:true,max:900}).catch(()=>null);if(im&&$('dImg'))$('dImg').innerHTML=`<img alt="Vị trí trên bản gốc" src="${im}">`}
}
function closeDet(){$('bDet').classList.add('hide');document.body.style.overflow=''}
const tip=document.createElement('div');tip.id='tip';document.body.appendChild(tip);
document.addEventListener('pointermove',e=>{const t=e.target.closest&&e.target.closest('[data-tip]');if(!t){tip.style.display='none';return}tip.textContent=t.dataset.tip;tip.style.display='block';const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(6,Math.min(innerWidth-w-6,e.clientX+14))+'px';tip.style.top=(e.clientY+h+24>innerHeight?e.clientY-h-10:e.clientY+16)+'px'});
function onUi(t,d){
  if(d.go){GU.pick('bm');render();showTab('tBM');const el=$(d.go==='todo'?'bTodo':'bS2');el.scrollIntoView({block:'start'})}
  if(d.bocr){const e=SRC.find(p=>p.id==d.bocr);if(e){if(sample)ocrPdf(e);else{if(!Q.some(q=>q.s===e))Q.unshift({s:e,imgs:e.imgs});runQueue()}}}
  if(d.ocrall){const w=SRC.filter(e=>e.state==='wait');if(sample)(async()=>{for(const e of w)await ocrPdf(e)})();else{w.forEach(e=>{if(!Q.some(q=>q.s===e))Q.push({s:e,imgs:e.imgs})});runQueue()}}
  if(d.ocrstop){qStop=true;t.disabled=true;t.textContent='Sẽ dừng sau tệp này'}
  if(d.gtext)fromText(SRC.find(e=>e.id==d.gtext));
  if(d.det)openDetail(U.find(u=>u.id==d.det));
  if(d.tt){tdT=d.tt;tdPick=true;tdN=12;renderTodo()}if(d.tmore){tdN+=24;renderTodo()}
  const L=$('bTodo')._l||[],inp=i=>document.querySelector(`[data-tv="${i}"]`);
  if(d.hint!=null)inp(d.hint).value=rawFmt(L[+d.hint].hint);
  if(d.tok!=null){const x=L[+d.tok];if(fixCell(x,inp(d.tok).value)){applyFix([x.u]);const n=inp(d.tok)||document.querySelector('[data-tv]');n&&n.focus({preventScroll:true})}}
  if(d.tall){const done=[];L.forEach((x,i)=>{if(x.t==='read'&&inp(i)&&fixCell(x,inp(i).value))done.push(x.u)});applyFix(done)}
  if(d.tsee!=null){const x=L[+d.tsee];if(!DK.includes(x.k))dtAll=true;openDetail(x.u,x.r,x.k)}
  if(d.ck){const tr=t.closest('tr');$('dBody').querySelectorAll('.hit,.sel').forEach(e=>e.classList.remove('hit','sel'));t.classList.add('sel');showSrc(dtU.recs[+tr.dataset.ri],d.ck)}
  if(t.id==='dClose')closeDet();if(t.id==='dAll'){dtAll=!dtAll;openDetail(dtU)}
}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('bDet').classList.contains('hide'))closeDet();if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.tv!=null){e.preventDefault();document.querySelector(`[data-tok="${e.target.dataset.tv}"]`).click()}});

/* ---------- Claude đọc bản scan, ảnh (khi mở trên claude.ai) ---------- */
const wbOf=L=>{const wb={SheetNames:[],Sheets:{}};L.forEach((t,i)=>{const n=`Bảng ${i+1}`;wb.SheetNames.push(n);wb.Sheets[n]=XLSX.utils.aoa_to_sheet([[t.name||''],...N.numberize(t.rows.map(r=>Array.isArray(r)?r.map(c=>c==null?'':c):[]),true)])});return wb};
const OCR_ANY=`Bạn là công cụ nhận dạng văn bản hành chính tiếng Việt. Đọc chính xác ảnh đính kèm.
Trả về DUY NHẤT một đối tượng JSON dạng {"text":"các dòng chữ ngoài bảng, giữ xuống dòng","tables":[{"name":"tên biểu, kỳ báo cáo, đơn vị tính","rows":[["tên cột 1","tên cột 2"],["giá trị","giá trị"]]}]}.
Quy tắc: giữ nguyên số liệu, dấu chấm phân cách hàng nghìn và dấu phẩy thập phân như trong ảnh; không tự tính, không suy đoán; ô không đọc rõ ghi "?"; ô trống ghi ""; tiêu đề nhiều tầng thì ghép thành một dòng tên cột. Mỗi dòng cùng số cột với dòng tên cột. Không có bảng thì "tables":[].`;
async function ocrAny(p){
  p.state='busy';render();
  try{const tb=[],tx=[];let n=0;for(const g of p.imgs.slice(0,12)){p.msg=`Claude đang đọc trang ${++n}/${Math.min(12,p.imgs.length)}...`;renderSrc();const r=await sample.json(OCR_ANY,{images:[await small(await g())],modelTier:'default'});if(r?.text)tx.push(r.text);(r?.tables||[]).forEach(t=>Array.isArray(t.rows)&&t.rows.length>1&&tb.push(t))}
    const qi=Q.findIndex(z=>z.s===p);if(qi>=0)Q.splice(qi,1);p.state='';rest(wbOf(tb),p.x,p,p.kind,[],{text:tx.join('\n')});
  }catch(e){p.state='err';p.msg=e?.code==='rate_limited'?'Claude đang bận, thử lại sau':'Không đọc được: '+(e?.message||e)}
  render();
}
async function fromText(e){
  if(!e||!sample)return;e.state='busy';e.msg='Claude đang đọc lời văn...';render();
  try{const r=await sample.json(`Bạn là trợ lý tổng hợp số liệu của cơ quan tham mưu. Từ văn bản dưới đây, lập bảng các số liệu được nêu trong lời văn.
Trả về DUY NHẤT JSON {"name":"tên bảng ngắn, có kỳ báo cáo và đơn vị tính nếu văn bản nêu","rows":[["tên cột",...],[giá trị,...]]}. Dòng đầu là tên cột. Số ghi dạng số thuần; không có thì để "". Không suy đoán, không tự cộng.
VĂN BẢN:
"""${e.text.slice(0,80000)}"""`,{modelTier:'default'});
    e.state='';rest(wbOf(r?.rows?.length>1?[r]:[]),e.x,e,e.kind,[],{text:e.text});if(e.state==='ok')e.msg+=' lấy từ lời văn, cần đối chiếu bản gốc'}
  catch(x){e.state='none';e.msg='Không lấy được: '+(x?.message||x)}
  render();
}
async function small(b){if(b.size<3e6)return b;const bm=await createImageBitmap(b),k=Math.min(1,2600/Math.max(bm.width,bm.height)),c=OCRX.mkc(bm.width*k,bm.height*k);c.getContext('2d').drawImage(bm,0,0,c.width,c.height);return new Promise(r=>c.toBlob(r,'image/jpeg',.88))}
async function ocrPdf(p){
  if(!sample)return;if(!isBM(p.path))return ocrAny(p);
  p.state='busy';p.msg='Đang chuẩn bị trang...';render();
  try{
    const imgs=[];for(const g of p.imgs.slice(0,8))imgs.push(await small(await g()));
    const recs=[];let unitName='',n=0;
    for(const im of imgs){
      p.msg=`Claude đang đọc trang ${++n}/${imgs.length}...`;render();
      const r=await sample.json(`Ảnh là một trang biểu BM 07 "Báo cáo danh mục công trình thực hiện năm ${years().Y1}, kế hoạch năm ${years().Y2}" của một đơn vị. Đọc chính xác, không suy đoán.
Trả về DUY NHẤT JSON {"don_vi":"tên đơn vị nếu thấy","dvt":"triệu đồng|nghìn đồng|đồng","rows":[{"muc":"A|B|C|D|E|F (A xây lắp, B rà phá bom mìn, C sản xuất khác, D tư vấn, E kinh doanh thương mại, F đào tạo, xuất khẩu lao động)","quan_doi":"Q nếu chủ đầu tư/công trình thuộc Quân đội, N nếu ngoài Quân đội","tt":"","ten":"tên công trình","gt_hd":số,"kh1_sx":số,"kh1_dt":số,"sx_nam":số,"dt_nam":số,"do_dang":số,"kh2_sx":số,"kh2_dt":số}]}.
Chỉ lấy dòng chi tiết công trình (bỏ dòng mục A, B, nhóm, dòng tổng). Số viết dạng số thuần, ô trống để null. gt_hd: giá trị HĐ; kh1_sx, kh1_dt: kế hoạch năm ${years().Y1}; sx_nam, dt_nam: dự kiến thực hiện cả năm ${years().Y1}; kh2_sx, kh2_dt: kế hoạch năm ${years().Y2} (cột cộng).`,{images:[im],modelTier:'default'});
      if(r?.don_vi&&!unitName)unitName=r.don_vi;
      const sc=/nghin|nghìn/.test(B.nd(r?.dvt))?1e-3:/^dong|^đồng/.test(B.nd(r?.dvt))?1e-6:1;
      (r?.rows||[]).forEach(x=>{const o={sec:/^[A-F]$/.test(x.muc)?x.muc:'A',tt:String(x.tt??''),ten:String(x.ten??''),_ocr:true};B.KEYS.forEach(k=>{if(o[k]===undefined)o[k]=B.COLS[B.KEYS.indexOf(k)].t==='n'?(B.num(x[k])!=null?B.num(x[k])*sc:null):''});o.ghi_chu='Nhận dạng từ bản PDF/ảnh';if(x.quan_doi==='Q'||x.quan_doi==='N')o._kv=x.quan_doi;recs.push(o)});
    }
    const fo=folderOf(p.path);U.push({id:++uid,kind:p.kind,file:p.path,folder:fo,fixed:{},todo:[],name:B.unitInfo(fo,unitName).name||niceName(unitName)||cleanFolder(fo)||p.name,on:true,recs,adj:[],sheet:'(bản PDF/ảnh)',p:{scale:{unit:'theo bản PDF'},years:years(),paths:[],map:{}},issues:[{lv:'warn',t:'Số liệu do Claude nhận dạng từ bản PDF/ảnh, cần đối chiếu bản gốc trước khi dùng'}],ocr:true});
    const qi=Q.findIndex(z=>z.s===p);if(qi>=0)Q.splice(qi,1);p.state='ok';p.role='BM 07';p.msg=`Đã lấy ${recs.length} công trình`;dedupe();
  }catch(e){p.state='err';p.msg=e?.code==='rate_limited'?'Claude đang bận, thử lại sau':'Không đọc được: '+(e?.message||e)}
  render();
}

/* ---------- xuất Excel ---------- */
const stamp=()=>{const d=new Date();return `${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`};
async function save(name,data){
  if(!dl)return offlineSave(name,data);
  try{await dl.save({filename:name,data});toast('Đã tải '+name)}catch(e){if(e?.code!=='declined')toast('Không tải được: '+(e?.message||e?.code))}
}
async function exportXlsx(){
  if(!window.ExcelJS){toast('Chưa tải được thư viện Excel, Anh tải lại trang');return}
  const act=active();if(!act.length){toast('Chưa có đơn vị nào được chọn');return}
  $('bXlsx').disabled=true;
  try{
    const wb=BM07X.build(ExcelJS,B,act.map(u=>({name:u.name,file:u.file,sheet:u.sheet,unitLabel:u.p.scale.unit,recs:u.recs,adj:u.adj,kind:u.kind,todo:u.todo.filter(t=>t.t==='read').map(t=>({ten:t.r.ten,row:t.r._row,label:t.label,raw:t.raw,why:t.why})),issues:(u.dup&&u.on?[{lv:'info',t:u.dup}]:[]).concat(u.issues)})),
      {years:years(),top:$('bTop').value,org:$('bOrg').value,signer:$('bSign').value,signerName:$('bName').value,includeAdj:$('bBal').checked,charts:charts()});
    const buf=await wb.xlsx.writeBuffer();
    await save(`BM07_tong_hop_${years().Y1}_${years().Y2}_${stamp()}.xlsx`,new Uint8Array(buf));
  }catch(e){toast('Lỗi tạo Excel: '+(e.message||e));console.error(e)}
  $('bXlsx').disabled=false;
}

async function exportDT(){
  if(!window.ExcelJS||!window.DauThauX){toast('Chưa tải được thư viện Excel, Anh tải lại trang');return}
  const D=DTL();if(!D.length){toast('Chưa có biểu đấu thầu BM 10, BM 11');return}
  $('bXlsxDT').disabled=true;
  try{
    const missing=B.blockRows(D).filter(x=>x.type==='unit'&&!x.u).map(x=>({name:x.name,missingNote:'Chưa có biểu BM 10, BM 11 trong thư mục đã nạp'}));
    const wb=DauThauX.build(ExcelJS,B,D,{years:years(),top:$('bTop').value,org:$('bOrg').value,signer:$('bSign').value,signerName:$('bName').value,missing});
    const buf=await wb.xlsx.writeBuffer();
    await save(`DauThau_KQ${years().Y1}_KH${years().Y2}_${stamp()}.xlsx`,new Uint8Array(buf));
  }catch(e){toast('Lỗi tạo Excel đấu thầu: '+(e.message||e));console.error(e)}
  $('bXlsxDT').disabled=false;
}

/* ---------- báo cáo Word ---------- */
function facts(){
  const Y=years(),act=active();
  const rows=act.map(u=>{const L=all(u);return {name:u.name,n:u.recs.length,kh1:S(L,'kh1_sx'),th:S(L,'sx_nam'),kd1:S(L,'kh1_dt'),dth:S(L,'dt_nam'),kh2:S(L,'kh2_sx'),kd2:S(L,'kh2_dt'),dd:S(L,'do_dang'),warn:u.issues.filter(i=>i.lv==='warn'||i.lv==='err').map(i=>i.t)}});
  const t=k=>rows.reduce((a,r)=>a+r[k],0);
  return {Y,rows,T:{n:t('n'),kh1:t('kh1'),th:t('th'),kd1:t('kd1'),dth:t('dth'),kh2:t('kh2'),kd2:t('kd2'),dd:t('dd')}};
}
async function aiGeneric(){
  $('bAi').disabled=true;$('bWMsg').textContent='Claude đang viết...';
  try{const r=await sample.json(`Bạn là trợ lý tham mưu - kế hoạch, 35 năm kinh nghiệm soạn văn bản hành chính. Dựa trên các biểu tổng hợp dưới đây, viết phần nội dung báo cáo bằng văn phong hành chính: trang trọng, ngắn gọn, rõ ràng, không dùng từ ngữ sáo rỗng.
${GU.facts()}
Trả về DUY NHẤT JSON {"danh_gia":"2-4 đoạn đánh giá chung, nêu số liệu nổi bật, đơn vị làm tốt, đơn vị còn hạn chế, tồn tại về số liệu","nhiem_vu":["nhiệm vụ cụ thể, ghi rõ cơ quan, đơn vị, chỉ huy chịu trách nhiệm"]}. Chỉ dùng số liệu có trong biểu, không bịa thêm.`,{modelTier:'default'});
    if(r?.danh_gia)$('bEval').value=r.danh_gia;if(Array.isArray(r?.nhiem_vu))$('bTask').value=r.nhiem_vu.map(x=>'- '+String(x).replace(/^[-\s]+/,'')).join('\n');
    $('bWMsg').textContent='Đã điền dự thảo, Anh xem và sửa trước khi tải.'}catch(e){$('bWMsg').textContent='Lỗi: '+(e?.message||e)}
  $('bAi').disabled=false;
}
async function aiWrite(){
  if(GU.sel!=='bm')return aiGeneric();
  const {Y,rows,T}=facts();if(!rows.length)return;
  $('bAi').disabled=true;$('bWMsg').textContent='Claude đang viết...';
  const tsv=['Đơn vị\tSố CT\tKH GTSX '+Y.Y1+'\tƯớc TH GTSX\t% đạt\tKH DT\tƯớc TH DT\tKH GTSX '+Y.Y2+'\tKH DT '+Y.Y2].concat(rows.map(r=>[r.name,r.n,fmt(r.kh1),fmt(r.th),pct(r.th,r.kh1),fmt(r.kd1),fmt(r.dth),fmt(r.kh2),fmt(r.kd2)].join('\t'))).join('\n');
  const rs=rows.filter(r=>r.warn.length).map(r=>`- ${r.name}: ${r.warn.join('; ').slice(0,300)}`).join('\n')||'Không có';
  try{
    const r=await sample.json(`Bạn là trợ lý tham mưu - kế hoạch 35 năm kinh nghiệm của ${$('bOrg').value||'cơ quan kế hoạch'}, ${$('bTop').value}. Viết phần đánh giá và giao nhiệm vụ cho báo cáo tổng hợp BM 07 "Danh mục công trình thực hiện năm ${Y.Y1}, kế hoạch năm ${Y.Y2}", văn phong hành chính quân đội, trang trọng, súc tích, như người viết, không sáo rỗng.
Số liệu (triệu đồng):
${tsv}
Tổng: KH GTSX ${fmt(T.kh1)}, ước TH ${fmt(T.th)} (${pct(T.th,T.kh1)}); KH DT ${fmt(T.kd1)}, ước TH DT ${fmt(T.dth)} (${pct(T.dth,T.kd1)}); KH ${Y.Y2}: GTSX ${fmt(T.kh2)}, DT ${fmt(T.kd2)}; GTSX dở dang ${fmt(T.dd)}.
Kết quả rà soát số liệu từng đơn vị:
${rs}
Trả về DUY NHẤT JSON {"danh_gia":"3-4 đoạn: kết quả chung; đơn vị vượt, đạt, chưa đạt kế hoạch (nêu tên, tỷ lệ); đánh giá kế hoạch ${Y.Y2} so với ước thực hiện; tồn tại về số liệu, biểu mẫu","nhiem_vu":["mỗi phần tử một nhiệm vụ cụ thể, ghi rõ cơ quan, đơn vị hoặc chỉ huy thực hiện, nội dung, thời hạn; có nhiệm vụ cho từng đơn vị có số liệu cần xem lại"]}. Chỉ dùng số liệu đã cho.`,{modelTier:'default'});
    if(r?.danh_gia)$('bEval').value=r.danh_gia;
    if(Array.isArray(r?.nhiem_vu))$('bTask').value=r.nhiem_vu.map(x=>'- '+String(x).replace(/^[-\s]+/,'')).join('\n');
    $('bWMsg').textContent='Đã điền dự thảo, Anh xem và sửa trước khi tải.';
  }catch(e){$('bWMsg').textContent='Lỗi: '+(e?.message||e)}
  $('bAi').disabled=false;
}
async function exportDocx(){
  if(!window.docx){toast('Chưa tải được thư viện Word, Anh tải lại trang');return}
  const {Y,rows,T}=facts();if(!rows.length){toast('Chưa có đơn vị nào được chọn');return}
  const D=window.docx,{Paragraph:P,TextRun:R,Table:Tb,TableRow:TR,TableCell:TC,AlignmentType:A,WidthType:W,BorderStyle:BS,VerticalAlign:VA}=D;
  const FIX=D.TableLayoutType?D.TableLayoutType.FIXED:undefined,PW=9355;
  const formal=$('bStyle').value==='f',v=id=>$(id).value.trim();
  const p=(text,o={})=>new P({alignment:o.al||A.JUSTIFIED,spacing:{before:o.b??0,after:o.a??120,line:o.line??312},indent:o.ind?{firstLine:567}:undefined,keepNext:o.kn,children:[new R({text,bold:o.bold,italics:o.it,size:o.size||28,font:'Times New Roman',underline:o.u?{}:undefined})]});
  const none={style:BS.NONE,size:0,color:'FFFFFF'},nob={top:none,bottom:none,left:none,right:none,insideHorizontal:none,insideVertical:none};
  const cellN=(ps,w)=>new TC({width:{size:w,type:W.DXA},margins:{left:0,right:0},borders:{top:none,bottom:none,left:none,right:none},children:ps});
  const frame=(ws,cells)=>new Tb({width:{size:PW,type:W.DXA},columnWidths:ws,layout:FIX,borders:nob,rows:[new TR({children:cells.map((c,i)=>cellN(c,ws[i]))})]});
  const tc=(t,w,o={})=>new TC({width:{size:w,type:W.DXA},verticalAlign:VA?VA.CENTER:undefined,margins:{left:60,right:60,top:20,bottom:20},shading:o.fill?{fill:o.fill,type:D.ShadingType?D.ShadingType.CLEAR:'clear',color:'auto'}:undefined,children:[new P({alignment:o.al??A.LEFT,spacing:{before:0,after:0,line:264},children:[new R({text:String(t),bold:o.bold,size:o.size||22,font:'Times New Roman'})]})]});
  const table=(ws,head,body,foot)=>new Tb({width:{size:PW,type:W.DXA},columnWidths:ws,layout:FIX,rows:[
    new TR({tableHeader:true,children:head.map((h,j)=>tc(h,ws[j],{bold:true,al:A.CENTER,fill:'E2EFDA'}))}),
    ...body.map(r=>new TR({cantSplit:true,children:r.map((c,j)=>tc(c,ws[j],{al:j>1?A.RIGHT:j===0?A.CENTER:A.LEFT}))})),
    ...(foot?[new TR({children:foot.map((c,j)=>tc(c,ws[j],{bold:true,al:j>1?A.RIGHT:A.CENTER,fill:'FFF2CC'}))})]:[])]});
  const W8=[520,2475,1060,1060,1060,1060,1060,1060],W6=[520,2835,1500,1500,1500,1500];
  const d=new Date(),kids=[],org=v('bOrg')||'Phòng Tham mưu - Kế hoạch',orgS=org===org.toUpperCase()?org.charAt(0)+org.slice(1).toLowerCase().replace('tham mưu - kế hoạch','Tham mưu - Kế hoạch').replace('tài chính','Tài chính'):org;
  const list=a=>a.map(r=>r.name).join(', ');
  if(formal){
    kids.push(frame([3900,5455],[
      [p((v('bTop')||'CƠ QUAN CẤP TRÊN').toUpperCase(),{al:A.CENTER,size:24,a:0,line:240}),p(org.toUpperCase(),{al:A.CENTER,bold:true,size:24,a:0,line:240}),p('──────',{al:A.CENTER,size:16,a:60,line:240}),p(v('bNo')||'Số:        /BC-TMKH',{al:A.CENTER,size:26,a:0})],
      [p('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',{al:A.CENTER,bold:true,size:24,a:0,line:240}),p('Độc lập - Tự do - Hạnh phúc',{al:A.CENTER,bold:true,size:26,a:0,line:240}),p('──────────────',{al:A.CENTER,size:16,a:60,line:240}),p(`${v('bPlace')||'..........'}, ngày ${d.getDate()} tháng ${d.getMonth()+1} năm ${d.getFullYear()}`,{al:A.CENTER,it:true,size:28,a:0})]]));
  }
  kids.push(p('BÁO CÁO',{al:A.CENTER,bold:true,size:28,b:formal?360:0,a:0}));
  kids.push(p(`Tổng hợp danh mục công trình thực hiện năm ${Y.Y1} và kế hoạch năm ${Y.Y2}`,{al:A.CENTER,bold:true,a:0}));
  kids.push(p('──────────',{al:A.CENTER,size:16,a:240}));
  kids.push(p(`Trên cơ sở báo cáo theo biểu BM 07/KHTC.DMCT của ${rows.length} cơ quan, đơn vị, ${orgS} tổng hợp, báo cáo như sau:`,{ind:true}));
  kids.push(p(`I. KẾT QUẢ THỰC HIỆN NĂM ${Y.Y1}`,{bold:true,b:120,kn:true}));
  kids.push(p(`Toàn đơn vị thực hiện ${T.n.toLocaleString('vi-VN')} công trình, gói thầu. Giá trị sản xuất ước thực hiện ${fmt(T.th)} triệu đồng, đạt ${pct(T.th,T.kh1)} kế hoạch năm (${fmt(T.kh1)} triệu đồng); doanh thu ước thực hiện ${fmt(T.dth)} triệu đồng, đạt ${pct(T.dth,T.kd1)} kế hoạch (${fmt(T.kd1)} triệu đồng). Giá trị sản xuất dở dang ${fmt(T.dd)} triệu đồng.`,{ind:true}));
  {const nk=rows.filter(r=>r.dth>0&&!r.kd1);if(nk.length)kids.push(p(`(Tỷ lệ doanh thu chưa phản ánh đúng thực tế do ${list(nk)} chưa ghi kế hoạch doanh thu năm ${Y.Y1}).`,{ind:true,it:true}))}
  const over=rows.filter(r=>r.kh1&&r.th>=r.kh1),under=rows.filter(r=>r.kh1&&r.th<r.kh1);
  if(over.length)kids.push(p(`- Đơn vị hoàn thành, vượt kế hoạch giá trị sản xuất (${over.length}): ${over.map(r=>`${r.name} (${pct(r.th,r.kh1)})`).join('; ')}.`,{ind:true}));
  if(under.length)kids.push(p(`- Đơn vị chưa hoàn thành kế hoạch giá trị sản xuất (${under.length}): ${under.map(r=>`${r.name} (${pct(r.th,r.kh1)})`).join('; ')}.`,{ind:true}));
  if(formal){
    kids.push(p('Chi tiết theo đơn vị:',{it:true,kn:true,a:60}));
    kids.push(p('Đơn vị tính: triệu đồng',{it:true,al:A.RIGHT,size:24,a:60,kn:true}));
    kids.push(table(W8,['TT','Đơn vị','KH GTSX','Ước TH GTSX','Tỷ lệ','KH doanh thu','Ước TH DT','Tỷ lệ'],rows.map((r,i)=>[i+1,r.name,fmt(r.kh1),fmt(r.th),pct(r.th,r.kh1),fmt(r.kd1),fmt(r.dth),pct(r.dth,r.kd1)]),['','Tổng cộng',fmt(T.kh1),fmt(T.th),pct(T.th,T.kh1),fmt(T.kd1),fmt(T.dth),pct(T.dth,T.kd1)]));
  }
  const im=(c,b)=>{if(c&&D.ImageRun)kids.push(new P({alignment:A.CENTER,spacing:{before:b?160:60,after:120},children:[new D.ImageRun({data:Uint8Array.from(atob(c.png),x=>x.charCodeAt(0)),transformation:{width:600,height:Math.round(c.h*600/c.w)}})]}))};
  const CH=charts();im(CH[0],1);
  kids.push(p(`II. KẾ HOẠCH NĂM ${Y.Y2}`,{bold:true,b:240,kn:true}));
  kids.push(p(`Các đơn vị đăng ký giá trị sản xuất ${fmt(T.kh2)} triệu đồng, bằng ${pct(T.kh2,T.th)} ước thực hiện năm ${Y.Y1}; doanh thu ${fmt(T.kd2)} triệu đồng, bằng ${pct(T.kd2,T.dth)} ước thực hiện năm ${Y.Y1}.`,{ind:true}));
  if(formal){
    kids.push(p('Chi tiết theo đơn vị:',{it:true,kn:true,a:60}));
    kids.push(p('Đơn vị tính: triệu đồng',{it:true,al:A.RIGHT,size:24,a:60,kn:true}));
    kids.push(table(W6,['TT','Đơn vị',`KH GTSX ${Y.Y2}`,`So ước TH ${Y.Y1}`,`KH doanh thu ${Y.Y2}`,`So ước TH ${Y.Y1}`],rows.map((r,i)=>[i+1,r.name,fmt(r.kh2),pct(r.kh2,r.th),fmt(r.kd2),pct(r.kd2,r.dth)]),['','Tổng cộng',fmt(T.kh2),pct(T.kh2,T.th),fmt(T.kd2),pct(T.kd2,T.dth)]));
  }
  im(CH[1],1);
  const ws=rows.filter(r=>r.warn.length);
  const short=w=>{const a=w.map(x=>String(x).replace(/\. Đã thêm dòng .*$/,'').replace(/\s*\(.*$/,'').replace(/\s+/g,' ').trim()).filter(Boolean),u=[...new Set(a)];return u.slice(0,3).map(x=>x.length>170?x.slice(0,x.lastIndexOf(' ',165))+' ...':x).join('; ')+(u.length>3?`; và ${u.length-3} nội dung khác`:'')};
  kids.push(p('III. KẾT QUẢ RÀ SOÁT SỐ LIỆU',{bold:true,b:240,kn:true}));
  if(ws.length){kids.push(p(`Qua rà soát, ${ws.length} đơn vị có số liệu chưa khớp hoặc chưa đủ, cần kiểm tra lại:`,{ind:true}));ws.forEach(r=>kids.push(p(`- ${r.name}: ${short(r.warn).replace(/[.\s]+$/,'')}.`,{ind:true})))}
  {const n=active().reduce((a,u)=>a+u.todo.filter(t=>t.t==='read').length,0);if(n)kids.push(p(`Còn ${n} ô số đọc từ bản scan, ảnh chụp chưa đối chiếu với bản gốc; số liệu có thể điều chỉnh sau khi đối chiếu.`,{ind:true}))}
  if(!ws.length)kids.push(p('Số liệu chi tiết công trình của các đơn vị khớp với dòng tổng cộng trong biểu báo cáo.',{ind:true}));
  const ev=v('bEval'),tk=v('bTask');let sec=4;const R_=['','I','II','III','IV','V','VI'];
  if(ev){kids.push(p(`${R_[sec++]}. ĐÁNH GIÁ CHUNG`,{bold:true,b:240,kn:true}));ev.split(/\n+/).forEach(x=>kids.push(p(x.trim(),{ind:true})))}
  kids.push(p(`${R_[sec++]}. NHIỆM VỤ THỜI GIAN TỚI`,{bold:true,b:240,kn:true}));
  if(tk)tk.split(/\n+/).forEach(x=>kids.push(p(x.trim(),{ind:true})));
  else{
    const hn=`ngày 10/01/${Y.Y2}`,t=[];
    t.push(`1. Chỉ huy các đơn vị: chỉ đạo tập trung hoàn thành kế hoạch năm ${Y.Y1}; chốt số liệu thực hiện cả năm, gửi biểu BM 07 chính thức về ${orgS} trước ${hn}.`);
    if(under.length)t.push(`2. Các đơn vị chưa hoàn thành kế hoạch (${list(under)}): đánh giá rõ nguyên nhân, đề ra giải pháp đẩy nhanh thi công, nghiệm thu, thanh toán các công trình chuyển tiếp; báo cáo kết quả trước ${hn}.`);
    if(ws.length)t.push(`${t.length+1}. Các đơn vị có số liệu cần xem lại (${list(ws)}): rà soát, chỉnh sửa theo nội dung nêu tại Mục III, gửi lại biểu trước ${hn}.`);
    t.push(`${t.length+1}. Các đơn vị: chi tiết kế hoạch năm ${Y.Y2} theo từng công trình và từng quý; đẩy mạnh tiếp thị, đấu thầu để bảo đảm khối lượng công việc năm ${Y.Y2}.`);
    t.push(`${t.length+1}. Phòng Tham mưu - Kế hoạch: tổng hợp, tham mưu Thủ trưởng giao kế hoạch sản xuất kinh doanh năm ${Y.Y2}; theo dõi, đôn đốc các đơn vị thực hiện.`);
    t.push(`${t.length+1}. Phòng Tài chính - Kế toán: phối hợp rà soát số liệu doanh thu, thanh toán, giá trị dở dang của các đơn vị; bảo đảm khớp đúng giữa kế hoạch và tài chính.`);
    t.forEach(x=>kids.push(p(x,{ind:true})));
  }
  kids.push(p(`Trên đây là báo cáo tổng hợp danh mục công trình thực hiện năm ${Y.Y1} và kế hoạch năm ${Y.Y2}${formal?', kính báo cáo Thủ trưởng xem xét, chỉ đạo':''}./.`,{ind:true}));
  kids.push(p('(Kèm theo Phụ lục BM 07 tổng hợp chi tiết công trình)',{it:true,size:26}));
  if(formal){
    const rc=v('bRecv').split(/\n+/).filter(Boolean);if(!rc.length)rc.push('- Thủ trưởng;','- Các đơn vị;','- Lưu: VT, KH.');
    kids.push(new P({spacing:{before:120,after:0},children:[]}));
    kids.push(frame([4300,5055],[
      [p('Nơi nhận:',{bold:true,it:true,size:24,al:A.LEFT,a:0,line:240}),...rc.map(x=>p(x,{size:22,al:A.LEFT,a:0,line:240}))],
      [p((v('bSign')||'THỦ TRƯỞNG').toUpperCase(),{al:A.CENTER,bold:true,a:0,line:240}),p('',{a:1500}),p(v('bName'),{al:A.CENTER,bold:true,a:0})]]));
  }
  const doc=new D.Document({styles:{default:{document:{run:{font:'Times New Roman',size:28}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1134,bottom:1134,left:1701,right:850}}},children:kids}]});
  await save(`Bao_cao_tong_hop_BM07_${stamp()}.docx`,await D.Packer.toBlob(doc));
}

/* ---------- sự kiện ---------- */
$('bPickDir').onclick=()=>$('bDir').click();
if(matchMedia('(pointer:coarse) and (max-width:900px)').matches){$('bPickDir').classList.add('hide');$('bPickFiles').classList.add('pri');$('bPickFiles').textContent='Chọn tệp (chọn được nhiều tệp)'}
$('bPickFiles').onclick=()=>$('bFiles').click();
$('bDir').onchange=e=>{addFiles([...e.target.files].map(f=>({f,path:f.webkitRelativePath||f.name})));e.target.value=''};
$('bFiles').onchange=e=>{addFiles([...e.target.files].map(f=>({f,path:f.name})));e.target.value=''};
$('bDrop').onclick=()=>$('bDir').click();
$('bDrop').onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();$('bDir').click()}};
['dragenter','dragover'].forEach(t=>$('bDrop').addEventListener(t,e=>{e.preventDefault();$('bDrop').classList.add('on')}));
['dragleave','drop'].forEach(t=>$('bDrop').addEventListener(t,e=>{e.preventDefault();$('bDrop').classList.remove('on')}));
$('bDrop').addEventListener('drop',async e=>{
  const out=[],items=[...(e.dataTransfer.items||[])];
  const ents=items.map(i=>i.webkitGetAsEntry&&i.webkitGetAsEntry()).filter(Boolean);
  if(ents.length){for(const en of ents)await walkEntry(en,'',out)}else [...e.dataTransfer.files].forEach(f=>out.push({f,path:f.name}));
  addFiles(out);
});
const clearAll=()=>{GU.clear();if(window.YC)YC.clear();Object.keys(onSet).forEach(k=>delete onSet[k]);['gen','bm'].forEach(k=>delete texts[k]);$('bEval').value='';$('bTask').value='';U.length=0;SRC.length=0;Q.length=0;qStop=true;Object.keys(DTM).forEach(k=>delete DTM[k]);mapFor=null;years.set=false;$('bMsg').textContent='';$('bMap').classList.add('hide');render()};
$('bClear').onclick=clearAll;
const reparseAll=()=>{U.forEach(u=>{if(!u.err&&u.wb)parse(u)});render()};
$('bBal').onchange=reparseAll;$('bY1').onchange=()=>{years.set=true;reparseAll()};$('bY2').onchange=()=>{years.set=true;reparseAll()};
document.addEventListener('change',e=>{
  const d=e.target.dataset;const u=U.find(x=>x.id==(d.on||d.name||d.sheet||d.scale));
  if(d.on&&u){u.on=e.target.checked;onSet[u.file+'|'+u.sheet]={v:u.on,b:Math.max(...U.map(z=>z.batch||0))};render()}
  else if(d.name&&u){u.name=e.target.value.trim()||u.name;saveMemo(u);renderSum()}
  else if(e.target.id==='dfB'){dF.b=e.target.value;renderDash()}
  else if(e.target.id==='dfS'){dF.s=e.target.value;renderDash()}
  else if(e.target.id==='tdUnit'){tdU=+e.target.value;tdN=12;renderTodo()}
  else if(d.sheet&&u){u.sheet=e.target.value;u.mapOv={};u.fixed={...((fixes[base(u.file)+'|'+u.size]||{})[u.sheet]||{})};parse(u);saveMemo(u);render()}
  else if(d.scale&&u){u.scaleSel=e.target.value==='null'?null:+e.target.value;parse(u);saveMemo(u);render()}
  else if(d.mk&&mapFor){const m=U.find(x=>x.id===mapFor);m.mapOv[d.mk]=e.target.value===''?null:+e.target.value;parse(m);saveMemo(m);render()}
});
document.addEventListener('click',e=>{
  const t=e.target.closest('button');if(!t)return;const d=t.dataset;
  if(d.map){mapFor=+d.map;renderMap(U.find(u=>u.id===mapFor));$('bMap').scrollIntoView({behavior:'smooth',block:'start'})}
  if(d.mapclose){mapFor=null;$('bMap').classList.add('hide')}
  if(d.mapreset){const u=U.find(x=>x.id==d.mapreset);u.mapOv={};parse(u);saveMemo(u);render()}
  onUi(t,d);
});
$('bDet').addEventListener('click',e=>{if(e.target.id==='bDet')closeDet()});
$('bCam').onclick=()=>$('bCamF').click();$('bCamF').onchange=e=>{addFiles([...e.target.files].map(f=>({f,path:f.name})));e.target.value=''};
window.TUNA={U,SRC,Q,DTM,addFiles,render,active,openDetail,get busy(){return qRun||!!(window.KY&&KY.busy)}};
/* phần nối với kho lưu theo kỳ */
const orgsNow=()=>[...new Set(active().map(u=>B.unitInfo(u.name).name||u.name).concat(DTL().map(u=>u.name),GU.G.topics.flatMap(P=>P.orgs)).filter(x=>x&&!/^Toàn (Tổng|Binh)/.test(x)))];
const yrOf=u=>{let y=0;(u.p.paths||[]).forEach(p=>p.forEach(t=>{const m=B.nd(t).match(/(?:ke hoach|kh) nam (20\d\d)/);if(m)y=Math.max(y,+m[1])}));return y?BANG.period('năm '+(y-1)):null};
function fileInfo(b){
  const L=SRC.filter(e=>(!b||e.x.batch===b)&&!['err','skip'].includes(e.state)),many=L.filter(e=>e.state==='wait').length>40;
  return {files:L.filter(e=>!(many&&e.state==='wait')).map(e=>{const p=e.path,own=z=>z===p||String(z).startsWith(p+' ('),us=U.filter(u=>own(u.file)),ts=GU.T.filter(t=>own(t.path)),ds=GU.docs.filter(d=>own(d.path)),dt=DTL().filter(u=>['kq','kh'].some(k=>u[k]&&own(u[k].file)));
    const by=['kq','kh'].flatMap(k=>dt.filter(u=>u[k]&&u[k].yr&&own(u[k].file)).map(u=>BANG.period('năm '+(u[k].yr-(k==='kh'?1:0)))));
    const c={};us.map(yrOf).concat(by,ts.map(t=>t.per),ds.map(d=>d.per)).forEach(q=>{if(q&&q.y)(c[q.k]=c[q.k]||{q,n:0}).n++});const per=(Object.values(c).sort((x,y)=>y.n-x.n||y.q.o-x.q.o)[0]||{}).q||null;
    const row=ts.length?GU.G.topics.flatMap(P=>P.recs.filter(r=>own(r.T.path)).map(r=>r.org)):[],orgs=us.map(u=>B.unitInfo(u.name).name||u.name).concat(dt.map(u=>u.name),row,GU.F.filter(f=>own(f.d.path)).map(f=>f.org));
    const rep=U.filter(u=>u.sup&&own(u.sup)&&!u.on).map(u=>B.unitInfo(u.name).name||u.name).concat(dt.filter(u=>['kq','kh'].some(k=>u[k]&&u[k].sup)).map(u=>u.name),GU.G.topics.flatMap(P=>(P.repl||[]).filter(r=>own(r.by)).map(r=>r.org)),GU.F.filter(f=>['cu','trung'].includes(f.st)&&f.by&&own(f.by.d.path)&&(f.by.d.batch||0)>(f.d.batch||0)).map(f=>f.org));
    const cl=l=>[...new Set(l.filter(x=>x&&!/^Toàn (Tổng|Binh)/.test(x)))];return {x:e.x,path:p,name:e.name,per,pers:Object.keys(c),orgs:cl(orgs),rep:cl(rep)}})}}
const FORM=['bY1','bY2'];
if(window.KY)KY.start({load,render,toast,save,stamp,clear:clearAll,drop(p){dropPath(p);dedupe();render()},has:()=>SRC.length>0,orgs:orgsNow,info:fileInfo,
  idle:async()=>{while(qRun)await new Promise(r=>setTimeout(r,120))},
  state:()=>({y:years.set?FORM.map(k=>$(k).value):null,bal:$('bBal').checked,on:{...onSet},gu:GU.state(),yc:window.YC&&YC.state(),tx:[$('bEval').value,$('bTask').value],tx2:{...texts}}),
  setState(s){if(!s)return;if(s.y){FORM.forEach((k,i)=>$(k).value=s.y[i]);years.set=true}$('bBal').checked=s.bal!==false;Object.assign(onSet,s.on||{});GU.setState(s.gu);if(window.YC)YC.setState(s.yc);if(s.tx){$('bEval').value=s.tx[0];$('bTask').value=s.tx[1]}Object.assign(texts,s.tx2||{});if(U.length)dedupe()},
  reloadStore(){Object.assign(fixes,store.get('fixes',{}));Object.assign(memo,store.get('units',{}));GU.reloadStore()}});
['bEval','bTask'].forEach(k=>$(k).addEventListener('change',()=>window.KY&&KY.touch()));
$('bXlsx').onclick=exportXlsx;
$('bXlsxDT').onclick=exportDT;
$('bDocx').onclick=()=>exportDocx().catch(e=>{toast('Lỗi tạo Word: '+e.message);console.error(e)});
$('bAi').onclick=aiWrite;
const keep=['bTop','bOrg','bNo','bPlace','bSign','bName','bStyle','bRecv'];
const meta=store.get('meta',{});keep.forEach(k=>{if(meta[k]!=null)$(k).value=meta[k]});
keep.forEach(k=>$(k).addEventListener('change',()=>store.set('meta',Object.fromEntries(keep.map(x=>[x,$(x).value])))));
ycDraw();
if(window.claude?.use){
  claude.use('sample').then(x=>{sample=x;$('bAi').classList.toggle('hide',!x);render()});
  claude.use('downloads').then(x=>{dl=x});
}
}
