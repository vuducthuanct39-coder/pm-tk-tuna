/* Màn hình: các biểu phần mềm tự nhận ra từ tệp lẫn lộn, xem, chỉnh, xuất */
window.GU=(()=>{
const $=id=>document.getElementById(id),N=window.NGUON,B=window.BM07;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const isN=v=>typeof v==='number'&&isFinite(v),fm=v=>GOM.fm(v);
const T=[];let uid=0,G={topics:[],drop:[],cross:null},force={},names={},sel=null,picked=false,host=null,tdN=8;
const O={};                       // cách xem của từng biểu
const store={get(k,d){try{return JSON.parse(localStorage.getItem('gom_'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('gom_'+k,JSON.stringify(v))}catch{}}};
const fixes=store.get('fixes',{});
const docs=[],dec=store.get('lv',{}),orgs=store.get('lvorg',{});let F=[],did=0,lvN=6;
const opt=P=>{const o=O[P.id]||(O[P.id]={});o.hide=new Set(P.cols.filter(c=>(o.hn||P.lead).has(B.nd(c.show))).map(c=>c.i));return o};

/* ---------- nhận bảng từ một tệp đã đọc ---------- */
function add(wb,x,kind,used,S){
  let n=0,cells=0;const names=wb.SheetNames.filter(s=>!(used||[]).includes(s));
  names.forEach(s=>{const ws=wb.Sheets[s];if(!ws||!ws['!ref'])return;const hid=wb.Workbook&&wb.Workbook.Sheets&&(wb.Workbook.Sheets[wb.SheetNames.indexOf(s)]||{}).Hidden;
    let a=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true,blankrows:true});if(a.length>20000)a=a.slice(0,20000);
    if(kind==='Excel')a=N.numberize(a,true);cells+=a.reduce((q,r)=>q+r.filter(v=>v!=='').length,0);
    const L=BANG.tables(a,ws['!merges'],{file:x.f.name,path:x.path,sheet:s,kind,mtime:x.f.lastModified,text:S&&S.text});
    L.forEach((t,i)=>{t.id=++uid;t.batch=x.batch||0;t.size=x.f.size;t.no=i;if(hid)t.hid=1;t.many=names.length>1||L.length>1;if(L.length>1&&!/\d$/.test(t.sheet||''))t.part=i+1;
      const meta=S&&S.meta&&S.meta[s];t.pages=S&&S.pages;t.D=[];
      if(meta&&(kind==='PDF scan'||kind==='Ảnh')&&!t.turned)t.rows.forEach(o=>{if(o.ty==='sec')return;t.cols.forEach((c,j)=>{if(c.t!=='n')return;const m=meta[o.k+','+c.c],bad=typeof o.v[j]==='string'&&o.v[j];if((m&&m.d)||bad)t.D.push({o,j,m,why:m&&m.d||'Chưa đọc ra số'})})});
      const F=fixes[fk(t)]||{};t.D.forEach(d=>{const k=d.o.k+','+t.cols[d.j].c;if(k in F){d.o.v[d.j]=F[k];d.ok=1}});recheck(t);T.push(t);n++})});
  return {n,cells};
}
const fk=t=>t.file+'|'+t.size+'|'+t.sheet;
function recheck(t){t.doubt=t.D.filter(d=>!d.ok).length;t.checks=BANG.checkTotals(t)}
function removeFile(p){for(let i=docs.length-1;i>=0;i--)if(docs[i].path===p||docs[i].path.startsWith(p+' ('))docs.splice(i,1);for(let i=T.length-1;i>=0;i--)if(T[i].path===p||T[i].path.startsWith(p+' ('))T.splice(i,1)}
function clear(){pend=null;[names,O].forEach(o=>Object.keys(o).forEach(k=>delete o[k]));T.length=0;docs.length=0;F=[];lvN=6;force={};sel=null;picked=false;G={topics:[],drop:[],cross:null}}

/* chỗ chỉnh tay của kỳ đang mở: ghi theo tệp và trang, không theo số thứ tự */
const tk=t=>[t.path,t.size,t.sheet,t.no].join('|');let pend=null;
function state(){const id=Object.fromEntries(T.map(t=>[t.id,tk(t)])),f={},n={},g={},w={};
  Object.keys(force).forEach(k=>{if(id[k]&&force[k])f[id[k]]=force[k].with!=null?(id[force[k].with]?{to:id[force[k].with]}:'new'):force[k]});Object.keys(names).forEach(k=>{const z=k==='-1'?'lv':id[k];if(z)n[z]=names[k]});T.forEach(t=>{if(t.org&&t.org.by==='sửa tay')g[tk(t)]=t.org.name;else if(t.org===null&&t.orgX)g[tk(t)]=''});
  Object.keys(O).forEach(k=>{const z=k==='-1'?'lv':id[k],o=O[k];if(z&&(o.view||o.hn||o.main!=null))w[z]={view:o.view,hn:o.hn?[...o.hn]:undefined,main:o.main}});
  if(pend)[['f',f],['n',n],['g',g],['w',w]].forEach(([k,d])=>Object.keys(pend[k]||{}).forEach(z=>{if(!(z in d))d[z]=pend[k][z]}));return {f,n,g,w}}
function setState(s){pend=s?JSON.parse(JSON.stringify(s)):null}
function settle(){if(!pend)return;const m={};T.forEach(t=>m[tk(t)]=t);const go=(k,f)=>Object.keys(pend[k]||{}).forEach(z=>{if(z==='lv'||m[z]){if(f(z==='lv'?-1:m[z].id,pend[k][z],m[z])!==false)delete pend[k][z]}});
  go('g',(i,v,t)=>{t.org=v?{name:v,i:0,by:'sửa tay'}:null;if(!v)t.orgX=1});go('f',(i,v)=>{if(v&&v.to){if(!m[v.to])return false;force[i]={with:m[v.to].id}}else force[i]=v});go('n',(i,v)=>{names[i]=v});go('w',(i,v)=>{O[i]={...v,hn:v.hn?new Set(v.hn):undefined}})}
function run(extra,bm){settle();const o={force,extra:extra||[],bm:bm||[],dec,orgs,per:window.KY&&KY.cur?KY.cur.per:null};if(window.GOMLV&&docs.length){const r=GOMLV.run(T,docs,o);G=r.G;F=r.F}else{G=GOM.run(T,o);F=[]}G.topics.forEach(P=>{if(names[P.id])P.name=names[P.id]});return G}
const cur=()=>G.topics.find(P=>P.id===sel)||null;

/* ---------- biểu đồ ---------- */
function spec(P,V){
  if(P.lv)return GOMLV.spec(P);
  const m=V.main;if(!m)return null;const R=V.rows.filter(r=>r.ty==='d'),u=m.unit?` (${m.unit.l})`:'',L=(a,k)=>a.slice().sort((x,y)=>(y.a||0)-(x.a||0)).slice(0,k);let s=null;
  const ix=c=>V.cols.findIndex(x=>x.src===c.i&&!x.perk);
  if(V.kind==='ky'){const n=P.pers.length;s={title:`${m.show} theo kỳ${u}`,la:P.pers[n-2].l,lb:P.pers[n-1].l,rows:R.map(r=>({name:r.c[1],a:r.c[n],b:r.c[n+1]}))};
    if(R.length<2){s={title:`${m.show} theo kỳ${u}`,rows:P.pers.map((p,i)=>({name:p.l,a:R[0].c[2+i]}))}}}
  else if(V.kind==='matran'){const t=V.rows.find(r=>r.ty==='tot'),j0=V.cols.findIndex(c=>c.src===m.i),js=V.cols.map((c,j)=>j).filter(j=>j>=j0&&!V.cols[j].sumRow);if(t)s={title:`${m.show} theo đơn vị${u}`,rows:js.map(j=>({name:V.cols[j].name,a:t.c[j]}))}}
  else{const src=V.kind==='ds'&&P.orgs.length>1?V.rows.filter(r=>r.ty==='g'):R,nj=V.cols.findIndex(c=>c.t==='t'),kh=P.M.find(c=>c.q.w.includes('kehoach')&&!c.pct),bc=P.M.find(c=>c.q.w.includes('bienche')&&!c.pct),a=kh||bc,b=a&&a!==m&&!m.pct&&(m.q.w.includes('thuchien')&&kh||m.q.w.includes('comat')&&bc)?m:null,j=ix(m);if(j<0||nj<0)return null;
    s=b&&ix(a)>=0?{title:`${a.show} và ${m.show.charAt(0).toLocaleLowerCase('vi')+m.show.slice(1)}${u}`,la:a.show,lb:m.show,rows:src.map(r=>({name:r.c[nj],a:r.c[ix(a)],b:r.c[j]}))}:{title:m.show+u,rows:L(src.map(r=>({name:r.c[nj],a:r.c[j]})),15)}}
  if(!s)return null;s.rows=s.rows.filter(r=>isN(r.a)||isN(r.b));return s.rows.length>1&&s.rows.some(r=>r.a>0||r.b>0)?s:null;
}
function chart(s,max=15){if(!s)return '';const two=!!s.lb,R=s.rows.slice(0,max),mx=Math.max(1e-9,...R.flatMap(r=>[r.a||0,r.b||0])),w=v=>Math.max(0,(v||0)/mx*100);
  return `<div class="dc gch"><h3>${esc(s.title)}</h3><div class="${two?'pr':'pb'}">${R.map(r=>two?`<div class="prr" data-tip="${esc(r.name)}: ${esc(s.la)} ${fm(r.a)}, ${esc(s.lb)} ${fm(r.b)}"><span class="pbn">${esc(r.name)}</span><span class="prt">${r.a>0?`<i class="a" style="width:${w(r.a)}%"></i>`:'<i style="height:7px;display:block"></i>'}${r.b>0?`<i class="b" style="width:${w(r.b)}%"></i>`:''}</span><b>${fm(r.a)||'–'}<br><em>${fm(r.b)||'–'}</em></b></div>`:`<div class="pbr" data-tip="${esc(r.name)}: ${fm(r.a)}"><span class="pbn">${esc(r.name)}</span><span class="pbt"><i class="ok" style="width:${w(r.a)}%"></i></span><b>${fm(r.a)||'–'}</b></div>`).join('')}</div>${two?`<p class="small leg"><i class="sw a"></i>${esc(s.la)} <i class="sw b"></i>${esc(s.lb)}</p>`:''}${s.rows.length>max?`<p class="small">Hiện ${max} trong ${s.rows.length} dòng.</p>`:''}</div>`}
const png=s=>{try{return s&&window.BD?BD.bars(s):null}catch{return null}};

/* ---------- vẽ màn hình ---------- */
function tab(V,max=400){
  const dec=V.cols.map((c,j)=>c.t==='n'&&(c.pct||V.rows.some(r=>isN(r.c[j])&&Math.abs(r.c[j])<100&&r.c[j]%1)));
  const cell=(r,c,j)=>{const v=r.c[j],n=c.t==='n'||isN(v)&&j>0;return `<td class="${n?'n':''}${c.delta&&v<0?' neg':''}">${esc(isN(v)&&j?(c.delta&&v>0?'+':'')+v.toLocaleString('vi-VN',{maximumFractionDigits:dec[j]?1:c.pct?1:0}):v??'')}</td>`};
  return `<table><thead><tr>${V.cols.map(c=>`<th class="${c.t==='n'?'n':''}">${esc(c.name)}</th>`).join('')}</tr></thead><tbody>${V.rows.slice(0,max).map(r=>`<tr class="${r.ty==='tot'?'tot':r.ty==='g'?'grp':r.ty==='sec'?'sec':''}">${V.cols.map((c,j)=>cell(r,c,j)).join('')}</tr>`).join('')}${V.rows.length>max&&V.rows[V.rows.length-1].ty==='tot'?`<tr class="tot">${V.cols.map((c,j)=>cell(V.rows[V.rows.length-1],c,j)).join('')}</tr>`:''}</tbody></table>${V.rows.length>max?`<p class="small" style="padding:8px">Đang hiện ${max} trong ${V.rows.length} dòng, tệp Excel có đủ.</p>`:''}`;
}
const big=P=>{if(P.lv)return `${P.nf} số liệu`;const m=P.main;if(!m)return `${P.recs.length} dòng`;const V=GOM.view(P,P.keyT==='unit'?'donvi':'ds'),t=V.rows.find(r=>r.ty==='tot')||(V.rows.length===1?V.rows[0]:null),j=V.cols.findIndex(c=>c.src===m.i);return t&&isN(t.c[j])?`${fm(t.c[j])}${m.unit?' '+m.unit.l:''}`:`${P.recs.length} dòng`};
function render(h){
  host=h;const L=G.topics,tot=L.length+(h.bm?1:0)+(h.dt?1:0);
  if(sel!=='bm'&&!cur()){sel=null;picked=false}
  if(!picked)sel=h.bm||h.dt?'bm':L.length?L[0].id:null;if(sel==='bm'&&!(h.bm||h.dt))sel=L.length?L[0].id:null;
  $('gT').classList.toggle('hide',!tot&&!G.drop.length);$('gV').classList.toggle('hide',!cur());$('gXp').classList.toggle('hide',!cur());$('bXp').classList.toggle('hide',sel!=='bm');
  const card=(id,n,sub,v,tag)=>`<button class="tc" data-gsel="${id}" aria-pressed="${sel===id}"><span class="tch"><b>${esc(n)}</b>${tag?`<span class="kd${tag==='Cần xem'?' k1':''}">${esc(tag)}</span>`:''}</span><span class="tcv">${esc(v)}</span><span class="small">${esc(sub)}</span></button>`;
  const nT=T.length;
  $('gT').innerHTML=`<h2><b>2</b> ${tot>1?`Phần mềm nhận ra ${tot} loại biểu`:tot?'Phần mềm nhận ra một loại biểu':'Chưa thấy biểu số liệu'}</h2>
  ${tot?`<p class="small">${tot>1?'Các tệp nói về nội dung khác nhau được tách thành từng biểu, không cộng lẫn. Bấm một biểu để xem kết quả bên dưới.':'Kết quả tổng hợp ở bên dưới.'}</p>`:'<p class="small">Các tệp đã nạp không có bảng số liệu dùng được, lý do ghi bên dưới.</p>'}
  <div class="tcs">${h.bm?card('bm','Danh mục công trình',`${h.bm} đơn vị`,h.bmv,'Mẫu BM 07'):h.dt?card('bm','Đấu thầu',`${h.dt} đơn vị`,'Kết quả và kế hoạch','Mẫu BM 10, 11'):''}${L.map(P=>card(P.id,P.name,`${P.orgs.length>1?P.orgs.length+' đơn vị, ':''}${P.tabs.length} ${P.lv?'văn bản':'bảng'}${P.pers.length?', '+(P.pers.length>1?P.pers.length+' kỳ':P.pers[0].l.charAt(0).toLocaleLowerCase('vi')+P.pers[0].l.slice(1)):''}`,(P.main?P.main.show+': ':'')+big(P),P.issues.some(i=>i.lv==='warn')?'Cần xem':'')).join('')}</div>
  ${G.cross?`<details class="gx"><summary>Bảng chung theo đơn vị: ${G.cross.cols.length-2} chỉ tiêu chính của các biểu</summary><div class="box">${tab(G.cross)}</div></details>`:''}
  ${G.drop.length?`<details class="gx" ${tot?'':'open'}><summary>${G.drop.length} bảng không đưa vào tổng hợp, có ghi lý do</summary><ul class="files gdl">${G.drop.map(d=>`<li><span><b>${esc(GOM.lab(d.T))}</b><br><span class="small">${esc(d.T.title)}</span></span><span class="small">${esc(d.why)}</span><button data-guse="${d.T.id}">Vẫn dùng bảng này</button></li>`).join('')}</ul></details>`:''}`;
  const P=cur();if(P)renderTopic(P);renderLV();dash();
}
function renderTopic(P){
  const o=opt(P),V=GOM.view(P,o.view||P.best,o),w=P.issues.filter(i=>i.lv==='warn'),inf=P.issues.filter(i=>i.lv!=='warn'),many=P.tabs;
  const sel_=(id,l,opts,v)=>`<label class="gf"><span>${l}</span><select id="${id}">${opts.map(([a,b])=>`<option value="${esc(a)}" ${String(a)===String(v)?'selected':''}>${esc(b)}</option>`).join('')}</select></label>`;
  const single=V.kind==='matran'||V.kind==='ky'||P.lv&&V.kind!=='ds',act=document.activeElement&&document.activeElement.id;
  $('gV').innerHTML=`<h2><b>3</b> Kết quả tổng hợp</h2>
  <div class="gh"><input type="text" id="gName" value="${esc(P.name)}" aria-label="Tên biểu"><span class="small">${esc(P.why)}. Tên biểu sửa được ngay tại đây.</span></div>
  <div class="grm">${GOM.remarks(P).map(x=>`<p>${esc(x)}</p>`).join('')}</div>
  ${w.length?`<div class="gis"><b>${w.length} điểm cần xem lại</b><ul>${w.slice(0,o.allIs?999:5).map(i=>`<li>${esc(i.t)}${i.diff&&i.diff.length?` <span class="small">(${i.diff.slice(0,3).map(d=>`${esc(d.k)}, ${esc(d.c)}: ${fm(d.a)} và ${fm(d.b)}`).join('; ')})</span>`:''}${i.org?` <input type="text" data-gorg="${i.org}" list="gUnits" placeholder="Ghi đúng tên đơn vị" aria-label="Tên đơn vị báo cáo" class="gio">`:''}</li>`).join('')}</ul>${w.length>5&&!o.allIs?`<button data-gall="1">Xem cả ${w.length} điểm</button>`:''}</div>`:''}
  <datalist id="gUnits">${B.UNITS.map(u=>`<option value="${esc(u[1])}">`).join('')}</datalist><div id="gTodo"></div>
  <div class="row chips gvs" role="group" aria-label="Cách xem">${P.views.map(([k,l])=>`<button data-gview="${k}" aria-pressed="${V.kind===k}">${esc(l)}${k===P.best?' <i>(gợi ý)</i>':''}</button>`).join('')}</div>
  <div class="gfl">${single&&!P.lv&&P.M.length>1?sel_('gMain','Chỉ tiêu',P.M.map(c=>[c.i,c.show]),V.main.i):''}${P.pers.length>1&&V.kind!=='ky'?sel_('gPer','Kỳ',P.pers.slice().reverse().map(p=>[p.k,p.l]),V.per.k):''}${P.orgs.length>1?sel_('gOrg','Đơn vị',[['','Tất cả đơn vị']].concat(P.orgs.map(x=>[x,x])),o.org||''):''}<label class="gf"><span>Tìm</span><input type="text" id="gFind" value="${esc(o.find||'')}" placeholder="Tên, nội dung"></label>
  ${!single&&P.cols.filter(c=>c.has&&!c.key&&c.t!=='i').length>2?`<details class="gcol" ${o.colOpen?'open':''}><summary>Chọn cột${o.hide.size?` (đang ẩn ${o.hide.size} cột)`:''}</summary><div>${P.cols.filter(c=>c.has&&!c.key&&c.t!=='i').map(c=>`<label><input type="checkbox" data-gcol="${c.i}" ${o.hide.has(c.i)?'':'checked'}> ${esc(c.show)}</label>`).join('')}</div></details>`:''}</div>
  ${V.unit?`<p class="small gdv">${P.lv&&V.per?esc(V.per.l)+'. ':''}Đơn vị tính: ${esc(V.unit)}</p>`:''}<div class="box gtb">${V.rows.length?tab(V):'<p class="small" style="padding:12px">Không có dòng nào khớp điều kiện đang chọn.</p>'}</div>
  ${V.miss?`<p class="note small">${esc(V.miss)}</p>`:''}${chart(spec(P,V))}
  <details class="gx" ${o.src?'open':''} id="gSrcD"><summary>Nguồn số liệu: ${many.length} ${P.lv?'văn bản':'bảng, cách ghép cột'}</summary>${inf.length?`<ul class="small">${inf.map(i=>`<li>${esc(i.t)}</li>`).join('')}</ul>`:''}
  <div class="box"><table><thead><tr><th>Tệp, bảng</th><th>Đơn vị</th><th>Kỳ</th><th>Đơn vị tính gốc</th><th>Các cột được hiểu là</th><th></th></tr></thead><tbody>${many.map(t=>`<tr><td><span class="kd k${{'PDF scan':1,'Ảnh':1,'Word':3,'PDF':3}[t.kind]||4}">${esc(t.kind)}</span> <b>${esc(GOM.lab(t))}</b><br><span class="small">${esc(t.title)}</span></td><td><input type="text" ${t.lv||P.lv?'disabled':''} data-gorg="${t.id}" value="${esc(t.org?t.org.name:t.lv?t.rows[0].name:'')}" list="gUnits" placeholder="${P.keyT==='unit'?'Theo từng dòng':'Chưa rõ'}" aria-label="Đơn vị báo cáo" style="min-width:150px"></td><td class="small">${esc(t.per?t.per.l:'Không ghi')}</td><td class="small">${esc(t.unit?t.unit.l:'')}</td><td class="small">${P.cols.map((c,i)=>t.map[i]!=null&&c.t!=='i'&&BM07.nd(t.cols[t.map[i]].name)!==BM07.nd(c.name)?`${esc(t.cols[t.map[i]].name)} → <b>${esc(c.show)}</b>`:'').filter(Boolean).join('<br>')||(P.lv||t.lv?'Lấy từ câu văn':'Trùng tên cột')}</td>
    <td class="acts">${P.lv||t.lv?'':`<select data-gmove="${t.id}" aria-label="Chuyển bảng này"><option value="">Chuyển bảng…</option><option value="drop">Không dùng bảng này</option>${P.tabs.length>1?'<option value="new">Tách thành biểu riêng</option>':''}${G.topics.filter(q=>q!==P&&!q.lv).map(q=>`<option value="${q.tabs[0].id}">Gộp vào: ${esc(q.name)}</option>`).join('')}</select>`}</td></tr>`).join('')}</tbody></table></div></details>`;
  if(act==='gFind'){const e=$('gFind');e.focus();e.setSelectionRange(e.value.length,e.value.length)}
  todo(P);
}
/* ô đọc từ ảnh, bản scan chưa chắc: đối chiếu ngay với ảnh gốc */
async function todo(P){
  const el=$('gTodo'),L=P.tabs.flatMap(t=>t.D.filter(d=>!d.ok).map(d=>({...d,t,d})));if(!L.length){el.innerHTML='';return}
  const show=L.slice(0,tdN);el._l=show;
  el.innerHTML=`<div class="gtd"><h3>Còn ${L.length} ô số cần đối chiếu với bản gốc</h3><p class="small">Bên trái là ảnh cắt từ bản gốc. Đúng thì bấm Đúng, sai thì sửa số rồi bấm.</p><div class="tdl">${show.map((x,i)=>{const c=x.t.cols[x.j],v=x.o.v[x.j];return `<div class="td1"><div class="tdi" data-gi="${i}"></div><div class="tdx"><b>${esc(c.name)}</b><span class="small">${esc(GOM.lab(x.t))} · ${esc(x.o.name||'dòng cộng')}</span><span class="small why">${esc(x.why)}${x.m&&x.m.alt?`. Lần đọc khác: ${esc(x.m.alt)}`:''}</span></div><input type="text" inputmode="decimal" data-gv="${i}" value="${esc(isN(v)?fm(v):'')}" placeholder="trống" aria-label="Số đúng: ${esc(c.name)}"><div class="tdb"><button class="pri" data-gok="${i}">Đúng</button></div></div>`}).join('')}</div><div class="row" style="margin-top:10px">${L.length>tdN?`<button data-gmore="1">Xem thêm (còn ${L.length-tdN})</button>`:''}${show.length>1?`<button data-gallok="1">Đã xem, ${show.length} ô trên đây đều đúng</button>`:''}</div></div>`;
  for(const d of el.querySelectorAll('.tdi')){const x=show[+d.dataset.gi];const im=x.m&&x.t.pages?await N.cellImage(x.t.pages,x.m,{max:300}).catch(()=>null):null;if(d.isConnected)d.innerHTML=im?`<img alt="Ảnh ô số trên bản gốc" src="${im}">`:'<span class="small">Không có ảnh</span>'}
}
function fix(x,txt){
  const s=String(txt).trim();let v=null;if(s){v=/^-?[1-9]\d{0,2}(,\d{3})+$/.test(s)?+s.replace(/,/g,''):B.num(s);if(v==null){host.toast('Số chưa đúng dạng, ví dụ: 1.234,5');return false}}
  if(isN(v)&&isN(x.o.v[x.j])&&s===fm(x.o.v[x.j]))v=x.o.v[x.j];
  x.o.v[x.j]=v;x.d.ok=1;const t=x.t,k=fk(t);(fixes[k]=fixes[k]||{})[x.o.k+','+t.cols[x.j].c]=v;store.set('fixes',fixes);recheck(t);return true;
}
function dash(){
  const L=G.topics.filter(P=>P.main||P.lv);$('gDash').innerHTML=L.length?`<h3 class="gdh">${host.bm?'Các biểu khác':'Các biểu đã lập'}</h3><div class="gdg">${L.map(P=>{const V=GOM.view(P,(opt(P).view)||P.best,opt(P));return `<article class="gdc"><div class="row"><h3>${esc(P.name)}</h3><button data-gsel="${P.id}" data-gjump="1">Xem biểu</button></div>${GOM.remarks(P).slice(0,3).map(x=>`<p class="small">${esc(x)}</p>`).join('')}${chart(spec(P,V),10)}</article>`}).join('')}</div>`:'';
}


/* ---------- số liệu trong lời văn: đọc, soát từng câu ---------- */
const dkey=d=>d.file+'|'+d.size;
function addText(S,x,kind,folder){
  const t=(S&&(S.prose??S.text)||'').trim();if(!window.GOMLV||!/\d/.test(t))return {n:0,w:0};
  const d=GOMLV.doc(t,{id:++did,file:x.f.name,path:x.path,size:x.f.size,kind,mtime:x.f.lastModified,batch:x.batch||0,title:S.title,folder:folder||'',wrap:!!S.wrap,low:new Set((S.nums||[]).filter(n=>n.c!=null&&n.c<72).map(n=>n.t.replace(/^\D+|\D+$/g,'')))});
  d.pages=S.pages;d.nums=S.nums||[];if(!d.D.facts.length)return {n:0,w:0};docs.push(d);return {n:d.D.facts.filter(f=>!f.rep).length,w:d.D.facts.filter(f=>!f.rep&&f.why.length).length};
}
const ST={lay:['ok','Đưa vào biểu lời văn'],khop:['ok','Đã có trong bảng, khớp'],lech:['err','Lệch với bảng'],trung:['','Trùng văn bản khác'],cu:['','Dùng bản khác'],bo:['','Anh đã bỏ'],them:['ok','Bổ sung vào biểu'],thay:['ok','Thay số cũ trong bảng']};
const mark=f=>esc(f.s.slice(Math.max(0,f.i-150),f.i)).replace(/^/,f.i>150?'…':'')+`<mark>${esc(f.s.slice(f.i,f.e))}</mark>`+esc(f.s.slice(f.e,f.e+110))+(f.s.length>f.e+110?'…':'');
const lvAll=()=>F.filter(f=>f.st!=='lap').map(f=>[f.d.file,f.org||'(Chưa rõ)',f.item,f.per?f.per.l:'Không ghi',GOMLV.CL[f.col],GOM.fm(f.v)+(f.dvt?' '+f.dvt:''),f.st==='cho'?'Chưa lấy, cần xem: '+f.why.join('; '):(ST[f.st]||['',''])[1]+(f.m?` (${f.m.lab})`:''),f.s]);
function renderLV(){
  const el=$('gL'),W=F.filter(f=>f.st==='cho'),K=F.filter(f=>!['cho','lap'].includes(f.st)),sk=docs.flatMap(d=>d.D.skip.map(x=>({...x,d}))),no=docs.filter(d=>!orgs[dkey(d)]&&d.D.facts.some(f=>f.why.includes('Không rõ đơn vị nào')));
  el.classList.toggle('hide',!docs.length);if(!docs.length){el.innerHTML='';return}
  const show=W.slice(0,lvN),nk=K.filter(f=>['lay','them','khop','lech','thay'].includes(f.st)).length,op=el.querySelector('#gLk'),oo=op&&op.open;el._l=show;
  el.innerHTML=`<h2>Số liệu trong lời văn</h2><p class="small">Đọc từ câu văn của ${docs.length} văn bản: ${nk} số đã rõ${W.length?`, <b>${W.length} số cần Anh xem</b> trước khi đưa vào biểu`:''}. Số đã có trong bảng chỉ dùng để đối chiếu, không cộng thêm.</p>
  ${no.map(d=>`<div class="lvo"><span><b>${esc(d.file)}</b><br><span class="small">Văn bản không ghi rõ là báo cáo của đơn vị nào</span></span><input type="text" data-lorg="${d.id}" list="gUnits2" placeholder="Ghi tên đơn vị" aria-label="Đơn vị của văn bản ${esc(d.file)}"></div>`).join('')}
  <datalist id="gUnits2">${B.UNITS.map(u=>`<option value="${esc(u[1])}">`).join('')}</datalist>
  ${show.length?`<div class="lvl">${show.map((f,i)=>`<div class="lv1"><div class="lvs"><p>${mark(f)}</p>${f.d.nums.length?`<div class="tdi" data-li="${i}"></div>`:''}<span class="small why">${esc(f.why.join('. '))}</span><span class="small">${esc(f.d.file)}${f.per?' · '+esc(f.per.l):''}</span></div>
    <div class="lvf"><label><span>Chỉ tiêu</span><input type="text" data-lf="item" value="${esc(f.item)}"></label><label><span>Đơn vị</span><input type="text" data-lf="org" list="gUnits2" value="${esc(f.org)}" placeholder="Chưa rõ"></label><label class="s"><span>Số${f.dvt?` (${esc(f.dvt)})`:''}</span><input type="text" inputmode="decimal" data-lf="v" value="${esc(GOM.fm(f.v))}"></label><label class="s"><span>Là số</span><select data-lf="col">${Object.entries(GOMLV.CL).filter(([k])=>f.dvt==='%'||k==='kh'||k==='th').map(([k,l])=>`<option value="${k}" ${k===f.col?'selected':''}>${l}</option>`).join('')}</select></label></div>
    <div class="tdb"><button class="pri" data-lok="${i}">Đúng</button><button data-lno="${i}">Không lấy</button></div></div>`).join('')}</div>${W.length>show.length?`<div class="row" style="margin-top:10px"><button data-lmore="1">Xem thêm (còn ${W.length-show.length})</button></div>`:''}`:''}
  ${K.length?`<details class="gx" id="gLk" ${oo?'open':''}><summary>${K.length} số đã xử lý, kèm câu gốc</summary><div class="box"><table><thead><tr><th>Chỉ tiêu</th><th>Đơn vị</th><th>Kỳ</th><th class="n">Số</th><th>Câu gốc</th><th>Dùng vào đâu</th><th></th></tr></thead><tbody>${K.slice(0,300).map(f=>`<tr><td><b>${esc(f.item)}</b><br><span class="small">${GOMLV.CL[f.col]}</span></td><td>${esc(f.org||'Chưa rõ')}</td><td class="small">${esc(f.per?f.per.l:'Không ghi')}</td><td class="n">${esc(GOM.fm(f.v))}<br><span class="small">${esc(f.dvt)}</span></td><td class="lvq">${mark(f)}<br><span class="small">${esc(f.d.file)}</span></td><td><span class="tag ${ST[f.st][0]}">${ST[f.st][1]}</span>${f.m?`<br><span class="small">${esc(f.m.lab)}${f.st==='lech'||f.st==='thay'||!f.m.ex?`: ${esc(GOM.fm(f.m.x))}${f.st==='khop'?' (lời văn làm tròn)':f.st==='thay'?' (số cũ)':''}`:''}</span>`:f.to?`<br><span class="small">${esc(f.to)}</span>`:''}</td><td class="acts">${f.st==='bo'?`<button data-lre="${esc(f.key)}">Lấy lại</button>`:`<button data-led="${esc(f.key)}">Sửa</button>`}</td></tr>`).join('')}</tbody></table></div>${K.length>300?`<p class="small">Hiện 300 trong ${K.length} số, tệp Excel có đủ.</p>`:''}</details>`:''}
  ${sk.length?`<details class="gx"><summary>${sk.length} con số không lấy, có ghi lý do</summary><ul class="small lvk">${sk.slice(0,200).map(x=>`<li>${mark(x)} <i>${esc(x.why)}</i></li>`).join('')}</ul></details>`:''}`;
  el.querySelectorAll('.tdi').forEach(async b=>{const f=show[+b.dataset.li],t=f.s.slice(f.i,f.e).match(/\d[\d.,]*\d|\d/),z=t&&f.d.nums.filter(n=>n.t.replace(/^\D+|\D+$/g,'')===t[0]);const im=z&&z.length===1&&f.d.pages?await N.cellImage(f.d.pages,z[0],{wide:1,max:420}).catch(()=>null):null;if(b.isConnected){if(im)b.innerHTML=`<img alt="Ảnh con số trên bản gốc" src="${im}">`;else b.remove()}});
}
const setDec=(k,v)=>{if(v)dec[k]=v;else delete dec[k];store.set('lv',dec)};
function lvOK(i,no){
  const f=$('gL')._l[i];if(!f)return;if(no){setDec(f.key,{no:1});return true}
  const r=document.querySelectorAll('.lv1')[i],g=k=>r.querySelector(`[data-lf="${k}"]`).value.trim(),t=g('v'),v=t===GOM.fm(f.v)?f.v:B.num(t),item=g('item'),o=g('org');
  if(v==null){host.toast('Số chưa đúng dạng, ví dụ: 1.234,5');return false}if(!item){host.toast('Anh ghi giúp tên chỉ tiêu');return false}if(!o){host.toast('Anh ghi giúp tên đơn vị');return false}
  setDec(f.key,{ok:1,item,org:B.unitInfo(o).name||o,v,col:g('col')});return true;
}
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t||!host)return;const d=t.dataset;
  if(d.lok!=null&&lvOK(+d.lok)||d.lno!=null&&lvOK(+d.lno,1)){const y=scrollY;again();scrollTo(0,y)}if(d.lmore){lvN+=20;renderLV()}
  if(d.lre){setDec(d.lre);again()}if(d.led){const f=F.find(z=>z.key===d.led);setDec(d.led,{item:f.item,org:f.org,v:f.v,col:f.col,re:1});again();$('gL').scrollIntoView({behavior:'smooth'})}});
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.lorg;if(!k)return;const d=docs.find(x=>x.id==k),v=e.target.value.trim();if(v){orgs[dkey(d)]=B.unitInfo(v).name||v;store.set('lvorg',orgs);again()}});

/* ---------- xuất ---------- */
const pack=P=>{const o=$('gScope').value==='one'?opt(P):{...opt(P),find:'',org:''},V=GOM.view(P,o.view||P.best,o);return {P,V,chart:png(spec(P,V))}};
const scope=()=>$('gScope').value==='one'?[cur()].filter(Boolean):G.topics;
async function xlsx(){
  if(!window.ExcelJS){host.toast('Chưa tải được thư viện Excel, Anh tải lại trang');return}
  const all=$('gScope').value!=='one',L=scope().map(pack),I=host.info();
  const wb=GOMX.xlsx(ExcelJS,L,{all,org:I.org,files:host.files,cross:all?G.cross:null,lv:lvAll(),fixed:all&&host.bmRow?[host.bmRow]:[],drop:all?G.drop.map(d=>({n:GOM.lab(d.T)+' – '+d.T.title,why:d.why})).concat(host.none()):[]});
  await host.save(`${all?'Tong_hop_cac_bieu':fn(L[0].P.name)}_${host.stamp()}.xlsx`,new Uint8Array(await wb.xlsx.writeBuffer()));
}
async function docx(){
  if(!window.docx){host.toast('Chưa tải được thư viện Word, Anh tải lại trang');return}
  const L=scope().map(pack);await host.save(`Bao_cao_${$('gScope').value==='one'?fn(L[0].P.name):'tong_hop'}_${host.stamp()}.docx`,await GOMX.docx(window.docx,L,host.info()));
}
const fn=s=>B.nd(s).replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'').slice(0,50)||'bieu';
const facts=()=>scope().map(P=>{const V=GOM.view(P,opt(P).view||P.best,opt(P));return `BIỂU: ${P.name}${V.unit?' ('+V.unit+')':''}\n${V.cols.map(c=>c.name).join('\t')}\n${V.rows.slice(0,60).map(r=>r.c.map(fm).join('\t')).join('\n')}\nRà soát: ${P.issues.map(i=>i.t).join('; ')||'khớp'}`}).join('\n\n').slice(0,60000);

/* ---------- sự kiện ---------- */
const again=()=>host.rerun();
document.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset,P=cur();
  if(d.gsel){const id=d.gsel==='bm'?'bm':+d.gsel;host.swap(sel,id);sel=id;picked=true;tdN=8;again();if(d.gjump)window.showTab('tBM');$(sel==='bm'?'bS2':'gV').scrollIntoView({behavior:'smooth',block:'start'})}
  if(d.guse){force[d.guse]='use';again()}
  if(!P)return;const o=opt(P);
  if(d.gview){o.view=d.gview;renderTopic(P);dash();host.touch()}if(d.gall){o.allIs=1;renderTopic(P)}if(d.gmore){tdN+=20;todo(P)}
  const L=$('gTodo')&&$('gTodo')._l||[],inp=i=>document.querySelector(`[data-gv="${i}"]`);
  if(d.gok!=null&&fix(L[+d.gok],inp(d.gok).value)){again();const n=inp(d.gok)||document.querySelector('[data-gv]');n&&n.focus({preventScroll:true})}
  if(d.gallok){L.forEach((x,i)=>fix(x,inp(i).value));again()}});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.dataset&&e.target.dataset.gv!=null){e.preventDefault();document.querySelector(`[data-gok="${e.target.dataset.gv}"]`).click()}});
document.addEventListener('change',e=>{const t=e.target,d=t.dataset,P=cur();if(!P)return;const o=opt(P);
  if(t.id==='gName'){const v=t.value.trim();if(v){names[P.id]=P.name=v;again()}}
  else if(t.id==='gMain'){o.main=+t.value;renderTopic(P);dash();host.touch()}else if(t.id==='gPer'){o.per=t.value;renderTopic(P);dash()}else if(t.id==='gOrg'){o.org=t.value;renderTopic(P)}
  else if(d.gcol){o.hn=new Set(o.hn||P.lead);const k=B.nd(P.cols[+d.gcol].show);t.checked?o.hn.delete(k):o.hn.add(k);o.colOpen=1;renderTopic(P);host.touch()}
  else if(d.gmove&&t.value){force[d.gmove]=t.value==='drop'||t.value==='new'?t.value:{with:+t.value};o.src=1;again()}
  else if(d.gorg){const x=T.find(q=>q.id==d.gorg),v=t.value.trim();x.org=v?{name:B.unitInfo(v).name||v,i:0,by:'sửa tay'}:null;x.orgX=!v;o.src=1;again()}});
let ft=0;document.addEventListener('input',e=>{if(e.target.id!=='gFind')return;clearTimeout(ft);const v=e.target.value,P=cur();ft=setTimeout(()=>{if(!P)return;opt(P).find=v;renderTopic(P)},250)});
$('gXlsx').onclick=()=>xlsx().catch(e=>{host.toast('Lỗi tạo Excel: '+e.message);console.error(e)});
$('gDocx').onclick=()=>docx().catch(e=>{host.toast('Lỗi tạo Word: '+e.message);console.error(e)});
/* cho ô "Yêu cầu": lập lại các biểu từ một phần tệp, không đụng tới biểu đang xem */
function subset(ok){const tt=T.filter(t=>ok({name:t.file,kind:t.kind})).map(t=>({...t})),dd=docs.filter(d=>ok({name:d.file,kind:d.kind})).map(d=>({...d,D:{...d.D,facts:d.D.facts.map(f=>({...f}))}})),o={force,extra:[],bm:[],dec,orgs,per:window.KY&&KY.cur?KY.cur.per:null};return window.GOMLV&&dd.length?GOMLV.run(tt,dd,o).G:GOM.run(tt,o)}
return {info:()=>host?host.info():{},subset,tab,chart,png,spec,esc,fn,state,setState,reloadStore(){Object.assign(fixes,store.get('fixes',{}));Object.assign(dec,store.get('lv',{}));Object.assign(orgs,store.get('lvorg',{}))},T,docs,get F(){return F},addText,add,removeFile,clear,run,render,facts,get G(){return G},get sel(){return sel},pick(id){sel=id;picked=true}};
})();
