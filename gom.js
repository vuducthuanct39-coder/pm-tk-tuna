/* Sàng lọc và gộp các bảng lẫn lộn: nhóm bảng cùng nội dung, bỏ bản trùng, chọn bản mới,
   quy về một đơn vị tính, rồi chọn dạng biểu tổng hợp hợp với số liệu. */
(function(root){
const B=()=>root.BANG,nd=s=>root.BM07.nd(s),isN=v=>typeof v==='number'&&isFinite(v);
const known=s=>root.BM07.unitInfo(s||'');
const RANK={'Excel':4,'Word':3,'PDF':3,'PDF scan':1,'Ảnh':1};
const GEN=new Set(['soluong','tong','tien','ten','donvi','ghichu','tyle','kehoach','thuchien','giatri','conlai','dvt','dongia','nam','so','sosanh','sanh']);
const f1=v=>(Math.round(v*10)/10).toLocaleString('vi-VN'),f0=v=>Math.round(v).toLocaleString('vi-VN');
const low=s=>s.charAt(0).toLocaleLowerCase('vi')+s.slice(1);

/* ---------- so hai bảng ---------- */
const cw=x=>x.t==='i'||x.q.w.join()==='ghichu'?0:(x.t==='n'?2:1)*(x.q.w.some(w=>!GEN.has(w))?1.5:1);
const sim=(a,b,dy)=>Math.max(B().colSim(a.q,b.q),dy?B().colSim(a.qy,b.qy):0);
function align(A,T){ // A: danh sách cột chung, T: bảng
  const pr=[],dy=1;A.forEach((a,i)=>T.cols.forEach((b,j)=>{if(a.t==='i'||b.t==='i')return;
    let s=sim(a,b,dy);if((a.t==='n')!==(b.t==='n'))s=a.n0&&b.n0?0:s*.9;if(!!a.pct!==!!b.pct)s=0;
    if(a.key&&j===T.key&&a.keyT===T.keyT)s=Math.max(s,.95);else if(a.key!==(j===T.key)&&(a.key||j===T.key)&&a.keyT===T.keyT)s=0;
    if(s>=.62)pr.push([s-Math.abs(i/A.length-j/T.cols.length)*.05,i,j])}));
  pr.sort((x,y)=>y[0]-x[0]);const ui={},uj={},m=[];pr.forEach(([s,i,j])=>{if(ui[i]||uj[j])return;ui[i]=uj[j]=1;m.push([i,j,s])});return m;
}
const TW=new Set('bao cao tong hop bang bieu danh sach muc thong ke ket qua cua cac don vi nam thang quy tuan ngay theo tinh hinh va ve trong den so phu luc cong ty thanh an ban doi phong lan ban chinh sua final copy tct dhda mau dau cuoi du thao file moi'.split(' '));
const tws=t=>[...new Set(nd(t).replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>1&&!/^\d+$/.test(w)&&!TW.has(w)))];
function titleSim(a,b){const x=tws(a),y=tws(b);if(!x.length||!y.length)return .3;const i=x.filter(w=>y.includes(w)).length;return 2*i/(x.length+y.length)}
const keysOf=T=>T.rows.filter(o=>o.ty==='d').map(o=>nd(o.name));
function tabSim(P,T){
  const m=align(P.cols,T),wm=m.reduce((a,[i,j,s])=>a+s*(cw(P.cols[i])+cw(T.cols[j]))/2,0),wa=P.cols.reduce((a,x)=>a+cw(x),0),wb=T.cols.reduce((a,x)=>a+cw(x),0);
  const ts=Math.max(...P.tabs.map(x=>titleSim(x.title,T.title)));
  let s=wm/(.6*Math.min(wa,wb)+.4*Math.max(wa,wb));
  const nm=m.filter(([i])=>P.cols[i].t==='n').length,spec=m.some(([i,j])=>P.cols[i].t==='n'&&P.cols[i].q.w.some(w=>!GEN.has(w)));
  const k=new Set(P.tabs.flatMap(keysOf)),kt=keysOf(T),ko=kt.length?kt.filter(x=>k.has(x)).length/Math.min(kt.length,k.size||1):0;
  if(P.keyT!==T.keyT)s*=ts>.6?.8:.55;
  if(P.num&&T.num&&!nm)return 0;
  if(!spec&&P.num&&ts<.4&&ko<.35)s*=.5;         // toàn cột chung chung (số lượng, giá trị…): phải giống tên biểu hoặc giống nội dung dòng
  if(P.num!==T.num)return 0;
  return Math.min(1,s*.8+ts*.15+Math.min(1,ko)*.15);
}

/* ---------- phiên bản, bản trùng ---------- */
const hint=T=>{const s=nd(T.file+' '+T.title).replace(/[_\-]+/g,' ');const m=s.match(/\b(?:lan|v|ver|ban)\s*\.?(\d{1,2})\b/);return (m&&+m[1]<20?+m[1]:0)+(/chinh thuc|final|ban ky|chot|da ky/.test(s)?30:0)+(/sua|bo sung|cap nhat|dieu chinh|hieu chinh|thay the/.test(s)?8:0)-(/du thao|nhap\b|cu\b|copy|\(\d\)/.test(s)?5:0)};
const better=(a,b)=>(b.batch||0)-(a.batch||0)||hint(b)-hint(a)||(RANK[b.kind]||0)-(RANK[a.kind]||0)||(b.mtime||0)-(a.mtime||0)||b.rows.length-a.rows.length;
function sameData(P,a,b){
  const ma=a.map,mb=b.map,R=T=>{const m=new Map();T.rows.filter(o=>o.ty==='d').forEach(o=>{const k=nd(o.name)+(T.unitCol>=0?'|'+nd(o.v[T.unitCol]):'');if(!m.has(k))m.set(k,o)});return m};
  const x=R(a),y=R(b),com=[...x.keys()].filter(k=>y.has(k)),ov=com.length/Math.min(x.size,y.size);let n=0,eq=0,diff=[];
  P.cols.forEach((c,i)=>{if(c.t!=='n'||ma[i]==null||mb[i]==null)return;com.forEach(k=>{const u=val(P,a,x.get(k),i),v=val(P,b,y.get(k),i);if(!isN(u)&&!isN(v))return;n++;if(isN(u)&&isN(v)&&Math.abs(u-v)<=Math.max(.006,Math.abs(u)*1e-4))eq++;else diff.push({k:x.get(k).name,c:c.name,a:u,b:v})})});
  if(!n&&!P.num){com.forEach(k=>{n++;const u=x.get(k).v.map(z=>nd(z)).join('|'),v=y.get(k).v.map(z=>nd(z)).join('|');if(u===v)eq++})}
  return {ov,n,eq:n?eq/n:0,diff,com:com.length};
}
function val(P,T,o,i){const j=T.map[i];if(j==null)return null;let v=o.v[j];if(!isN(v))return v;const c=T.cols[j];if(c.pct)return v*(c.ratio?100/c.ratio.k:c.k1===1?100:1);const u=P.cols[i].unit;return c.m&&u?v*c.m.k/u.k:v}

/* hai bảng trong cùng một trang, cùng các đơn vị mà số khác hẳn: hai nội dung khác nhau (ví dụ hai năm), không gộp */
function rival(P,T){return P.tabs.some(K=>{if(K.path!==T.path||K.sheet!==T.sheet||K.per&&T.per&&K.per.k!==T.per.k)return false;const f=X=>new Map(X.rows.filter(o=>o.ty==='d').map(o=>[nd(o.name),o]));const a=f(K),b=f(T),c=[...b.keys()].filter(k=>k&&a.has(k));if(c.length<3||c.length<Math.min(a.size,b.size)*.5)return false;
  const z=o=>JSON.stringify(o.v.filter(isN));return c.filter(k=>z(a.get(k))!==z(b.get(k))).length>=c.length*.5})}

/* ---------- chạy ---------- */
function run(tabs,o={}){
  const force=o.force||{},drop=[],use=[],out=[];
  tabs.forEach(T=>{T.num=T.cols.some(c=>c.t==='n');T.note=[];const D=T.rows.filter(x=>x.ty==='d'),f=force[T.id];
    if(f==='drop'){drop.push({T,why:'Anh đã bỏ bảng này',by:1});return}
    if(!f){
      const real=T.cols.filter(c=>!/^Cột \d+$/.test(c.name)&&c.t!=='i').length;
      if(real<2&&T.cols.length>2){drop.push({T,why:'Không nhận ra tên các cột'});return}
      if(!T.num&&!(/danh sach|danh muc/.test(nd(T.title))||T.cols.some(c=>c.q.w.includes('hoten')))){drop.push({T,why:'Bảng chỉ có chữ, không có số liệu để tổng hợp'});return}
      if(!T.num&&D.length<3){drop.push({T,why:'Bảng ngắn, không có số liệu'});return}
    }use.push(T)});
  // nhóm
  use.sort((a,b)=>b.cols.length*Math.min(9,b.rows.length)-a.cols.length*Math.min(9,a.rows.length)||a.id-b.id);
  const mk=T=>{const P={tabs:[T],num:T.num,keyT:T.keyT,cols:T.cols.map((c,j)=>({...c,key:j===T.key,keyT:T.keyT}))};T.map=Object.fromEntries(T.cols.map((c,j)=>[j,j]));out.push(P);return P};
  const join=(P,T)=>{const m=align(P.cols,T);T.map={};m.forEach(([i,j])=>{T.map[i]=j;P.cols[i].n0+=T.cols[j].n0});const got=new Set(m.map(x=>x[1]));
    T.cols.forEach((c,j)=>{if(got.has(j)||c.t==='i'||c.t==='e')return;let at=P.cols.length;for(let q=j-1;q>=0;q--){const h=Object.keys(T.map).find(i=>T.map[i]===q);if(h!=null){at=+h+1;break}}
      P.cols.splice(at,0,{...c,key:false});P.tabs.concat([T]).forEach(X=>{const n={};Object.keys(X.map).forEach(i=>n[+i>=at?+i+1:i]=X.map[i]);X.map=n});T.map[at]=j});P.tabs.push(T)};
  use.forEach(T=>{const f=force[T.id];if(f==='new'){mk(T).solo=1;return}
    if(f&&f.with!=null){T._late=f.with;return}
    let best=null;out.forEach(P=>{if(P.solo)return;const s=tabSim(P,T)*(rival(P,T)?.5:1);if(s>=.52&&(!best||s>best.s))best={P,s}});best?join(best.P,T):mk(T)});
  use.filter(T=>T._late!=null).forEach(T=>{const P=out.find(p=>p.tabs.some(x=>x.id===T._late));delete T._late;P?join(P,T):mk(T)});
  out.forEach(P=>finish(P,drop,force));
  // cả biểu không có số nào khác 0: biểu mẫu chưa điền
  for(let i=out.length-1;i>=0;i--){const P=out[i];if(P.tabs.some(T=>force[T.id])||!P.tabs.some(T=>T.num||T.blank>3)||P.recs.some(r=>r.v.some(v=>isN(v)&&v)))continue;P.tabs.forEach(T=>drop.push({T,why:'Biểu chưa điền số liệu hoặc toàn số 0'}));out.splice(i,1)}
  const L=out.filter(P=>P.recs.length).sort((a,b)=>b.score-a.score);const nm={};L.forEach(P=>{const k=nd(P.name);nm[k]=(nm[k]||0)+1;if(nm[k]>1)P.name+=` (${nm[k]})`});L.forEach((P,i)=>{P.id=Math.min(...P.all.map(t=>t.id));P.i=i});
  return {topics:L,drop,cross:cross(L,o.extra||[])};
}
function finish(P,drop,force){
  P.all=P.tabs.slice();
  P.cols.forEach((c,i)=>{ // đơn vị tính chung: đơn vị nhiều bảng dùng nhất
    const u={};P.tabs.forEach(T=>{const j=T.map[i];if(j!=null&&T.cols[j].m)u[T.cols[j].m.l]=(u[T.cols[j].m.l]||0)+1});const l=Object.entries(u).sort((a,b)=>b[1]-a[1])[0];
    c.unit=l?P.tabs.map(T=>T.map[i]!=null&&T.cols[T.map[i]].m).find(m=>m&&m.l===l[0]):null;c.mix=Object.keys(u).length>1;
    c.pct=c.t==='n'&&P.tabs.some(T=>T.map[i]!=null&&T.cols[T.map[i]].pct);c.avg=c.t==='n'&&P.tabs.some(T=>T.map[i]!=null&&T.cols[T.map[i]].avg)});
  // số tiền ghi bằng đồng quá dài: đưa về triệu đồng cho dễ đọc
  P.cols.forEach((c,i)=>{if(!c.unit||c.unit.k>1e3||c.avg)return;let mx=0;P.tabs.forEach(T=>{const j=T.map[i];if(j!=null&&T.cols[j].m)T.rows.forEach(o=>{if(isN(o.v[j]))mx=Math.max(mx,Math.abs(o.v[j])*T.cols[j].m.k)})});if(mx>=1e8){c.unit={k:1e6,l:'triệu đồng'};c.conv=1}});
  P.issues=[];
  // bỏ trùng, chọn phiên bản
  const T0=P.tabs.slice().sort(better),keep=[];P.repl=[];
  // vừa gửi lại bản scan, ảnh của đúng số liệu đã có ở tệp gốc: vẫn dùng tệp gốc, chắc hơn chữ đọc từ ảnh
  for(let i=0;i<T0.length;i++)for(let j=i+1;j<T0.length;j++){const a=T0[i],b=T0[j];if((a.batch||0)>(b.batch||0)&&(RANK[a.kind]||0)<=1&&(RANK[b.kind]||0)>1){const r=sameData(P,b,a);if(r.ov>=.9&&r.n>=3&&r.eq>=.8){T0.splice(j,1);T0.splice(i,0,b);break}}}
  const stem=T=>nd(T.file).replace(/\.\w+$/,'').replace(/\b(lan|ban|v)\s*\d+|\(\d+\)|\b(sua|moi|bo sung|chinh thuc|cap nhat|final|copy)\b|[\d_\-.]+/g,' ').replace(/\s+/g,' ').trim();
  T0.forEach(T=>{if(force[T.id]==='use'){keep.push(T);return}
    for(const K of keep){const so=!T.org||!K.org||T.org.name===K.org.name,sp=!T.per||!K.per||T.per.k===K.per.k||(T.per.y===K.per.y||!T.per.y||!K.per.y)&&T.per.k.replace(/^\d+/,'')===K.per.k.replace(/^\d+/,'');
      if(T.path===K.path&&T.sheet===K.sheet)continue;
      const r=sameData(P,K,T),moi=(K.batch||0)>(T.batch||0);
      // biểu chung nhiều đơn vị gửi lại: chỉ thay dòng của đơn vị có trong bản mới
      if(moi&&P.keyT==='unit'&&!(r.ov>=.9&&r.eq>=.97&&T.rows.length<=K.rows.length))continue;
      if(moi&&so&&sp&&T.org&&K.org&&r.ov<.7&&(r.ov>=.3||stem(K)===stem(T))){P.repl.push({org:T.org.name,by:K.path});drop.push({T,why:`${T.org.name} đã gửi lại, đang dùng "${lab(K)}"`,dup:K,ver:1});return}
      if(r.ov>=.9&&r.eq>=.97&&r.n>=3&&sp){if(so){drop.push({T,why:`Trùng số liệu với "${lab(K)}"`,dup:K});return}P.issues.push({lv:'warn',t:`"${lab(T)}" và "${lab(K)}" có số liệu giống hệt nhau nhưng khác đơn vị, cần kiểm tra`})}
      else if(r.ov>=.7&&r.com>=2&&so&&sp&&r.n>=2){const d=r.diff.length;if(moi)P.repl.push({org:T.org?T.org.name:K.org?K.org.name:lab(T),by:K.path});P.issues.push({lv:moi?'info':'warn',t:`${T.org?T.org.name+': ':''}${moi?'đã gửi lại':'có hai bản số liệu'}, đang dùng "${lab(K)}"; ${d} ô khác với "${lab(T)}"`,diff:r.diff.slice(0,50),Ka:lab(K),Kb:lab(T)});
        drop.push({T,why:`Bản khác của "${lab(K)}", ${d} ô số khác nhau; đang dùng bản ${hint(K)!==hint(T)?'mới hơn theo tên tệp':RANK[K.kind]!==RANK[T.kind]?K.kind:'lưu sau'}`,dup:K,ver:1});return}}
    keep.push(T)});
  P.tabs=keep.sort((a,b)=>a.id-b.id);
  // kỳ báo cáo
  const pk={};P.tabs.forEach(T=>{if(T.per)pk[T.per.k]=T.per});P.pers=Object.values(pk).sort((a,b)=>a.o-b.o);
  const last=P.pers[P.pers.length-1]||null;
  P.tabs.forEach(T=>{T.p2=T.per||(P.pers.length===1?last:null);});
  // bản ghi
  const noOrg=P.tabs.filter(T=>!T.org&&T.unitCol<0&&T.keyT!=='unit');if(P.tabs.length>1&&noOrg.length)noOrg.forEach(T=>{T.org0=lab(T);P.issues.push({lv:'info',org:T.id,t:`"${lab(T)}" không ghi tên đơn vị báo cáo, tạm lấy theo tên tệp`})});else noOrg.forEach(T=>T.org0='');
  const recs=[];P.tabs.forEach(T=>{const D=T.rows.filter(o=>o.ty==='d');D.forEach(o=>{
      const uv=T.unitCol>=0?String(o.v[T.unitCol]||''):'',kk=known(T.keyT==='unit'?o.name:uv);let org,sub='';
      if(T.keyT==='unit'){if(kk.name)org=kk.name;else if(T.org&&nd(T.org.name)!==nd(o.name)){org=T.org.name;sub=o.name}else org=o.name}
      else if(kk.name)org=kk.name;else if(T.org){org=T.org.name;sub=uv}else org=uv||T.org0||'';
      const v=P.cols.map((c,i)=>{const x=val(P,T,o,i);return x==null?(c.t==='n'?null:''):x});
      const r={T,o,org,sub,name:o.name.replace(/^[-+•*]\s*/,''),sec:o.sec||'',per:T.p2,v,k:nd(o.name)};recs.push(r)});
    const bad=D.flatMap(o=>T.cols.map((c,j)=>c.t==='n'&&typeof o.v[j]==='string'&&o.v[j]?{o,c}:null).filter(Boolean));
    if(bad.length)P.issues.push({lv:'warn',t:`"${lab(T)}": ${bad.length} ô ở cột số không phải là số (ví dụ dòng "${bad[0].o.name}", cột "${bad[0].c.name}": ${bad[0].o.v[T.cols.indexOf(bad[0].c)]}), chưa cộng`});
    T.checks.bad.forEach(b=>{const c=T.cols[b.j];P.issues.push({lv:'warn',t:`"${lab(T)}": cột "${c.name}" dòng cộng ghi ${fm(b.tot)}, cộng các dòng được ${fm(b.sum)}, lệch ${fm(Math.abs(b.sum-b.tot))}`})});
    T.cols.forEach((c,j)=>{if(c.money&&!c.m&&!c.pct){const i=Object.keys(T.map).find(i=>T.map[i]===j);if(i!=null&&P.cols[i].unit)P.issues.push({lv:'warn',t:`"${lab(T)}": cột "${c.name}" không ghi đơn vị tính, đang coi là ${P.cols[i].unit.l}`})}});
    if(!T.lv&&/scan|Ảnh/.test(T.kind)&&(!T.org||T.org.by!=='sửa tay')&&(!T.org||T.org.i<0||T.org.by==='nội dung'&&!known(T.org.name).name))P.issues.push({lv:'warn',org:T.id,t:T.org?`"${lab(T)}": tên đơn vị đọc từ ảnh là "${T.org.name}", chưa chắc đúng`:`"${lab(T)}": chưa đọc ra tên đơn vị báo cáo`});
    if(T.doubt)P.issues.push({lv:'warn',t:`"${lab(T)}": ${T.doubt} ô đọc từ ${T.kind==='Ảnh'?'ảnh':'bản scan'} chưa chắc, cần đối chiếu bản gốc`})});
  if(P.pers.length>1){
    // chỉ so sánh kỳ khi có đơn vị (hoặc nội dung) xuất hiện ở ít nhất hai kỳ và đa số bảng có ghi kỳ
    const at={};recs.forEach(r=>{if(r.per){const k=P.keyT==='unit'||r.org?r.org:r.k;(at[k]=at[k]||new Set()).add(r.per.k)}});
    const no=P.tabs.filter(T=>!T.per),ok=Object.values(at).some(s=>s.size>1);
    if(!ok||no.length>P.tabs.length/2){
      P.issues.push({lv:'warn',t:`Các bảng ghi kỳ khác nhau (${P.pers.map(p=>p.l).join(', ')}${no.length?`; ${no.length} bảng không ghi kỳ`:''}) nhưng ${ok?'phần lớn không ghi kỳ':'không có đơn vị nào có đủ hai kỳ'}, nên gộp chung, không so sánh`});
      P.pers=[];recs.forEach(r=>r.per=null);P.tabs.forEach(T=>T.p2=null);
    }else if(no.length)P.issues.push({lv:'warn',t:`${no.length} bảng không ghi kỳ báo cáo, chưa đưa vào so sánh: ${no.slice(0,4).map(T=>`"${lab(T)}"`).join(', ')}${no.length>4?'…':''}`});
  }
  // một đơn vị vừa có dòng tổng ở biểu chung vừa có biểu chi tiết: lấy chi tiết, đối chiếu với dòng tổng
  let R=recs;
  const pkOf=r=>r.per?r.per.k:'';
  if(P.keyT==='unit'){
    const det={};R.forEach(r=>{if(r.sub)(det[r.org+'|'+pkOf(r)]=det[r.org+'|'+pkOf(r)]||[]).push(r)});
    R=R.filter(r=>{const d=!r.sub&&det[r.org+'|'+pkOf(r)];if(!d||d[0].T===r.T)return true;const df=[];P.cols.forEach((c,i)=>{if(c.t!=='n'||c.pct||c.avg||!isN(r.v[i]))return;const v=d.map(x=>x.v[i]).filter(isN);if(!v.length)return;const s=v.reduce((a,b)=>a+b,0);if(Math.abs(s-r.v[i])>Math.max(.6,Math.abs(s)*.001))df.push(`${c.name} ${fm(r.v[i])} so với ${fm(s)}`)});
      P.issues.push({lv:df.length?'warn':'info',t:`${r.org}: có cả dòng tổng trong "${lab(r.T)}" và biểu chi tiết "${lab(d[0].T)}"; lấy biểu chi tiết${df.length?'. Lệch: '+df.slice(0,4).join('; '):', hai nguồn khớp nhau'}`});return false});
    // cùng đơn vị, cùng kỳ ở hai tệp
    const g={};R.forEach(r=>{const k=[r.org,nd(r.sub),pkOf(r)].join('|');(g[k]=g[k]||[]).push(r)});
    const kill=new Set();Object.values(g).forEach(l=>{const tb=[...new Set(l.map(r=>r.T))];if(tb.length<2)return;tb.sort(better);const a=l.find(r=>r.T===tb[0]);l.forEach(b=>{if(b.T===tb[0])return;const df=[];let com=0;P.cols.forEach((c,i)=>{if(c.t==='n'&&isN(a.v[i])&&isN(b.v[i])){com++;if(Math.abs(a.v[i]-b.v[i])>Math.max(.006,Math.abs(a.v[i])*1e-4))df.push(`${c.name}: ${fm(a.v[i])} và ${fm(b.v[i])}`)}});
        // hai tệp bổ sung cột cho nhau thì ghép vào một dòng
        P.cols.forEach((c,i)=>{if((a.v[i]==null||a.v[i]==='')&&b.v[i]!=null&&b.v[i]!==''){a.v[i]=b.v[i];a.from=(a.from||new Set([a.T])).add(b.T)}});
        const moi=(a.T.batch||0)>(b.T.batch||0);if(moi)P.repl.push({org:a.org,by:a.T.path});kill.add(b);if(df.length)P.issues.push({lv:moi?'info':'warn',t:`${a.org}${a.sub?' – '+a.sub:''}: số liệu khác nhau giữa "${lab(a.T)}" (đang dùng) và "${lab(b.T)}": ${df.slice(0,4).join('; ')}`})})});
    R=R.filter(r=>!kill.has(r));
  }else{
    const g={};R.forEach(r=>{const k=[r.org,nd(r.sub),r.k,pkOf(r),nd(r.sec)].join('|');(g[k]=g[k]||[]).push(r)});
    const kill=new Set();Object.values(g).forEach(l=>{if(l.length<2)return;const s=l.map(r=>JSON.stringify(r.v));l.forEach((r,i)=>{const j=s.indexOf(s[i]);if(j<i&&l[j].T!==r.T){kill.add(r);}else if(j<i)P.issues.push({lv:'info',t:`"${lab(r.T)}": dòng "${r.name}" lặp lại giống hệt, vẫn giữ`})})});
    if(kill.size)P.issues.push({lv:'info',t:`${kill.size} dòng có ở hai tệp với số liệu như nhau, chỉ tính một lần`});R=R.filter(r=>!kill.has(r));
  }
  P.recs=R;shape(P);name(P);
  P.score=(P.num?10:0)+Math.log2(1+R.length)+P.tabs.length*2;
}
const lab=T=>T.file.replace(/\.\w+$/,'')+(T.lv?' (lời văn)':'')+(T.many&&!T.lv&&T.sheet&&!/^nhận dạng|^bảng pdf/i.test(T.sheet)?' / '+T.sheet:'');
const fm=v=>v==null?'':isN(v)?v.toLocaleString('vi-VN',{maximumFractionDigits:Math.abs(v)<100?2:1}):String(v);

/* ---------- tên biểu ---------- */
function clean(t,T){
  let s=t.replace(/\s+/g,' ').replace(/^(\d+[.)]|[IVX]+\.)\s*/,'');
  s=s.replace(/\(.*?\)/g,' ').replace(/(đến|tính đến)?\s*ngày\s*\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{4}/gi,' ').replace(/[,\-–]?\s*(trong )?((tháng|quý|tuần)\s*(IV|I{1,3}|\d{1,2})|\d{1,2} tháng( đầu| cuối)?)\s*([\/.\-,]?\s*(năm)?\s*20\d\d)?/gi,' ').replace(/[,\-–]?\s*(của |các )*(năm )?20\d\d(\s*[-–]\s*20\d\d)?/gi,' ').replace(/\bT\d{1,2}([.\/_ ]?20\d\d)?\b/g,' ');
  s=s.replace(/\s*(của|tại|–|-)?\s*(công ty|cty|ban đhda|ban điều hành|xí nghiệp|trung tâm|đội|tiểu đoàn|chi nhánh|ban)\s+(cp |cổ phần |tnhh (mtv )?|tư vấn )?(thành an\s*)?[\dA-ZĐ][\wĐđÀ-ỹ]*(\s*(thành an|\d+\w?))*/gi,(m,a,b,...r)=>/\d|thành an|đhda/i.test(m)?' ':m).replace(/\s*của (các )?(đơn vị|cơ quan).*$/i,' ');
  s=s.replace(/^\s*(bảng|biểu|phụ lục|mẫu)(\s*(số)?\s*\d+)?\s*[.:]?\s*/i,'').replace(/^\s*(báo cáo|bc|tổng hợp|thống kê|tình hình|bảng|danh sách|kết quả tổng hợp)(?=\s|$)\s*/i,'').replace(/^\s*(báo cáo|tổng hợp|số liệu|tình hình)(?=\s|$)\s*/i,'').replace(/\b(bản ký|ban ky|lần \d+|bản \d+|sửa|final|copy|v\d+)\b/gi,' ').replace(/[_…]+|\.{2,}/g,' ').replace(/(\s*[,\-–]?\s*(tháng|quý|năm)(\s*20)?[\s.]*)+$/i,'').replace(/\s+/g,' ').replace(/^[\s,.;:–\-]+|[\s,.;:–\-]+$/g,'');
  s=s.replace(/^\s*b[aá]o c[aá]o\s+/i,'').replace(/\s*th[aá]ng \d{1,2}$/i,'');
  if(s===s.toLocaleUpperCase('vi'))s=s.toLocaleLowerCase('vi').replace(/\b(bhxh|bhyt|gtsx|ssđ|qđ)\b/gi,m=>m.toUpperCase());
  return s.length>3?s.charAt(0).toLocaleUpperCase('vi')+s.slice(1):'';
}
function name(P){
  const c={};P.tabs.forEach(T=>{const s=clean(T.title,T);if(s&&!(T.byFile&&s===nd(s).replace(/^./,x=>x.toUpperCase()))){const k=nd(s);(c[k]=c[k]||{s,n:0}).n+=1+(s===clean(T.file,T)?0:.4)}});
  const L=Object.values(c).sort((a,b)=>b.n-a.n||a.s.length-b.s.length);
  P.name=L.length?L[0].s:P.num?P.M.slice(0,3).map(m=>m.name).join(', '):'Danh sách';
  if(P.name.length>90)P.name=P.name.slice(0,P.name.lastIndexOf(' ',88))+'…';
}

/* ---------- chọn dạng biểu ---------- */
const uniq=a=>[...new Set(a)];
function shape(P){
  const R=P.recs;
  P.cols.forEach((c,i)=>{c.i=i;c.has=R.filter(r=>c.t==='n'?isN(r.v[i]):r.v[i]!=='').length});
  const yrs=uniq(P.tabs.map(T=>T.per&&T.per.y).filter(Boolean));
  P.cols.forEach(c=>{c.show=c.unit?c.name.replace(/\s*\((?:đvt\s*:?\s*)?[^()]*(?:đồng|vnđ|trđ|tr\.đ)[^()]*\)/gi,'').trim()||c.name:c.name;if(yrs.length>1&&/20\d\d/.test(c.name)&&P.tabs.filter(T=>T.map[c.i]!=null).length>1)c.show=c.show.replace(/\s*(năm )?20\d\d/g,'').trim()||c.show});
  P.M=P.cols.filter(c=>c.t==='n'&&c.has);
  // cột toàn số 0 thì không đưa lên biểu cho gọn
  const nz=P.M.filter(c=>R.some(r=>r.v[c.i]));if(nz.length)P.M=nz;
  // tỷ lệ tính lại được
  P.M.forEach(c=>{if(!c.pct)return;for(const T of P.tabs){const j=T.map[c.i];if(j==null||!T.cols[j].ratio)continue;const f=x=>Object.keys(T.map).find(i=>T.map[i]===x),a=f(T.cols[j].ratio.a),b=f(T.cols[j].ratio.b);if(a!=null&&b!=null){c.ra=+a;c.rb=+b;break}}});
  const pri=c=>(c.pct||c.avg?-50:0)+(c.has/Math.max(1,R.length))*6+(c.q.w.includes('thuchien')?5:0)+(c.q.w.includes('tong')?4:0)+(c.unit?2:0)+(c.q.w.includes('comat')?2:0)+(/bienche|luyke/.test(c.q.w.join())?1:0)-c.i*.12;
  P.main=P.M.slice().sort((a,b)=>pri(b)-pri(a))[0]||null;
  // bảng quá nhiều cột: chọn sẵn các cột chính, cột khác vẫn mở được ở "Chọn cột" và có đủ trong trang chi tiết của Excel
  P.lead=new Set();const sig=c=>R.map(r=>isN(r.v[c.i])?Math.round(r.v[c.i]*10)/10:0).join();
  if(P.M.length>10){const seen=new Set(),ok=P.M.slice().sort((a,b)=>pri(b)-pri(a)).filter(c=>{if(c.has<R.length*.3)return false;const k=sig(c);if(seen.has(k))return false;seen.add(k);return true}).slice(0,8);if(ok.length>2)P.M.forEach(c=>{if(!ok.includes(c))P.lead.add(nd(c.show))})}
  const tx=P.cols.filter(c=>c.t==='t'&&!c.key&&c.has&&c.role!=='unit');if(tx.length>5)tx.sort((a,b)=>b.has-a.has).slice(4).forEach(c=>P.lead.add(nd(c.show)));
  P.orgs=uniq(R.map(r=>r.org).filter(Boolean)).sort((a,b)=>known(a).i-known(b).i||a.localeCompare(b,'vi',{numeric:true}));
  const byOrg={};R.forEach(r=>(byOrg[r.org]=byOrg[r.org]||new Set()).add(r.k));
  const names=uniq(R.map(r=>r.k));P.multi=names.filter(k=>P.orgs.filter(o=>byOrg[o]&&byOrg[o].has(k)).length>1).length/Math.max(1,names.length);
  P.noSum=P.keyT!=='unit'&&uniq(R.map(r=>(r.k.match(/^(?:tong )?(gia tri san xuat|gtsx|gia tri san luong|san luong|doanh thu|loi nhuan|nop ngan sach|thu hoi von|thu nhap binh quan|quan so|lao dong)/)||[])[1]).filter(Boolean)).length>1;
  const flat=P.keyT==='unit'&&R.every(r=>!r.sub);
  const per=P.pers.length>1&&P.main&&!(P.noSum&&P.orgs.length>1),V=[];
  if(per)V.push(['ky','So sánh giữa các kỳ']);
  if(P.keyT==='unit'){V.push(['donvi','Theo đơn vị']);if(!flat)V.push(['ds','Chi tiết từng đơn vị'])}
  else{
    if(P.multi>=.4&&P.orgs.length>1&&P.main){V.push(['matran','Nội dung theo từng đơn vị']);V.push(['noidung','Cộng theo nội dung'])}
    if(P.orgs.length>1&&!P.noSum)V.push(['donvi','Theo đơn vị']);
    if(uniq(R.map(r=>r.sec).filter(Boolean)).length>1&&P.num)V.push(['nhom','Theo nhóm']);
    V.push(['ds','Danh sách đầy đủ']);
  }
  if(P.num||R.length>5)P.cols.filter(c=>c.t==='t'&&!c.key&&c.role!=='unit'&&c.role!=='dvt'&&c.q.w.join()!=='ghichu'&&c.has>=R.length*.6).forEach(c=>{const n=uniq(R.map(r=>nd(r.v[c.i])).filter(Boolean)).length;if(n>1&&n<=15&&n<=R.length/2)V.push(['c'+c.i,'Theo '+low(c.show)])});
  P.views=V;
  P.best=per?'ky':P.keyT==='unit'?(flat||P.orgs.length>1?'donvi':'ds'):P.multi>=.4&&P.orgs.length>1&&P.main?(P.orgs.length<=8?'matran':'noidung'):P.orgs.length>1&&P.num&&!P.noSum&&(R.length>60||P.orgs.length>2&&P.M.length>10)?'donvi':'ds';
  P.why={ky:`Có số liệu ${P.pers.length} kỳ, xếp cạnh nhau để so sánh`,donvi:P.keyT==='unit'?'Mỗi dòng là một đơn vị':'Nhiều dòng chi tiết, cộng theo đơn vị cho gọn',matran:'Các đơn vị báo cáo cùng danh mục nội dung, xếp mỗi đơn vị một cột',noidung:'Các đơn vị báo cáo cùng danh mục nội dung, cộng theo từng nội dung',ds:P.orgs.length>1?'Mỗi đơn vị có danh mục riêng, gộp thành một danh sách, cộng theo đơn vị':'Một nguồn số liệu, giữ đủ các dòng'}[P.best];
}
function agg(P,l){ // cộng một nhóm bản ghi
  if(P.noSum&&l.length>1&&l.some(r=>r.k!==l[0].k))return P.cols.map(c=>c.t==='n'?null:'');   // các chỉ tiêu khác nhau (GTSX, doanh thu…): không cộng dồn
  const v=P.cols.map(c=>{if(c.t!=='n')return '';const x=l.map(r=>r.v[c.i]).filter(isN);if(!x.length)return null;if(c.pct||c.avg)return l.length===1||x.length===1?x[0]:null;return x.reduce((a,b)=>a+b,0)});
  P.cols.forEach(c=>{if(c.pct){if(c.ra!=null){const g=c.raw?l:l.filter(r=>isN(r.v[c.rb])),A=g.reduce((a,r)=>a+(isN(r.v[c.ra])?r.v[c.ra]:0),0),Bb=g.reduce((a,r)=>a+(r.v[c.rb]||0),0);v[c.i]=Bb&&g.some(r=>isN(r.v[c.ra]))?A/Bb*100:null}else if(l.length>1)v[c.i]=null}else if(c.avg&&l.length>1)v[c.i]=null});
  return v;
}
/* Bảng để hiện, để xuất Excel, Word: cùng một nội dung */
function view(P,kind,o={}){
  if(P.fixV&&kind!=='ds')return P.fixV;if(P.lv)return root.GOMLV.view(P,kind,o);
  kind=P.views.some(v=>v[0]===kind)?kind:P.best;
  const q=nd(o.find||''),hid=o.hide||new Set(),M=P.M.filter(c=>!hid.has(c.i));
  let per=null,R=P.recs;if(P.pers.length>1&&kind!=='ky'){per=P.pers.find(p=>p.k===o.per)||P.pers[P.pers.length-1];R=R.filter(r=>r.per&&r.per.k===per.k)}
  if(o.org)R=R.filter(r=>r.org===o.org);
  if(q)R=R.filter(r=>nd([r.org,r.sub,r.name,r.sec,...r.v.filter(x=>typeof x==='string')].join(' ')).includes(q));
  const mc=c=>({name:c.show+(c.unit&&!new RegExp(nd(c.unit.l)).test(nd(c.show))&&!P.oneUnit?` (${c.unit.l})`:''),t:'n',pct:c.pct,avg:c.avg,ra:c.ra,rb:c.rb,src:c.i});
  const us=uniq(M.filter(c=>!c.pct&&!c.avg&&!(!c.unit&&/\([^)]+\)/.test(c.show))).map(c=>c.unit?c.unit.l:''));P.oneUnit=us.length===1&&us[0];
  const cols=[{name:'TT',t:'i'}],rows=[];const main=P.cols[o.main]&&P.cols[o.main].t==='n'?P.cols[o.main]:P.main;
  const org=R.some(r=>r.org),orgs=P.orgs.filter(g=>R.some(r=>r.org===g)).concat(R.some(r=>!r.org)&&org?['']:[]);
  const push=(ty,cells,rs,kids)=>{rows.push({ty,c:cells,rs,kids});return rows.length-1};
  const tot=(lab,n,kids)=>{if(R.length>1&&rows.filter(r=>r.ty!=='sec').length>1&&M.length){const a=agg(P,R);rows.push({ty:'tot',c:['',lab,...Array(n).fill(''),...M.map(c=>a[c.i])],rs:R,kids})}};
  if(kind==='donvi'){
    const cnt=P.keyT!=='unit'||R.some(r=>r.sub);cols.push({name:'Đơn vị',t:'t'});if(cnt)cols.push({name:P.keyT==='unit'?'Số đầu mối':'Số dòng',t:'n',cnt:1});M.forEach(c=>cols.push(mc(c)));
    const k=[];orgs.forEach((g,i)=>{const l=R.filter(r=>r.org===g),a=agg(P,l);k.push(push('d',[i+1,g||'(Không ghi đơn vị)',...(cnt?[l.length]:[]),...M.map(c=>a[c.i])],l))});
    if(M.length){tot('TỔNG CỘNG',cnt?1:0,k);if(cnt&&rows[rows.length-1].ty==='tot')rows[rows.length-1].c[2]=R.length}
  }else if(kind==='noidung'||kind==='nhom'||/^c\d+$/.test(kind)){
    const cc=/^c/.test(kind)?+kind.slice(1):null,rowsN=kind!=='noidung',kf=r=>cc!=null?nd(r.v[cc]):kind==='nhom'?nd(r.sec):r.k,nf=r=>cc!=null?r.v[cc]||'(Không ghi)':kind==='nhom'?r.sec||'(Không thuộc nhóm)':r.name;cols.push({name:cc!=null?P.cols[cc].show:kind==='nhom'?'Nhóm':P.cols.find(c=>c.key).show,t:'t'});
    cols.push({name:rowsN?'Số dòng':'Số đơn vị',t:'n',cnt:1});M.forEach(c=>cols.push(mc(c)));
    const k=[];uniq(R.map(kf)).forEach((x,i)=>{const l=R.filter(r=>kf(r)===x),a=agg(P,l);k.push(push('d',[i+1,nf(l[0]),rowsN?l.length:uniq(l.map(r=>r.org)).length,...M.map(c=>a[c.i])],l))});tot('TỔNG CỘNG',1,k);
  }else if(kind==='matran'){
    cols.push({name:P.cols.find(c=>c.key).show,t:'t'});const dv=P.cols.find(c=>c.t==='t'&&/^(dvt|don vi tinh)/.test(nd(c.name)));if(dv)cols.push({name:'ĐVT',t:'t'});
    orgs.forEach(g=>cols.push({name:g,t:'n',pct:main.pct,src:main.i}));cols.push({name:'Cộng',t:'n',pct:main.pct,src:main.i,sumRow:1});
    const k=[],dvs=dv?uniq(R.map(r=>nd(r.v[dv.i])).filter(Boolean)):[];uniq(R.map(r=>r.k)).forEach((x,i)=>{const l=R.filter(r=>r.k===x);k.push(push('d',[i+1,l[0].name,...(dv?[l.map(r=>r.v[dv.i]).find(Boolean)||'']:[]),...orgs.map(g=>{const z=l.filter(r=>r.org===g);return z.length?agg(P,z)[main.i]:null}),agg(P,l)[main.i]],l))});
    if(!main.pct&&!main.avg&&dvs.length<2&&k.length>1)rows.push({ty:'tot',c:['','TỔNG CỘNG',...(dv?['']:[]),...orgs.map(g=>agg(P,R.filter(r=>r.org===g))[main.i]),agg(P,R)[main.i]],rs:R,kids:k});
  }else if(kind==='ky'){
    const byKey=P.keyT!=='unit'&&P.orgs.length<=1,kf=r=>byKey?r.k:P.keyT==='unit'&&P.orgs.length<=1?nd(r.sub||r.org):r.org,nf=r=>byKey?r.name:P.keyT==='unit'&&P.orgs.length<=1?r.sub||r.org:r.org||'(Không ghi đơn vị)';
    cols.push({name:byKey?P.cols.find(c=>c.key).show:'Đơn vị',t:'t'});P.pers.forEach(p=>cols.push({name:p.l,t:'n',pct:main.pct,src:main.i,perk:p.k}));
    const p1=P.pers[P.pers.length-1],p0=P.pers[P.pers.length-2];cols.push({name:'Tăng, giảm',t:'n',delta:1,pct:main.pct});if(!main.pct)cols.push({name:'So với kỳ trước (%)',t:'n',pct:true,growth:1});
    const line=l=>{const v=P.pers.map(p=>{const z=l.filter(r=>r.per&&r.per.k===p.k);return z.length?agg(P,z)[main.i]:null}),a=v[v.length-2],b=v[v.length-1],ok=isN(a)&&isN(b);return [...v,ok?b-a:null,...(main.pct?[]:[ok&&a?b/a*100:null])]};
    const ks=byKey||P.orgs.length<=1?uniq(R.map(kf)):orgs,k=[];ks.forEach((x,i)=>{const l=R.filter(r=>kf(r)===x);k.push(push('d',[i+1,nf(l[0]),...line(l)],l))});
    if(!main.avg&&k.length>1){ // hai kỳ không đủ cùng các dòng thì không so sánh dòng tổng, tránh hiểu sai
      const lt=line(R),full=k.every(i=>isN(rows[i].c[P.pers.length])===isN(rows[i].c[P.pers.length+1]));if(!full)for(let i=P.pers.length;i<lt.length;i++)lt[i]=null;rows.push({ty:'tot',c:['','TỔNG CỘNG',...lt],rs:R,kids:k});
      const mi=P.pers.map(p=>[p.l,ks.length-ks.filter(x=>R.some(r=>kf(r)===x&&r.per&&r.per.k===p.k)).length]).filter(x=>x[1]);if(mi.length)rows.miss='Chưa đủ số liệu: '+mi.map(([l,n])=>`${l} thiếu ${n} ${byKey?'nội dung':'đơn vị'}`).join('; ')+(full?'.':'. Dòng tổng không tính tăng, giảm vì hai kỳ chưa đủ cùng đơn vị.')}
  }else{
    const TX=P.cols.filter(c=>c.t==='t'&&!c.key&&c.has&&!hid.has(c.i)&&!(c.role==='unit'&&R.every(r=>nd(r.v[c.i])===nd(r.org)||r.v[c.i]===''||known(r.v[c.i]).name===r.org)));
    const K=P.cols.find(c=>c.key),seq=P.cols.filter(c=>c===K||TX.includes(c)||M.includes(c)),nk=seq.indexOf(K);if(nk>0){seq.splice(nk,1);seq.unshift(K)}
    seq.forEach(c=>cols.push(c.t==='n'?mc(c):{name:c.show,t:'t',src:c.i,wide:c===K}));
    const cells=v=>seq.map(c=>v[c.i]),gs=[],many=orgs.length>1;
    orgs.concat(org?[]:['']).forEach((g,gi)=>{const l=R.filter(r=>r.org===g);if(!l.length)return;let gr=null;
      if(many){const a=agg(P,l);gr=push('g',[['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][gi]||gi+1,...seq.map(c=>c===K?g||'(Không ghi đơn vị)':c.t==='n'?a[c.i]:'')],l,[]);gs.push(gr)}
      let n=0,sc='';l.forEach(r=>{if(r.sec&&r.sec!==sc){sc=r.sec;push('sec',['',...seq.map(c=>c===K?sc:c.t==='n'?null:'')],[])}
        const i=push('d',[++n,...seq.map(c=>c===K?(P.keyT==='unit'&&r.sub?r.sub:r.name):r.v[c.i])],[r]);(gr!=null?rows[gr].kids:gs).push(i)})});
    if(M.length&&R.length>1){const a=agg(P,R);rows.push({ty:'tot',c:['',...seq.map(c=>c===K?'TỔNG CỘNG':c.t==='n'?a[c.i]:'')],rs:R,kids:gs})}
  }
  if(P.noSum)while(rows.length&&rows[rows.length-1].ty==='tot'&&!rows[rows.length-1].c.some(isN))rows.pop();
  // đơn vị tính tiền chung ghi một lần phía trên
  const uu=kind==='matran'||kind==='ky'?(main.unit?main.unit.l:''):P.oneUnit||'';
  return {kind,cols,rows,per,cut:hid.size,unit:uu,main,miss:rows.miss||'',n:R.length};
}
/* nhận xét ngắn từ số liệu, dùng chung cho màn hình, Excel, Word */
function remarks(P,o={}){
  if(P.rem)return P.rem;if(P.pre&&!o.raw)return P.pre.concat(P.recs.length?remarks(P,{raw:1}):[]);
  if(P.lv)return root.GOMLV.remarks(P);
  const L=[],m=P.main;if(!m)return [`Danh sách gồm ${P.recs.length} dòng của ${P.orgs.length||1} đơn vị.`];
  const per=P.pers[P.pers.length-1],R=P.pers.length>1?P.recs.filter(r=>r.per&&r.per.k===per.k):P.recs,u=m.unit?' '+m.unit.l:'',nm=c=>c.show.charAt(0).toLocaleLowerCase('vi')+c.show.slice(1);
  const g=P.orgs.filter(x=>R.some(r=>r.org===x)).map(x=>({n:x,a:agg(P,R.filter(r=>r.org===x))})),T=agg(P,R);
  const dv=P.cols.find(c=>c.t==='t'&&/^(dvt|don vi tinh)/.test(nd(c.name))),mixU=dv&&uniq(R.map(r=>nd(r.v[dv.i])).filter(Boolean)).length>1&&!m.unit;
  if(isN(T[m.i])&&!mixU&&!m.pct&&!m.avg){
    L.push(`${m.show}${P.pers.length?' '+low(per.l):''}: ${fm(T[m.i])}${u}${g.length>1?`, tổng hợp từ ${g.length} đơn vị`:''}.`);
    const s=g.filter(x=>isN(x.a[m.i])).sort((a,b)=>b.a[m.i]-a.a[m.i]);if(s.length>2&&T[m.i]>0&&s[0].a[m.i]>s[1].a[m.i])L.push(`Cao nhất là ${s[0].n} (${fm(s[0].a[m.i])}${u}, chiếm ${f1(s[0].a[m.i]/T[m.i]*100)}%); thấp nhất là ${s[s.length-1].n} (${fm(s[s.length-1].a[m.i])}${u}).`);
  }
  const kh=P.M.find(c=>c.q.w.includes('kehoach')&&!c.pct),th=kh&&P.M.find(c=>c.q.w.includes('thuchien')&&!c.pct&&c.q.w.filter(w=>w!=='thuchien').join()===kh.q.w.filter(w=>w!=='kehoach').join())||(kh&&P.M.filter(c=>c.q.w.includes('thuchien')&&!c.pct).length===1&&P.M.find(c=>c.q.w.includes('thuchien')&&!c.pct));
  const yr=c=>(/20\d\d/.exec(c.show)||[''])[0];if(kh&&th&&yr(kh)===yr(th)&&T[kh.i]>0&&isN(T[th.i])&&!mixU){const tc=P.cols.find(c=>c.ra===th.i&&c.rb===kh.i);L.push(`${th.show} đạt ${f1(tc&&isN(T[tc.i])?T[tc.i]:T[th.i]/T[kh.i]*100)}% so với ${nm(kh)}.`);const it=(g.length>1?g:P.noItem?[]:R.map(r=>({n:r.name.length>70?r.name.slice(0,70).replace(/\s+\S*$/,'')+'…':r.name,a:r.v}))).filter(x=>x.a[kh.i]>0&&isN(x.a[th.i])).map(x=>({n:x.n,p:x.a[th.i]/x.a[kh.i]*100})),lo=it.filter(x=>x.p<80).sort((a,b)=>a.p-b.p),hi=it.filter(x=>x.p>=100);
    if(hi.length)L.push(`Đạt, vượt kế hoạch (${hi.length}): ${hi.slice(0,8).map(x=>`${x.n} (${f1(x.p)}%)`).join('; ')}${hi.length>8?' …':''}.`);if(lo.length)L.push(`Đạt dưới 80% kế hoạch (${lo.length}): ${lo.slice(0,8).map(x=>`${x.n} (${f1(x.p)}%)`).join('; ')}${lo.length>8?' …':''}.`);P.low=lo.map(x=>x.n)}
  if(P.pers.length>1&&!m.avg){const V=view(P,'ky'),nP=P.pers.length,D=V.rows.filter(r=>r.ty==='d'),E=D.filter(r=>isN(r.c[2+nP])),p0=P.pers[nP-2],t=V.rows.find(r=>r.ty==='tot'),d=E.length?(m.pct?(t||E[0]).c[2+nP]:E.reduce((a,r)=>a+r.c[2+nP],0)):null,only=E.length<D.length?`, tính trên ${E.length} ${P.orgs.length>1?'đơn vị':'dòng'} có số liệu cả hai kỳ`:'';if(isN(d))L.push(`So với ${low(p0.l)}${only}: ${d>0?'tăng':d<0?'giảm':'không thay đổi'}${d?` ${fm(Math.abs(d))}${m.pct?' điểm %':u}`:''}.`);
    const S=V.rows.filter(r=>r.ty==='d'&&isN(r.c[2+nP])).sort((a,b)=>a.c[2+nP]-b.c[2+nP]);if(S.length>2&&S[0].c[2+nP]<0)L.push(`Giảm nhiều nhất: ${S[0].c[1]} (${fm(S[0].c[2+nP])}${m.pct?'':u}).`)}
  return L;
}
/* bảng chung: mỗi đơn vị một dòng, mỗi chủ đề một hai chỉ tiêu chính */
function cross(L,extra){
  const N=L.filter(P=>P.main&&!P.main.pct&&!P.main.avg&&P.orgs.length>1&&P.multi<=1);if(N.length+extra.length<2)return null;
  const cnt={};extra.forEach(x=>Object.keys(x.v).forEach(o=>cnt[o]=(cnt[o]||0)+1));N.forEach(P=>P.orgs.forEach(o=>cnt[o]=(cnt[o]||0)+1));const orgs=Object.keys(cnt);if(orgs.filter(o=>cnt[o]>1).length<2)return null;
  orgs.sort((a,b)=>known(a).i-known(b).i||a.localeCompare(b,'vi',{numeric:true}));
  const cs=[];N.slice(0,8).forEach(P=>{const dv=P.cols.find(c=>c.t==='t'&&/^(dvt|don vi tinh)/.test(nd(c.name)));if(dv&&uniq(P.recs.map(r=>nd(r.v[dv.i])).filter(Boolean)).length>1&&!P.main.unit)return;const p=P.pers[P.pers.length-1];cs.push({P,c:P.main,name:`${P.name}: ${P.main.show}${P.main.unit?` (${P.main.unit.l})`:''}${p?', '+low(p.l):''}`,R:P.pers.length>1?P.recs.filter(r=>r.per&&r.per.k===p.k):P.recs})});
  if(cs.length+extra.length<2)return null;
  const rows=orgs.map((o,i)=>({ty:'d',c:[i+1,o,...extra.map(x=>x.v[o]??null),...cs.map(x=>{const l=x.R.filter(r=>r.org===o);return l.length?agg(x.P,l)[x.c.i]:null})]}));
  rows.push({ty:'tot',c:['','TỔNG CỘNG',...extra.map(x=>Object.values(x.v).reduce((a,b)=>a+(b||0),0)),...cs.map(x=>agg(x.P,x.R)[x.c.i])],kids:rows.map((_,i)=>i)});
  return {cols:[{name:'TT',t:'i'},{name:'Đơn vị',t:'t'},...extra.map(x=>({name:x.name,t:'n'})),...cs.map(x=>({name:x.name,t:'n',src:x.c.i}))],rows,n:orgs.length};
}
root.GOM={cross,run,view,remarks,agg,lab,fm,clean,titleSim,tabSim};
})(typeof window!=='undefined'?window:globalThis);
