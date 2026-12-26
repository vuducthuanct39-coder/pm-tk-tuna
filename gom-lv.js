/* Số liệu lấy từ lời văn: đối chiếu với số đã có trong bảng (không cộng trùng), bổ sung đơn vị còn thiếu,
   phần còn lại lập thành biểu "Chỉ tiêu trong báo cáo lời văn". */
(function(root){
const B=()=>root.BANG,nd=s=>root.BM07.nd(s),isN=v=>typeof v==='number'&&isFinite(v),known=s=>root.BM07.unitInfo(s||''),fm=v=>root.GOM.fm(v),uniq=a=>[...new Set(a)];
const f1=v=>(Math.round(v*10)/10).toLocaleString('vi-VN'),low=s=>s.charAt(0).toLocaleLowerCase('vi')+s.slice(1);
const ALL=/^Toàn (Tổng công ty|Binh đoàn)/,ADD=d=>!/%|\//.test(d);          // đơn vị tính cộng được
const CL={kh:'Kế hoạch',th:'Thực hiện',tl:'Tỷ lệ so kế hoạch',ck:'So cùng kỳ'};
const org=s=>{const u=known(s);return u.name||s||''};
const pk=f=>f.per?f.per.k:'';
const near=(a,b,t)=>Math.abs(a-b)<=Math.max(t||0,Math.abs(b)*1e-4,.0051);

/* ---------- đọc một văn bản: đơn vị, kỳ của văn bản rồi từng câu ---------- */
function head(text,title,file,folder){
  const L=((title||'')+'\n'+text).split('\n').map(s=>s.trim()).filter(Boolean),h=L.slice(0,16).filter(s=>!/^(kinh gui|noi nhan|can cu|thuc hien (cong van|chi thi))/.test(nd(s)));
  let o=null;const f=known(folder);if(f.name)o={name:f.name,by:'thư mục'};
  const caps=h.filter(s=>s===s.toLocaleUpperCase('vi')||/CÔNG TY|TỔNG CÔNG TY|BAN ĐIỀU HÀNH|TRUNG TÂM|XÍ NGHIỆP|BINH ĐOÀN/.test(s)),ok=x=>!x.sub&&!/^(phòng|khối|văn phòng|ban) /i.test(x.name)||x.known;
  if(!o)for(const s of caps.slice().reverse()){const z=root.LV.orgs(s).filter(x=>ok(x)&&(x.known||!/^ban\b/i.test(x.name)));if(z.length===1||z.length&&uniq(z.map(x=>x.name)).length===1){if(/^(công ty )?thành an$/i.test(z[0].name))continue;o={name:z[0].name,by:'nội dung'};break}}
  if(!o)for(const s of L.slice(0,30)){const m=s.match(/(.{4,90}?)\s+(?:xin |trân trọng |kính )*báo cáo/i);if(!m)continue;const z=root.LV.orgs(m[1]).filter(ok);if(z.length){o={name:z[z.length-1].name,by:'nội dung'};break}}
  if(!o){const z=root.LV.orgs(file.replace(/\.\w+$/,'').replace(/[_\-]+/g,' ')).filter(ok);if(z.length)o={name:z[0].name,by:'tên tệp'};else{const u=known(file.replace(/\.\w+$/,''));if(u.name)o={name:u.name,by:'tên tệp'}}}
  if(!o&&caps.some(s=>/TỔNG CÔNG TY|BINH ĐOÀN/.test(s)))o={name:/BINH ĐOÀN/.test(caps.join(' '))?'Toàn Binh đoàn':'Toàn Tổng công ty',by:'nội dung'};
  const strip=s=>s.replace(/(, *)?ngày\s*\d{0,2}\s*(tháng\s*\d{0,2}\s*năm\s*20\d\d|[\/.\-]\s*\d{1,2}[\/.\-]\s*20\d\d)/gi,' ');
  // lấy ở phần tên báo cáo trước
  const t=h.map(strip),i=t.findIndex(s=>/^(bao cao|ke hoach|tinh hinh|ket qua|thong bao|to trinh)/.test(nd(s)));
  let p=null;const P=s=>{const q=B().period(s);return q&&q.y?q:null};
  const long=s=>s.match(/(\d{1,2}) tháng(?: đầu| cuối)?(?: năm)? (20\d\d)/i),PL=s=>{const m=long(s);return m?P(`${m[1]} tháng đầu năm ${m[2]}`)||P(s):P(s)};
  if(i>=0)p=PL(t.slice(i,i+3).join(' '));if(!p)for(const s of t){p=PL(s);if(p)break}if(!p)p=PL(file.replace(/[_]+/g,' '));
  return {org:o,per:p};
}
function doc(text,x){ // x:{id,file,path,size,kind,mtime,title,folder,wrap,low}
  const h=head(text,x.title,x.file,x.folder),D=root.LV.read(text,{org:h.org?h.org.name:'',per:h.per,wrap:x.wrap,low:x.low});
  const seen={};D.facts.forEach(f=>{let s=0;const z=f.s+'|'+f.i+'|'+f.col;for(let i=0;i<z.length;i++)s=(s*31+z.charCodeAt(i))|0;let k=x.file+'|'+x.size+'|'+(s>>>0).toString(36);if(seen[k])k+='_'+seen[k]++;else seen[k]=1;f.key=k});
  return {...x,org:h.org,per:h.per,D};
}

/* ---------- trạng thái từng số ---------- */
const hint=d=>{const s=nd(d.file);return (/chinh thuc|final|da ky|chot/.test(s)?30:0)+(/sua|bo sung|cap nhat|dieu chinh/.test(s)?8:0)-(/du thao|nhap\b|cu\b|copy|\(\d\)/.test(s)?5:0)};
const RANK={'Word':3,'PDF':3,'PDF scan':1,'Ảnh':1};
const better=(a,b)=>(b.batch||0)-(a.batch||0)||hint(b)-hint(a)||(RANK[b.kind]||0)-(RANK[a.kind]||0)||(b.mtime||0)-(a.mtime||0);
function flat(docs,dec,orgs,per){
  const out=[];docs.forEach(d=>{const o2=orgs[d.file+'|'+d.size];d.D.facts.forEach(f=>{
    const e=dec[f.key]||{},r={...f,d,f,per:f.per||(d.per?null:per)||null,item0:f.item,item:e.item||f.item,v:isN(e.v)?e.v:f.v,col:e.col||f.col,org:org(e.org||(o2&&(f.orgBy==='tệp'||!f.org)?o2:f.org)),why:f.why.filter(w=>!(w==='Không rõ đơn vị nào'&&(o2||e.org)))};
    r.st=f.rep?'lap':e.no?'bo':r.why.length&&!e.ok?'cho':'lay';r.ed=!!e.ok;out.push(r)})});return out}
const same=(a,b)=>a.dvt===b.dvt;
/* một chỉ tiêu có ở nhiều văn bản: dùng bản mới hơn, không cộng */
function versions(F,iss){
  // đơn vị gửi lại báo cáo cùng kỳ ở lần nạp sau: bỏ cả bản cũ, không trộn số của hai bản
  const K=f=>[root.LV.ck(f.item),f.col].join('|'),by=new Map();F.forEach(f=>{if(f.st==='lay'||f.st==='cho'){const k=f.d.id+'|'+f.org+'|'+pk(f);if(!by.has(k))by.set(k,{d:f.d,org:f.org,p:pk(f),l:[]});by.get(k).l.push(f)}});
  const S=[...by.values()];S.forEach(a=>S.forEach(b=>{if(a===b||a.org!==b.org||a.p!==b.p||(a.d.batch||0)<=(b.d.batch||0)||!a.org)return;const x=new Set(a.l.map(K)),n=b.l.filter(f=>x.has(K(f))).length;if(n>=Math.max(1,b.l.length*.3))b.l.forEach(f=>{f.st='cu';f.by={d:a.d}})}));
  const g={};F.forEach(f=>{if(f.st==='lay')(g[[f.org,pk(f),root.LV.ck(f.item),f.col,f.dvt].join('|')]=g[[f.org,pk(f),root.LV.ck(f.item),f.col,f.dvt].join('|')]||[]).push(f)});
  Object.values(g).forEach(l=>{if(l.length<2)return;l.sort((a,b)=>better(a.d,b.d)||(b.ed-a.ed));const a=l[0];l.slice(1).forEach(b=>{const eq=near(a.v,b.v,a.tol+b.tol);b.st=eq?'trung':'cu';b.by=a;if(!eq)iss.push({lv:(a.d.batch||0)>(b.d.batch||0)?'info':'warn',t:`${a.org||'(Chưa rõ đơn vị)'}, ${low(a.item)}${a.per?' '+low(a.per.l):''}: "${lab(a.d)}" ghi ${fm(a.v)} (đang dùng), "${lab(b.d)}" ghi ${fm(b.v)} ${a.dvt}`})})});
}
const lab=d=>d.file.replace(/\.\w+$/,'');

/* ---------- đối chiếu với bảng ---------- */
const cc=new Map(),cn=s=>{if(!cc.has(s))cc.set(s,B().canon(s));return cc.get(s)};
function quals(f){const it=f.item.replace(/ \(lũy kế\)$/,'').replace(/ – /g,' ').replace(/^Tổng /,'');const a=[cn(it)];if(f.col==='kh')return [cn(it+' kế hoạch')];if(f.col==='th')a.push(cn(it+' thực hiện'));return a}
const cs=(f,c,ctx)=>{if(c.t!=='n'||!!c.pct!==(f.dvt==='%'))return 0;if(f.col==='tl'||f.col==='ck')return 0;const kh=c.q.w.includes('kehoach');if((f.col==='kh')!==kh)return 0;let s=0;quals(f).forEach(q=>{s=Math.max(s,B().colSim(q,c.q),c.qy?B().colSim(q,c.qy):0);if(ctx)s=Math.max(s,B().colSim(q,cn(ctx+' '+c.name))*.98)});return s};
/* "Tổng quân số – có mặt" với cột "Có mặt" của biểu quân số */
const csP=(f,c,P)=>{let s=Math.max(cs(f,c,''),cs(f,c,P.name));const m=f.item.match(/^(.+) – (.+)$/);if(m&&s<.9&&f.col!=='kh'&&!/trong đó/i.test(m[2])){const a=cn(m[1]).w.filter(w=>w!=='tong'),b=cn(P.name+' '+P.cols.map(x=>x.name).join(' ')).w;if(a.length&&a.every(w=>b.includes(w)))s=Math.max(s,.97*B().colSim(cn(m[2]),c.q))}return s};
const perOK=(a,b)=>!a||!b||a.k===b.k;
const conv=(f,c)=>c.unit?/đồng/.test(f.dvt)?f.v*1e6/c.unit.k:null:f.v,tolc=(f,c)=>c.unit?f.tol*1e6/c.unit.k:f.tol;
function match(F,topics,extra){
  F.forEach(f=>{if(f.st!=='lay')return;let best=null;const cand=[];const put=(s,v,x,t,w)=>{const eq=near(x,v,t),ex=near(x,v,0);cand.push({nv:v,s,eq,ex,x,xb:v?x*f.v/v:x,fk:v?f.v/v:1,...w})};
    extra.forEach(x=>{if(x.org===f.org&&x.col===f.col&&x.per===pk(f)&&x.re.test(nd(f.item).replace(/ \(luy ke\)$/,''))&&/đồng$/.test(f.dvt))put(1,f.v,x.v,f.tol+.5,{lab:x.lab,strong:1})});
    topics.forEach(P=>{if(!P.num)return;const mine=P.all.some(T=>T.path===f.d.path);
      P.cols.forEach(c=>{if(c.t!=='n')return;const v=conv(f,c);if(v==null)return;const t=tolc(f,c),s1=c.t==='n'?csP(f,c,P):0;
        if(s1>=.72){const R=P.recs.filter(r=>r.org===f.org&&(perOK(r.per,f.per)));if(R.length){const x=root.GOM.agg(P,R)[c.i];if(isN(x)&&!(P.pers.length>1&&!f.per))put(s1,v,x,t,{P,i:c.i,r:R.length===1?R[0]:null,bt:Math.max(...R.map(r=>r.T.batch||0)),lab:`biểu "${P.name}", cột "${c.show}"`,strong:s1>=.75&&(R.some(r=>r.per&&f.per)||mine)})}}
        // chỉ tiêu nằm ở dòng của bảng
        if(P.keyT!=='unit'){const kh=c.q.w.includes('kehoach');if(kh!==(f.col==='kh')||f.col!=='kh'&&f.col!=='th')return;P.recs.forEach(r=>{if(r.org&&r.org!==f.org||!perOK(r.per,f.per)||!isN(r.v[c.i]))return;const dv=P.cols.find(z=>z.t==='t'&&/^(dvt|don vi tinh)/.test(nd(z.name))),s=B().colSim(cn(f.item.replace(/ – /g,' ')),cn(r.name));if(s<.7)return;
          const KC=P.cols.filter(z=>z.t==='n'&&!z.pct&&z.q.w.includes('kehoach')),kq=f.col==='th'&&KC.length===1&&isN(r.v[KC[0].i])?{kh:r.v[KC[0].i]}:{};let u=v;if(!c.unit&&dv&&/đồng/.test(f.dvt)){const m=B().money(r.v[dv.i]);if(!m)return;u=f.v*1e6/m.k;put(s,u,r.v[c.i],f.tol*1e6/m.k,{P,i:c.i,r,bt:r.T.batch||0,lab:`biểu "${P.name}", dòng "${r.name}"`,strong:s>=.85&&mine,...kq});return}
          put(s,u,r.v[c.i],t,{P,i:c.i,r,bt:r.T.batch||0,lab:`biểu "${P.name}", dòng "${r.name}"`,strong:s>=.85&&(mine||!!(r.per&&f.per)),...kq})})}
      })});
    const mx=Math.max(0,...cand.map(c=>c.s));cand.filter(c=>c.s>=mx-.1).forEach(c=>{c.sc=c.s+(c.eq?.5:0);if(!best||c.sc>best.sc)best=c});
    if(best&&best.eq){f.st='khop';f.m=best}else if(best&&best.strong){f.st=best.r&&(f.d.batch||0)>best.bt?'thay':'lech';f.m=best}});
}
/* đơn vị chưa có trong biểu theo đơn vị: thêm một dòng từ lời văn */
function fills(F,topics){
  const out=[];topics.forEach(P=>{if(P.keyT!=='unit'||!P.main||P.orgs.length<2||P.recs.some(r=>r.sub))return;const last=P.pers[P.pers.length-1]||null,done={};
    F.forEach(f=>{if(f.st!=='lay'||!f.org||ALL.test(f.org)||P.orgs.includes(f.org)||last&&(!f.per||!P.pers.some(p=>p.k===f.per.k)))return;const k=f.org+'|'+pk(f);if(done[k])return;done[k]=1;
      const mine=F.filter(z=>z.st==='lay'&&z.org===f.org&&pk(z)===pk(f)),v=P.cols.map(()=>null),use=[];
      P.cols.forEach((c,i)=>{if(c.t!=='n')return;let b=null;mine.forEach(z=>{if(use.includes(z))return;const x=conv(z,c),s=x==null?0:csP(z,c,P);if(s>=.8&&(!b||s>b.s))b={s,x,z}});if(b){v[i]=b.x;use.push(b.z)}});
      if(v[P.main.i]==null)return;const key=P.cols.findIndex(c=>c.key);v[key]=f.org;use.forEach(z=>{z.st='them';z.to=P.name});
      const T0=P.tabs[0],T={id:1e6+f.d.id*100+out.length,lv:1,file:f.d.file,path:f.d.path,size:f.d.size,kind:f.d.kind,mtime:f.d.mtime,batch:f.d.batch,sheet:'lời văn',many:1,title:P.tabs[0].title,cols:P.cols.map(c=>({...c,m:c.unit||null,ratio:null,n0:c.n0||0})),key,keyT:'unit',unitCol:-1,rows:[{ty:'d',k:0,name:f.org,v}],org:null,per:f.per&&last?f.per:T0.per,unit:null,D:[],checks:{bad:[]},no:0};
      out.push({T,to:T0.id})})});return out}

/* ---------- biểu riêng của lời văn ---------- */
function topic(F,iss,docs){
  const U=F.filter(f=>f.st==='lay');if(!U.length)return null;
  // chỉ tiêu mà đơn vị khác nêu trong lời văn, đơn vị này đã có trong bảng: đưa số của bảng vào cho đủ đơn vị
  const K=new Set(U.filter(f=>f.dvt!=='%').map(f=>[root.LV.ck(f.item),pk(f),f.col].join('|'))),us=new Set();F.forEach(f=>{if((f.st==='khop'||f.st==='lech'||f.st==='thay')&&/đồng$/.test(f.dvt)&&K.has([root.LV.ck(f.item),pk(f),f.col].join('|'))&&!U.some(z=>z.org===f.org&&z.col===f.col&&pk(z)===pk(f)&&root.LV.ck(z.item)===root.LV.ck(f.item))){U.push({...f,v:f.st==='thay'?f.v:f.m.xb});if(f.m.kh!=null)U.push({...f,col:'kh',v:f.m.kh*f.m.fk});us.add(f.org)}});
  if(us.size)iss.push({lv:'info',t:`${[...us].join(', ')}: đã có biểu số liệu, biểu này lấy theo số trong bảng để đủ đơn vị khi so sánh`});
  const g=new Map();U.forEach(f=>{const u=/đồng$/.test(f.dvt)||!f.dvt||f.dvt==='%'?0:1,k=[pk(f),root.LV.ck(f.item)].join('|');const d=f.dvt!=='%'||f.col==='th'?f.dvt:'';let o=g.get(f.org+'|'+k+'|'+d);if(!o&&!d)o=[...g.values()].find(z=>z.org===f.org&&z.k0===k&&ADD(z.dvt));if(!o){o={org:f.org,k0:k,dvt:d,name:f.item,per:f.per,v:{},fs:[],ord:g.size};g.set(f.org+'|'+k+'|'+d,o)}o.v[f.col]=f.v;o.fs.push(f)});
  // tên chỉ tiêu: lấy cách viết hay gặp nhất
  const nm={};g.forEach(o=>{const k=root.LV.ck(o.name);(nm[k]=nm[k]||{})[o.name]=(nm[k][o.name]||0)+1});
  const cols=[['Chỉ tiêu','t'],['Kỳ','t'],['Đơn vị tính','t'],['Kế hoạch','n'],['Thực hiện','n'],['Tỷ lệ so kế hoạch (%)','n',1],['So với cùng kỳ (%)','n',1]].map(([n,t,p],i)=>({name:n,show:n,t,pct:!!p,avg:false,unit:null,i,key:!i,q:B().canon(n)}));
  const recs=[...g.values()].map(o=>{const n=nm[root.LV.ck(o.name)];o.name=Object.keys(n).sort((a,b)=>n[b]-n[a]||a.length-b.length)[0];const v=o.v;if(v.tl==null&&v.kh&&v.th!=null)v.tl=v.th/v.kh*100;
    return {T:o.fs[0].d,o:{k:0},org:o.org,sub:'',name:o.name,sec:'',per:null,v:[o.name,o.per?o.per.l:'Không ghi',o.dvt||'%',v.kh??null,v.th??null,v.tl??null,v.ck??null],k:o.k0+'|'+o.dvt,p:o.per,ord:o.ord,fs:o.fs}});
  recs.sort((a,b)=>known(a.org).i-known(b.org).i||a.org.localeCompare(b.org,'vi',{numeric:true})||a.ord-b.ord);
  const orgs=uniq(recs.map(r=>r.org).filter(Boolean));cols.forEach(c=>c.has=recs.filter(r=>c.t==='n'?isN(r.v[c.i]):r.v[c.i]!=='').length);
  const cnt={};recs.forEach(r=>(cnt[r.k]=cnt[r.k]||new Set()).add(r.org));const sh=Object.values(cnt).filter(s=>s.size>1).length;
  const tabs=docs.filter(d=>U.some(f=>f.d===d)).map(d=>({...d,id:-d.id,cols:[],map:{},rows:[],D:[],title:'Lời văn',per:d.per,unit:null,org:d.org}));
  const P={lv:1,id:-1,name:'Chỉ tiêu trong báo cáo lời văn',tabs,all:tabs,cols,M:cols.filter(c=>c.t==='n'&&c.has),main:null,num:true,keyT:'item',recs,orgs,pers:[],issues:iss,lead:new Set(),score:5,multi:0};
  P.views=[];if(orgs.length>1&&sh){P.views.push(['dv','Mỗi đơn vị một dòng'],['ct','Mỗi chỉ tiêu một dòng'])}P.views.push(['ds','Danh sách đầy đủ']);P.best=orgs.length>1&&sh?(orgs.length>2?'dv':'ct'):'ds';
  P.why=P.best==='ds'?'Các số lấy từ câu văn, mỗi số giữ được câu gốc':'Các đơn vị cùng nêu một số chỉ tiêu trong lời văn, xếp cạnh nhau để so sánh';P.nf=U.filter(f=>f.st==='lay').length;return P;
}
const sum=(l,j)=>{const x=l.map(r=>r.v[j]).filter(isN);return x.length?x.reduce((a,b)=>a+b,0):null};
/* nhóm chỉ tiêu dùng chung giữa các đơn vị */
function groups(P,R){const g=new Map();R.forEach(r=>{if(!g.has(r.k))g.set(r.k,[]);g.get(r.k).push(r)});const L=[...g.values()].map((l,i)=>({l,n:uniq(l.map(r=>r.org)).length,i,name:l[0].name,per:l[0].v[1],dvt:l[0].v[2]}));const c2=L.filter(x=>x.n>1),ps=uniq((c2.length?c2:L).map(x=>x.per)).length>1;L.forEach(x=>x.show=x.name+(ps&&x.per!=='Không ghi'?', '+low(x.per):''));return L.sort((a,b)=>b.n-a.n||(/đồng$/.test(b.dvt)-/đồng$/.test(a.dvt))||a.i-b.i)}
function view(P,kind,o={}){
  kind=P.views.some(v=>v[0]===kind)?kind:P.best;const q=nd(o.find||''),hid=kind==='ds'&&o.hide||new Set();
  let R=P.recs;if(o.org)R=R.filter(r=>r.org===o.org);if(q)R=R.filter(r=>nd([r.org,...r.v.filter(x=>typeof x==='string')].join(' ')).includes(q));
  const cols=[{name:'TT',t:'i'}],rows=[],orgs=uniq(R.map(r=>r.org)),out=x=>({kind,cols,rows,per:null,cut:hid.size,unit:'',main:null,miss:'',n:R.length,...x});
  if(kind==='dv'){
    const G=groups(P,R),use=[];cols.push({name:'Đơn vị',t:'t'});const un=uniq(G.filter(x=>x.n>1).map(x=>x.dvt)),one=un.length===1&&/đồng$/.test(un[0])?un[0]:'';let cut=0;
    G.forEach(x=>{if(x.n<2&&G.some(z=>z.n>1)){cut++;return}const m=[[3,'KH'],[4,'TH'],[5,'% KH']].filter(([j])=>{const n=x.l.filter(r=>isN(r.v[j])).length;return n>(j===3&&x.n>2&&x.l.some(r=>isN(r.v[4]))?1:0)});if(use.length&&use.length+m.length>9){cut++;return}m.forEach(([j,s])=>{use.push({x,j});cols.push({name:`${x.show}${m.length>1||j!==4?' – '+(j===3?'kế hoạch':j===4?'thực hiện':'% so kế hoạch'):''}${j!==5&&x.dvt!==one?` (${x.dvt})`:''}`,t:'n',pct:j===5||x.dvt==='%'})})});
    const val=(r,u)=>{const z=u.x.l.find(y=>y.org===r);return z?z.v[u.j]:null},kids=[];
    orgs.filter(z=>!ALL.test(z)).forEach((g,i)=>{const c=use.map(u=>val(g,u));if(!c.some(isN))return;kids.push(rows.length);rows.push({ty:'d',c:[kids.length,g||'(Không ghi đơn vị)',...c],rs:R.filter(r=>r.org===g)})});
    if(rows.length>1)rows.push({ty:'tot',c:['','CỘNG CÁC ĐƠN VỊ',...use.map(u=>{const l=u.x.l.filter(r=>!ALL.test(r.org));if(u.j===5){const b=l.filter(r=>r.v[3]&&isN(r.v[4]));return ADD(u.x.dvt)&&b.length&&b.length===l.length?sum(b,4)/sum(b,3)*100:null}if(u.j===3&&l.some(r=>isN(r.v[4])&&!isN(r.v[3])))return null;return ADD(u.x.dvt)&&u.x.dvt!=='%'?sum(l,u.j):null})],rs:R,kids});
    orgs.filter(z=>ALL.test(z)).forEach(g=>{const c=use.map(u=>val(g,u));if(c.some(isN))rows.push({ty:'g',c:['',g+' (số nêu trong văn bản)',...c],rs:[],kids:[]})});
    return out({unit:one,per:!uniq(use.map(u=>u.x.per)).slice(1).length&&use.length&&use[0].x.per!=='Không ghi'?{k:'',l:use[0].x.per}:null,miss:cut?`${cut} chỉ tiêu chỉ có ở một đơn vị hoặc ngoài khổ biểu, xem ở "Danh sách đầy đủ"`:''});
  }
  if(kind==='ct'){
    const G=groups(P,R).sort((a,b)=>a.i-b.i),kh=G.some(x=>x.l.some(r=>isN(r.v[3])&&!isN(r.v[4]))),O=orgs;cols.push({name:'Chỉ tiêu',t:'t',wide:1},{name:'Đơn vị tính',t:'t'});O.forEach(g=>cols.push({name:g||'(Không ghi đơn vị)',t:'n'}));const add=O.filter(g=>!ALL.test(g)).length>1;if(add)cols.push({name:'Cộng',t:'n'});
    let n=0;G.forEach(x=>[[4,''],[3,' (kế hoạch)']].forEach(([j,s])=>{if(!x.l.some(r=>isN(r.v[j])))return;const l=x.l.filter(r=>!ALL.test(r.org));rows.push({ty:'d',c:[++n,x.show+s,x.dvt,...O.map(g=>{const z=x.l.find(r=>r.org===g);return z?z.v[j]:null}),...(add?[ADD(x.dvt)&&l.length>1?sum(l,j):null]:[])],rs:x.l})}));
    return out();
  }
  const S=P.cols.filter(c=>!hid.has(c.i)&&(c.t==='t'||c.has)),many=orgs.length>1;S.forEach(c=>cols.push({name:c.show,t:c.t,pct:c.pct,src:c.i,wide:c.key}));
  orgs.forEach((g,gi)=>{const l=R.filter(r=>r.org===g);if(many)rows.push({ty:'sec',c:['',...S.map(c=>c.key?g||'(Không ghi đơn vị)':c.t==='n'?null:'')],rs:[]});l.forEach((r,i)=>rows.push({ty:'d',c:[i+1,...S.map(c=>r.v[c.i])],rs:[r]}))});
  return out();
}
function remarks(P){
  const L=[`Lấy được ${P.nf} số liệu từ lời văn của ${P.tabs.length} văn bản${P.orgs.length>1?`, ${P.orgs.filter(x=>!ALL.test(x)).length} đơn vị`:P.orgs[0]?` (${P.orgs[0]})`:''}.`];
  const G=groups(P,P.recs.filter(r=>!ALL.test(r.org))).filter(x=>/đồng$/.test(x.dvt));
  G.filter(x=>x.n>1||P.orgs.length<2).slice(0,P.orgs.length<2?3:2).forEach(x=>{const b=x.l.filter(r=>r.v[3]&&isN(r.v[4])),t=sum(x.l,4),one=x.l.length===1;if(t==null)return;const p=one?x.l[0].v[5]:b.length===x.l.length?sum(b,4)/sum(b,3)*100:null;L.push(`${x.show}: ${fm(t)} ${x.dvt}${x.n>1?`, cộng ${x.n} đơn vị`:''}${isN(p)?`, đạt ${f1(p)}% kế hoạch`:''}.`)});
  const lo=P.recs.filter(r=>isN(r.v[5])&&r.v[5]<80&&!ALL.test(r.org)).sort((a,b)=>a.v[5]-b.v[5]);if(lo.length)L.push(`Đạt dưới 80% kế hoạch (${lo.length}): ${lo.slice(0,6).map(r=>`${P.orgs.length>1?r.org+' – ':''}${low(r.name)} (${f1(r.v[5])}%)`).join('; ')}${lo.length>6?' …':''}.`);
  return L;
}
function spec(P){const x=groups(P,P.recs.filter(r=>!ALL.test(r.org))).find(x=>x.n>1&&ADD(x.dvt)&&x.l.some(r=>isN(r.v[4])));if(!x)return null;const two=x.l.filter(r=>isN(r.v[3])).length>x.l.length/2;return {title:`${x.show} (${x.dvt})`,...(two?{la:'Kế hoạch',lb:'Thực hiện'}:{}),rows:two?x.l.map(r=>({name:r.org,a:r.v[3],b:r.v[4]})):x.l.map(r=>({name:r.org,a:r.v[4]})).sort((a,b)=>(b.a||0)-(a.a||0))}}

/* ---------- chạy chung với các biểu khác ---------- */
function run(tabs,docs,o){ // o:{force,extra,bm,dec,orgs}
  let G=root.GOM.run(tabs,o);if(!docs.length)return {G,F:[]};
  const F=flat(docs,o.dec||{},o.orgs||{},o.per),iss=[];versions(F,iss);match(F,G.topics,o.bm||[]);
  const X=fills(F,G.topics);
  if(X.length){const force={...o.force};X.forEach(x=>force[x.T.id]={with:x.to});G=root.GOM.run(tabs.concat(X.map(x=>x.T)),{...o,force});
    G.topics.forEach(P=>P.tabs.filter(T=>T.lv).forEach(T=>P.issues.push({lv:'info',t:`${T.rows[0].name}: không có trong bảng nào, số liệu lấy từ lời văn của "${T.file.replace(/\.\w+$/,'')}"`})))}
  // đơn vị gửi lại bằng lời văn sau khi đã có trong bảng: thay đúng ô của đơn vị đó
  let doi=0;F.filter(f=>f.st==='thay').forEach(f=>{const m=f.m,P=G.topics.find(z=>z.id===m.P.id),r=P&&P.recs.find(z=>z.org===m.r.org&&z.sub===m.r.sub&&z.k===m.r.k&&z.sec===m.r.sec&&(z.per?z.per.k:'')===(m.r.per?m.r.per.k:''));if(!r){f.st='lech';return}
    const old=r.v[m.i];r.v[m.i]=m.nv;doi=1;P.cols.forEach(c=>{if(c.pct&&c.ra!=null&&isN(r.v[c.ra])&&r.v[c.rb])r.v[c.i]=r.v[c.ra]/r.v[c.rb]*100});(P.repl=P.repl||[]).push({org:f.org,by:f.d.path});
    P.issues.push({lv:'info',t:`${f.org}, ${low(f.item)}: thay ${fm(old)} bằng ${fm(m.nv)} theo "${lab(f.d)}" gửi sau`})});
  if(doi)G.cross=root.GOM.cross(G.topics,o.extra||[]);
  const lo=[];F.filter(f=>f.st==='lech').forEach(f=>lo.push({lv:'warn',t:`${f.org}, ${low(f.item)}: lời văn của "${lab(f.d)}" ghi ${fm(f.v)} ${f.dvt}, ${f.m.lab} là ${fm(f.m.x)}; đang dùng số trong bảng`}));
  const P=topic(F,iss,docs);if(P)G.topics.push(P);
  lo.forEach(i=>{const m=i.t.match(/biểu "([^"]+)"/),q=m&&G.topics.find(z=>z.name===m[1]);(q||P||{issues:[]}).issues.push(i)});
  return {G,F,bmw:lo.filter(i=>/BM 07/.test(i.t))};
}
root.GOMLV={doc,head,run,view,remarks,spec,CL,lab,better,ALL};
})(typeof window!=='undefined'?window:globalThis);
