/* Lưu số liệu theo kỳ báo cáo ngay trên máy (IndexedDB): tệp gốc, kết quả nhận dạng ảnh, các chỗ đã sửa.
   Mở phần mềm là nạp lại đúng như lần trước; nạp thêm thì chỉ thay đơn vị gửi lại. */
window.KY=(()=>{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db=null,A=null,L=[],cur=null,lock=Promise.resolve(),load=0,tm=0,said='',bad='',wait=0;
const ls={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const dt=t=>{const d=new Date(t),p=n=>String(n).padStart(2,'0');return `${p(d.getHours())}:${p(d.getMinutes())} ngày ${p(d.getDate())}/${p(d.getMonth()+1)}/${d.getFullYear()}`};
const low=s=>s.charAt(0).toLocaleLowerCase('vi')+s.slice(1);

/* ---------- kho trên máy ---------- */
function open(){return new Promise((r,j)=>{if(!window.indexedDB)return j(new Error('không có kho lưu'));const q=indexedDB.open('tuna-thong-ke',1);
  q.onupgradeneeded=()=>{const d=q.result;d.createObjectStore('ky',{keyPath:'id'});d.createObjectStore('tep',{keyPath:'key'}).createIndex('ky','ky')};
  q.onsuccess=()=>{q.result.onversionchange=()=>q.result.close();r(q.result)};q.onerror=()=>j(q.error);q.onblocked=()=>j(new Error('kho đang bận'));setTimeout(()=>j(new Error('kho không trả lời')),8000)})}
const tx=(st,mode,fn)=>new Promise((r,j)=>{const t=db.transaction(st,mode);let v;const q=fn(t);if(q&&'onsuccess' in q)q.onsuccess=()=>v=q.result;t.oncomplete=()=>r(v);t.onerror=()=>j(t.error);t.onabort=()=>j(t.error||new Error('bị hủy'))});
const all=()=>tx('ky','readonly',t=>t.objectStore('ky').getAll());
const files=id=>tx('tep','readonly',t=>t.objectStore('tep').index('ky').getAll(id));
const putKy=k=>tx('ky','readwrite',t=>{t.objectStore('ky').put(k)});
const delKy=async id=>{const ks=await tx('tep','readonly',t=>t.objectStore('tep').index('ky').getAllKeys(id));await tx(['ky','tep'],'readwrite',t=>{ks.forEach(k=>t.objectStore('tep').delete(k));t.objectStore('ky').delete(id)})};
const sort=()=>L.sort((a,b)=>(b.per?b.per.o:0)-(a.per?a.per.o:0)||b.updated-a.updated);
const mk=(name,per)=>({id:uid(),name,per:per||null,created:Date.now(),updated:Date.now(),batch:0,few:{},ed:null,auto:1});
const errText=e=>/quota/i.test((e&&(e.name+e.message))||'')?'ổ đĩa hoặc trình duyệt hết chỗ':(e&&e.message)||String(e);

/* ---------- nạp thêm tệp ---------- */
function add(list){ // mọi lần nạp xếp hàng, xong lần này mới tới lần sau
  wait++;const p=lock.then(()=>add1(list)).finally(()=>wait--);lock=p.catch(e=>console.error(e));return p}
async function add1(list){
  if(!list.length)return A.load(list);
  if(!db){list.forEach(x=>x.batch=1);return A.load(list,{few:list.length<=15})}
  if(!cur){cur=mk('');cur.tmp=1}
  const b=++cur.batch;list.forEach(x=>x.batch=b);cur.few[b]=list.length<=15;
  const n0=A.has(),before=A.orgs();
  await A.load(list,{few:cur.few[b]});await A.idle();
  const I=A.info(b);if(!I.files.length){if(!n0){cur=null}draw();return}
  await settle(b,I,n0,before);
}
const modeOf=l=>{const c={};l.forEach(p=>{if(p)(c[p.k]=c[p.k]||{p,n:0}).n++});return (Object.values(c).sort((a,b)=>b.n-a.n||b.p.o-a.p.o)[0]||{}).p||null};
const typ=p=>p.k.replace(/^\d*-/,'').replace(/[\d-]+$/,'');
const other=(a,b)=>a&&b&&a.k!==b.k&&(typ(a)===typ(b)||a.y&&b.y&&a.y!==b.y);
async function settle(b,I,n0,before){
  const nm=l=>l.slice(0,3).map(f=>f.name).join(', ')+(l.length>3?` và ${l.length-3} tệp khác`:'');
  if(!n0){ // lần nạp đầu của một kỳ
    const p=modeOf(I.files.map(f=>f.per)),old=p&&L.find(k=>k.id!==cur.id&&k.per&&k.per.k===p.k);
    if(old&&cur.tmp){
      const a=await ask(`Đã có số liệu ${low(old.name)} lưu trên máy`,[`Các tệp vừa nạp (${nm(I.files)}) cũng là ${low(p.l)}. Kỳ đã lưu được cập nhật lần cuối lúc ${dt(old.updated)}.`],[['them','Nạp bổ sung vào kỳ đã lưu','Đơn vị nào gửi lại thì thay số đơn vị đó, đơn vị khác giữ nguyên'],['moi','Lưu thành kỳ riêng','Số liệu đã lưu không thay đổi'],['thoi','Không nạp','']]);
      if(a==='them')return moveTo(old,I.files.map(f=>f.x));if(a==='thoi'){cur=null;A.clear();return draw()}
      if(L.some(k=>k.name===p.l)){let i=2;while(L.some(k=>k.name===`${p.l} (${i})`))i++;cur.name=`${p.l} (${i})`;cur.auto=0}
    }
    if(cur.auto){cur.per=p;cur.name=p?p.l:cur.name||`Chưa rõ kỳ, nạp ngày ${dt(Date.now()).split('ngày ')[1]}`}
    delete cur.tmp;if(cur.per)A.render();said=p||!cur.auto?'':'Các tệp không ghi kỳ báo cáo, Anh bấm Đổi tên để ghi đúng kỳ';return commit(b,I.files);
  }
  const far=cur.per?I.files.filter(f=>other(f.per,cur.per)&&!f.pers.includes(cur.per.k)):[],stay=I.files.filter(f=>!far.includes(f));
  if(far.length){
    const p=modeOf(far.map(f=>f.per)),old=L.find(k=>k.id!==cur.id&&k.per&&k.per.k===p.k);
    const a=await ask(`${far.length>1?far.length+' tệp là':'Tệp này là'} số liệu ${low(p.l)}`,[`Đang mở kỳ: ${cur.name}.`,`Tệp: ${nm(far)}.`],[['tach',old?`Nạp vào kỳ ${old.name} đã lưu`:`Lưu thành kỳ ${p.l}`,`Số liệu ${low(cur.name)} giữ nguyên`],['chung',`Để chung trong ${low(cur.name)}`,'Dùng khi cần xem hai kỳ cạnh nhau'],['thoi','Không nạp',stay.length?'Bỏ các tệp khác kỳ này':'']]);
    if(a==='tach'){if(stay.length)await store(b,stay);else{cur.batch--;}await putKy(cur);const t=old||Object.assign(mk(p.l,p),{auto:1});if(!old){t.per=p;L.push(t);await putKy(t)}return moveTo(t,far.map(f=>f.x))}
    if(a==='thoi'){if(stay.length)await store(b,stay);await putKy(cur);return openKy(cur.id)}
    return report(b,I.files,before);
  }
  // không ghi kỳ mà lại thay số đang có: hỏi trước khi thay
  const vague=I.files.filter(f=>!f.per&&f.rep.length);
  if(vague.length){
    const o=[...new Set(vague.flatMap(f=>f.rep))];
    const a=await ask('Tệp không ghi rõ kỳ báo cáo',[`Tệp: ${nm(vague)}.`,`Nếu là ${low(cur.name)}, phần mềm sẽ thay số liệu đang có của: ${o.slice(0,6).join(', ')}${o.length>6?'…':''}.`],[['dung',`Đúng là ${low(cur.name)}, thay số cũ`,'Số cũ vẫn xem lại được trong danh sách'],['khac','Là kỳ khác, lưu riêng',`Số liệu ${low(cur.name)} giữ nguyên`],['thoi','Không nạp','']]);
    const rest=I.files.filter(f=>!vague.includes(f));
    if(a==='khac'){const n=await askName('Tệp này thuộc kỳ nào?','');const per=n&&BANG.period(n),old=per&&L.find(k=>k.per&&k.per.k===per.k);if(rest.length)await store(b,rest);await putKy(cur);const t=old||mk(n||`Chưa rõ kỳ, nạp ngày ${dt(Date.now()).split('ngày ')[1]}`,per);t.auto=0;if(!old)L.push(t);await putKy(t);return moveTo(t,vague.map(f=>f.x))}
    if(a==='thoi'){if(rest.length)await store(b,rest);await putKy(cur);return openKy(cur.id)}
  }
  if(!cur.per&&cur.auto){const p=modeOf(I.files.map(f=>f.per));if(p){cur.per=p;cur.name=p.l}}
  return report(b,I.files,before);
}
/* nói rõ lần nạp này đã đổi những gì */
async function report(b,fs,before){
  const now=A.orgs(),rep=[...new Set(fs.flatMap(f=>f.rep))],mine=[...new Set(fs.flatMap(f=>f.orgs))],nw=mine.filter(o=>!before.includes(o)),keep=now.filter(o=>before.includes(o)&&!rep.includes(o)&&!mine.includes(o)).length;
  const add=mine.filter(o=>before.includes(o)&&!rep.includes(o)).length,un=fs.filter(f=>!f.per&&f.orgs.length);
  said=[rep.length?`Đã thay số liệu của ${rep.slice(0,5).join(', ')}${rep.length>5?` và ${rep.length-5} đơn vị khác`:''}`:'',nw.length?`${rep.length?'thêm':'Đã thêm'} ${nw.slice(0,5).join(', ')}${nw.length>5?` và ${nw.length-5} đơn vị khác`:''}`:'',add?`${rep.length||nw.length?'bổ sung':'Đã bổ sung'} nội dung cho ${add} đơn vị đã có`:'',keep?`${keep} đơn vị khác giữ nguyên`:'',un.length&&cur.per?`${un.length} tệp không ghi kỳ, tính vào ${low(cur.name)}`:''].filter(Boolean).join('; ');
  return commit(b,fs);
}
async function moveTo(k,xs){ // mở kỳ khác rồi nạp các tệp này vào
  if(k.batch||k.id!==cur?.id)await openKy(k.id,1);const n0=A.has(),before=A.orgs(),b=++cur.batch;xs.forEach(x=>{x.batch=b});cur.few[b]=xs.length<=15;
  await A.load(xs,{few:cur.few[b]});await A.idle();const I=A.info(b);if(!n0){said='';return commit(b,I.files)}return report(b,I.files,before);
}
async function store(b,fs){
  for(const f of fs){const x=f.x,own=x.files||[x.f],r={key:cur.id+'|'+f.path,ky:cur.id,path:f.path,batch:b,add:Date.now(),set:x.files?1:0,files:[]};
    for(const q of own)r.files.push({name:q.name,type:q.type,mtime:q.lastModified,buf:await q.arrayBuffer()});
    if(x.ocr)r.ocr=x.ocr;await tx('tep','readwrite',t=>{t.objectStore('tep').put(r)})}
}
async function commit(b,fs){
  try{await store(b,fs);cur.updated=Date.now();cur.ed=A.state();cur.n=A.info(0).files.length;cur.no=A.orgs().length;if(!L.includes(cur))L.push(cur);await putKy(cur);ls.set('ky_mo',cur.id);sort();bad='';
    if(navigator.storage&&navigator.storage.persist)navigator.storage.persist().catch(()=>{})}
  catch(e){console.error(e);bad=`Chưa lưu được số liệu xuống máy (${errText(e)}). Số liệu vẫn dùng được trong lần mở này.`}
  draw();
}
/* ảnh vừa nhận dạng xong sau khi đã lưu: ghi thêm kết quả, lần sau khỏi đọc lại */
async function ocr(x,path){if(!db||!cur||load)return;try{const key=cur.id+'|'+path,r=await tx('tep','readonly',t=>t.objectStore('tep').get(key));if(!x.ocr)return;if(r){r.ocr=x.ocr;await tx('tep','readwrite',t=>{t.objectStore('tep').put(r)})}else if(!wait)await store(x.batch,[{x,path}])}catch(e){console.error(e)}}
/* sửa tay ở bất kỳ đâu: ghi lại sau nửa giây */
function touch(){if(!db||!cur||cur.tmp||load)return;clearTimeout(tm);tm=setTimeout(flush,500)}
async function flush(){clearTimeout(tm);if(!db||!cur||cur.tmp||load||!L.includes(cur))return;const s=JSON.stringify(A.state());if(s===JSON.stringify(cur.ed))return;cur.ed=JSON.parse(s);cur.updated=Date.now();try{await putKy(cur);draw()}catch(e){console.error(e)}}

/* ---------- mở kỳ ---------- */
async function openKy(id,quiet){
  await flush();const k=L.find(z=>z.id===id);if(!k)return;load++;said='';
  try{A.clear();cur=k;draw();const R=(await files(id)).sort((a,b)=>a.batch-b.batch||a.add-b.add),bs=[...new Set(R.map(r=>r.batch))];A.setState(k.ed);
    for(const b of bs){const xs=[];R.filter(r=>r.batch===b).forEach(r=>{const fs=r.files.map(q=>new File([q.buf],q.name,{type:q.type,lastModified:q.mtime}));xs.push({f:fs[0],path:r.path,batch:b,ocr:r.ocr,...(r.set?{files:fs}:{})})});await A.load(xs,{few:k.few[b]!==false,open:k.name});await A.idle()}
    A.setState(k.ed);A.render();ls.set('ky_mo',id)}
  finally{load--}
  draw();
}
const again=id=>{wait++;const p=lock.then(()=>openKy(id)).finally(()=>wait--);lock=p.catch(e=>{console.error(e);A.toast('Không mở được kỳ này: '+errText(e))});return p};
async function dropFile(path){
  if(!db||!cur)return A.drop(path);const a=await ask('Bỏ tệp này khỏi kỳ đang mở?',[path,'Số liệu của tệp không còn trong kỳ này. Tệp gốc của Anh trên máy không bị ảnh hưởng.'],[['co','Bỏ tệp',''],['khong','Giữ lại','']],1);if(a!=='co')return;
  await tx('tep','readwrite',t=>{t.objectStore('tep').delete(cur.id+'|'+path)});cur.updated=Date.now();await flush();await putKy(cur);await again(cur.id);
}

/* ---------- sao lưu ra tệp, nạp lại ---------- */
async function backup(){
  await flush();const ks=await all(),parts=[],M=[];let off=0;const put=b=>{const u=b instanceof ArrayBuffer?new Uint8Array(b):b;parts.push(u);const o={o:off,n:u.byteLength??u.size};off+=o.n;return o};
  for(const k of ks){const fs=[];for(const r of await files(k.id)){const q={...r,files:r.files.map(f=>({...f,buf:put(f.buf)}))};if(r.ocr){q.ocr=[];for(const p of r.ocr)q.ocr.push({...p,vb:p.vb?put(await p.vb.arrayBuffer()):null})}fs.push(q)}M.push({k,fs})}
  const loc={};['bm07_fixes','bm07_units','gom_fixes','gom_lv','gom_lvorg','bm07_meta'].forEach(k=>{const v=ls.get(k);if(v)loc[k]=v});
  const h=new TextEncoder().encode(JSON.stringify({v:1,at:Date.now(),M,loc})),hd=new Uint8Array(12);hd.set(new TextEncoder().encode('TUNAKY1\n'));new DataView(hd.buffer).setUint32(8,h.length);
  await A.save(`TUNA_THONG_KE_sao_luu_${A.stamp()}.tuna`,new Uint8Array(await new Blob([hd,h,...parts]).arrayBuffer()));ls.set('ky_sl',String(Date.now()));draw();
}
async function restore(file){
  const buf=await file.arrayBuffer(),u=new Uint8Array(buf);if(new TextDecoder().decode(u.slice(0,8))!=='TUNAKY1\n')throw new Error('không phải tệp sao lưu của phần mềm này');
  const n=new DataView(buf).getUint32(8),H=JSON.parse(new TextDecoder().decode(u.slice(12,12+n))),z=12+n,get=p=>buf.slice(z+p.o,z+p.o+p.n);let c=0,s=0,copy=0,last=null;
  if(H.M.some(({fs})=>fs.some(r=>r.files.some(f=>z+f.buf.o+f.buf.n>buf.byteLength))))throw new Error('tệp sao lưu bị thiếu, chép lại từ bản gốc');
  for(const {k,fs} of H.M){const o=L.find(x=>x.id===k.id);if(o&&o.updated===k.updated){s++;continue}
    const id=o?uid():k.id,K={...k,id,name:o?`${k.name} (bản sao lưu ${dt(H.at).split('ngày ')[1]})`:k.name,auto:o?0:k.auto};if(o)copy++;
    for(const r of fs){const q={...r,key:id+'|'+r.path,ky:id,files:r.files.map(f=>({...f,buf:get(f.buf)}))};if(r.ocr)q.ocr=r.ocr.map(p=>({...p,vb:p.vb?new Blob([get(p.vb)],{type:'image/jpeg'}):null}));await tx('tep','readwrite',t=>{t.objectStore('tep').put(q)})}
    await putKy(K);L.push(K);last=K;c++}
  // các ô đã soát, đã sửa: bổ sung, không đè lên chỗ đang có
  Object.entries(H.loc||{}).forEach(([k,v])=>{try{ls.set(k,JSON.stringify({...JSON.parse(v),...JSON.parse(ls.get(k)||'{}')}))}catch{}});A.reloadStore();
  sort();if(last)await openKy((cur&&!copy?L.find(x=>x.id===cur.id):last).id);A.toast(c?`Đã nạp lại ${c} kỳ từ tệp sao lưu${s?`, ${s} kỳ đã có sẵn`:''}`:'Các kỳ trong tệp sao lưu đều đã có trên máy');draw();
}

/* ---------- hộp hỏi ---------- */
let cancel=null;
function box(html,first){let el=$('kDlg');if(!el){el=document.createElement('div');el.id='kDlg';el.className='ov';document.body.appendChild(el)}el.className='ov';el.innerHTML=`<div class="kdb" role="dialog" aria-modal="true" aria-labelledby="kDh">${html}</div>`;const f=el.querySelector(first||'button');f&&f.focus();return el}
const shut=()=>{const e=$('kDlg');if(e)e.className='ov hide';cancel=null};
function ask(title,lines,opts,red){return new Promise(r=>{const el=box(`<h3 id="kDh">${esc(title)}</h3>${lines.map(t=>`<p>${esc(t)}</p>`).join('')}<div class="kdo">${opts.map(([k,l,n],i)=>`<button data-k="${k}" class="${i?'':red?'red':'pri'}"><b>${esc(l)}</b>${n?`<span>${esc(n)}</span>`:''}</button>`).join('')}</div>`,red?'.kdo button:last-child':'');const done=v=>{shut();r(v)};cancel=()=>done(opts[opts.length-1][0]);el.onclick=e=>{const b=e.target.closest('[data-k]');if(b)done(b.dataset.k)}})}
function askName(title,val){return new Promise(r=>{const el=box(`<h3 id="kDh">${esc(title)}</h3><p class="small">Ví dụ: Tháng 11/2026, Quý IV năm 2026, Năm 2026.</p><input type="text" id="kNm" value="${esc(val)}" maxlength="80" aria-label="Tên kỳ"><div class="row" style="margin-top:14px"><button class="pri" data-k="1">Ghi lại</button><button data-k="">Thôi</button></div>`,'#kNm');const done=v=>{shut();r(v)};cancel=()=>done(null);const ok=()=>done($('kNm').value.trim()||null);el.onclick=e=>{const b=e.target.closest('[data-k]');if(b)b.dataset.k?ok():done(null)};$('kNm').onkeydown=e=>{if(e.key==='Enter')ok()};$('kNm').select()})}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&cancel)cancel()});

/* ---------- thanh chọn kỳ ---------- */
function draw(){
  const el=$('kBar');if(!el)return;const has=A.has();$('bClear').classList.toggle('hide',!!db||!has);
  if(!db){el.innerHTML=bad?`<p class="note small">${esc(bad)}</p>`:'';el.classList.toggle('hide',!bad);return}
  el.classList.remove('hide');const s=cur&&!cur.tmp&&L.includes(cur),sl=+ls.get('ky_sl')||0;
  el.innerHTML=`<div class="kb"><label class="gf"><span>Kỳ đang mở</span><select id="kSel">${s?'':`<option value="">${load?'Đang mở…':'Kỳ mới, chưa có tệp'}</option>`}${L.map(k=>`<option value="${k.id}" ${cur===k?'selected':''}>${esc(k.name)}${k.no?` – ${k.no} đơn vị`:''}</option>`).join('')}</select></label>
  ${s||has?'<button data-ky="moi">Kỳ mới</button>':''}${s?'<button data-ky="ten">Đổi tên</button>':''}<details class="kmo"><summary>Sao lưu, xóa kỳ</summary><div>${L.length?'<button data-ky="sao">Sao lưu tất cả các kỳ ra tệp</button>':''}<button data-ky="nap">Nạp lại từ tệp sao lưu</button>${s?'<button data-ky="xoa" class="red">Xóa kỳ đang mở</button>':''}<p class="small">${sl?`Lần sao lưu gần nhất: ${dt(sl)}.`:'Chưa sao lưu lần nào.'} Nên sao lưu trước khi cài lại Windows hoặc đổi máy.</p></div></details></div>
  <p class="small kst">${bad?`<b class="why">${esc(bad)}</b>`:load?'Đang mở số liệu đã lưu…':s?`Đã lưu trên máy này lúc ${dt(cur.updated)}.${said?` <b>${esc(said)}.</b>`:''} Đơn vị gửi lại thì nạp thêm tệp, phần mềm chỉ thay số của đơn vị đó.`:L.length?'Nạp tệp để lập kỳ mới, hoặc chọn kỳ đã lưu ở trên.':'Nạp tệp xong, số liệu tự lưu trên máy này theo từng kỳ; lần sau mở phần mềm là có ngay.'}${location.protocol==='file:'?' <b class="why">Phần mềm đang mở ở chế độ dự phòng nên không thấy số liệu đã lưu ở chế độ thường. Anh đóng lại và mở bằng biểu tượng trên màn hình.</b>':''}</p>`;
}
document.addEventListener('change',e=>{if(e.target.id==='kSel'&&e.target.value)again(e.target.value);if(e.target.id==='kFile'&&e.target.files[0]){const f=e.target.files[0];e.target.value='';lock=lock.then(()=>restore(f)).catch(x=>{console.error(x);A.toast('Không nạp được tệp sao lưu: '+errText(x))})}});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-ky]');if(b){const k=b.dataset.ky;
    if(k==='moi'){lock=lock.then(async()=>{await flush();cur=null;said='';A.clear();ls.set('ky_mo','');draw()})}
    if(k==='ten'){const n=await askName('Đổi tên kỳ',cur.name);if(n){cur.name=n;const p=BANG.period(n);if(p&&p.y)cur.per=p;cur.auto=0;cur.updated=Date.now();said='';await putKy(cur);sort();draw()}}
    if(k==='sao')backup().catch(x=>{console.error(x);A.toast('Không sao lưu được: '+errText(x))});if(k==='nap')$('kFile').click();
    if(k==='xoa'){const c=cur;if(await ask(`Xóa kỳ ${c.name}?`,[`Số liệu, các chỗ đã sửa của kỳ này trên máy sẽ mất hẳn, không lấy lại được trừ khi đã sao lưu. Tệp gốc của Anh không bị xóa.`],[['xoa','Xóa hẳn kỳ này',''],['thoi','Giữ lại','']],1)==='xoa')lock=lock.then(async()=>{await delKy(c.id);L=L.filter(x=>x!==c);cur=null;said='';A.clear();ls.set('ky_mo','');draw()}).catch(x=>A.toast('Không xóa được: '+errText(x)))}}
  const f=e.target.closest('[data-rmf]');if(f)dropFile(f.dataset.rmf)});
async function start(api){
  A=api;try{db=await open();L=await all();sort()}catch(e){db=null;bad='Trình duyệt này không cho lưu số liệu, mỗi lần mở phải nạp lại tệp.';draw();return}
  draw();const id=ls.get('ky_mo');if(id&&L.some(k=>k.id===id))await again(id);
}
return {start,add,touch,ocr,flush,get on(){return !!db},get cur(){return cur},get list(){return L},get loading(){return load>0},get busy(){return wait>0},get idle(){return lock}};
})();
