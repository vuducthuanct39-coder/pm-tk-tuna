/* Ô "Yêu cầu": hiểu câu tiếng Việt thường, lập đúng kết quả người dùng muốn từ các tệp đã nạp.
   Chạy trên máy, không cần mạng. Không hiểu phần nào thì báo phần đó, không đoán thay. */
(function(root){
const B=()=>root.BANG,BM=()=>root.BM07,GM=()=>root.GOM,isN=v=>typeof v==='number'&&isFinite(v),nd=s=>BM().nd(s),uniq=a=>[...new Set(a)];
const low=s=>/^[A-ZĐ]{2}/.test(s)?s:s.charAt(0).toLocaleLowerCase('vi')+s.slice(1),fm=v=>GM().fm(v),cap=s=>s.charAt(0).toLocaleUpperCase('vi')+s.slice(1);
const cut1=(s,n)=>s.length>n?s.slice(0,n).replace(/\s+\S*$/,'')+'…':s;
const MEAS=['kehoach','thuchien','tyle'];

/* ================= các nguồn số liệu, đưa về cùng một dạng ================= */
function mk(o){
  const cols=o.cols.map((c,i)=>({t:'n',avg:false,pct:false,unit:null,lead:0,...c,show:c.show||c.name,i,key:!!c.key,q:B().canon(c.name)}));
  const R=o.recs.map(r=>({sub:'',sec:'',per:null,o:{k:0},...r,v:cols.map((c,i)=>r.v[i]??(c.t==='n'?null:''))}));R.forEach(r=>{r.k=nd(r.name)});
  const P={num:true,issues:[],lead:new Set(),multi:0,score:5,pers:[],tabs:[],...o,cols,recs:R};P.all=P.tabs;
  P.cols.forEach(c=>{c.has=R.filter(r=>c.t==='n'?isN(r.v[c.i]):r.v[c.i]!=='').length;if(c.lead)P.lead.add(nd(c.show))});
  P.cols.forEach(c=>{if(c.ra!=null){c.has=R.length;R.forEach(r=>{const a=r.v[c.ra],b=r.v[c.rb];if(r.v[c.i]==null&&isN(a)&&b)r.v[c.i]=a/b*100})}});
  P.M=cols.filter(c=>c.t==='n'&&c.has);const nz=P.M.filter(c=>R.some(r=>r.v[c.i]));if(nz.length)P.M=nz;
  P.main=P.cols[o.mainI]&&P.M.includes(P.cols[o.mainI])?P.cols[o.mainI]:P.M.find(c=>!c.pct)||P.M[0]||null;
  P.orgs=uniq(R.map(r=>r.org).filter(Boolean)).sort((a,b)=>BM().unitInfo(a).i-BM().unitInfo(b).i||a.localeCompare(b,'vi',{numeric:true}));
  P.keyT=o.keyT||'item';P.views=P.keyT==='unit'?[['donvi','Theo đơn vị']]:[['donvi','Theo đơn vị'],['noidung','Cộng theo nội dung'],['ds','Danh sách đầy đủ']];if(R.some(r=>r.sec))P.views.push(['nhom','Theo nhóm']);
  if(P.pers.length>1&&P.main)P.views.unshift(['ky','So sánh giữa các kỳ']);P.best=o.best||(P.orgs.length>1||P.keyT==='unit'?'donvi':'ds');P.why='';return P;
}
const TR={k:1e6,l:'triệu đồng'};
function bmSource(units,Y,all){
  if(!units.length)return null;const L=[['Công trình, gói thầu','ten',{t:'t',key:1}],['Lĩnh vực','_s',{t:'t'}],['Chủ đầu tư','cdt',{t:'t'}],
    [`Giá trị hợp đồng`,'gt_hd',{lead:1}],[`Kế hoạch GTSX ${Y.Y1}`,'kh1_sx'],[`Thực hiện GTSX ${Y.Y1}`,'sx_nam'],[`Tỷ lệ thực hiện GTSX ${Y.Y1} (%)`,'',{pct:true,ra:5,rb:4,raw:1}],
    [`Kế hoạch doanh thu ${Y.Y1}`,'kh1_dt'],[`Thực hiện doanh thu ${Y.Y1}`,'dt_nam'],[`Tỷ lệ thực hiện doanh thu ${Y.Y1} (%)`,'',{pct:true,ra:8,rb:7,raw:1}],[`Kế hoạch GTSX ${Y.Y2}`,'kh2_sx'],[`Kế hoạch doanh thu ${Y.Y2}`,'kh2_dt'],
    ['GTSX 11 tháng','sx_11t',{lead:1}],['Doanh thu 11 tháng','dt_11t',{lead:1}],['GTSX lũy kế từ khởi công','sx_lk',{lead:1}],['Doanh thu lũy kế từ khởi công','dt_lk',{lead:1}],['Thanh toán A-B trong năm','tt_nam',{lead:1}],['Tiền chủ đầu tư trả trong năm','cdt_nam',{lead:1}],['Sản xuất dở dang','do_dang',{lead:1}]];
  const SE=Object.fromEntries(BM().SECTIONS),recs=units.flatMap(u=>all(u).map(r=>({T:{file:u.file.split('/').pop(),kind:u.kind,sheet:u.sheet},org:BM().unitInfo(u.name).name||u.name,name:r.ten||'(Không ghi tên)',sec:SE[r.sec]||'Khác',v:L.map(([n,k,x])=>k==='_s'?SE[r.sec]||'':k?(x&&x.t==='t'?r[k]||'':isN(r[k])?r[k]:null):null)})));
  const P=mk({id:'bm',name:'Danh mục công trình',alias:['bm 07','cong trinh','danh muc cong trinh','bieu mau 07','san xuat kinh doanh','sxkd'],cols:L.map(([n,k,x])=>({name:n,unit:x&&(x.t||x.pct)?null:TR,...x})),recs,mainI:5,tabs:units.map((u,i)=>({id:-100-i,file:u.file.split('/').pop(),kind:u.kind,title:'BM 07',rows:[],cols:[],map:{},D:[]})),item:'công trình'});
  P.per0=B().period('năm '+Y.Y1);P.years=[Y.Y1,Y.Y2];P.secs=Object.values(SE);return P;
}
function dtSource(D,k,Y){
  const L=D.filter(u=>u[k]);if(!L.length)return null;const kq=k==='kq',SE=Object.fromEntries(BM().SECTIONS),KL={trung:'Trúng thầu',truot:'Trượt thầu',cho:'Chờ kết quả',cdth:'Chỉ định thầu',huy:'Hủy thầu'};
  const recs=L.flatMap(u=>u[k].recs.map(r=>({T:{file:String(u[k].file).split('/').pop(),kind:'Excel'},org:BM().unitInfo(u.name).name||u.name,name:r.ten||'(Không ghi tên)',sec:SE[r.sec]||'Khác',v:kq?[r.ten,r.cdt||'',KL[r.kq]||'',1,r.gia_tri??null,r.kq==='trung'?1:null,r.kq==='trung'?r.gia_tri??null:null,r.kq==='truot'?1:null,r.kq==='cho'?1:null]:[r.ten,r.cdt||'',r.nguon_von||'',1,r.gia_tri??null]})));
  return mk({id:'dt'+k,name:kq?`Kết quả đấu thầu ${Y.Y1}`:`Kế hoạch tiếp thị đấu thầu ${Y.Y2}`,alias:kq?['bm 10','ket qua dau thau','dau thau']:['bm 11','ke hoach dau thau','tiep thi dau thau','ke hoach tiep thi'],recs,mainI:4,item:'gói thầu',cols:kq?[{name:'Gói thầu',t:'t',key:1},{name:'Chủ đầu tư',t:'t'},{name:'Kết quả',t:'t'},{name:'Số gói thầu'},{name:'Giá trị dự thầu',unit:TR},{name:'Số gói trúng thầu'},{name:'Giá trị trúng thầu',unit:TR},{name:'Số gói trượt thầu'},{name:'Số gói chờ kết quả'}]:[{name:'Gói thầu',t:'t',key:1},{name:'Chủ đầu tư',t:'t'},{name:'Nguồn vốn',t:'t'},{name:'Số gói thầu'},{name:'Giá trị dự kiến',unit:TR}],
    tabs:L.map((u,i)=>({id:-300-i,file:String(u[k].file).split('/').pop(),kind:'Excel',title:'',rows:[],cols:[],map:{},D:[]})),years:[kq?Y.Y1:Y.Y2]});
}
/* biểu mà mỗi dòng là một chỉ tiêu (GTSX, doanh thu…) và lời văn: xoay thành mỗi đơn vị một dòng, mỗi chỉ tiêu một nhóm cột */
function wide(P){
  const lv=P.lv,ALL=root.GOMLV&&root.GOMLV.ALL,R=P.recs.filter(r=>r.org&&!(lv&&ALL.test(r.org)));if(!R.length)return null;const ck=s=>root.LV?root.LV.ck(s):nd(s);
  let ms;if(lv)ms=[[3,'kh'],[4,'th'],[5,'tl']];else{const f=w=>P.M.find(c=>c.q.w.includes(w)&&!(w!=='tyle'&&c.pct)),a=f('kehoach'),b=f('thuchien'),c=f('tyle');ms=a||b?[[a&&a.i,'kh'],[b&&b.i,'th'],[c&&c.i,'tl']].filter(x=>x[0]!=null):P.main?[[P.main.i,'th']]:[]}
  if(!ms.length)return null;const dv=P.cols.find(c=>c.t==='t'&&/^(dvt|don vi tinh)/.test(nd(c.name))),it=new Map(),rows=new Map(),pers={};
  R.forEach(r=>{const u=lv?r.v[2]:dv?String(r.v[dv.i]||''):'',k=ck(r.name)+'|'+nd(u);if(!it.has(k))it.set(k,{n:r.name.replace(/\s*\(.*?đồng.*?\)/,''),u,k,has:{}});const x=it.get(k),p=lv?r.p:r.per;if(p)pers[p.k]=p;const rk=r.org+'|'+(p?p.k:'');if(!rows.has(rk))rows.set(rk,{T:r.T,org:r.org,name:r.org,per:p||null,m:{}});const o=rows.get(rk);ms.forEach(([i,m])=>{if(isN(r.v[i])){x.has[m]=1;o.m[k+m]=(o.m[k+m]||0)+r.v[i]}})});
  if(it.size>40)return null;const cols=[{name:'Đơn vị',t:'t',key:1}],at=[null];
  it.forEach(x=>{const my=B().money(x.u||''),unit=my?{k:my.k,l:my.l}:null,pc=x.u==='%',nm=x.n+(x.u&&!my&&!pc&&!/người|đồng chí/i.test(x.u)?` (${x.u})`:''),i0=cols.length,h=x.has;const ad=(m,n,o={})=>{cols.push({name:n,unit,pct:pc,...o});at.push(x.k+m)};if(h.kh)ad('kh',`Kế hoạch ${low(nm)}`);if(h.th)ad('th',h.kh||h.tl?`Thực hiện ${low(nm)}`:nm);if(h.tl||h.kh&&h.th)ad('tl',`Tỷ lệ thực hiện ${low(x.n)} (%)`,{unit:null,pct:true,...(h.kh&&h.th&&!pc?{ra:i0+1,rb:i0}:{})})});
  const first=cols.findIndex(c=>c.unit&&/^Thực hiện/.test(c.name));
  return mk({id:P.id+'w',from:P.id,name:lv?'Các chỉ tiêu nêu trong báo cáo':P.name,cols,keyT:'unit',mainI:first>0?first:1,recs:[...rows.values()].map(o=>({...o,v:at.map(k=>k?o.m[k]??null:o.org)})),tabs:P.tabs,issues:P.issues,pers:Object.values(pers).sort((a,b)=>a.o-b.o),wide:1,lvs:!!lv});
}
/* cùng loại chỉ tiêu, nơi ghi trong bảng, nơi ghi trong lời văn: gộp thành một nguồn đủ đơn vị */
function mergeWide(L){
  const W=L.filter(P=>P.wide);if(W.length<2||!W.some(P=>P.lvs))return L;W.sort((a,b)=>(a.lvs?1:0)-(b.lvs?1:0));const kc=c=>nd(c.name).replace(/^thuc hien /,'')+'|'+(c.unit?c.unit.k:''),cols=[],at=new Map();W.forEach(P=>P.cols.forEach(c=>{const k=c.key?'key':kc(c);if(at.has(k)&&/^Thực hiện/.test(c.name))cols[at.get(k)].name=c.name;if(!at.has(k)){at.set(k,cols.length);cols.push({name:c.name,t:c.t,key:c.key,unit:c.unit,pct:c.pct,avg:c.avg,k,r:c.ra!=null?[kc(P.cols[c.ra]),kc(P.cols[c.rb])]:null})}}));
  cols.forEach(c=>{if(c.r){c.ra=at.get(c.r[0]);c.rb=at.get(c.r[1])}});const rows=new Map(),pers={};W.forEach(P=>P.recs.forEach(r=>{if(r.per)pers[r.per.k]=r.per;const p=r.per||r.T&&r.T.per||null,k=r.org+'|'+(p?p.k:'');if(!rows.has(k))rows.set(k,{T:r.T,org:r.org,name:r.org,per:p,v:cols.map(c=>c.key?r.org:null)});if(p)pers[p.k]=p;const o=rows.get(k);P.cols.forEach(c=>{if(c.key)return;const i=at.get(kc(c));if(!isN(o.v[i])&&isN(r.v[c.i]))o.v[i]=r.v[c.i]})}));
  const f=cols.findIndex(c=>c.unit&&/^Thực hiện/.test(c.name)),M=mk({id:'chitieu',name:'Kết quả thực hiện các chỉ tiêu',alias:W.map(P=>nd(P.name)),cols,keyT:'unit',mainI:f>0?f:1,recs:[...rows.values()],tabs:uniq(W.flatMap(P=>P.tabs)),issues:W.flatMap(P=>P.issues),pers:Object.values(pers).sort((a,b)=>a.o-b.o),wide:1,lvs:false});M.froms=W.map(P=>P.from);return L.filter(P=>!P.wide).concat(M);
}
function sources(c){
  const L=[];const bm=bmSource(c.bm||[],c.Y,c.all);if(bm)L.push(bm);['kq','kh'].forEach(k=>{const d=dtSource(c.dt||[],k,c.Y);if(d)L.push(d)});
  c.G.topics.forEach(P=>{if(P.lv){const w=wide(P);if(w)L.push(w);return}L.push(P);if(P.keyT!=='unit'&&P.orgs.length&&P.num&&(P.noSum||P.multi>=.4)){const w=wide(P);if(w){w.alt=P;P._w=w;L.push(w)}}});return mergeWide(L);
}

/* ================= hiểu câu ================= */
const NUMW={mot:1,hai:2,ba:3,bon:4,nam:5,sau:6,bay:7,tam:8,chin:9,muoi:10};
const FILL=new Set(('lap lam tao cho anh em toi minh chi giup hay xin can muon bieu bang bao cao tong hop thong ke ket qua so lieu cac cua va theo tung moi trong tu nay do dau vao ra la thanh nhe nha voi co nhung tat ca toan bo don vi cong ty hien thi xem liet dua lay gom duoc bao nhieu nao thi de trinh bay ngan gon day du file tep tai len da nap hinh gui di a oi vao mot ban danh sach giai doan so lieu sau dang dong cot hang nguoi thoi luon ngay chung cung nhau rieng mau noi dung yeu cau dung gi the len xuong o tren duoi ve cap nhat moi nhat hien tai hien nay ky thang quy nam den het tinh hinh muc tong cong cong moi phan loai phan sap xep nhat hon kem ro rang dep gium ho dum lai ca so luong loai chi tiet nhom bang bieu do dang cu the y neu dat dang ve').split(' '));
const UNITW={'%':'%','phan tram':'%',ty:1e9,trieu:1e6,nghin:1e3,ngan:1e3,dong:1};
function pnum(s){s=s.replace(/[.,]$/,'');if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))return +s.replace(/\./g,'').replace(',','.');if(/^\d{1,3}(,\d{3})+$/.test(s))return +s.replace(/,/g,'');return +s.replace(',','.')}
const PFX='(?:(?:(?:don vi|cong ty|cong ti|cty|c\\.ty|ban|trung tam|tt|xi nghiep)\\s*)?(?:(?:co phan|cp|tu van|tv|dhda|dieu hanh du an)\\s*)*(?:thanh an\\s*|ta\\s+)?)';
function lines(txt){ // nhiều yêu cầu trong một ô: mỗi dòng (hoặc sau dấu ;) một yêu cầu
  const L=txt.normalize('NFC').split(/\n+|;/).map(s=>s.replace(/^\s*(?:[-+•*]|\d+[.)])\s*/,'').trim()).filter(Boolean);return L}
function parse(txt,ctx){
  const src=txt.normalize('NFC').replace(/\s+/g,' ');let s=root.LV.fold(src);const Q={txt:src,orgs:[],ex:[],pers:[],conds:[],warn:[],out:{},marks:[]};
  const eat=(i,j)=>{s=s.slice(0,i)+'#'.repeat(j-i)+s.slice(j)},one=(re,fn)=>{const m=re.exec(s);if(m){const r=fn?fn(m):true;if(r!==false)eat(m.index,m.index+m[0].length);return m}return null},all=(re,fn)=>{let g=0,m;while(g++<40&&(m=re.exec(s))){const r=fn(m);if(r===false)break;eat(m.index,m.index+m[0].length)}};
  // tiêu đề đặt trong ngoặc kép
  one(/(?:dat ten|tieu de|ten bieu|ten la|lay ten)(?: bieu| bao cao)?(?: la|:)? *["“”']([^"“”']+)["“”']/,m=>{const a=m.index+m[0].search(/["“”']/)+1;Q.title=src.slice(a,a+m[1].length)});
  // nguồn: loại tệp, tên tệp
  const KD={excel:['Excel'],word:['Word'],pdf:['PDF','PDF scan'],scan:['PDF scan'],anh:['Ảnh'],'hinh anh':['Ảnh'],'anh chup':['Ảnh'],'ban scan':['PDF scan','Ảnh']};
  all(/(?:chi )?\b(?:tu|lay|trong|dung|doc|dau vao(?: la)?:?)(?: chi)?(?: cac| nhung| file| tep| bang| ban| mot| nhieu)* (excel|word|pdf|ban scan|scan|hinh anh|anh chup|anh)\b(?:(?:,| va| hoac)(?: file| tep)? (excel|word|pdf|ban scan|scan|anh chup|anh)\b)?/,m=>{Q.kinds=(Q.kinds||[]).concat(KD[m[1]],m[2]?KD[m[2]]:[])});
  (ctx.files||[]).forEach(f=>{const n=root.LV.fold(f.replace(/\.\w+$/,'').normalize('NFC')).replace(/[_\s]+/g,' ').trim();if(n.length<5)return;const e=n.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');one(new RegExp(`(?:\\b(?:tu|trong|dung|lay|doc) )?(?:\\b(?:file|tep|bang) )?["“”']?\\b${e}(?:\\.\\w{3,4})?["“”']?(?![a-z0-9])`),m=>{if(!/^(?:tu|trong|dung|lay|doc|file|tep)\b|["“”']|\.\w{3,4}$/.test(m[0]))return false;Q.files=(Q.files||[]).concat(f)})});
  // xuất ra tệp gì
  all(/(?:,? *(?:roi|va|sau do))? *\b(?:xuat|tai|luu|in|gui|dau ra(?: la)?:?|thanh|ra|duoi dang|dang)(?: ra| thanh| ve| cho anh| giup anh| file| tep| ban| bao cao| mot| bang| duoi dang| dang| la)* (word|excel|docx|xlsx)\b(?:(?: va|,|\/)(?: ca| file| tep| bao cao)* (word|excel)\b)?/,m=>{[m[1],m[2]].filter(Boolean).forEach(x=>Q.out[/word|docx/.test(x)?'word':'excel']=1)});
  all(/\b(?:bao cao|ban|file|tep|va) (word|excel)\b/,m=>{Q.out[m[1]]=1});all(/\b(word|excel)\b/,m=>{Q.out[m[1]]=1});
  one(/(?:xuat|tai|luu|in)?(?: ra| thanh| file| tep)* *\bpdf\b/,()=>{Q.warn.push('Phần mềm chưa xuất thẳng PDF. Anh tải Word rồi lưu thành PDF')});
  one(/\b(?:trinh bay|kieu|theo kieu)? *don gian\b/,()=>{Q.style='s'});one(/\b(?:trinh bay|kieu)? *trang trong\b/,()=>{Q.style='f'});
  one(/\b(?:khong(?: can| ve| kem)*|bo) bieu do\b/,()=>{Q.chart=0});one(/\b(?:kem|ve|co|them)(?: theo)? bieu do\b/,()=>{Q.chart=1});
  one(/\b(?:khong(?: can| co| tinh)*|bo)(?: dong)? (?:tong cong|dong tong|dong cong|cong tong|tong)\b/,()=>{Q.noTot=1});
  one(/\b(?:don vi tinh(?: la)?|dvt|tinh bang|tinh theo|quy ra|quy ve|doi ra|theo don vi)[: ]*(ty|trieu|nghin|ngan)(?: dong)?\b/,m=>{Q.unit={ty:{k:1e9,l:'tỷ đồng'},trieu:TR,nghin:{k:1e3,l:'nghìn đồng'},ngan:{k:1e3,l:'nghìn đồng'}}[m[1]]});
  one(/\b(?:them |tinh |kem )?(?:cot )?(?:ty trong|co cau|chiem bao nhieu(?: phan tram| %)?)\b/,()=>{Q.share=1});one(/\b(?:them |tinh |kem )?(?:dong )?(?:trung binh|binh quan)(?: moi don vi| cac don vi| chung)?\b(?! dau nguoi| thang)/,m=>{if(/thu nhap $/.test(s.slice(0,m.index)))return false;Q.avg=1});
  // điều kiện
  const N='(\\d[\\d.,]*)\\s*(%|phan tram|ty|trieu|nghin|ngan|dong(?! chi))?(?: dong(?! chi))?(?: (?:nguoi|dong chi|cai|chiec|vu|lop|goi|cong trinh)\\b)?',cond=(m,op,a,u,b,ub)=>Q.conds.push({op,a:pnum(a),u:UNITW[u]||null,b:b!=null?pnum(b):null,ub:UNITW[ub]||UNITW[u]||null,at:m.index,end:m.index+m[0].length,t:src.slice(m.index,m.index+m[0].length).trim()});
  all(new RegExp(`\\b(?:dat |bang |chiem |la )?tu ${N} (?:den|toi) ${N}`),m=>{if(/(thang|quy|nam|ky) $/.test(s.slice(0,m.index+3)))return false;cond(m,'~',m[1],m[2]||m[4],m[3],m[4])});
  all(new RegExp(`\\b(?:dat |bang |chiem |la )?tu ${N} tro (len|xuong)`),m=>cond(m,m[3]==='len'?'>=':'<=',m[1],m[2]));
  all(new RegExp(`(?:\\b(?:dat |chiem |la )?(khong qua|toi da|khong duoi|toi thieu|it nhat|lon hon|cao hon|nhieu hon|nho hon|thap hon|it hon|chua dat|chua den|khong dat|duoi|tren|vuot|qua|hon|kem)|([<>]=?)) *${N}`),m=>{const w=m[1]||m[2];cond(m,/khong qua|toi da|<=/.test(w)?'<=':/khong duoi|toi thieu|it nhat|>=/.test(w)?'>=':/nho|thap|it hon|chua|khong dat|duoi|kem|</.test(w)?'<':'>',m[3],m[4])});
  one(/\b(?:chua|khong)(?: hoan thanh| dat)+(?: du)?(?: ke hoach| chi tieu| kh\b)?/,m=>{Q.conds.push({op:'<',a:100,u:'%',plan:1,at:m.index,end:m.index+m[0].length,t:src.slice(m.index,m.index+m[0].length)})});
  one(/\bvuot(?: muc)?(?: ke hoach| chi tieu| kh\b)/,m=>{Q.conds.push({op:'>',a:100,u:'%',plan:1,at:m.index,end:m.index+m[0].length,t:src.slice(m.index,m.index+m[0].length)})});
  one(/\b(?:da )?(?:hoan thanh|dat(?: du| 100%)?)(?: ke hoach| chi tieu| kh\b)/,m=>{if(/(ty le|muc|muc do|phan tram|%) $/.test(s.slice(0,m.index)))return false;Q.conds.push({op:'>=',a:100,u:'%',plan:1,at:m.index,end:m.index+m[0].length,t:src.slice(m.index,m.index+m[0].length)})});
  // so sánh các kỳ
  one(/\b(?:so sanh|doi chieu|so)(?: voi| giua)?(?: cac| hai| 2)? (?:ky|thang|quy|nam)(?: truoc| lien truoc| voi nhau| gan nhat)?\b(?! *\d| (?:i|ii|iii|iv)\b)/,()=>{Q.cmp=1});one(/\btang,?(?: va| hay|\/)? giam\b/,()=>{Q.cmp=1});
  one(/\b(?:bi |co |dang )?(giam|tang)(?: so voi (?:ky|thang|quy|nam) truoc| di| len)?\b(?! dan)/,m=>{Q.cmp=1;Q.trend=m[1]==='giam'?-1:1});
  // kỳ
  const RQ={i:1,ii:2,iii:3,iv:4},addP=(t,n,y,m)=>Q.pers.push({t,n,y:y?+y:0,l:src.slice(m.index,m.index+m[0].length).trim()}),Y='(?: *(?:nam|\\/|-|\\.)? *(20\\d\\d))?';
  all(/\b(3|6|9|11) thang(?: dau)?(?: nam)?(?: (20\d\d))?\b/,m=>addP('L',+m[1],m[2],m));
  all(new RegExp(`(?:\\btu )?\\bthang (\\d{1,2})${Y} den(?: het)?(?: thang)? (\\d{1,2})${Y}\\b`),m=>{for(let i=+m[1];i<=+m[3]&&i<=12;i++)Q.pers.push({t:'M',n:i,y:+(m[4]||m[2]||0),l:`Tháng ${i}`,range:1})});
  all(new RegExp(`\\b(?:thang |t)(\\d{1,2})(?!\\d)${Y}\\b`),m=>{if(+m[1]>12)return false;addP('M',+m[1],m[2],m)});
  if(Q.pers.some(p=>p.t==='M'))all(/(#(?:,| va|, va| voi| so voi) *)(\d{1,2})(?!\d)(?!\s*(?:nguoi|don vi|cong ty|trieu|ty|%))/,m=>{if(+m[2]>12)return false;Q.pers.push({t:'M',n:+m[2],y:0,l:'Tháng '+m[2]})});
  all(new RegExp(`\\bquy (iv|i{1,3}|[1-4])(?![a-z0-9])${Y}`),m=>addP('Q',RQ[m[1]]||+m[1],m[2],m));
  if(Q.pers.some(p=>p.t==='Q'))all(/(#(?:,| va|, va| voi) *)(iv|i{1,3})(?![a-z0-9])/,m=>{Q.pers.push({t:'Q',n:RQ[m[2]],y:0,l:'Quý '+m[2].toUpperCase()})});
  all(new RegExp(`\\btuan (\\d{1,2})${Y}\\b`),m=>addP('W',+m[1],m[2],m));
  all(/\b(?:nam )?(20[1-4]\d)\b/,m=>addP('Y',0,m[1],m));
  if(!Q.pers.length)one(/\b(?:ky|thang|quy|nam|so lieu)? *(?:moi nhat|gan nhat|hien tai|hien nay|nay)\b/,()=>{Q.last=1});
  if(Q.pers.length>1&&/\b(so sanh|doi chieu|so voi)\b/.test(s))Q.cmp=1;s=s.replace(/\b(so sanh|doi chieu|so voi)\b/g,x=>'#'.repeat(x.length));
  // lấy bao nhiêu đơn vị đứng đầu
  const NW='(\\d{1,3}|mot|hai|ba|bon|nam|sau|bay|tam|chin|muoi)',EN='(don vi|cong ty|(?<!(?:hop|lao|trieu|ty|hoat) )dong|cong trinh|goi thau|noi dung|hang muc|chi tieu|khoan|nguoi)',HI='(cao|lon|nhieu|thap|it|nho|kem|dung dau)',ent=e=>/don vi|cong ty/.test(e)?'donvi':/dong|cong trinh|goi/.test(e)?'ds':'noidung';
  const top=(n,h,m,e)=>{Q.top=Math.max(1,NUMW[n]||+n);Q.sort={dir:/thap|it|nho|kem/.test(h)?1:-1,at:m.index,end:m.index+m[0].length};if(e)Q.ent=ent(e)};
  one(new RegExp(`\\b${NW} ${EN}([^,.;]{0,45}?) ${HI}(?: nhat)?\\b`),m=>{if(!/nhat|dung dau/.test(m[0]))return false;top(m[1],m[4],m,m[2]);const a=m.index+m[0].indexOf(m[2],m[1].length)+m[2].length;Q.keep=[a,a+m[3].length]; // giữ phần tên chỉ tiêu ở giữa để hiểu tiếp
    const t0=s;s=t0.slice(0,m.index)+'#'.repeat(a-m.index)+t0.slice(a,a+m[3].length)+'#'.repeat(m.index+m[0].length-a-m[3].length)+t0.slice(m.index+m[0].length);return false});
  if(!Q.top)one(new RegExp(`\\btop ${NW}(?: ${EN})?(?: (?:cao|lon|nhieu) nhat)?`),m=>top(m[1],'cao',m,m[2]));if(!Q.top)one(new RegExp(`\\b${NW} ${EN} (?:dau|dau tien|dung dau)\\b`),m=>top(m[1],'cao',m,m[2]));
  if(!Q.top&&!Q.trend)one(new RegExp(`\\b${EN}(?: nao)?([^,.;]{0,45}?) ${HI} nhat\\b`),m=>{top('1',m[3],m,m[1]);const a=m.index+m[1].length,b=a+m[0].slice(m[1].length).lastIndexOf(m[2])+m[2].length,t0=s;s=t0.slice(0,m.index)+'#'.repeat(a-m.index)+t0.slice(a,b)+'#'.repeat(m.index+m[0].length-b)+t0.slice(m.index+m[0].length);return false});
  if(!Q.top&&!Q.trend)one(new RegExp(`\\b(?:muc )?${HI} nhat\\b`),m=>{if(/\bnao\b/.test(s))top('1',m[1],m);else Q.sort={dir:/thap|it|nho|kem/.test(m[1])?1:-1,at:m.index,end:m.index+m[0].length}});
  // cách xếp
  const X='(?:(?:sap )?xep|thu tu|sap)?(?: hang| thu tu| lai)*',srt=(d,m)=>{const j=s.slice(0,m.index).search(/\b(?:sap xep|xep|sap)\b(?!.*\b(?:sap xep|xep)\b)/);Q.sort={dir:d,at:j>=0&&m.index-j<60?j:m.index,end:m.index+m[0].length}};
  one(new RegExp(`\\b(?:theo )?${X} *(?:tu |theo )?(?:cao|lon|nhieu)(?: nhat)? (?:xuong|den|toi|ve|->|–|-) ?(?:thap|nho|it|be)(?: nhat)?\\b`),m=>srt(-1,m))||one(new RegExp(`\\b(?:theo )?${X} *(?:tu |theo )?(?:thap|nho|it|be)(?: nhat)? (?:len|den|toi|->|–|-) ?(?:cao|lon|nhieu)(?: nhat)?\\b`),m=>srt(1,m))||one(/(?:theo )?(?:thu tu )?\bgiam dan\b/,m=>srt(-1,m))||one(/(?:theo )?(?:thu tu )?\btang dan\b/,m=>srt(1,m));
  one(/\b(?:sap )?xep theo (?:thu tu|ten|danh sach)(?: cac)? don vi\b/,()=>{Q.sort=null});
  // xếp cột, dòng thế nào
  one(/\b(?:moi|tung) don vi (?:mot |1 )?cot\b|\bdon vi (?:nam |xep )?(?:theo |o )?cot\b/,()=>{Q.group='matran'})||one(/\b(?:theo|tung|moi|cua tung|cua cac)(?: tung| cac)? (?:don vi|cong ty|co quan|phong ban)(?: mot dong)?\b(?! *\d)/,()=>{Q.group='donvi'})||one(/\b(?:theo|tung|moi)(?: tung| cac)? (?:noi dung|chi tieu|hang muc|khoan muc|khoan)\b/,()=>{Q.group='noidung'})||one(/\b(?:theo|tung|moi)(?: tung| cac)? (?:nhom|linh vuc|khoi)\b/,()=>{Q.group='nhom'})||one(/\b(?:theo|tung|qua|qua cac|giua cac)(?: tung| cac)? (?:thang|quy|ky|nam)\b/,()=>{Q.cmp=1})||one(/\b(?:liet ke|danh sach|chi tiet|day du)(?: day du| chi tiet| cac| tung| tat ca)*(?: dong| cong trinh| goi thau| hang muc)?\b/,m=>{Q.group='ds';if(/cong trinh|goi thau/.test(m[0]))Q.ent='ds'});
  one(/\b(?:tach rieng|rieng tung bieu|moi (?:noi dung|loai) mot bieu|khong gop)\b/,()=>{Q.split=1});one(/\b(?:gop (?:chung|lai|thanh mot|vao mot)|chung mot bieu|cung mot bieu|mot bieu chung)\b/,()=>{Q.join=1});
  // đơn vị
  one(/\bkhoi (?:cong ty )?(?:me|co phan)\b|\bcong ty me\b/,m=>{Q.block=/me/.test(m[0])?0:1});
  const U=BM().UNITS.map(u=>({name:u[1],code:(nd(u[1]).match(/(?:^| )(r?\d+[a-z]?)$/)||[])[1]||null,alt:/truc thuoc/.test(nd(u[1]))?'cong truong truc thuoc':/nghề/.test(u[1])?'(?:tt |trung tam )?(?:gdnn|giao duc nghe(?: nghiep)?|day nghe)':/lao động/.test(u[1])?'(?:tt |trung tam )?(?:xkld|xuat khau lao dong)':nd(u[1])}));
  const have=new Set(ctx.orgs||[]);(ctx.orgs||[]).forEach(o=>{if(!U.some(u=>u.name===o)){const n=root.LV.fold(o.normalize('NFC')).replace(/[.*+?^${}()|[\]\\]/g,'\\$&');U.push({name:o,alt:n.replace(/^(cong ty|cong truong|doi|phong|ban|trung tam|xi nghiep|chi nhanh) (?=.{4})/,'(?:$1 )?')})}});
  const hit=[];U.sort((a,b)=>(b.code||b.alt).length-(a.code||a.alt).length).forEach(u=>{const c=u.code?u.code.replace(/^(r?\d+)([a-z])$/,'$1 ?$2'):u.alt,re=new RegExp(`(?<![a-z0-9.,/])${u.code?PFX:''}${c}(?![a-z0-9]|[.,]\\d|\\s*(?:%|nguoi|trieu|ty\\b|dong|don vi|cong ty|cong trinh|goi))`);all(re,m=>{const bare=u.code&&m[0]===m[0].match(new RegExp(c+'$'))[0];
      if(bare&&/^\d{1,2}$/.test(u.code)&&!/(?:[#,]|\bva) *$/.test(s.slice(0,m.index)))return false;if(bare&&u.code&&!have.has(u.name)&&!hit.length&&!/[a-z]/.test(u.code)&&!/(?:cong ty|don vi|cty|[#,]|\bva) *$/.test(s.slice(0,m.index)))return false;hit.push({u:u.name,at:m.index,end:m.index+m[0].length})})});
  hit.sort((a,b)=>a.at-b.at).forEach(h=>{const b=s.slice(0,h.at).replace(/(?:[#,\s]|\bva\b|\bhoac\b)+$/,''),ex=/\b(?:tru|ngoai tru|tru ra|khong tinh|khong gom|khong ke|khong lay|khong bao gom|loai|loai tru|loai bo|bo)(?: ra)?(?: cac)?(?: don vi| cong ty)?$/.exec(b);if(ex){eat(ex.index,b.length);Q.ex.push(h.u)}else Q.orgs.push(h.u)});Q.orgs=uniq(Q.orgs);Q.ex=uniq(Q.ex);
  Q.s=s;Q.src=src;Q.eat=(i,j)=>{eat(i,j);Q.s=s};return Q;
}

/* ================= tìm nội dung, chỉ tiêu trong các nguồn ================= */
const GEN=new Set('bieu bang bao cao so lieu tong hop thong ke ket qua cac tong ten donvi'.split(' '));
/* các cụm chữ còn lại chưa hiểu */
function toks(s){const L=[];let m;const re=/[a-z0-9%]+/g;while((m=re.exec(s)))L.push({w:m[0],i:m.index,j:m.index+m[0].length});return L}
function grams(s){const T=toks(s),L=[];for(let a=0;a<T.length;a++)for(let b=a;b<Math.min(T.length,a+8);b++){const t=s.slice(T[a].i,T[b].j);if(/[#,;:.()]|\bva\b|\bvoi\b/.test(t))break;L.push({i:T[a].i,j:T[b].j,n:b-a+1,t})}return L.sort((x,y)=>y.n-x.n||x.i-y.i)}
const canon=t=>B().canon(t.replace(/\b(?:gia tri )?san luong\b|\bgtsl\b/i,'gia tri san xuat')).w.filter(w=>!/^(la|dat|theo|cot|muc|bieu|bang|bao|cao|lieu|lap|xep|sap|tinh|hinh|cong(?=$)|ty|nay|lay|giup|anh|em|hay|cac)$/.test(w));
function vocab(P){if(P._v)return P._v;const nm=canon(P.name),al=(P.alias||[]).map(canon),M=P.M.map(c=>({c,w:c.q.w.filter(w=>!/^20/.test(w)&&!['11'].includes(w)),per:c.q.per})),tx=P.cols.filter(c=>c.t==='t'&&!c.key&&c.has),rows=P.wide||P.keyT==='unit'?[]:uniq(P.recs.map(r=>r.k)).slice(0,3000).map(k=>({k,w:canon(k),l:P.recs.find(r=>r.k===k).name}));
  return P._v={nm,al,M,tx,rows,secs:uniq(P.recs.map(r=>r.sec).filter(Boolean)).map(x=>({x,w:canon(x)}))}}
const sub=(a,b)=>a.length&&a.every(x=>b.includes(x));
const longP=P=>P._lg??(P._lg=/^(bm|dt)/.test(String(P.id))||avgLen(P)>7),avgLen=P=>{const r=vocab(P).rows;return r.length?r.reduce((a,x)=>a+x.w.length,0)/r.length:0};
/* tên công trình dài chứa đủ thứ chữ: chỉ nhận khi có chữ riêng, không phải chữ chung hay tên nội dung khác */
const OWNW=/^(thi|xay|dung|goi|thau|du|an|cac|hang|muc|cong|trinh|phan|so|dau|tu|ha|tang|khu|dat|viec|chi|phi|giai|doan|van|chuyen|vat|lieu|huyen|tinh|xa|phuong|quan|don|vi|donvi|doanh|thu|san|luong|nguoi|may|thiet|bi|tai|chinh|kinh|nam|quy|thang|ky|do|bom|min|ke|hoach|kehoach|thuc|hien|thuchien|nha|duong|co|quan|toan|lao|dong|tien|an)$/;
function match(P,Q){ // các cụm chữ khớp với nguồn P: tên biểu, cột, dòng
  const v=vocab(P),R=[],used=[];const free=g=>!used.some(u=>g.i<u.j&&g.j>u.i);
  for(const g of grams(Q.s)){if(!free(g))continue;const W=canon(g.t);if(!W.length||W.every(w=>GEN.has(w)))continue;const WJ=W.join(),fx=g.t.replace(/\s+/g,' ');if(g.n>1&&!P.cols.some(c=>(' '+nd(c.show)+' ').includes(' '+fx+' '))&&!(' '+nd(P.name)+' ').includes(' '+fx+' ')&&(canon(g.t.replace(/^\S+\s+/,'')).join()===WJ||canon(g.t.replace(/\s+\S+$/,'')).join()===WJ))continue;let r=null;const full=g.t.replace(/\s+/g,' ');
    const al=(P.alias||[]).includes(full)||nd(P.name)===full;
    if(al||(sub(W,v.nm)&&W.some(w=>!GEN.has(w)&&!MEAS.includes(w)))||v.al.some(a=>sub(W,a)&&W.length===a.length))r={ty:'nm',q:al?2.2:W.length/Math.max(1,v.nm.length)*.6+.7};
    const tq=v.tx.find(c=>nd(c.show)===full);if(tq)r={ty:'txt',c:tq,q:.9};
    const C=tq?[]:v.M.map(m=>{const all=m.w.concat(v.nm);if(!sub(W,all))return null;const own=W.filter(w=>m.w.includes(w));if(!own.length||own.every(w=>GEN.has(w)&&!(w==='tong'&&m.w.includes('tong'))))return null;return {c:m.c,q:own.length/m.w.length,own:own.length}}).filter(Boolean);
    if(C.length){const mx=Math.max(...C.map(x=>x.own)),L=C.filter(x=>x.own===mx),ex=L.filter(x=>x.q===1),exact=ex.length&&(r?r.q<2.2:true);
      if(!r||exact&&(W.includes('tong')||!sub(W,v.nm)))r={ty:'col',cs:(exact&&!L.some(x=>x.q<1&&MEAS.some(k=>x.c.q.w.includes(k)))?ex:L).map(x=>x.c),q:1+Math.min(1,Math.max(...L.map(x=>x.q)))*.5+(W.length-1)*.15}}
    if(!r){const S=v.secs.filter(x=>sub(W,x.w));if(S.length&&S.length<=2&&P.keyT!=='unit')r={ty:'sec',ks:S.map(x=>x.x),l:S.map(x=>x.x),q:.9}}
    if(!r&&g.n>=1){const lg=longP(P);let L=lg&&!(g.n>1&&W.some(w=>!OWNW.test(w)&&!(Q.known&&Q.known.has(w)))||g.n>=4||/\d/.test(full)&&/[a-z]/.test(full)&&full.length>3||g.n===1&&full.length>2&&W.every(w=>!OWNW.test(w)&&!FILL.has(w)&&!(Q.known&&Q.known.has(w))))?[]:v.rows.filter(x=>sub(W,x.w));const e=L.filter(x=>x.k===full||x.w.length===W.length);if(e.length)L=e;if(L.length&&L.length<=Math.max(6,v.rows.length*.4)&&(g.n>1||full.length>2))r={ty:'row',ks:L.map(x=>x.k),l:L.map(x=>x.l),q:(P._w?.6:.8)+W.length*.12}}
    if(!r){const c=v.tx.find(c=>nd(c.show)===full||sub(W,c.q.w)&&W.length===c.q.w.length);if(c)r={ty:'txt',c,q:.6}}
    if(r){used.push(g);R.push({...r,i:g.i,j:g.j,t:g.t,W})}}
  // khớp nửa vời một chữ mà chữ liền kề không hiểu ("thu nhập" với "thu hồi vốn") thì coi như chưa hiểu
  const T=toks(Q.s),un=t=>t&&!FILL.has(t.w)&&!used.some(u=>t.i<u.j&&t.j>u.i);
  return R.filter(r=>{if(/ /.test(r.t)||r.ty==='nm'&&r.q>1.2||r.ty==='col'&&r.q>=1.5)return true;const k=T.findIndex(t=>t.i===r.i),a=T[k-1],b=T[k+1];return !(un(a)&&r.i-a.j<=1||un(b)&&b.i-r.j<=1)});
}
const score=R=>R.reduce((a,r)=>a+r.q*(r.j-r.i)/6+r.q,0);

/* ================= làm theo yêu cầu ================= */
const inPer=(q,p)=>{if(!p)return false;const m=/^(\d+)-([A-Z])(\d+)/.exec(p.k)||[];if(q.t==='Y')return p.y===q.y;return m[2]===q.t&&+m[3]===q.n&&(!q.y||!p.y||p.y===q.y)};
function clone(P,o={}){return {...P,...o}}
function plan(P,cs){ // cặp kế hoạch, thực hiện và cột tỷ lệ tương ứng
  const L=cs&&cs.length?cs:P.M,rt=P.M.filter(c=>c.pct&&(c.ra!=null||c.q.w.includes('tyle')&&!/cung ky/.test(nd(c.name)))),core=c=>c.q.w.filter(w=>!MEAS.includes(w)&&w!=='so'&&w!=='sanh'&&w!=='%');
  const near=rt.map(r=>({r,s:Math.max(...L.map(c=>{const a=core(c),b=core(r);return c===r?3:!b.length?.5:a.filter(x=>b.includes(x)).length/Math.max(1,a.length,b.length)}))})).sort((a,b)=>b.s-a.s)[0];if(near)return {pct:near.r};
  const kh=P.M.filter(c=>!c.pct&&c.q.w.includes('kehoach')),th=P.M.filter(c=>!c.pct&&c.q.w.includes('thuchien'));for(const a of kh)for(const b of th)if(core(a).join()===core(b).join()||kh.length===1&&th.length===1)return {a,b};return null;
}
function addCol(P,c,fn){const i=P.cols.length,col={t:'n',avg:false,pct:false,unit:null,key:false,...c,show:c.show||c.name,i,q:B().canon(c.name),has:P.recs.length};const recs=P.recs.map(r=>({...r,v:[...r.v,fn(r)]}));return {P:clone(P,{cols:[...P.cols,col],M:[...P.M,col],recs,_v:null}),col}}

function build(P,Q,R,U){ // P: nguồn đã chọn, R: các cụm khớp
  const say=(l,t)=>U.push({l,t}),bad=t=>({fail:t});let W=clone(P,{issues:P.issues.slice()});
  // lọc đơn vị
  let recs=P.recs;const O=Q.orgs.filter(o=>P.orgs.includes(o)),no=Q.orgs.filter(o=>!P.orgs.includes(o));
  if(no.length){if(!O.length)return bad(`${no.join(', ')} chưa có số liệu ở biểu "${P.name}". Đang có: ${P.orgs.join(', ')||'không ghi đơn vị'}.`);Q.warn.push(`${no.join(', ')}: chưa có số liệu ở biểu "${P.name}"`)}
  if(O.length)recs=recs.filter(r=>O.includes(r.org));if(Q.ex.length)recs=recs.filter(r=>!Q.ex.includes(r.org));if(Q.block!=null)recs=recs.filter(r=>BM().unitInfo(r.org).block===Q.block&&BM().unitInfo(r.org).name);
  const og=P.orgs.filter(o=>recs.some(r=>r.org===o));if(!recs.length)return bad('Không có đơn vị nào khớp yêu cầu.');
  if(P.orgs.length)say('Đơn vị',O.length||Q.ex.length||Q.block!=null?og.join(', ')+(Q.ex.length?` (không tính ${Q.ex.join(', ')})`:''):og.length>1?`Tất cả ${og.length} đơn vị có số liệu`:og[0]||'Không ghi');
  // lọc kỳ
  const PQ=Q.pers.filter(q=>!(q.t==='Y'&&(P.years||[]).includes(q.y))),pr=P.pers.length?P.pers:uniq(recs.map(r=>r.T&&r.T.per).filter(Boolean).map(p=>p.k)).map(k=>recs.find(r=>r.T.per&&r.T.per.k===k).T.per).sort((a,b)=>a.o-b.o);let pers=P.pers,plab='';
  const colYear=Q.pers.filter(q=>q.t==='Y'&&(P.years||[]).includes(q.y)).map(q=>q.y),name=p=>p.l.charAt(0).toLocaleLowerCase('vi')+p.l.slice(1);
  if(P.years){if(PQ.length)return bad(`Biểu "${P.name}" là số liệu năm ${P.years.join(', ')}, không tách được theo ${PQ.map(q=>q.l.toLocaleLowerCase('vi')).join(', ')}.`)}
  else if(PQ.length){const got=pr.filter(p=>PQ.some(q=>inPer(q,p))),mi=PQ.filter(q=>!q.range&&!pr.some(p=>inPer(q,p)));
    if(!pr.length){if(ctx_.per&&PQ.every(q=>inPer(q,ctx_.per)))plab=ctx_.per.l;else{Q.warn.push(`Các tệp của biểu này không ghi kỳ báo cáo, chưa lọc được theo ${PQ.map(q=>q.l.toLocaleLowerCase('vi')).join(', ')}`)}}
    else if(mi.length||!got.length){const o=(ctx_.kys||[]).filter(k=>k.per&&PQ.some(q=>inPer(q,k.per)));if(!got.length||Q.cmp)return bad(`Biểu "${P.name}" không có số liệu ${(mi.length?mi:PQ).map(q=>q.l.toLocaleLowerCase('vi')).join(', ')}. Đang có: ${pr.map(name).join(', ')}.${o.length?` Số liệu này nằm ở kỳ đã lưu "${o[0].name}", Anh chọn ở ô "Kỳ đang mở".`:''}`);Q.warn.push(`Không có số liệu ${mi.map(q=>q.l.toLocaleLowerCase('vi')).join(', ')}`)}
    if(got.length){pers=got;const of=r=>r.per||r.T&&r.T.per;recs=recs.filter(r=>!of(r)||got.some(p=>p.k===of(r).k))}
  }
  if(Q.cmp){if(pers.length<2){if(P.pers.length<2&&P.lvs==null&&!P.years)return bad(`Chưa so sánh được: biểu "${P.name}" mới có số liệu ${P.pers.length?name(P.pers[0]):pr.length===1?name(pr[0]):'một kỳ'}.`);if(P.years)Q.cmp=0;else pers=P.pers}if(Q.cmp&&PQ.length<2&&pers.length>2)pers=pers.slice(-2)}
  else if(pers.length>1&&PQ.length>1&&PQ.length>=pers.length)Q.cmp=1;else if(pers.length>1&&!(PQ.length&&pers.length>1&&PQ[0].t==='Y')){ // kỳ mới nhất mà phần lớn đơn vị đã có số thực hiện
    const n=pers.map(p=>uniq(recs.filter(r=>r.per&&r.per.k===p.k&&P.M.some(c=>!c.q.w.includes('kehoach')&&!c.pct&&isN(r.v[c.i]))).map(r=>r.org)).length),mx=Math.max(...n);let i=pers.length-1;if(!PQ.length)while(i>0&&n[i]<mx/2)i--;pers=[pers[i]]}
  if(P.pers.length&&!Q.cmp){const k=pers[pers.length-1].k;recs=recs.filter(r=>!r.per||r.per.k===k);pers=pers.slice(-1)}
  if(Q.cmp&&pers.length>1)say('Kỳ','So sánh '+pers.map(name).join(' với '));else if(pers.length)say('Kỳ',pers[0].l+(PQ.length||P.pers.length<2?'':(pers[0].k===P.pers[P.pers.length-1].k?' (kỳ mới nhất đang có)':' (kỳ gần nhất có đủ số liệu)')));else if(plab)say('Kỳ',plab);else if(P.years)say('Kỳ',(colYear.length?colYear:P.years).map(y=>'Năm '+y).join(', '));
  W.recs=recs;W.pers=pers;
  // lọc dòng, nhóm
  const rows=R.filter(r=>r.ty==='row'),secs=R.filter(r=>r.ty==='sec');if(rows.length){const k=new Set(rows.flatMap(r=>r.ks));W.recs=W.recs.filter(r=>k.has(r.k));if(!W.recs.length)return bad(`${og.length===1?og[0]:'Các đơn vị, kỳ đã chọn'} không có dòng nào khớp "${rows.map(r=>Q.src.slice(r.i,r.j)).join(', ')}".`);(l=>say('Dòng',l.slice(0,5).map(x=>cut1(x,70)).join('; ')+(l.length>5?`; và ${l.length-5} dòng khác`:'')))(uniq(rows.flatMap(r=>r.l)))}
  if(secs.length){const k=new Set(secs.flatMap(r=>r.ks));W.recs=W.recs.filter(r=>k.has(r.sec));if(!W.recs.length)return bad('Không có dòng nào thuộc nhóm đã chọn.');say('Nhóm',[...k].join('; '))}
  // cột
  const near=(x,r)=>r.j<=x.end&&r.i>=x.at-1||r.j<=x.at&&x.at-r.j<=14&&/^[\s#]*(?:dat|la|co|tu|o muc)?[\s#]*$/.test(Q.src0.slice(r.j,x.at));
  const cr=R.filter(r=>r.ty==='col'),neg=r=>/\b(?:bo|khong(?: can| lay| co| gom| hien)*|tru|an)(?: cac)?(?: cot| so lieu)? *$/.exec(Q.s0.slice(0,r.i));
  const fy=cs=>{if(!colYear.length)return cs;const y=cs.filter(c=>c.q.per.some(p=>colYear.some(z=>p==='nam'+z)));return y.length?y:cs};
  const hidden=[],wants=[],core0=c=>c.q.w.filter(w=>!MEAS.includes(w)&&!/^20/.test(w)).join(),mo=r=>r.W.every(w=>MEAS.includes(w)||/^20/.test(w)),cores=new Set(cr.filter(r=>!mo(r)).flatMap(r=>r.cs.map(core0)));yb=colYear.length===1&&cr.find((r,i)=>mo(r)&&/^ (?:nam )?20\d\d/.test(Q.src0.slice(r.j))&&cr.some(z=>z!==r&&!mo(z)&&z.j<=r.i&&/^[^a-z]*(?:,|va\b)/.test(Q.src0.slice(z.j,r.i))));let sortC=null;cr.forEach(r=>{let cs=yb&&r!==yb&&r.j<=yb.i?(l=>l.length?l:r.cs)(r.cs.filter(c=>c.show.includes(String(P.years[0])))):fy(r.cs);if(mo(r)&&cores.size){const l=cs.filter(c=>cores.has(core0(c)));if(l.length)cs=l}const n=neg(r);if(n){hidden.push(...cs);Q.eaten.push([n.index,r.i]);return}
    if(cs.length>1){const v=cs.filter(c=>!P.lead.has(nd(c.show)));if(v.length)cs=v}if(cs.length>9)cs=cs.slice(0,9);
    const base=cs.find(c=>c.q.w.includes('thuchien')&&!c.pct)||cs.find(c=>!c.pct)||cs[0];r.base=base;
    Q.conds.forEach(x=>{if(!x.c&&!x.plan&&near(x,r))x.c=x.u==='%'&&!base.pct?null:base,x.near=base});const so=Q.sort&&r.i>=Q.sort.at&&r.j<=Q.sort.end;if(so)sortC=base;if(!so||!cr.some(z=>z!==r&&!(z.i>=Q.sort.at&&z.j<=Q.sort.end)))wants.push(...cs);else if(so&&!wants.includes(base))wants.push(base)});
  if(!sortC&&Q.sort&&Q.top){const r=cr.filter(r=>Q.keep&&r.i>=Q.keep[0]-1&&r.j<=Q.keep[1]+1)[0];if(r)sortC=r.base}
  let cs=uniq(wants),lead=null;if(!cs.length){if(colYear.length&&P.years&&P.years.length>1)cs=fy(P.M.filter(c=>!P.lead.has(nd(c.show))));else lead=P.lead}
  // tỷ lệ hoàn thành khi câu hỏi nhắc tới kế hoạch hoặc phần trăm
  if(cs.length&&!W.recs.some(r=>cs.some(c=>isN(r.v[c.i])))){const h=P.orgs.filter(o=>P.recs.some(r=>r.org===o&&cs.some(c=>isN(r.v[c.i]))));return bad(`${og.length===1?og[0]:'Các đơn vị đã chọn'} chưa có số liệu ${low(cs[0].show.replace(/^(Kế hoạch|Thực hiện) /,''))}${pers.length===1?' '+name(pers[0]):''}.${h.length?` Đang có ở: ${h.join(', ')}.`:''}`)}
  const needP=Q.conds.filter(x=>x.plan||x.u==='%'&&!(x.c&&x.c.pct));if(needP.length||Q.rate){const pl=plan(W,cs.length?cs:needP.map(x=>x.near).filter(Boolean));if(!pl)return bad(`Biểu "${P.name}" không có đủ kế hoạch và thực hiện để tính tỷ lệ hoàn thành.`);let c=pl.pct;if(!c){const z=addCol(W,{name:'Tỷ lệ thực hiện so kế hoạch (%)',pct:true,ra:pl.b.i,rb:pl.a.i},r=>isN(r.v[pl.b.i])&&r.v[pl.a.i]?r.v[pl.b.i]/r.v[pl.a.i]*100:null);W=z.P;c=z.col}
    needP.forEach(x=>x.c=c);{const y=/20\d\d/.exec(c.show);if(y&&!colYear.length)cs=cs.filter(x=>!/20\d\d/.test(x.show)||x.show.includes(y[0]))}const src=[c.rb,c.ra].filter(i=>i!=null).map(i=>W.cols[i]);if(cs.length||needP.length)cs=uniq([...(cs.length?cs:src),...(cs.length&&(needP.length||!cs.some(x=>src.includes(x)))?src:[]),c]);if(Q.rate&&!sortC)sortC=c}
  cs=cs.filter(c=>!hidden.includes(c));const vis=c=>cs.length?cs.includes(c):!(lead&&lead.has(nd(c.show)))&&!hidden.includes(c);
  let M=W.M.filter(vis);if(!M.length&&!cs.length){if(Q.conds.length||Q.sort)Q.warn.push('Biểu này toàn chữ, chưa lọc, xếp theo số được');W.M=[];W.main=null;W.best='ds';W.orgs=og;say('Số liệu','Danh sách, không có cột số');W.pre=[];return {P:W,V:GM().view(W,'ds',{}),chart:0}}if(!M.length)return bad('Không còn cột số liệu nào để hiện.');
  const num=M.filter(c=>!c.pct),pick=cs.length?sortC||num.find(c=>c.q.w.includes('thuchien'))||num[0]||M[0]:M.includes(W.main)?W.main:num[0]||M[0];
  Q.conds.forEach(x=>{if(!x.c){x.c=pick}if(!M.includes(x.c))M.push(x.c)});
  // quy đổi đơn vị tính tiền
  if(Q.unit){const ch=W.cols.filter(c=>c.t==='n'&&c.unit);if(ch.length){const fk=Object.fromEntries(ch.map(c=>[c.i,c.unit.k/Q.unit.k]));W.recs=W.recs.map(r=>({...r,v:r.v.map((v,i)=>fk[i]&&isN(v)?v*fk[i]:v)}));const mp=new Map(ch.map(c=>[c,{...c,unit:Q.unit}]));W.cols=W.cols.map(c=>mp.get(c)||c);const g=c=>mp.get(c)||c;W.M=W.M.map(g);M=M.map(g);W.main=g(W.main);Q.conds.forEach(x=>x.c=g(x.c));sortC=sortC&&g(sortC);cs=cs.map(g);say('Đơn vị tính',Q.unit.l)}else Q.warn.push('Biểu này không có số tiền để đổi đơn vị tính')}
  const mainC=Q.unit?M.find(c=>c.i===pick.i)||pick:pick;W.main=mainC;W.M=W.cols.filter(c=>M.some(m=>m.i===c.i));W.lead=new Set();W.orgs=W.orgs.filter(o=>W.recs.some(r=>r.org===o));W.noSum=W.noSum&&uniq(W.recs.map(r=>r.k)).length>1;W.issues=W.issues.filter(i=>{const o=P.orgs.filter(o=>i.t.includes(o));return !o.length||o.some(x=>W.orgs.includes(x))});
  // cách trình bày
  const flat=Q.top||Q.sort||Q.conds.length,uni=W.keyT==='unit',nk=uniq(W.recs.map(r=>r.k)).length;
  let kind=Q.cmp?'ky':Q.group||(Q.ent&&!uni?Q.ent:null);const tx=R.find(r=>r.ty==='txt'&&(/\b(?:theo|tung|moi)(?: tung| cac)? *$/.test(Q.s0.slice(0,r.i))||/^ *nao\b/.test(Q.s0.slice(r.j))));if(!kind&&tx)kind='c'+tx.c.i;
  if(uni&&(!kind||kind==='noidung'||kind==='nhom'||kind==='matran'||kind==='ds'&&!W.recs.some(r=>r.sub)))kind='donvi';
  if(!kind&&rows.length&&longP(P))kind='ds';
  if(!kind)kind=W.orgs.length>1&&!W.noSum&&(O.length||flat||cs.length||W.keyT==='unit')?'donvi':P.best==='ky'?(W.orgs.length>1?'donvi':'ds'):P.best;
  if(kind==='matran'&&Q.group!=='matran'&&W.orgs.length<2)kind='ds';if(kind==='nhom'&&!W.recs.some(r=>r.sec))return bad(`Biểu "${P.name}" không chia nhóm.`);if(kind==='donvi'&&W.orgs.length<1)kind='ds';if(kind==='donvi'&&W.orgs.length===1&&!uni&&!Q.group&&W.recs.length>1)kind='ds';
  if(kind==='donvi'&&W.noSum){Q.warn.push('Biểu này gồm các chỉ tiêu khác loại, không cộng được theo đơn vị, nên giữ danh sách');kind='ds'}
  W.views=uniq([kind].concat(P.views.map(v=>v[0]))).map(k=>[k,k]);W.best=kind;
  const show=(kind==='ky'||kind==='matran'?[W.main]:W.M).map(c=>c.show);say('Số liệu',show.slice(0,10).join('; ')+(show.length>10?`; và ${show.length-10} cột khác`:''));
  W.noItem=kind==='donvi';let V=kind==='ds'&&(flat||rows.length&&longP(P))?flatView(W):GM().view(W,kind,{});
  // lọc, xếp, lấy phần đầu
  const xi=c=>{if(kind==='ky')return V.cols.reduce((a,x,j)=>x.perk?j:a,-1);if(kind==='matran')return V.cols.findIndex(x=>x.sumRow);return V.cols.findIndex(x=>x.src===c.i&&!x.perk)},di=V.cols.findIndex(c=>c.delta);
  let D=V.rows.filter(r=>r.ty==='d'),n0=D.length,cut=false;
  for(const x of Q.conds){const j=xi(x.c);if(j<0){Q.warn.push(`Chưa lọc được theo "${x.t}"`);continue}const u=x.c.unit,k=w=>x.u==='%'||!isN(w)?1:w/(u?u.k:1),a=x.a*(isN(x.u)&&u?k(x.u):1),b=x.b!=null?x.b*(isN(x.ub)&&u?k(x.ub):1):null,T={'>':v=>v>a+1e-9,'>=':v=>v>=a-1e-9,'<':v=>v<a-1e-9,'<=':v=>v<=a+1e-9,'~':v=>v>=a&&v<=b}[x.op];D=D.filter(r=>isN(r.c[j])&&T(r.c[j]));cut=true;say('Điều kiện',`${x.c.show} ${{'>':'trên','>=':'từ','<':'dưới','<=':'không quá','~':'từ'}[x.op]} ${fm(a)}${b!=null?` đến ${fm(b)}`:x.op==='>='?' trở lên':''}${x.u==='%'||x.c.pct?'%':u?' '+u.l:''}: có ${D.length} trong ${n0} dòng`)}
  if(Q.trend&&di>=0){D=D.filter(r=>isN(r.c[di])&&r.c[di]*Q.trend>0);cut=true;say('Điều kiện',`${Q.trend>0?'Tăng':'Giảm'} so với kỳ trước: có ${D.length} trong ${n0} dòng`)}
  const so=Q.sort||(Q.trend&&{dir:-Q.trend});if(so){const c=sortC?W.cols[sortC.i]:mainC,j=Q.trend?di:xi(c);if(j>=0){D=D.slice().sort((a,b)=>(isN(b.c[j])?1:0)-(isN(a.c[j])?1:0)||(a.c[j]-b.c[j])*so.dir);if(!Q.trend)say('Thứ tự',`${so.dir<0?'Từ cao xuống thấp':'Từ thấp lên cao'} theo ${low(c.show)}`)}else Q.warn.push('Chưa xếp được theo yêu cầu')}
  if(Q.top&&D.length>Q.top){D=D.slice(0,Q.top);cut=true}if(Q.top)say('Số dòng lấy',`${D.length} dòng ${so&&so.dir>0?'thấp':'cao'} nhất trong ${n0}`);
  const EN=kind==='donvi'||kind==='ky'&&W.orgs.length>1?'đơn vị':/^c\d/.test(kind)?low(P.cols[+kind.slice(1)].show):kind==='nhom'?'nhóm':kind==='noidung'||kind==='matran'?'nội dung':P.item||'dòng';
  if(flat||cut||Q.noTot||Q.avg||Q.share){
    const tot=V.rows.find(r=>r.ty==='tot'),sameR=!cut;let L=D.map((r,i)=>({...r,ty:'d',c:[i+1,...r.c.slice(1)],kids:undefined}));
    if(Q.share){const j=xi(mainC),t=tot?tot.c[j]:D.reduce((a,r)=>a+(isN(r.c[j])?r.c[j]:0),0);if(j>=0&&t&&!mainC.pct){V.cols.push({name:'Tỷ trọng (%)',t:'n',pct:true});L.forEach(r=>r.c.push(isN(r.c[j])?r.c[j]/t*100:null));if(tot)tot.c.push(sameR?100:null);say('Thêm cột',`Tỷ trọng trong tổng ${low(mainC.show)}`)}else Q.warn.push('Chưa tính được tỷ trọng')}
    const kids=L.map((_,i)=>i);if(!Q.noTot&&tot&&L.length>1){if(sameR)L.push({...tot,kids});else{const rs=D.flatMap(r=>r.rs||[]),a=['matran','ky'].includes(kind)?null:GM().agg(W,rs),dj=di;const c=V.cols.map((x,j)=>j===0?'':j===1?`CỘNG ${D.length} ${EN.toLocaleUpperCase('vi')} NÊU TRÊN`:x.cnt?D.reduce((q,r)=>q+(r.c[j]||0),0):x.t!=='n'?'':a&&x.src!=null?a[x.src]:x.pct||x.growth?null:D.reduce((q,r)=>q+(isN(r.c[j])?r.c[j]:0),0));if(kind==='ky'&&V.cols.some(x=>x.growth)){const g=V.cols.findIndex(x=>x.growth);c[g]=c[dj-2]?c[dj-1]/c[dj-2]*100:null}L.push({ty:'tot',c,rs,kids})}}
    if(Q.avg&&D.length>1){L.push({ty:'g',c:V.cols.map((x,j)=>j===0?'':j===1?`TRUNG BÌNH ${EN.toLocaleUpperCase('vi')}`:x.t!=='n'||x.cnt||x.growth||x.delta||x.pct?null:(z=>z.length?z.reduce((a,b)=>a+b,0)/z.length:null)(D.map(r=>r.c[j]).filter(isN))),rs:[]});say('Thêm dòng','Trung bình')}
    V={...V,rows:L,n:D.length,miss:cut?'':V.miss};
  }
  if(cut){const rs=new Set(D.flatMap(r=>r.rs||[]));W.recs=W.recs.filter(r=>rs.has(r));W.orgs=W.orgs.filter(o=>W.recs.some(r=>r.org===o))}
  // tên biểu và nhận xét
  if(kind==='donvi'&&V.rows.some(r=>r.ty==='tot')){const c=W.M.find(c=>c.ra!=null&&!c.raw&&W.M.some(x=>x.i===c.ra)),l=c&&V.rows.filter(r=>r.ty==='d'),z=l&&l.filter(r=>r.rs.some(q=>isN(q.v[c.rb]))).length;if(l&&z&&z<l.length)V.miss=[V.miss,`${c.show} ở dòng tổng chỉ tính trên ${z} đơn vị có số kế hoạch.`].filter(Boolean).join(' ')}
  {const c=W.M.find(c=>c.raw),n=c?W.recs.filter(r=>r.v[c.ra]>0&&!(r.v[c.rb]>0)).length:0;if(n)V.miss=[V.miss,`${n} công trình có số thực hiện nhưng không ghi kế hoạch, nên tỷ lệ cộng chung có thể cao hơn thực tế.`].filter(Boolean).join(' ')}
  if(P.years){const y=P.years.filter(y=>W.M.some(c=>c.show.includes(y))),k=U.find(u=>u.l==='Kỳ');if(k&&y.length)k.t=y.map(x=>'Năm '+x).join(', ')}
  const byName=R.some(r=>r.ty==='nm')||!cs.length,bn=byName||cs.length>4?P.name:W.M.filter(c=>cs.some(x=>x.i===c.i)).slice(0,3).map((c,i)=>i?low(c.show):c.show).join(', ');
  W.name=Q.title||bn+(rows.length&&rows.length<3&&uniq(rows.flatMap(r=>r.l)).length<3?` – ${uniq(rows.flatMap(r=>r.l)).map(x=>low(cut1(x,60))).join(', ')}`:'')+(secs.length===1&&secs[0].l.length===1?` – ${low(secs[0].l[0])}`:'')+(O.length&&O.length<=2?` của ${O.join(' và ')}`:'');
  const pre=[],j=xi(so&&sortC?W.cols[sortC.i]:Q.conds[0]?Q.conds[0].c:mainC),val=r=>j>=0&&isN(r.c[j])?` (${GM().fm(V.cols[j].pct?Math.round(r.c[j]*10)/10:r.c[j])}${V.cols[j].pct?'%':V.unit?' '+V.unit:''})`:'',list=()=>D.slice(0,10).map(r=>cut1(String(r.c[1]),70)+val(r)).join('; ')+(D.length>10?' …':'');
  if(cut){if(!D.length)pre.push(`Không có ${EN} nào khớp điều kiện.`);else pre.push(`${Q.top?`${D.length} ${EN} ${so.dir>0?'thấp':'cao'} nhất về ${low((sortC||mainC).show)}`:`Có ${D.length} trong ${n0} ${EN} khớp điều kiện`}: ${list()}.`)}
  W.pre=pre;W.preOnly=cut;W.years=null;const pp=pers.length===1?pers[0]:null;if(pp)V.per=pp;else if(plab)V.per={l:plab};
  if(Q.style)say('Trình bày Word',Q.style==='s'?'Đơn giản':'Trang trọng');
  return {P:W,V,chart:Q.chart};
}
function flatView(P){ // danh sách phẳng, có cột đơn vị, để xếp và lọc từng dòng
  const K=P.cols.find(c=>c.key),many=P.orgs.length>1,TX=P.cols.filter(c=>c.t==='t'&&!c.key&&c.has&&c.role!=='unit').slice(0,3),us=uniq(P.M.filter(c=>!c.pct).map(c=>c.unit?c.unit.l:'')),one=us.length===1?us[0]:'';
  const cols=[{name:'TT',t:'i'},{name:K?K.show:'Nội dung',t:'t',wide:1},...(many?[{name:'Đơn vị',t:'t'}]:[]),...TX.map(c=>({name:c.show,t:'t',src:c.i})),...P.M.map(c=>({name:c.show+(c.unit&&!one?` (${c.unit.l})`:''),t:'n',pct:c.pct,avg:c.avg,ra:c.ra,rb:c.rb,src:c.i}))];
  const rows=P.recs.map((r,i)=>({ty:'d',c:[i+1,r.sub&&P.keyT==='unit'?r.sub:r.name,...(many?[r.org]:[]),...TX.map(c=>r.v[c.i]),...P.M.map(c=>r.v[c.i])],rs:[r]}));if(rows.length>1){const a=GM().agg(P,P.recs);rows.push({ty:'tot',c:['','TỔNG CỘNG',...(many?['']:[]),...TX.map(()=>''),...P.M.map(c=>a[c.i])],rs:P.recs,kids:rows.map((_,i)=>i)})}
  return {kind:'ds',cols,rows,per:null,cut:0,unit:one,main:P.main,miss:'',n:P.recs.length};
}
/* nhiều nội dung trong một yêu cầu: ghép theo đơn vị */
function joined(L,Q,U){
  const parts=L.map(({P,R})=>{const q={...Q,conds:[],sort:null,top:0,trend:0,group:'donvi',ent:null,avg:0,share:0,noTot:0,title:null,warn:Q.warn,unit:Q.unit},u=[];const r=build(P,q,R,u);return {...r,u,src:P}});const f=parts.find(p=>p.fail);if(f)return f;if(parts.some(p=>p.V.kind!=='donvi'))return null;
  const cols=[{name:'Đơn vị',t:'t',key:1}],from=[null],dup=uniq(parts.map(p=>p.V.per?p.V.per.l:'')).filter(Boolean).length>1;
  parts.forEach((p,pi)=>{const b0=cols.length,M=p.P.M,ix=i=>{const z=M.findIndex(c=>c.i===i);return z<0?null:b0+z};M.forEach(c=>{const cl=parts.some((q,k)=>k!==pi&&q.P.M.some(d=>nd(d.show)===nd(c.show)));cols.push({name:(cl||M.length===1&&!p.R0?`${p.src.name}: ${low(c.show)}`:c.show)+(dup&&p.V.per?`, ${low(p.V.per.l)}`:''),unit:c.unit,pct:c.pct,avg:c.avg,ra:c.ra!=null&&ix(c.ra)!=null&&ix(c.rb)!=null?ix(c.ra):undefined,rb:ix(c.rb)??undefined});from.push([pi,c.i])})});
  const orgs=uniq(parts.flatMap(p=>p.P.orgs)),recs=orgs.map(o=>{const g=parts.map(p=>{const l=p.P.recs.filter(r=>r.org===o);return l.length?GM().agg(p.P,l):null});return {T:parts.map(p=>p.P.recs.find(r=>r.org===o)).find(Boolean).T,org:o,name:o,v:from.map((x,i)=>i?g[x[0]]?g[x[0]][x[1]]:null:o)}});
  const J=mk({id:'gop',name:parts.map((p,i)=>i?low(p.P.name):p.P.name).join(', '),cols,recs,keyT:'unit',tabs:parts.flatMap(p=>p.P.tabs),issues:parts.flatMap(p=>p.P.issues)});const per=!dup&&parts.map(p=>p.V.per).find(Boolean);if(per)J.pers=[per];
  U.push({l:'Nội dung',t:'Ghép theo đơn vị: '+parts.map(p=>p.src.name).join(' + ')});return {J,per};
}

/* ---------- một yêu cầu trọn vẹn ---------- */
let ctx_={};
function answer(txt,c,S0){
  ctx_=c;const orgs=uniq(S0.flatMap(P=>P.orgs)),Q=parse(txt,{orgs,files:c.fileNames});Q.eaten=[];let S=S0;const U=[],out=(o)=>({q:txt,U,warn:Q.warn,out:Q.out,style:Q.style,...o});
  if(c.photo&&isPhoto(Q))return out({photo:photoAsk(Q)});
  if(Q.kinds||Q.files){const ks=Q.kinds&&new Set(Q.kinds),fs=Q.files&&new Set(Q.files),ok=f=>(!ks||ks.has(f.kind))&&(!fs||fs.has(f.name));S=c.subset(ok);U.push({l:'Đầu vào',t:[fs?[...fs].join(', '):'',ks?'tệp '+[...ks].join(', '):''].filter(Boolean).join('; ')});if(!S.length)return out({fail:'Các tệp được nêu trong yêu cầu không có bảng hay số liệu dùng được.'})}
  if(!S.length)return out({fail:'Chưa có số liệu. Anh nạp tệp trước, yêu cầu này được giữ lại và tự chạy khi đọc xong.'});
  {const m=/\b(?:(ty le|muc do|muc|phan tram|%)(?: %)? *)(?:hoan thanh|dat|thuc hien)(?: so)?(?: voi)?(?: ke hoach| kh\b)?/.exec(Q.s);if(m&&!S.some(P=>P.M.some(x=>nd(x.show).includes(m[0].trim())))){Q.rate=1;Q.eat(m.index,m.index+m[0].length)}}
  if(/\btat ca(?: cac)? (?:bieu|noi dung|so lieu|bang)\b|\btoan bo(?: cac)?(?: bieu| so lieu| noi dung)?\b/.test(Q.s)&&!S.some(P=>match(P,Q).length)){U.push({l:'Nội dung',t:'Tất cả các biểu đã nhận ra'});return out({all:1})}
  // chọn nguồn khớp nhất; phần chữ còn lại thử tiếp ở nguồn khác
  Q.src0=root.LV.fold(Q.src);{const m=/\btong(?: cong)?(?= (?:gia tri|doanh thu|gtsx|san luong|chi phi|kinh phi|so tien|thu hoi|loi nhuan))/.exec(Q.s);if(m&&!S.some(P=>P.M.some(c=>/^tong /.test(nd(c.show))&&Q.s.slice(m.index).startsWith(nd(c.show)))))Q.eat(m.index,m.index+m[0].length)}Q.s0=Q.s;Q.known=new Set(S.flatMap(P=>{const v=vocab(P);return v.nm.concat(...v.M.map(m=>m.w))}));const use=[];let alt=[];
  for(let n=0;n<4;n++){const L=S.filter(P=>!use.some(u=>u.P===P||u.P.from===P.id||P.from===u.P.id||(u.P.froms||[]).includes(P.id)||(P.froms||[]).includes(u.P.id))).map(P=>({P,R:match(P,Q)})).filter(x=>x.R.some(r=>r.ty!=='txt')).map(x=>({...x,s:score(x.R)+(x.P.lvs?-.15:0)+Math.min(9,x.P.orgs.length)*.02+(Q.pers.some(q=>x.P.pers.some(p=>inPer(q,p))||x.P.tabs.some(t=>t.per&&inPer(q,t.per)))?.5:0)+(Q.orgs.length&&!Q.orgs.some(o=>x.P.orgs.includes(o))?-1:0)})).sort((a,b)=>b.s-a.s);if(!L.length)break;
    let b=L[0];if(!n&&c.pick){const z=L.find(x=>String(x.P.id)===String(c.pick));if(z)b=z}
    if(n&&!b.R.some(r=>/ /.test(r.t)&&!(r.ty==='row'&&r.W.length<2)||r.q>=1.5))break;if(!n)alt=L.filter(x=>x!==b&&x.s>b.s*.72&&x.P.from!==b.P.id&&b.P.from!==x.P.id).map(x=>({id:x.P.id,name:x.P.name})).filter((x,i,L)=>x.name!==b.P.name&&L.findIndex(y=>y.name===x.name)===i);
    use.push(b);b.R.forEach(r=>Q.eat(r.i,r.j))}
  let guess=false;const left=()=>{Q.eaten.forEach(([i,j])=>Q.eat(i,j));const T=toks(Q.s).filter(t=>!FILL.has(t.w)&&!/^\d$/.test(t.w)),L=[];T.forEach(t=>{const p=L[L.length-1];if(p&&t.i-p[1]<=2)p[1]=t.j;else L.push([t.i,t.j])});return L.map(([i,j])=>Q.src.slice(i,j))};
  const names=uniq(S.map(P=>P.name)),rest0=()=>{const T=toks(Q.s),L=[];T.forEach(t=>{const p=L[L.length-1];if(p&&t.i-p.j<=2){p.j=t.j;p.k=p.k||!FILL.has(t.w)}else L.push({i:t.i,j:t.j,k:!FILL.has(t.w)})});return L.filter(x=>x.k).map(x=>Q.src.slice(x.i,x.j)).join('", "')};
  if(!use.length){const l=left();if(!l.length&&/\btat ca\b|\btoan bo\b/.test(Q.src0)&&!Q.orgs.length){U.push({l:'Nội dung',t:'Tất cả các biểu đã nhận ra'});return out({all:1})}if(l.length||S.length>1&&names.length>1&&!Q.orgs.length||!Q.sort&&!Q.pers.length&&!Q.orgs.length&&!Q.group&&!Q.cmp&&!Q.top&&!Q.conds.length)return out({fail:l.length?`Không tìm thấy nội dung "${rest0()}" trong các tệp đã nạp.`:'Chưa rõ Anh muốn lấy nội dung nào.',names});
    if(names.length>1){U.push({l:'Nội dung',t:'Tất cả các biểu đã nhận ra'});const L=S.filter(P=>!P.alt&&P.orgs.some(o=>Q.orgs.includes(o)));const rs=L.map(P=>{const q={...Q,warn:[],conds:[],eaten:[]};const u=[];const r=build(P,q,[],u);return r.fail?null:r}).filter(Boolean);if(rs.length)return out({many:rs});return out({fail:`${Q.orgs.join(', ')} chưa có số liệu trong các tệp đã nạp.`})}
    use.push({P:S[0],R:[]});guess=true}
  const nl=left();let r;
  if(use.length>1&&!Q.split&&(!Q.group||Q.group==='donvi')&&!Q.cmp){const j=joined(use,Q,U);if(j&&j.fail)return out({fail:j.fail,names});if(j){const z={...Q,orgs:[],ex:[],pers:[],block:null,unit:null},cc=match(j.J,{s:Q.s0});const cond=cc.filter(x=>x.ty==='col');r=build(j.J,z,(Q.sort||Q.conds.length)&&cond.length?cond.filter(x=>Q.sort&&x.i>=Q.sort.at&&x.j<=Q.sort.end):[],U);if(!r.fail&&j.per)r.V.per=j.per;Q.warn=z.warn}}
  if(!r&&use.length>1){const rs=use.map(x=>{const u=[];return build(x.P,{...Q,conds:Q.conds.map(z=>({...z}))},x.R,u)}),ok=rs.filter(x=>!x.fail);U.push({l:'Nội dung',t:'Tách riêng: '+use.map(x=>x.P.name).join('; ')});if(!ok.length)return out({fail:rs[0].fail,names});if(nl.length)Q.warn.push(`Chưa hiểu: "${nl.join('", "')}"`);return out({many:ok})}
  if(!r){U.push({l:'Nội dung',t:use[0].P.name+(use[0].P.lvs?' (số trong lời văn)':'')});r=build(use[0].P,Q,use[0].R,U)}
  if(r.fail)return out({fail:r.fail,names,alt});if(nl.length)Q.warn.push(`Chưa hiểu: "${nl.join('", "')}", nên phần này chưa đưa vào kết quả`);
  return out({...r,alt});
}

/* ---------- câu hỏi về ảnh: đếm người, màu quần áo ---------- */
const isPhoto=Q=>{const t=root.LV.fold(Q.src);return /\b(anh|hinh|buc anh|tam anh|hinh anh)\b/.test(t)&&/\bnguoi\b/.test(t)&&/(bao nhieu|dem|so (?:luong )?nguoi|mau|phan loai|quan ao|tong hop)/.test(t)||/\bmau (?:quan ao|ao|quan|sac quan ao)\b/.test(t)||/\bdem (?:so )?(?:luong )?nguoi\b/.test(t)};
function photoAsk(Q){const t=root.LV.fold(Q.src);if(/\b(nam|nu)\b(?! *20)|gioi tinh|tre em|nguoi lon|tuoi|\bten\b|la ai|nhan dien/.test(t))Q.warn.push('Phần mềm chỉ đếm người và phân loại theo màu quần áo, chưa phân loại theo giới tính, độ tuổi và không nhận diện là ai');if(/\b(mu|non|giay|kinh|ao phao|bao ho)\b/.test(t))Q.warn.push('Chưa phân loại được theo mũ, giày, kính, đồ bảo hộ');return {files:Q.files||null}}

function ask(txt,c){const S=sources(c),L=lines(txt),io=/\bdau (?:vao|ra)\b/.test(root.LV.fold(txt.normalize('NFC'))),parts=io&&!/^\s*\d+[.)]/m.test(txt)?[L.join(', ')]:L,R=[];
  parts.forEach(t=>{const r=answer(t,c,S),p=R[R.length-1];if(r.fail&&p&&!p.fail&&!/Không tìm thấy|chưa có số liệu|không có số liệu/.test(r.fail)){const q=answer(p.q+', '+t,c,S);if(!q.fail){R[R.length-1]=q;return}}if(r.fail&&p&&(r.out.word||r.out.excel)&&toks(root.LV.fold(t)).length<=5){Object.assign(p.out,r.out);return}R.push(r)});return R}
/* câu mẫu theo đúng số liệu đang có */
function samples(c){const S=sources(c).filter(P=>!P.alt),L=[],P=S.find(p=>p.orgs.length>2&&p.main)||S.find(p=>p.main);if(P&&P.id==='bm')L.push(`Giá trị sản xuất và doanh thu năm ${P.years[0]} theo đơn vị`);else if(P){const k=P.pers.length?' '+low(P.pers[P.pers.length-1].l):'';L.push(`${cap(P.name)}${k} theo đơn vị, xếp từ cao xuống thấp`);const c=P.M.find(x=>!x.pct&&x!==P.main)||P.main;if(P.orgs.length>3&&(P.main||c).show.length<32)L.push(`3 đơn vị có ${low((P.main||c).show.replace(/ *\(.*\)/,''))} cao nhất`)}
  const K=S.find(p=>p.orgs.length>1&&p.M.some(x=>x.q.w.includes('kehoach')&&!x.pct)&&p.M.some(x=>x.q.w.includes('thuchien')&&!x.pct));if(K){const t=K.main&&/^Thực hiện (.{4,40}?)(?: 20\d\d)?$/.exec(K.main.show);L.push(`Đơn vị nào chưa đạt kế hoạch ${t?t[1]:low(K.name)}`)};const Z=S.find(p=>p.pers.length>1);if(Z)L.push(`So sánh ${low(Z.name)} giữa các tháng`);const Q=S.filter(p=>p.orgs.length>1&&!p.years);if(Q.length>1)L.push(`${cap(Q[0].name)} và ${low(Q[1].name)} theo đơn vị, xuất Word`);return uniq(L).slice(0,4)}
root.YCX={ask,parse,sources,samples,mk,isPhoto,match};
})(typeof window!=='undefined'?window:globalThis);
