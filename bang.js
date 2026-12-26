/* Tìm và hiểu mọi bảng số liệu trong một trang tính: tiêu đề nhiều tầng, đơn vị tính, kỳ báo cáo,
   dòng cộng, dòng nhóm, dòng "trong đó". Không phụ thuộc mẫu biểu cố định. */
(function(root){
const nd=s=>root.BM07.nd(s),unitInfo=(...a)=>root.BM07.unitInfo(...a);
const S=v=>v==null?'':v instanceof Date?v.toLocaleDateString('vi-VN'):String(v).replace(/\s+/g,' ').trim();
const isN=v=>typeof v==='number'&&isFinite(v);
/* chữ đọc được thành số: "12,5%", "1.234" còn sót sau bước đổi số */
function toN(v){
  if(isN(v))return v;const s=S(v);if(!s)return null;
  const m=s.match(/^(-?[\d.,]+)\s*%$/);if(m){const x=+m[1].replace(/\.(?=\d{3}(\D|$))/g,'').replace(',','.');return isFinite(x)?x:null}
  return null;
}
const DASH=/^[-–—.\s]*$/;
const TT=/^(tt|stt|so tt|so thu tu|s tt|no\.?|#)$/;
const TOT=/^(tong( cong| so| hop| chung| toan .*)?|cong( tong| chung)?|total|toan (don vi|cong ty|binh doan|tong cong ty))\s*(\(.*\)|[:.*]|[ivx\d+=, ]*)?$|^tong cong\b|^cong (nhom|muc|khoi|trang|phan)\b/;
const SIGN=/^(nguoi lap|nguoi tong hop|ke toan|thu truong|chi huy|truong phong|giam doc|noi nhan|ngay .* thang .* nam|.{0,20}, ?ngay .* thang|t\/?m |kt\. ?|tl\. ?|nguoi ghi|xac nhan)/;
const ROMAN=/^[IVX]{1,5}$/,LET=/^[A-HĐ]$/;

/* ---------- từ vựng cột: viết tắt, từ đồng nghĩa đưa về một cách gọi ---------- */
const REP=[[/\bkh\b/g,'ke hoach'],[/\bth\b/g,'thuc hien'],[/\bgtsx\b/g,'gia tri san xuat'],[/\bsx\b/g,'san xuat'],[/\bgt\b/g,'gia tri'],[/\bdt\b/g,'doanh thu'],[/\bqs\b/g,'quan so'],[/\bsl\b/g,'so luong'],[/\bhd\b/g,'hop dong'],[/\bcdt\b/g,'chu dau tu'],[/\bct\b/g,'cong trinh'],[/\bdvt\b/g,'don vi tinh'],[/\bđv\b|\bdv\b/g,'don vi'],[/\bld\b/g,'lao dong'],[/\bcb\b/g,'can bo'],[/\bnv\b/g,'nhan vien'],[/\bcnv\b/g,'cong nhan vien'],[/\btb\b/g,'thiet bi'],[/\bkp\b/g,'kinh phi'],[/\btl\b/g,'ty le'],[/\bbq\b/g,'binh quan'],
  [/\bti le\b|\bty trong\b|\bphan tram\b|%/g,' ty le '],[/\bso sanh\b/g,' so sanh '],
  [/\bbien che\b|\bquan so bao cao\b/g,' bien che '],[/\bhien co\b|\bhien dien\b|\bco mat\b|\bthuc luc\b/g,' co mat '],[/\bvang mat\b/g,' vang '],
  [/\bket qua thuc hien\b|\bket qua dat duoc\b|\bda thuc hien\b|\bdat duoc\b|\bthuc te\b|\buoc thuc hien\b|\bdu kien thuc hien\b|\buoc dat\b/g,' thuc hien '],[/\bchi tieu ke hoach\b|\bchi tieu giao\b|\bke hoach giao\b|\bke hoach nam\b/g,' ke hoach '],
  [/\b(ten )?(co quan|don vi|phong ban|bo phan|cong ty|don vi thanh vien|don vi truc thuoc)(, ?(don vi|phong|ban|bo phan|cong ty))*( thuc hien| bao cao)?\b(?! tinh)/g,' don vi '],
  [/\bho( va|,)? ten\b/g,' ho ten '],[/\bdon vi tinh\b/g,' dvt '],[/\bghi chu\b|\bdien giai them\b/g,' ghi chu '],
  [/\bten thiet bi\b|\bchung loai\b|\bten xe,? may\b|\bten may\b|\bten trang bi\b|\bten tai san\b|\bten vat tu\b|\bten hang\b|\bdanh muc\b|\bnoi dung\b|\bchi tieu\b|\bhang muc\b|\bten san pham\b|\bdien giai\b|\bkhoan muc\b|\bten cong trinh\b|\bten goi thau\b|\bten du an\b|\bcong trinh, goi thau\b/g,' ten '],
  [/\btong so\b|\btong cong\b|\bcong\b(?! (trinh|tac|nhan|viec|ty|nghe|van|suat|cu))/g,' tong '],[/\bso tien\b|\bthanh tien\b/g,' tien '],[/\bdon gia\b/g,' dongia '],[/\bnguyen gia\b/g,' nguyengia '],[/\bso luong\b/g,' soluong '],[/\bkhoi luong\b/g,' khoiluong '],[/\bgiai ngan\b/g,' giaingan '],[/\bquyet toan\b/g,' quyettoan '],[/\bluy ke\b/g,' luyke '],[/\bcon lai\b/g,' conlai '],[/\bdau ky\b/g,' dauky '],[/\bcuoi ky\b/g,' cuoiky '],
  [/\bquan so\b/g,' quanso '],[/\bkinh phi\b/g,' kinhphi '],[/\bdoanh thu\b/g,' doanhthu '],[/\bsan xuat\b/g,' sanxuat '],[/\bgia tri\b/g,' giatri '],[/\blao dong\b/g,' laodong '],[/\bthiet bi\b/g,' thietbi '],[/\bke hoach\b/g,' kehoach '],[/\bthuc hien\b/g,' thuchien '],[/\bty le\b/g,' tyle '],[/\bco mat\b/g,' comat '],[/\bbien che\b/g,' bienche '],[/\bdon vi\b/g,' donvi '],[/\bho ten\b/g,' hoten '],[/\bghi chu\b/g,' ghichu ']];
const STOP=new Set('cua va cac cho theo trong tren duoc o tai la ve voi den tu thang nam ky so gom co do bang tinh trieu dong nghin ty vnd nguoi cai chiec bo'.split(' '));
const cvt=new Map();
function canon(s,Y){
  const key=s+'|'+(Y||'');if(cvt.has(key))return cvt.get(key);
  let t=nd(s).replace(/\(([^)]*)\)/g,(a,b)=>/dong|nguoi|cai|chiec|m2|m3|%|kg|tan/.test(b)?(/%/.test(b)?' % ':' '):' '+b+' ').replace(/[_\/\-–:;.]+/g,' ').replace(/\s+/g,' ');
  REP.forEach(([a,b])=>{t=t.replace(a,b)});
  const w=t.split(/[^a-z0-9%]+/).filter(Boolean),out=new Set(),per=[];
  w.forEach((x,i)=>{const p=w[i-1];
    if(/^20\d\d$/.test(x)){per.push(Y?'nam'+(+x-Y>=0?'+':'')+(+x-Y):'nam'+x);return}
    if(p==='thang'&&/^\d{1,2}$/.test(x)){per.push('thang'+(+x));return}
    if(p==='quy'&&/^([1-4]|i{1,3}|iv)$/.test(x)){per.push('quy'+({i:1,ii:2,iii:3,iv:4}[x]||x));return}
    if(x==='quy'||x==='dau'&&w[i+1]==='nam')return;
    if(!STOP.has(x))out.add(x)});
  // "Vắng phép", "Nghỉ phép", "Phép" là một
  ['vang','nghi','di'].forEach(x=>{if(out.has(x)&&[...out].some(z=>/^(phep|om|benh|tac|hoc|thaisan|thai|vien|ly)$/.test(z)))out.delete(x)});
  const r={w:[...out],per:[...new Set(per)],t:w.join(' ')};cvt.set(key,r);return r;
}
/* hai cột cùng một chỉ tiêu? các từ trái nghĩa không bao giờ ghép với nhau */
const OPP=[['kehoach','thuchien','tyle','conlai','luyke','quyettoan','giaingan'],['sanxuat','doanhthu'],['tang','giam'],['nam','nu'],['comat','vang','bienche'],['dongia','soluong','tien','nguyengia','khoiluong'],['dauky','cuoiky'],['nhap','xuat','ton'],['phep','om'],['donvi','ten','hoten','ghichu']];
function colSim(a,b){
  if(a.per.length||b.per.length){const x=a.per.slice().sort().join(),y=b.per.slice().sort().join();if(a.per.length&&b.per.length&&x!==y)return 0}
  let weak=0;for(const g of OPP){const x=g.filter(w=>a.w.includes(w)),y=g.filter(w=>b.w.includes(w));if((x.length||y.length)&&x.join()!==y.join()){if(x.length&&y.length)return 0;
      if(g[0]==='sanxuat'){weak=1;continue}if(g[0]==='kehoach'||g[0]==='comat'||g[0]==='tang'||g[0]==='nam')return 0}}
  if(!a.w.length||!b.w.length)return a.w.length===b.w.length&&a.per.length&&a.per.join()===b.per.join()?1:0;
  const W=x=>x==='tong'||x==='giatri'?.5:1,i=a.w.filter(x=>b.w.includes(x)).reduce((s,x)=>s+W(x),0),A=a.w.reduce((s,x)=>s+W(x),0),B=b.w.reduce((s,x)=>s+W(x),0);
  let s=2*i/(A+B);if(a.per.length!==b.per.length)s*=.9;return weak?Math.min(s,.8):s;
}

/* ---------- đơn vị tính, kỳ báo cáo, đơn vị báo cáo ---------- */
const MONEY=[[/\bty dong\b|\bty vnd\b/,1e9,'tỷ đồng'],[/\btrieu dong\b|\btr\.? ?dong\b|\btrd\b|\btrieu\b/,1e6,'triệu đồng'],[/\bnghin dong\b|\bngan dong\b|\b1\.?000 ?d(ong)?\b/,1e3,'nghìn đồng'],[/\bdong\b|\bvnd\b/,1,'đồng']];
function money(s){const t=nd(s);for(const [r,k,l] of MONEY)if(r.test(t))return {k,l};return null}
function dvtOf(lines){for(const l of lines){const m=nd(l).match(/(dvt|don vi tinh|don vi)\s*[:.]?\s*(.{2,40})/);if(m){const x=money(m[2]);if(x)return x}}
  for(const l of lines){const m=nd(l).match(/^\(?\s*(.{0,14}(dong|vnd))\s*\)?$/);if(m)return money(m[1])}return null}
const RQ={i:1,ii:2,iii:3,iv:4,1:1,2:2,3:3,4:4};
function period(...txt){
  for(const s0 of txt){const s=nd(s0||'').replace(/_/g,' ');if(!s)continue;let m;
    const y=(s.match(/\b(20[1-4]\d)\b/)||[])[1];
    if((m=s.match(/\b(?:thang|t)\s*[.\-]?\s*(0?[1-9]|1[0-2])\s*(?:[\/.\- ]|nam)*\s*(20[1-4]\d)\b/)))return P('M',+m[2],+m[1]);
    if((m=s.match(/\bquy\s*(iv|i{1,3}|[1-4])\s*(?:[\/.\- ,]|nam)*\s*(20[1-4]\d)\b/)))return P('Q',+m[2],RQ[m[1]]);
    if((m=s.match(/\btuan\s*(\d{1,2})\s*(?:[\/.\- ,]|nam)*\s*(20[1-4]\d)?\b/)))return P('W',+(m[2]||y||0),+m[1]);
    if((m=s.match(/\b(6|9|3|11) thang(?: dau)?(?: nam)? (20[1-4]\d)/)))return {k:`${m[2]}-L${m[1]}`,l:`${m[1]} tháng năm ${m[2]}`,o:+m[2]*400+ +m[1]*30-1,y:+m[2]};
    if((m=s.match(/\bngay\s*(\d{1,2})[\/.\-](\d{1,2})[\/.\-](20[1-4]\d)/)))return {k:`${m[3]}-D${m[2]}-${m[1]}`,l:`ngày ${m[1]}/${m[2]}/${m[3]}`,o:+m[3]*400+ +m[2]*31+ +m[1],y:+m[3],d:1};
    if((m=s.match(/\b(?:thang|t)\s*[.\-]?(0?[1-9]|1[0-2])\b/)))return P('M',+(y||0),+m[1]);
    if((m=s.match(/\bquy\s*(iv|i{1,3}|[1-4])\b/)))return P('Q',+(y||0),RQ[m[1]]);
    if(y)return P('Y',+y,0)}
  return null;
}
function P(t,y,n){const yy=y?`${t==='M'?'/':' năm '}${y}`:'';return {k:`${y}-${t}${n}`,y,o:y*400+(t==='M'?n*31:t==='Q'?n*93:t==='W'?n*7:372),l:t==='M'?`Tháng ${n}${yy}`:t==='Q'?`Quý ${['','I','II','III','IV'][n]}${yy}`:t==='W'?`Tuần ${n}${yy}`:`Năm ${y}`}}
const ORG=/((?:công ty|cty|ban đhda|ban điều hành|ban|đội|tổ|tiểu đoàn|đại đội|trung đoàn|lữ đoàn|sư đoàn|phòng|trung tâm|xí nghiệp|chi nhánh|nhà máy|khoa|trường|văn phòng|xưởng|kho|trạm|xã|phường|huyện|tỉnh|sở)\s+[^,;:()\n]{1,48})/i;
function niceOrg(s){s=S(s).replace(/\s*(năm|tháng|quý|tuần)\s.*$/i,'').replace(/\s+(báo cáo|v\/v|kính gửi).*$/i,'').replace(/\.\w{3,4}$/,'').trim();if(s===s.toLocaleUpperCase('vi')&&s.length>6)s=s.toLocaleLowerCase('vi').replace(/(^|\s)(\S)/g,(a,b,c)=>b+c.toLocaleUpperCase('vi')).replace(/(^|\s)(Công|Trung|Xí|Chi|Tiểu|Đại|Nhà) (\S)/,(a,b,c,d)=>b+c+' '+d.toLocaleLowerCase('vi')).replace(/(^|\s)([^\saeiouyàáảãạăâằắẳẵặầấẩẫậèéẻẽẹêềếểễệìíỉĩịòóỏõọôồốổỗộơờớởỡợùúủũụưừứửữựỳýỷỹỵ&-]{2,})(?=\s|$)/gi,a=>a.toLocaleUpperCase('vi')).replace(/ (Ty|Bay|Kế|Hoạch) /g,m=>m.toLocaleLowerCase('vi'));return s}
function orgOf(ctx,lines,title){
  const f=ctx.file||'',path=(ctx.path||'').split('/').slice(0,-1);
  const own=[...path.slice().reverse(),f.replace(/[_\-]+/g,' ')];
  for(const x of own){const u=unitInfo(x);if(u.name)return {name:u.name,i:u.i,by:'tên tệp'}}
  const near=lines.filter(l=>l.length<90);
  for(const x of near){const u=unitInfo(x);if(u.name)return /^Công trường trực/.test(u.name)?{name:niceOrg(x.replace(/^.*?(?=công trường)/i,'')),i:u.i,by:'nội dung'}:{name:u.name,i:u.i,by:'nội dung'}}
  const m=title.match(/(?:của|tại)\s+(.+)$/i);if(m){const k=m[1].match(ORG);if(k)return {name:niceOrg(k[1]),i:-1,by:'tiêu đề'}}
  const up=near.filter(l=>ORG.test(l)&&/^(?:công ty|cty|ban|đội|tổ|tiểu|đại|trung|lữ|sư|phòng|xí|chi|nhà|khoa|trường|văn|xưởng|kho|trạm|xã|phường|đơn vị|huyện|tỉnh|sở)/i.test(l));
  if(up.length)return {name:niceOrg(up[up.length-1].replace(/^đơn vị( báo cáo)?\s*[:.]\s*/i,'')),i:-1,by:'nội dung'};
  const g=near.map(l=>l.match(/^đơn vị( báo cáo)?\s*[:.]\s*(.{3,60})$/i)).find(Boolean);if(g&&!money(g[2]))return {name:niceOrg(g[2]),i:-1,by:'nội dung'};
  const k=f.replace(/\.\w+$/,'').replace(/[_\-]+/g,' ').match(ORG);if(k)return {name:niceOrg(k[1]),i:-1,by:'tên tệp'};
  return null;
}

/* ---------- tìm bảng ---------- */
const HW=/^(tt|stt|ten|don vi|co quan|noi dung|so luong|ghi chu|dvt|don vi tinh|ke hoach|thuc hien|ty le|gia tri|kinh phi|quan so|ho|chi tieu|danh muc|hang muc|don gia|thanh tien|tong|cong|ngay|thoi gian|nam|thang|dia diem|loai|chung loai|so hieu|cap bac|chuc vu|nguon|hien co|co mat|vang|bien che|doanh thu|chu dau tu)\b/;
const filled=r=>(r||[]).reduce((a,c)=>a+(S(c)?1:0),0);
const rowN=r=>(r||[]).reduce((a,c)=>a+(toN(c)!=null?1:0),0);
const idxRow=r=>{const v=(r||[]).map(S).filter(Boolean);let sq=0;for(let i=1;i<v.length;i++)if(/^\d{1,3}$/.test(v[i])&&+v[i]===+v[i-1]+1)sq++;if(v.length>=8&&sq>=(v.length-1)*.85&&+v[0]<=2)return true;return v.length>=3&&v.filter(x=>/^\(?\d{1,2}\)?(\s*=.*)?$|^\(?[A-Da-dđ]\)?$|^\(?\d{1,2}\)?\s*[=+\-:\/x*(].*\d\)?$/.test(x)).length>=v.length*.9&&v.some((x,i)=>/^\(?1\)?$/.test(x)||/^\(?2\)?$/.test(x))&&!v.some(x=>+x>60)};
const BIG=60;
function headerAt(R,i,mg){
  const r=R[i],n=filled(r);if(n<2||rowN(r)>n*.34&&!r.every(c=>!isN(c)||(c>=2010&&c<=2050)))return 0;
  const tx=r.map(S).filter(Boolean);if(tx.some(t=>t.length>140))return 0;if(tx.some(t=>SIGN.test(nd(t))))return 0;
  const hits=tx.filter(t=>HW.test(nd(t))||TT.test(nd(t))).length;
  let dn=0,wide=0;for(let k=i+1;k<Math.min(R.length,i+9);k++){if(rowN(R[k])>=1&&!idxRow(R[k]))dn++;wide=Math.max(wide,filled(R[k]))}
  if(n<Math.max(2,wide*.3)&&!mg.some(m=>m.s.r===i&&m.e.c>m.s.c))return 0;
  if(TT.test(nd(tx[0])))return 5+hits;
  return hits*1.2+(dn>=2?1.5:0)+(n>=wide*.7?1:0)-(TOT.test(nd(tx[0]))?3:0);
}
function tables(aoa,merges,ctx){
  ctx=ctx||{};const R=aoa.map(r=>r||[]),mg=merges||[],out=[],why=[];let i=0,prevEnd=0;
  while(i<R.length){
    // tìm dòng tiêu đề tốt nhất trong vài dòng tới
    let sc=headerAt(R,i,mg);if(sc<2.4){i++;continue}
    let h=i;for(let k=i+1;k<Math.min(i+3,R.length);k++){if(rowN(R[k])>=2||TT.test(nd(R[h].map(S).find(Boolean))))break;const s=headerAt(R,k,mg);if(s>sc+1.5){sc=s;h=k}}
    const T=readTable(R,mg,h,prevEnd,ctx);
    if(!T||!T.rows.length){i=h+1;continue}
    out.push(T);i=prevEnd=T.end;
  }
  out.why=why;return out;
}
function readTable(R,mg,h,from,ctx){
  // 1. khối tiêu đề
  let e=h+1;const span=(r)=>mg.some(m=>m.s.r<=r-1&&m.e.r>=r&&m.s.r>=h),bodyLike=k=>{const r=R[k],n=filled(r),c0=S(r[0]);
    if(!n)return false;if(idxRow(r))return true;const nn=r.filter(c=>toN(c)!=null&&!(isN(c)&&c>=2010&&c<=2050&&n>2)).length;
    if(nn>=1&&!(nn<n*.3&&!/^\d/.test(c0)&&span(k)))return true;if(/^\d{1,3}$/.test(c0)||(ROMAN.test(c0)||LET.test(c0))&&S(r[1]))return true;return false};
  while(e<R.length&&e<h+6&&!bodyLike(e)){if(!filled(R[e])){if(e+1<R.length&&bodyLike(e+1)){e++}break}
    // dòng chữ không số ngay dưới tiêu đề: tầng tiêu đề nếu có ô gộp hoặc trống ở cột đầu, còn lại là dữ liệu chữ
    if(!span(e)&&S(R[e][0])&&!mg.some(m=>m.s.r===h&&m.e.c>m.s.c))break;
    if(!span(e)&&filled(R[e])===1&&filled(R[h])>3)break;e++}
  let W=0;for(let k=h;k<Math.min(R.length,e+200);k++)W=Math.max(W,(R[k]||[]).length);
  const path=[];
  for(let k=h;k<e;k++){const row=[];for(let c=0;c<W;c++)row[c]=S(R[k][c]);
    mg.forEach(m=>{if(m.s.r<=k&&m.e.r>=k){const t=S((R[m.s.r]||[])[m.s.c]);for(let c=m.s.c;c<=m.e.c&&c<W;c++)row[c]=t}});
    path.push(row)}
  // không có thông tin gộp ô (ảnh, bản scan): ô trống bên phải một ô chữ mà tầng dưới có chữ thì thuộc ô chữ đó
  for(let k=0;k<path.length-1;k++)for(let c=1;c<W;c++)if(!path[k][c]&&path[k][c-1]&&path[k+1][c]&&path[k+1][c-1]&&!TT.test(nd(path[k][c-1])))path[k][c]=path[k][c-1];
  while(e<R.length&&idxRow(R[e]))e++;
  const cols=[];for(let c=0;c<W;c++){const p=[];path.forEach(r=>{const t=r[c];if(t&&p[p.length-1]!==t)p.push(t)});cols.push({c,p,name:p.filter((t,i)=>i===p.length-1||!/^(thong tin|gia tri$|vang|trong do|chia ra|phan loai|chi tiet|ghi chu)/.test(nd(t))).join(' – ').replace(/-\s+(?=[a-zà-ỹ])/g,'')})}
  // 2. phần trên bảng: tên biểu, đơn vị tính, kỳ
  const lines=[];for(let k=Math.max(from,h-14);k<h;k++)(R[k]||[]).forEach(c=>{const t=S(c);if(t&&typeof c!=='number'&&!/^cong hoa xa hoi|^doc lap/.test(nd(t))&&!SIGN.test(nd(t)))lines.push(t)});
  let title='';const cand=lines.filter(l=>l.length>7&&!/^(kính gửi|căn cứ|nơi nhận)/i.test(l)&&!(/[.;:]\s*$/.test(l)&&/\d\s*(tỷ|triệu|nghìn|đồng|%|người)/i.test(l))&&!/như sau\s*:?$/i.test(l)&&!/^\(?\s*(đvt|đơn vị tính)/i.test(l)&&!/^(mẫu|biểu số|phụ lục)\s*[\d:]/i.test(l));
  const tw=/phụ lục chi|báo cáo|bảng|biểu|danh sách|danh mục|tổng hợp|thống kê|kế hoạch|kết quả|tình hình|theo dõi|quân số|kinh phí|thiết bị|vật tư|lịch|sổ/i;
  const hit=cand.map((l,q)=>[l,(tw.test(l)?3:0)+(l===l.toLocaleUpperCase('vi')?1:0)+Math.min(l.length,80)/80+q*.02+(ORG.test(l)&&l.length<34&&!tw.test(l)?-3:0)]).sort((a,b)=>b[1]-a[1]);
  if(hit.length&&hit[0][1]>1.2)title=hit[0][0];
  if(/^báo cáo$/i.test(title)||!title)title=(cand.find(l=>l!==title&&tw.test(l)&&l.length>9)||'');
  if(!title){const l=cand.filter(l=>l.length>15&&l.length<160&&!money(l)||/^.{12,}(đvt|đơn vị)/i.test(l)).sort((a,b)=>b.length-a.length)[0];if(l&&!(ORG.test(l)&&l.length<34))title=l}
  if(!title&&ctx.text){const t=String(ctx.text).split('\n').map(S).filter(Boolean).slice(0,20),q=t.findIndex(l=>/^báo cáo$/i.test(l));if(q>=0&&t[q+1]&&t[q+1].length<160)title=t[q+1]}
  title=title.replace(/[\s,;(–-]*(đvt|đơn vị( tính)?)\s*[:.].*$/i,'').trim();
  const sheet=ctx.sheet&&!/^(sheet|bảng|trang|table)\s*\d*$|^(nhận dạng|bảng pdf)$/i.test(ctx.sheet)?ctx.sheet:'';
  const fname=(ctx.file||'').replace(/\.\w+$/,'').replace(/[_\-]+/g,' ');
  let byFile=false;if(!title||(/^\S+$/.test(title))){byFile=!(sheet&&sheet.length>5);title=byFile?title||fname:sheet}
  // 3. dữ liệu
  const raw=[];let k=e,gap=0;
  for(;k<R.length;k++){const r=R[k],n=filled(r);if(!n){gap++;if(gap>=2&&k+1<R.length){let q=k+1;while(q<R.length&&!filled(R[q]))q++;if(q>=R.length)break;if(filled(R[q])<2||headerAt(R,q,mg)>=2.4)break}continue}
    const t0=r.map(S).find(Boolean),q=nd(t0);
    if(SIGN.test(q)&&rowN(r)<2)break;if(idxRow(r)&&raw.length===0)continue;
    if(raw.length&&rowN(r)===0&&n>=3&&headerAt(R,k,mg)>=4)break; // bảng khác ngay bên dưới
    if(gap&&n===1&&rowN(r)===0&&raw.length&&(tw.test(t0)||/^(bảng|biểu|[ivx]+\.|\d+\.)/i.test(t0))&&t0.length>9){let z=k+1;while(z<R.length&&z<k+6&&!(headerAt(R,z,mg)>=2.4))z++;if(z<k+6&&z<R.length)break}
    gap=0;raw.push({r,k})}
  const end=Math.max(k,e+1);if(!raw.length)return null;
  // ô gộp dọc trong phần dữ liệu (một đơn vị nhiều dòng): điền tiếp xuống
  mg.forEach(m=>{if(m.s.r>=e&&m.e.r>m.s.r&&m.s.c===m.e.c){const v=(R[m.s.r]||[])[m.s.c];if(typeof v==='string'&&v)for(let q=m.s.r+1;q<=m.e.r;q++)if(R[q]&&!S(R[q][m.s.c]))R[q][m.s.c]=v}});
  // 4. kiểu cột
  const live=cols.filter(x=>raw.some(o=>S(o.r[x.c]))||x.name);
  live.forEach(x=>{const v=raw.map(o=>o.r[x.c]).filter(c=>S(c)&&!DASH.test(S(c))),n=v.filter(c=>toN(c)!=null).length,t=nd(x.name);x.n0=v.length;
    x.t=!v.length?'e':n>=v.length*.6?'n':'t';
    if(TT.test(t))x.t='i';else if((!x.name||/^(muc|so|ma|ma so|khoan|ma muc|ky hieu)$/.test(t))&&x===live[0]&&v.every(c=>/^\d{1,3}(\.\d+)*\.?$|^[A-Z]{1,4}$|^[-+*]$/.test(S(c))))x.t='i';
    else if(x.t==='n'&&(/so dien thoai|\bsdt\b|dien thoai|so tai khoan|ma so|so hieu|cccd|cmnd|\bma\b|so ho so|bien so|nam sinh|nam san xuat|nam su dung|nam sx|ngay|so hop dong|so hd\b|so qd|thoi gian|namsx|nhap ngu/.test(t)&&!/so ngay/.test(t)))x.t='t';
    else if(x.t==='n'&&!/nam/.test(t)&&false)x.t='t';
    x.pct=x.t==='n'&&(/ty le|ti le|%|ty trong|so sanh/.test(t)||v.filter(c=>/%$/.test(S(c))).length>v.length/2);
    x.avg=x.t==='n'&&/don gia|binh quan|trung binh|\bbq\b|diem\b|he so|\btuoi\b|muc luong|xep hang|xep loai|thu hang/.test(t)});
  const C=live.filter(x=>x.t!=='e'&&(x.name||x.n0>raw.length*.3));C.forEach(x=>{if(!x.name)x.name=x.t==='i'?'TT':`Cột ${x.c+1}`});
  const seen={};C.forEach(x=>{const n=x.name;seen[n]=(seen[n]||0)+1;if(seen[n]>1)x.name=`${n} (${seen[n]})`});
  if(C.filter(x=>x.t!=='i').length<2)return null;
  // 5. cột nội dung chính
  const tt=C.find(x=>x.t==='i'),txt=C.filter(x=>x.t==='t'&&x.name&&!/^ghi chu/.test(nd(x.name)));
  const role=x=>{const q=canon(x.name);if(/^(dvt|don vi tinh)/.test(nd(x.name)))return 'dvt';const v=raw.map(o=>S(o.r[x.c])).filter(Boolean),u=v.filter(z=>unitInfo(z).name||ORG.test(z)&&z.length<60).length;
    if(q.w.includes('donvi')&&!q.w.includes('ten')&&v.some(z=>z.length>5))return 'unit';if(q.w.includes('donvi')&&v.every(z=>z.length<=6))return u>v.length/2?'unit':'dvt';if(v.length&&u>=v.length*.6)return 'unit';return 'item'};
  txt.forEach(x=>x.role=role(x));
  const unitC=txt.find(x=>x.role==='unit'),itemC=txt.find(x=>x.role==='item'&&/ten|hoten/.test(canon(x.name).w.join(' ')))||txt.find(x=>x.role==='item'&&(!unitC||x.c<=unitC.c+1&&x.n0>raw.length*.6))||null;
  let key=itemC||unitC,keyT=itemC?'item':'unit';
  if(itemC&&unitC&&unitC.c<itemC.c){const d=new Set(raw.map(o=>nd(o.r[unitC.c])).filter(Boolean)).size,di=raw.filter(o=>S(o.r[itemC.c])).length;if(d>=raw.length*.8&&!/ten|hoten/.test(canon(itemC.name).w.join(' '))){key=unitC;keyT='unit'}}
  if(!key){const x=C.find(z=>z.t!=='i');if(!x)return null;key=x;keyT='item'}
  // 6. phân loại từng dòng
  const NC=C.filter(x=>x.t==='n'),rows=[];
  raw.forEach(({r,k})=>{
    const cell=C.map(x=>{const v=r[x.c];if(x.t==='n'){const n=toN(v);return n!=null?n:DASH.test(S(v))?null:S(v)}return S(v)});
    const T1=S(r[key.c])||txt.map(x=>S(r[x.c])).find(Boolean)||'',t=tt?S(r[tt.c]).replace(/[.)]$/,''):'',nn=NC.filter(x=>toN(r[x.c])!=null).length,lab=T1||S(r.find(c=>S(c)&&toN(c)==null));
    const o={v:cell,k,tt:t,name:T1||lab,nn,ty:'d'};
    if(TOT.test(nd(lab))||TOT.test(nd(t))||(!T1&&TOT.test(nd(r.map(S).find(Boolean)||''))))o.ty='tot';
    else if(!nn&&NC.length&&filled(r)<=2)o.ty='sec';
    else if(!T1&&(!nn||!t&&NC.every(x=>!toN(r[x.c]))))return;
    else if(!T1&&nn&&!tt&&rows.length)o.ty='tot0';
    else if(/^(trong do|bao gom)\b/.test(nd(T1)))o.ty='sub';
    rows.push(o)});
  // chữ cái, số La Mã là dòng nhóm khi bên dưới có dòng đánh số thường
  const arab=o=>/^\d{1,4}$/.test(o.tt);
  const lvl=o=>LET.test(o.tt)?1:ROMAN.test(o.tt)?2:/^[IVX]+(\.\d+)+$/.test(o.tt)?2.2:/^\d{1,4}$/.test(o.tt)?3:/^\d+(\.\d+)+$/.test(o.tt)?3+o.tt.split('.').length-1:/^[-+*•]$/.test(o.tt)||(!o.tt&&/^[-+•*–]\s*\S/.test(o.name))?9:0;
  rows.forEach((o,q)=>{if(o.ty==='d'||o.ty==='sec')o.lv=lvl(o)});
  // dấu * đứng trước các dòng đánh số 1, 2, 3 là tiểu nhóm, không phải dòng "trong đó"
  const star=rows.filter((o,q)=>o.lv===9&&/^[*•]$/.test(o.tt)&&rows[q+1]&&rows[q+1].lv===3&&rows[q+1].tt==='1').length>0;
  const numJ=C.map((x,j)=>j).filter(j=>C[j].t==='n'&&!C[j].pct&&!C[j].avg),near=(a,b)=>Math.abs(a-b)<=Math.abs(b)*.002+.6;
  if(star)for(let q=0;q<rows.length;q++){const o=rows[q];if(o.lv!==9||!/^[*•]$/.test(o.tt))continue;
    // các dòng * liền sau một dòng đánh số mà cộng lại bằng dòng đó thì là chi tiết của nó
    const p=rows[q-1];if(p&&p.lv===3){const L=[];for(let z=q;z<rows.length&&rows[z].lv===9;z++)L.push(rows[z]);const cs=numJ.filter(j=>isN(p.v[j])&&p.v[j]);
      if(cs.length&&cs.filter(j=>near(L.reduce((a,b)=>a+(isN(b.v[j])?b.v[j]:0),0),p.v[j])).length>=cs.length*.6){q+=L.length-1;continue}}
    o.lv=2.5}
  rows.forEach((o,q)=>{if(o.ty!=='d'||!o.lv)return;const kids=[];for(let z=q+1;z<rows.length;z++){const b=rows[z];if(b.ty==='tot'||b.ty==='tot0')break;if(b.ty!=='d'&&b.ty!=='sec')continue;if(b.lv&&b.lv<=o.lv)break;if(b.lv||o.lv<3)kids.push(b)}
    if(!kids.length){if(o.lv===2.5&&!o.v.some((v,j)=>C[j].t==='n'&&isN(v)&&v))o.ty='g';return}
    if(kids.every(b=>b.lv===9)&&o.nn){ // gạch đầu dòng dưới một dòng có số: chỉ là "trong đó"
      kids.forEach(b=>b.ty='sub');return}
    // dòng có số mà các dòng con để trống ở cột đó: giữ dòng này, các dòng con chỉ để tham khảo
    if(o.lv>=3&&numJ.some(j=>isN(o.v[j])&&o.v[j]&&!kids.some(b=>isN(b.v[j])))&&kids.every(b=>b.ty==='d')){kids.forEach(b=>b.ty='sub');return}
    if(kids.some(b=>b.lv>o.lv&&b.lv<9)||o.lv<3)o.ty='g'});
  // dòng không đánh số mà bằng tổng các dòng ngay dưới: dòng nhóm
  if(tt)rows.forEach((o,q)=>{if(o.ty!=='d'||o.tt||o.lv)return;const kids=[];for(let z=q+1;z<rows.length&&rows[z].ty==='d'&&rows[z].tt;z++)kids.push(rows[z]);if(kids.length<2)return;
    const cs=NC.filter(x=>!x.pct&&!x.avg),ok=cs.filter(x=>{const j=C.indexOf(x);return isN(o.v[j])&&o.v[j]!==0}),eq=ok.filter(x=>{const j=C.indexOf(x);return Math.abs(kids.reduce((a,b)=>a+(isN(b.v[j])?b.v[j]:0),0)-o.v[j])<=Math.abs(o.v[j])*.002+.6});if(!o.nn||(ok.length&&eq.length>=ok.length*.6))o.ty='g'});
  let sec='';rows.forEach(o=>{if(o.ty==='g'||o.ty==='sec'){if(!o.lv||o.lv<=2||!sec)sec=o.name;else sec=o.name}o.sec=o.ty==='d'?sec:''});
  // bảng chỉ có một dòng cộng không tên ở cuối
  const D=rows.filter(o=>o.ty==='d'&&(o.name||o.nn));
  if(!D.length)return null;
  // 7. đơn vị tính tiền tệ
  const unit0=dvtOf(lines.slice(-6))||dvtOf(lines)||null;
  C.forEach(x=>{if(x.t!=='n'||x.pct)return;const own=money((x.name.match(/\(([^)]*)\)/g)||[]).join(' ')),q=canon(x.name).w.join(' ');
    if(!own&&/\((m2|m3|m²|m³|m|km|ha|tấn|kg|người|ngày|gói|cái|chiếc|công|%)\)/i.test(x.name)){x.m=null;x.money=false;return}
    const m=/giatri|kinhphi|doanhthu|tien|von\b|chi phi|luong|thu nhap|nguyengia|dongia|loi nhuan|nop|giaingan|quyettoan|du toan|thue|cong no|no phai|gia tri|hopdong/.test(q)&&(!/soluong|quanso|laodong|khoiluong|so nguoi/.test(q)||/giatri|doanhthu|kinhphi/.test(q));
    x.m=own||((m||unit0&&!/soluong|quanso|laodong|khoiluong|comat|vang|bienche|nguoi|so goi|so cong trinh|ngay|gio/.test(q+' '+nd(x.name)))?unit0:null);x.money=!!x.m||m});
  const tab={title:title.replace(/\s+/g,' ').trim(),sheet:ctx.sheet||'',file:ctx.file||'',path:ctx.path||ctx.file||'',kind:ctx.kind||'Excel',mtime:ctx.mtime||0,cols:C,rows,h,end,key:C.indexOf(key),keyT,unitCol:unitC&&unitC!==key?C.indexOf(unitC):-1,ttCol:tt?C.indexOf(tt):-1,unit:unit0,lines,byFile,blank:live.filter(x=>x.t==='e'&&x.name).length};
  tab.per=period(title,...lines.filter(l=>l!==title&&!/^căn cứ|^theo |ngày .* tháng/i.test(l)),sheet,fname,...(ctx.path||'').split('/').slice(0,-1).reverse());
  tab.org=orgOf(ctx,lines.concat(String(ctx.text||'').split('\n').map(S).filter(Boolean).slice(0,8)),title);
  // tiêu đề có năm: đổi thành khoảng cách so với năm của biểu để ghép được với biểu của năm khác
  C.forEach(x=>{x.q=canon(x.name);x.qy=tab.per&&tab.per.y?canon(x.name,tab.per.y):x.q});
  turnTwo(tab)||turnAcross(tab);ratios(tab);tab.checks=checkTotals(tab);
  return tab;
}
/* đơn vị xếp theo cột, mỗi đơn vị có nhiều chỉ tiêu (KH, TH): trải thành dòng nội dung - đơn vị */
function turnTwo(t){
  if(t.keyT!=='item')return false;const nc=t.cols.filter(x=>x.t==='n'),two=nc.filter(x=>x.p.length>1&&(unitInfo(x.p[0]).name||ORG.test(x.p[0])&&x.p[0].length<40&&!/kế hoạch|thực hiện|tổng/i.test(x.p[0])));
  const us=[...new Set(two.map(x=>x.p[0]))],sub=x=>x.p.slice(1).join(' – '),ss=[...new Set(two.map(sub))];
  if(us.length<2||ss.length<2||two.length<nc.length*.6||two.length!==us.length*ss.length)return false;
  const ix=x=>t.cols.indexOf(x),D=t.rows.filter(o=>o.ty==='d'),keep=t.cols.filter(x=>x.t==='t');
  const rows=[];us.forEach(u=>D.forEach(o=>{const v=ss.map(s=>{const c=two.find(x=>x.p[0]===u&&sub(x)===s);return o.v[ix(c)]});if(v.some(isN))rows.push({...o,v:[...keep.map(x=>o.v[ix(x)]),u,...v],nn:v.filter(isN).length,cc:u})}));
  if(!rows.length)return false;const key=t.cols[t.key],mk=(name,x)=>({...x,name,p:[name],q:canon(name),qy:t.per&&t.per.y?canon(name,t.per.y):canon(name)});
  t.cols=[...keep,{c:-1,name:'Đơn vị',t:'t',role:'unit',n0:rows.length,p:['Đơn vị'],q:canon('Đơn vị'),qy:canon('Đơn vị')},...ss.map(s=>mk(s,two.find(x=>sub(x)===s)))];
  t.rows=rows;t.key=t.cols.indexOf(key);t.unitCol=keep.length;t.ttCol=-1;t.turned=true;return true;
}
/* đơn vị xếp theo cột: xoay lại để mỗi đơn vị là một dòng */
function turnAcross(t){
  if(t.keyT!=='item')return;const nc=t.cols.map((x,j)=>j).filter(j=>t.cols[j].t==='n');
  const un=nc.filter(j=>{const n=t.cols[j].name;return unitInfo(n).name||ORG.test(n)&&n.length<40&&!/kế hoạch|thực hiện|tỷ lệ/i.test(n)});
  if(un.length<3||un.length<nc.length*.6)return;
  const D=t.rows.filter(o=>o.ty==='d');if(D.length>40)return;
  const names=[...new Set(D.map(o=>o.name))];if(names.length!==D.length)return;
  const dv=t.cols.findIndex(x=>x.role==='dvt'),u0=t.unit;
  const cols=[{c:0,name:'Đơn vị',t:'t',role:'unit',n0:un.length}].concat(D.map((o,i)=>{const du=dv>=0?o.v[dv]:'',nm=o.name.replace(/^[-+•]\s*/,'')+(o.sec?` – ${o.sec}`:''),m=money(du)||(!du&&u0&&!/quan so|so luong|nguoi/.test(nd(nm))?u0:null),p=/%|ty le/.test(nd(du+' '+nm));return {c:i+1,name:nm,t:'n',n0:un.length,pct:p,avg:/binh quan|don gia/.test(nd(nm)),m:p?null:m,money:!!m,line:o.k}}));
  t.rows=un.map((j,i)=>({v:[t.cols[j].name].concat(D.map(o=>o.v[j])),k:D[0].k,cc:t.cols[j].c,tt:String(i+1),name:t.cols[j].name,nn:D.length,ty:'d',sec:''}));
  t.cols=cols;t.key=0;t.keyT='unit';t.unitCol=-1;t.ttCol=-1;t.turned=true;
  cols.forEach(x=>{x.q=canon(x.name);x.qy=t.per&&t.per.y?canon(x.name,t.per.y):x.q});
}
/* cột tỷ lệ: tìm hai cột tạo ra nó, để dòng cộng tính lại đúng thay vì cộng tỷ lệ */
function ratios(t){
  const D=t.rows.filter(o=>o.ty==='d'),N=t.cols.map((x,j)=>j).filter(j=>t.cols[j].t==='n'&&!t.cols[j].pct);
  t.cols.forEach((x,j)=>{if(!x.pct)return;let best=null;
    for(const a of N)for(const b of N){if(a===b)continue;let n=0,ok1=0,ok2=0;for(const o of D){const p=o.v[j],A=o.v[a],B=o.v[b];if(!isN(p)||!isN(A)||!isN(B)||!B)continue;n++;const q=A/B;if(Math.abs(q*100-p)<=Math.max(.6,Math.abs(p)*.01))ok1++;if(Math.abs(q-p)<=Math.max(.006,Math.abs(p)*.01))ok2++}
      if(n>=2&&Math.max(ok1,ok2)>=n*.7){const s=Math.max(ok1,ok2)/n-Math.abs(a-b)*.001-(b>a?.0005:0);if(!best||s>best.s)best={a,b,k:ok1>=ok2?100:1,s}}}
    if(best)x.ratio=best;
    else{const v=D.map(o=>o.v[j]).filter(isN);x.k1=v.length&&Math.max(...v.map(Math.abs))<=3?1:100}});
}
/* dòng cộng của tệp có khớp các dòng chi tiết không */
function checkTotals(t){
  const out=[],D=t.rows.filter(o=>o.ty==='d'),G=t.rows.filter(o=>o.ty==='g'),tot=t.rows.filter(o=>o.ty==='tot'||o.ty==='tot0');if(!tot.length||!D.length)return {has:false,bad:out};
  // dòng cộng gần cuối hoặc đầu bảng là tổng chung; các dòng cộng khác là cộng nhóm
  const T=tot.length===1?tot[0]:tot.slice().sort((a,b)=>score(b)-score(a))[0];
  function score(o){return t.cols.reduce((a,x,j)=>a+(x.t==='n'&&!x.pct&&!x.avg&&isN(o.v[j])?Math.abs(o.v[j]):0),0)}
  t.cols.forEach((x,j)=>{if(x.t!=='n'||x.pct||x.avg)return;const v=T.v[j];if(!isN(v))return;const s=D.reduce((a,o)=>a+(isN(o.v[j])?o.v[j]:0),0);if(Math.abs(s-v)>Math.max(.6,Math.abs(v)*.0005))out.push({j,name:x.name,tot:v,sum:s})});
  return {has:true,row:T.k,bad:out};
}
root.BANG={tables,checkTotals,canon,colSim,period,money,toN,isN,S,nd,ORG,niceOrg,orgOf,TOT};
})(typeof window!=='undefined'?window:globalThis);
