/* Lấy số liệu nằm trong lời văn (báo cáo, công văn không có bảng), không cần mạng.
   Mỗi số gắn với chỉ tiêu, đơn vị báo cáo, kỳ, đơn vị tính và câu gốc.
   Không đoán: số chưa rõ nghĩa được đánh dấu để người dùng xác nhận, số không dùng có ghi lý do. */
(function(root){
const B=()=>root.BANG,BM=()=>root.BM07;
/* bỏ dấu nhưng giữ nguyên độ dài để vị trí khớp với câu gốc */
const f1=c=>{const b=c.normalize('NFD')[0];return b==='đ'||b==='Đ'?'d':b.toLowerCase()};
const fold=s=>Array.from(s,f1).join('');
const lo=s=>Array.from(s,c=>{const l=c.toLocaleLowerCase('vi');return l.length===c.length?l:c}).join('');   // chữ thường, giữ dấu, giữ độ dài
const clean=s=>String(s||'').normalize('NFC').replace(/[\u00a0\u2000-\u200b\t]/g,' ').replace(/[“”]/g,'"').replace(/[–—−]/g,'–');
const lc=s=>/^.[\p{Lu}\d]/u.test(s)?s:s.charAt(0).toLocaleLowerCase('vi')+s.slice(1);
const cap=s=>s?s.charAt(0).toLocaleUpperCase('vi')+s.slice(1):s;

/* ---------- từ vựng ---------- */
const MONEY=/^\s*(nghin ty|ngan ty|ty|trieu|nghin|ngan)?(\s*(dong(?! chi)|vnd))?(?![a-z])|^\s*(trd|tr\.? ?d|trieu d)(?![a-z])/;
const MK={'nghin ty':1e12,'ngan ty':1e12,ty:1e9,trieu:1e6,nghin:1e3,ngan:1e3};
const PEOPLE='dong chi|d\\/c|luot nguoi|luot dong chi|nguoi|can bo|chien si|lao dong|cong nhan|hoc vien|hoc sinh|sinh vien|nhan vien|si quan|qncn|dang vien|doan vien|quan nhan|ky su';
const THING='cong trinh|hang muc|goi thau|goi|du an|hop dong|lop|vu|cuoc|buoi|xe may|xe|may|dau xe|chiec|cai|bo|luot|don vi|dau moi|van ban|sang kien|de tai|tap the|ca nhan|giay khen|bang khen|chi bo|dang bo|tin|bai|ngay cong|ho so|to trinh|phuong an|phong|nha|km2|km|ha|m2|m3|m²|m³|met khoi|met vuong|met|m|tan|kg|lit|kwh|qua dan|qua bom|qua|vat no|diem|dot|suat|phan qua|noi dung|nhiem vu|y kien|bien ban|mui|to|doi|tram|cau|coc';
const UNIT=new RegExp('^\\s*('+PEOPLE+'|'+THING+')(?![a-z0-9²³])');
/* chỉ tiêu quen thuộc: tìm được thì lấy tên chỉ tiêu từ đây */
const KNOW=/(?<![a-z])(tong )?(gia tri (san xuat|san luong|san pham do dang|san xuat do dang|do dang|thuc hien|khoi luong|trung thau|hop dong|thanh toan|nghiem thu|quyet toan|giai ngan|xay lap|da ky|con lai|thanh ly|nguyen gia|tai san)|san luong|gtsx|doanh thu|quan so|kinh phi|loi nhuan|nop ngan sach|thu nhap|giai ngan|von (dau tu|chu so huu|vay|dieu le)|cong no|no (phai thu|phai tra|dong|qua han|bao hiem)|tien luong|quy luong|chi phi|thu hoi von|ton kho|tong muc dau tu|muc dau tu|tong du toan|du toan|gia goi thau|gia trung thau|gia tri|dien tich|khoi luong|nang suat|ty le|he so|so luong)(?![a-z])/g;
const PLAN=/(ke hoach|chi tieu( duoc)?( giao)?|muc tieu|phan dau|duoc giao|tren giao|cap tren giao|(^|\s)kh)(?![a-z])/;
const DONE=/(thuc hien|dat duoc|dat|hoan thanh|uoc dat|uoc|da giai ngan|da chi|da nop)(?![a-z])/;
const DELTA=/(?:^|[\s,(])((?:tăng|giảm|cao hơn|thấp hơn|nhiều hơn|ít hơn|vượt|thiếu|hụt|chênh lệch|lệch|tiết kiệm)( thêm| lên| so với [^,;]{2,40}| là)?)\s*(khoảng|gần|trên|hơn)?\s*\(?\s*$/;
const APPROX=/(?<!\p{L})(khoảng|gần|hơn|trên|dưới|xấp xỉ|chừng|tầm|tối thiểu|tối đa|ít nhất|không quá|lên đến)\s*$/u;
/* từ đệm ở đầu và cuối cụm trước con số */
const LEAD=/^(?:[\s,.:;"'()+*•–-]|(?:trong đó|trong|đến nay|hiện nay|hiện|tính đến|đến|các|toàn|đã|được|có(?! mặt)|là|đạt được|đạt|ước|bao gồm|gồm|và|với|cùng với|ngoài ra|đồng thời|bên cạnh đó|cụ thể|về|của|tại|do|nhằm|theo|tiếp tục|nay|là do|mà|thì|còn(?! lại)|riêng|kết quả|trong kỳ|báo cáo|từ đầu năm( đến nay)?|cùng kỳ|như sau|cả|tổ chức|tiến hành|triển khai|bố trí|thực hiện được|một số|mỗi|so với|chung|điều động|huy động|phấn đấu|mục tiêu|yêu cầu|dự kiến|kế hoạch(?= (giá trị|doanh thu|sản lượng|lợi nhuận|nộp|thu)))(?!\p{L}))+/u;
const TAIL=/(?:[\s,.:;"'(–-]|(?<!\p{L})(?:là|đạt được|đạt|được|có|ước|ước đạt|thực hiện|thực hiện được|hoàn thành|gồm|bao gồm|với|bằng|khoảng|gần|hơn|trên|dưới|xấp xỉ|tối thiểu|lên đến|đến|lên|tương đương|tương ứng|chiếm|của|tại|trong|năm|kỳ|số tiền|tổng cộng|cộng|được giao|cả|hiện có|hiện nay|hiện|vẫn|chỉ|kế hoạch|chỉ tiêu|phấn đấu|mục tiêu|dự kiến|ước tính|này|đó|thu được|theo|cho|và|cả năm|trong năm|trong tháng|trong kỳ|trong quý|trong tuần|đã))+$/u;
const ATTR=/^(co mat|hien dien|vang|nghi|phep|om|di hoc|hoc|cong tac|di vien|tranh thu|nam|nu|si quan|qncn|quan nhan|cong nhan|vien chuc|lao dong|bien che|xay lap|ra pha|ro pha|bom min|tu van|san xuat|kinh doanh|dich vu|thuong mai|khac|trong q|ngoai q|trong quan doi|ngoai quan doi|von|ngan sach|chuyen tiep|khoi cong|gia tri|dau tu|mua sam|nguon|tien luong|dien|huan luyen|hanh chinh|van phong|doi|con lai|hien co|khoi|khoe|sinh hoat|nop|thu(?! gom| hoi| nhap| duoc)|chi|tam ung|thanh toan|quyet toan|nghiem thu|luy ke|loai|chat luong|xe|may|nuoc|bao hiem)(?![a-z])/;

/* ---------- đơn vị nêu trong câu ---------- */
const OP='công ty cổ phần|công ty cp|công ty tnhh một thành viên|công ty tnhh mtv|công ty tư vấn|công ty|cty cp|cty|ban điều hành dự án|ban điều hành|ban đhda|ban|trung tâm|tt|xí nghiệp|chi nhánh|cn|nhà máy|công trường|ct|đội|tiểu đoàn|đại đội|trung đoàn|lữ đoàn|sư đoàn|phòng|khoa|xưởng|tổ|trạm|khối|văn phòng';
const ORX=new RegExp('(?<![\\p{L}\\d]|tổng )('+OP+')((?:\\s+(?:(?:Xây dựng|Xây lắp|Tư vấn|Thành An|ĐHDA|TNHH|MTV|CP|thi công số|số|sản xuất|công trình|giáo dục|xuất khẩu)|[\\p{Lu}Đ][\\p{L}]*|\\d[\\dA-Z.]*[A-Z]?|[A-Z]\\d+))+)','giu');
const LOWOK=/^(xây dựng|xây lắp|tư vấn|thi công số|số|sản xuất|công trình|giáo dục|xuất khẩu)$/i;
function orgs(s0){
  // khối quốc hiệu nằm cùng dòng với tên đơn vị
  const s=s0.replace(/C[ỘO]NG\s+H\S{1,3}A\s+X.*$|Đ[ộo]c l[ậa]p\s*[-–].*$/,m=>' '.repeat(m.length));
  const o=[];ORX.lastIndex=0;let m;
  while((m=ORX.exec(s))){
    // cờ i làm chữ thường cũng khớp: chỉ giữ các từ viết hoa hoặc có số
    const w=m[2].match(/\s+\S+/g)||[];let keep='',i=0;for(;i<w.length;i++){const t=w[i].trim().replace(/[,;:.)]+$/,'');if(/^[\p{Lu}Đ\d]/u.test(t)||LOWOK.test(t)&&w[i+1]&&/^\s+[\p{Lu}\d]/u.test(w[i+1])||/^(dựng|lắp|vấn)$/.test(t)&&i&&/^(xây|tư)$/i.test(w[i-1].trim()))keep+=w[i];else break}
    keep=keep.replace(/[,;:.)\s]+$/,'');if(!keep.trim()){ORX.lastIndex=m.index+m[1].length;continue}
    // "Đội 5 người": số đi liền đơn vị tính là số liệu, không phải tên
    const end=m.index+m[1].length+keep.length,aft=fold(s.slice(end));
    if(/\d$/.test(keep)&&!/[A-Z]\d*$/.test(keep.trim())&&(UNIT.test(aft)||/^\s*(ty|trieu|%|dong)/.test(aft))&&!/^\s*(cong nhan|can bo|chien si|si quan|dau xe)/.test(aft)){const k2=keep.replace(/\s*\d+$/,'');if(!k2.trim()){ORX.lastIndex=m.index+m[1].length;continue}keep=k2}
    const raw=m[1]+keep,isBare=/^(đội|tổ|phòng|khối|ct|cn|tt|ban)$/i.test(m[1]);
    const u=BM().unitInfo(raw);let name=u.name&&!/^Công trường trực/.test(u.name)?u.name:B().niceOrg(raw);
    o.push({i:m.index,e:m.index+raw.length,name,known:!!u.name,sub:isBare&&!u.name});ORX.lastIndex=m.index+raw.length}
  const t=lo(s).match(/toàn (tổng công ty|binh đoàn)/);if(t)o.push({i:t.index,e:t.index+t[0].length,name:t[1][0]==='t'?'Toàn Tổng công ty':'Toàn Binh đoàn',known:false});
  return o.sort((a,b)=>a.i-b.i);
}

/* ---------- số ---------- */
function val(t){ // số viết kiểu Việt Nam
  if(/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(t))return {v:+t.replace(/\./g,'').replace(',','.'),d:(t.split(',')[1]||'').length};
  if(/^\d{1,3}(,\d{3}){2,}$/.test(t))return {v:+t.replace(/,/g,''),d:0,odd:1};
  if(/^\d+,\d+$/.test(t))return {v:+t.replace(',','.'),d:t.split(',')[1].length,odd:/^\d{1,3},\d{3}$/.test(t)};
  if(/^\d+\.\d{1,2}$/.test(t))return {v:+t,d:t.split('.')[1].length,odd:1};
  if(/^\d+$/.test(t))return {v:+t,d:0};return null}
const BEFORE=/(?<!\p{L})(ngày|tháng|năm|quý|tuần|điều|khoản|phụ lục|biểu|biểu số|bảng|lần thứ|lần|thứ|cấp|hạng|quốc lộ|ql|đường|tỉnh lộ|tầng|lô|khu|gói thầu số|gói số|giai đoạn|đợt|khóa|khoá|phiên|mẫu|bm|công văn|quyết định|nghị quyết|thông tư|chỉ thị|nghị định|km|zone|tọa|đại|chương|số hiệu|ký hiệu|mst|sđt|điện thoại|fax|tk|trang|phòng số|q|t|n|vòng|nhóm|loại|hình|mục|lớp số|bậc|hệ số lương)\s*[.:]?\s*$/u;
function numbers(s,F){
  const G=lo(s),o=[],rx=/(?<![\w.,²³])(\d[\d.,]*\d|\d)(?![\w])/g;let m;
  while((m=rx.exec(F))){
    let t=m[1],i=m.index,e=i+t.length;const v=val(t);if(!v){o.push({i,e,bad:1,t});continue}
    const pre=F.slice(0,i),aft=F.slice(e),gp=G.slice(0,i);
    const own=/(quan so|tong so|cong so|hien so)\s*[:]?\s*$/.test(pre);
    if(!own&&!/^\s*(%|(ty|trieu|nghin ty)(?![a-z])|dong(?! chi)(?![a-z]))/.test(aft)&&!(/(ngày|tháng|năm|quý|tuần)\s*:\s*$/.test(gp))&&(BEFORE.test(gp)||/(?:^|[^a-z])so\s*[:.]?\s*$/.test(pre)))continue;            // ngày, số hiệu, số thứ tự
    if(/^\s*[\/.-]\s*\d{1,2}\s*[\/.-]\s*(20)?\d\d(?!\d)/.test(aft)||/^\s*\/\s*(19|20)\d\d(?![\d.,])/.test(aft)||/^[\/-]+\s*[a-z]{1,}[a-z-]*(?![a-z])/.test(aft)&&!/^\/(nguoi|thang|nam|ngay|m2|m3|ca)/.test(aft))continue; // ngày tháng, số văn bản
    if(/[\/-]\s*$/.test(pre)&&/\d\s*[\/-]\s*$/.test(pre)&&!(o.length&&o[o.length-1].slash===i))continue;
    if(/^(19|20)\d\d$/.test(t)&&!UNIT.test(aft)&&!/^\s*(ty|trieu|dong)/.test(aft))continue;
    if(/^\s*(thang|ngay|gio|phut|tuan|nam|quy)(?![a-z])/.test(aft)&&!/^\s*ngay cong/.test(aft))continue;
    if(/^\s*[.)]\s/.test(aft)&&!pre.trim())continue;                                          // số thứ tự đầu dòng
    if(/^\s*(la ma|x\s*\d)/.test(aft))continue;
    o.push({i,e,t,v:v.v,d:v.d,odd:v.odd});
    const sl=aft.match(/^\s*\/\s*(?=\d)/);if(sl)o[o.length-1].next=o[o.length-1].e+sl[0].length;
    if(o.length)o.slash=0;const L=o[o.length-1];if(L.next!=null)o.push({slash:L.next,ghost:1});
  }
  const k=[];for(const x of o){if(x.ghost)continue;k.push(x)}
  // cặp thực hiện / kế hoạch: 120,5/200 tỷ đồng
  for(let i=0;i<k.length;i++)if(k[i].next!=null){const b=F.slice(k[i].next).match(/^(\d[\d.,]*\d|\d)(?![\w])/),v=b&&val(b[1]);if(v){const e=k[i].next+b[1].length;k[i].pair={v:v.v,d:v.d,t:b[1],i:k[i].next};k[i].e=e;while(k[i+1]&&k[i+1].i<e)k.splice(i+1,1)}}
  // đơn vị tính
  for(let i=0;i<k.length;i++){const x=k[i];if(x.bad)continue;const a=F.slice(x.e);let u;
    if((u=a.match(/^\s*%/))){x.pct=1;x.ue=x.e+u[0].length;continue}
    u=a.match(MONEY);if(u&&u[0].trim()){const big=u[1],kk=u[4]?1e6:big?MK[big]:1;x.k=kk;x.ue=x.e+u[0].length;const dg=/(dong|vnd|trd|d)\s*$/.test(u[0]);x.half=!dg&&!u[4];
      // 12 tỷ 500 triệu đồng
      const nx=k[i+1];if(nx&&!nx.bad&&nx.pair==null&&/^[\s,]*$/.test(F.slice(x.ue,nx.i))&&!/,/.test(F.slice(x.ue,nx.i))){const w=F.slice(nx.e).match(MONEY);if(w&&w[1]&&MK[w[1]]<kk&&kk>1){x.v=(x.v*kk+nx.v*MK[w[1]])/kk;x.d=Math.max(3,x.d);x.e=nx.e;x.ue=nx.e+w[0].length;x.half=0;k.splice(i+1,1)}}
      const r=F.slice(x.ue).match(/^\s*\/\s*(nguoi|thang|nam|ngay|m2|m3|ca|goi|cong trinh)(\s*\/\s*(thang|nam|ngay))?/);if(r){x.rate=r[0].replace(/\s/g,'');x.ue+=r[0].length}
      continue}
    u=a.match(UNIT);if(u){x.unit=u[1];x.ue=x.e+u[0].length;continue}
    x.ue=x.e;x.no=1}
  // 45 tỷ đồng/50 tỷ đồng
  for(let i=0;i+1<k.length;i++){const a=k[i],b=k[i+1];if(a.pair||b.pair||a.bad||b.bad||!a.k&&!a.unit||a.pct||b.pct)continue;if(/^\s*\/\s*$/.test(F.slice(a.ue,b.i))&&(a.k||1)===(b.k||1)&&a.unit===b.unit){a.pair={v:b.v,d:b.d,t:b.t,i:b.i};a.e=b.e;a.ue=b.ue;a.half=a.half&&b.half;k.splice(i+1,1)}}
  return k.filter(x=>!x.bad);
}

/* ---------- tách câu ---------- */
const PRE=new RegExp('^('+PEOPLE+')$');
const HEADNO=/^\s*(?:(?:[IVX]{1,5}|[A-HĐ]|\d{1,2}(?:\.\d{1,2})*|[a-zđ])\s*[.)\/]|[-–+*•])\s*/;
const JUNK=/^(chi tieu\s*:?$|cong hoa xa hoi|doc lap|so\s*:|kinh gui|noi nhan|can cu |luu:|- luu|v\/v|kt\.|tl\.|t\/m|bieu mau|mst|dia chi|dien thoai)/;
const ORDER=/^\s*[-+*•]?\s*(can cu|thuc hien|theo|tiep theo|chap hanh)\s+(cong van|chi thi|nghi quyet|quyet dinh|ke hoach so|huong dan|thong bao|menh lenh|cong dien|nghi dinh|thong tu|dien)/;
function split(line){ // cắt câu, giữ vị trí
  const o=[];let a=0;for(let i=0;i<line.length;i++){const c=line[i];if((c==='.'||c===';'||c==='!'||c==='?')&&(i+1>=line.length||/\s/.test(line[i+1]))&&!(c==='.'&&/(^|\s)(tr|TP|Tp|đ|Cty|PGS|TS|ThS|KTS|Q|P|số|KT|TM)$/.test(line.slice(Math.max(0,i-5),i)))){o.push([a,i+1]);a=i+1}}
  if(a<line.length)o.push([a,line.length]);return o.filter(([x,y])=>line.slice(x,y).trim())}
/* PDF, bản scan: một câu bị ngắt thành nhiều dòng */
function unwrap(L){
  const mx=Math.max(20,...L.map(x=>x.length));const o=[];
  L.forEach(l=>{const p=o[o.length-1];if(!l.trim()){o.push('');return}
    if(p&&p.trim()&&!/[.;:!?]\s*$/.test(p)&&!HEADNO.test(l)&&(p._n||p.length)>mx*.62&&!(l===l.toLocaleUpperCase('vi')&&/[A-ZĐ]{4}/.test(l))){o[o.length-1]=p+' '+l.trim()}else o.push(l)});return o}
const titleCase=s=>s===s.toLocaleUpperCase('vi')?s.toLocaleLowerCase('vi').replace(/(^|\s)(gtsx|qđ|hđ|bhxh|bhyt|ttcp)(?=\s|$)/g,a=>a.toLocaleUpperCase('vi')):s;

/* tên chỉ tiêu từ cụm chữ đứng trước con số */
function subject(s,F,a,b,mask){
  let t=s.slice(a,b),f=F.slice(a,b);
  mask.forEach(([x,y])=>{const p=Math.max(0,x-a),q=Math.min(t.length,y-a);if(q>p&&x<b&&y>a){t=t.slice(0,p)+' '.repeat(q-p)+t.slice(q);f=f.slice(0,p)+' '.repeat(q-p)+f.slice(q)}});
  // bỏ kỳ, đơn vị chung
  const wipe=rx=>{let m;const r=new RegExp(rx,'g');while((m=r.exec(f))){if(!m[0])break;t=t.slice(0,m.index)+' '.repeat(m[0].length)+t.slice(m.index+m[0].length);f=f.slice(0,m.index)+' '.repeat(m[0].length)+f.slice(m.index+m[0].length)}};
  wipe('(tinh |tu )?(den )?(het )?(ngay )?\\d{1,2}[\\/.]\\d{1,2}([\\/.](20)?\\d\\d)?(?![\\d.,])');wipe('so \\d+[\\/-][^\\s,;]*');wipe('(trong |cua |ca |den )?(het )?(\\d{1,2} thang( dau| cuoi)?( nam)?( 20\\d\\d)?|(thang|quy|tuan)( nay| thu)? ?(iv|i{1,3}|\\d{1,2})?(?![a-z])([ \\/.-]*(nam )?20\\d\\d)?|nam (truoc|nay|sau|ke hoach|20\\d\\d)( ?[-–] ?20\\d\\d)?|ngay \\d[\\d\\/.-]*)');
  wipe('(cua |toan |tai |o )+(cong ty|don vi|co quan|binh doan|tong cong ty|doanh nghiep|toan quan)(?![a-z])|(?:^|(?<=\\s))(toan |ca )(cong ty|don vi|binh doan|tong cong ty)(?![a-z])|^\\s*(cong ty|don vi)(?= (da|co|dat|thuc hien|hoan thanh|to chuc|duoc|hien))');
  wipe('(cua )?(cac|toan the) (don vi|cong ty|dau moi)( truc thuoc)?(?![a-z])');wipe('\\([^)]*\\)');wipe('(so voi|bang|theo) (cung ky|ke hoach)( (duoc )?giao)?');
  let g=lo(t);const st=()=>{let m=g.match(LEAD);if(m){t=t.slice(m[0].length);f=f.slice(m[0].length);g=g.slice(m[0].length)}
    for(let z=0;z<3;z++){m=g.match(TAIL);if(m&&m[0]){const n=g.length-m[0].length;t=t.slice(0,n);f=f.slice(0,n);g=g.slice(0,n)}}};st();let m;
  let sure=0;KNOW.lastIndex=0;let k,kk=null;while((k=KNOW.exec(f)))if(!kk||k.index===0||!/^(so|gia tri|so luong)$/.test(k[0].trim()))kk=kk&&!/^(so|gia tri|so luong|dien tich|khoi luong)$/.test(kk[0].trim())&&k.index-kk.index<40?kk:k;
  let own='';if(kk){const h=t.slice(0,kk.index).match(/(?<!\p{L})(dự án|công trình|gói thầu|hạng mục|nguồn vốn|chi nhánh)\s.{2,80}$/iu);if(h)own=h[0].trim().replace(/[\s,:;(–-]+$/,'').replace(/\s+(đã|có|được|với)$/i,'');t=t.slice(kk.index);f=f.slice(kk.index);g=g.slice(kk.index);sure=1}
  // "kế hoạch doanh thu", "thực hiện doanh thu"
  m=f.match(/^((da )?thuc hien|ke hoach|uoc thuc hien|du kien)\s+(?=\S)/);if(m&&f.length>m[0].length+3){t=t.slice(m[0].length);f=f.slice(m[0].length);g=g.slice(m[0].length)}
  t=t.replace(/\s+/g,' ').trim().replace(/\s+(của|tại|trong|ở|theo|do|để)$/i,'').replace(/^["'(]+|["')]+$/g,'').replace(/\s+(của|tại)$/i,'').trim();
  if(/^(tỷ lệ|đạt tỷ lệ)$/i.test(t))t='';if(t&&own)t=cap(t)+' – '+own;
  return {t,sure,n:t?t.split(' ').length:0};
}

/* ---------- đọc một văn bản ---------- */
function read(text,c){ // c:{org,per,wrap,low:Set,title}
  const D={facts:[],skip:[]};let L=clean(text).split('\n');if(c.wrap)L=unwrap(L);
  const PER=t=>B().period(t);let secPer=null,plan=0,secT='',secOrg=null,parent='',lineNo=0;
  const docPer=c.per||null,yr=docPer&&docPer.y;
  const fixY=p=>p&&!p.y&&yr?B().period(p.l+' năm '+yr):p;
  L.forEach((line,li)=>{
    const raw=line.trim();if(!raw)return;const F0=fold(raw);
    if(/^noi nhan/.test(F0)){lineNo=1e9}if(lineNo>=1e9)return;
    if(JUNK.test(F0))return;
    if(/ {2,}\S.* {2,}\S/.test(raw)&&c.wrap&&raw.split(/ {2,}/).length>=4)return;             // hàng của bảng không kẻ khung
    const no=raw.match(HEADNO);let body=no?raw.slice(no[0].length):raw;if(ORDER.test(F0)){const z=/^\W*can cu/.test(F0)?-1:body.search(/,\s/);if(z<0)return;body=body.slice(z+1).trim()}const fb=fold(body),bullet=no&&/^\s*[-–+*•]/.test(no[0]),ob=orgs(body),hasNum=numbers(body,fb).some(x=>!ob.some(o=>x.i>=o.i&&x.i<o.e)),up=raw===raw.toLocaleUpperCase('vi');
    if(up&&!no&&/^(bao cao|ke hoach|thong bao|to trinh|ket qua|phu luc|tong hop|bien ban)/.test(fb)){secT='';secOrg=null;secPer=null;parent='';return}
    // dòng tiêu đề mục
    if(!hasNum&&body.length<130&&(no&&!bullet||up||/:\s*$/.test(body))){
      const p=fixY(PER(body)),og=up?ob.filter(o=>o.i<3&&o.known):ob;
      if(!bullet){plan=/phuong huong|nhiem vu (trong tam|thang|quy|nam|thoi gian|chu yeu)|ke hoach (thang|quy|nam|thoi gian|san xuat|cong tac)|muc tieu|giai phap/.test(fb)&&!/ket qua|tinh hinh/.test(fb)?1:0;secPer=p&&(!docPer||p.k!==docPer.k||plan)?p:null;
        if(plan&&!p&&/thang toi|quy toi|nam toi|tiep theo|thoi gian toi/.test(fb))secPer={next:1};}
      secOrg=og.length===1&&(og[0].known||body.length<60)?og[0].name:bullet?secOrg:null;
      const q=subject(body,fb,0,body.length,og.map(x=>[x.i,x.e]));secT=titleCase(q.t.replace(/^\s*(kết quả|tình hình|công tác|về)\s+/i,''));parent='';return}
    // câu mở mục nằm chung dòng: "1. Quân số: ..."
    if(!bullet)parent='';
    let lastOrg=null,head='',hSure=0,sentHead='',carP=null,lastU='',cnt='',planS=0;
    for(const [a,b] of split(body)){
      const s=body.slice(a,b).trim(),F=fold(s),G=lo(s);if(!/;\s*$/.test(body.slice(0,a))){carP=null;sentHead='';lastU='';cnt=''}if(/^(can cu|thuc hien (cong van|chi thi|nghi quyet))/.test(F))continue;
      const O=orgs(s),mask=O.map(x=>[x.i,x.e]),nums=numbers(s,F).filter(x=>!O.some(o=>x.i>=o.i&&x.i<o.e));
      if(!nums.length){const q=subject(s,F,0,s.length,mask);if(/:\s*$/.test(s)&&q.n&&q.n<9){parent=q.t;head=q.t;hSure=q.sure}if(O.length===1&&/:\s*$/.test(s))lastOrg=O[0];continue}
      const pj=s.match(/^(?:tại |riêng |đối với )?((?:công trình|dự án|gói thầu|hạng mục)\s+(?=[\p{Lu}\d"]).+?)(?=\s+(?:tại|có|đạt|giải ngân|thực hiện|hoàn thành|giá trị|sản lượng|đã|đang|ước|là|do|khởi công|với|được|trong)(?!\p{L})|[,:;(–]|\s\d[\d.,]*\s*(?:%|tỷ|triệu))/iu),proj=pj&&!/^(công trình|dự án|gói thầu|hạng mục) \p{Ll}/u.test(pj[1])?pj[1].trim():'';if(proj)mask.push([0,pj[0].length]);
      if(!/;\s*$/.test(body.slice(0,a)))planS=0;if(/^\W*(ke hoach|muc tieu|chi tieu)(?! von)[^:]{0,70}:/.test(F)||/^\W*(ke hoach|muc tieu)(?! von)[^:,]{0,40}(nam|quy|thang) [^:,]{0,12}(la|nhu sau|gom)/.test(F))planS=1;
      let pe=0,group='',inside='',prevCol='',stem='';
      const aftOf=(x,nxt)=>{ // tên việc đứng sau số: "5 lớp huấn luyện"
        const tail=F.slice(x.ue,nxt?nxt.i:F.length),m=tail.match(/^((?:\s+[a-z0-9²]+){1,6})/);if(!m)return '';let w=s.slice(x.ue,x.ue+m[0].length);
        const st=lo(w).search(/\s(với|cho|của|tại|trong|trị giá|giá trị|có|đạt|được|và|bằng|tăng|giảm|để|đến|từ|hoàn thành|thuộc|theo|do|năm|chiếm|là|bị|này|ở|đảm bảo|bảo đảm|trước|sau|khi|gồm|nâng|an toàn(?= tuyệt))(?!\p{L})/u);if(st>=0)w=w.slice(0,st);return w.trim()};
      nums.forEach((x,ni)=>{
        const nxt=nums[ni+1],pre0=F.slice(pe,x.i),why=[];
        // cụm trước số: lấy mảnh gần nhất có nghĩa
        const cuts=[];for(let i=0;i<pre0.length;i++)if(/[,;:(]/.test(pre0[i]))cuts.push(pe+i+1);const vm=[...pre0.matchAll(/(?<![a-z])(trong do|voi|va|tri gia)(?![a-z])/g)].map(m=>pe+m.index+(m[1]==='voi'||m[1]==='va'?m[1].length:m[1].length));cuts.push(...vm,pe);cuts.sort((p,q)=>q-p);
        const whole=/:\s*$/.test(pre0)&&!/[;(]/.test(pre0);let q=null,at=pe;for(const z of whole?[pe]:[...new Set(cuts)]){const r=subject(s,F,z,x.i,mask);if(r.n){q=r;at=z;break}if(z===pe||whole)break;if(x.unit&&aftOf(x,nxt))break}
        q=q||{t:'',n:0,sure:0};const pre=F.slice(at,x.i),preAll=F.slice(pe,x.i);
        if(/trong do|bao gom|gom co|gom\s*:|cu the/.test(preAll)&&head){group=head;stem=''}
        // đơn vị: gần nhất phía trước trong câu, hoặc trong ngoặc ngay sau số
        const bef=O.filter(o=>o.e<=x.i),aftO=O.find(o=>o.i>=x.ue&&/^\s*(\(|cua\s*$|cua |cho cua )/.test(F.slice(x.ue,o.i+1))&&o.i-x.ue<8&&(!nxt||o.i<nxt.i)&&(s[o.i-1]!=='('||/^\s*\)/.test(s.slice(o.e))));
        let og=aftO||bef.filter(o=>o.i>=pe).pop()||(bef.length?bef[bef.length-1]:null)||lastOrg;
        const near=bef.filter(o=>o.i>=pe);if(near.length>1&&!aftO&&/^\s*(va|,|;)[\s,]*$/.test(F.slice(near[near.length-2].e,near[near.length-1].i)))why.push('Câu nhắc hai đơn vị cho một con số');
        if(/(so voi|cao hon|thap hon|hon|bang)\s*$/.test(og&&og.i!=null&&bef.includes(og)?F.slice(0,og.i):''))og=bef.filter(o=>o!==og).pop()||lastOrg;
        if(og&&og.i!=null)lastOrg=og;
        // chỉ tiêu
        let item=q.t,sure=q.sure,tail=F.slice(x.ue,nxt?nxt.i:F.length),end=x.ue;
        const col=()=>{ // cột nào
          if(x.pct){if(/^\s*(so voi |cua |so )?(cung ky|nam truoc|nam 20|thang truoc|quy truoc)/.test(tail)||/so voi (cung ky|nam truoc)[^,;]*$/.test(pre))return 'ck';if(/^\s*(so voi |cua |so )?((chi tieu |muc tieu )?ke hoach|kh(?![a-z])|chi tieu|muc tieu|nhiem vu|dinh muc nam)/.test(tail)||/(ke hoach|kh)[^,;]*$/.test(pre)&&!DONE.test(pre))return 'tl';return ''}
          const lp=pre.search(PLAN),ld=pre.search(DONE);if(/^\s*(theo |so voi )?(ke hoach|chi tieu)( (duoc )?giao)/.test(tail))return 'kh';
          if(lp>=0){const m=pre.slice(lp).match(PLAN);const af=pre.slice(lp+m[0].length);if(/phan dau|muc tieu/.test(m[0])||!/(thuc hien|dat|da |uoc)(?![a-z])/.test(af.replace(/thuc hien(?= ke hoach)/,'')))return 'kh'}
          if(planS&&!/(thuc hien|da |uoc)/.test(pre))return 'kh';return plan||/(phan dau|muc tieu|yeu cau|can)(?![a-z])/.test(F.slice(0,x.i))&&!/(da |ket qua|dat duoc)/.test(F.slice(0,x.i))&&/phan dau|muc tieu/.test(F.slice(0,x.i))?'kh':'th'};
        let cl=col();
        const note=r=>D.skip.push({t:s.slice(x.i,Math.max(x.ue,x.e)).trim(),s,i:x.i,e:Math.max(x.ue,x.e),why:r});
        const dm=G.slice(pe,x.i).match(DELTA);pe=Math.max(x.ue,x.e);
        if(dm){note('Mức tăng, giảm hoặc chênh lệch, không phải số của kỳ');return}
        if(/(tu)\s*$/.test(F.slice(0,x.i))&&nxt&&/^\s*(den|toi|-|–)\s*$/.test(F.slice(x.ue,nxt.i))){note('Khoảng giá trị, không phải một số');nxt.rng=1;return}
        if(/(tăng|giảm)( thêm)?\s+từ\s*$/.test(G.slice(0,x.i))){const z=item.replace(/\s*(tăng|giảm)( thêm)? từ$/i,'').replace(/\s*(tăng|giảm)( thêm)?$/i,'').trim();if(z){head=z;hSure=1}note('Số trước khi tăng, giảm');return}
        if(x.pair&&x.no&&!x.pct){note('Phân số không có đơn vị tính');return}
        if(x.rng){note('Khoảng giá trị, không phải một số');return}
        if(x.pct&&/chiem\s*(ty le|khoang)?\s*$/.test(F.slice(0,x.i))){note('Tỷ trọng, tính lại được từ các số khác');return}
        if(/(so voi|cung ky)[^,;]*$/.test(pre)&&!x.pct){note('Số của kỳ khác, nêu để so sánh');return}
        // danh từ đếm được: tên chỉ tiêu có thể nằm sau số ("5 lớp huấn luyện")
        let u=x.unit?s.slice(x.e,x.ue).trim().toLocaleLowerCase('vi'):'',after='';
        if(x.unit&&!x.pair){after=aftOf(x,nxt);if(after&&(!nxt||/^\s*([,;(]|va )/.test(F.slice(x.ue+after.length+1))))pe=Math.max(pe,x.ue+after.length+1)}
        u={'gói':'gói thầu','đ/c':'đồng chí'}[u]||u;
        if(q.n){
          if(group&&(ATTR.test(fold(item))||/trong do|:/.test(preAll)||ni&&stem)){inside=item;item=group+' – '+lc(item);stem=1;sure=1}
          else if(!sure&&(sentHead||head||parent||secT)&&(ATTR.test(fold(item))||lastU&&lastU===u&&q.n<5&&!cnt)&&q.n<6){const h=group||(bullet&&parent)||(ni||sentHead?sentHead:'')||head||parent||secT;if(h&&fold(h)!==fold(item)){item=h+' – '+lc(item);sure=1}}
          else{group='';stem='';if(cl!=='tl'&&cl!=='ck'&&!(x.pct))sentHead=item}
          if(!stem&&cl!=='tl'&&cl!=='ck'){head=item;hSure=sure}
        }else if(x.no&&lastU&&PRE.test(fold(lastU))&&/\(/.test(F.slice(0,x.i))&&0){}else if(x.unit&&!x.pair&&!(head&&/quan so|lao dong|quan nhan/.test(fold(head))&&new RegExp('^('+PEOPLE+')$').test(x.unit))&&(after||!(head||parent)&&!/quan so|lao dong/.test(fold(secT)))){item='Số '+u+(after?' '+after:'');sure=1;after='';sentHead=item}
        else{item=head||parent||secT;sure=hSure||!!parent||!!secT;if(group&&!stem&&!x.pct){item=group}}
        // việc đếm được: "ký mới 03 hợp đồng" -> Số hợp đồng ký mới; "giá trị" đi kèm lấy theo việc đó
        if(x.unit&&!x.pair&&q.n&&!q.sure&&!PRE.test(x.unit)&&!/–/.test(item)&&item.split(' ').length<=6&&/^(ky|trung|khoi cong|hoan thanh|ban giao|nghiem thu|quyet toan|trien khai|thi cong|mo|cap|xay dung|dau thau|tham gia|mua|sua chua|dieu dong|thanh ly|rut|phe duyet|kiem tra|xu ly)/.test(fold(item))){item='Số '+u+' '+(/^trúng$/i.test(item)?'trúng thầu':item.charAt(0).toLocaleLowerCase('vi')+item.slice(1))+(after?' '+after:'');sure=1;after='';head=item;hSure=1;cnt=item.slice(3)}
        else if(cnt&&x.k&&/^(tong )?gia tri$/.test(fold(item))){item='Giá trị '+cnt;sure=1;head=item;hSure=1}
        else if(x.unit&&/^Số /.test(item))cnt=item.slice(3);
        if(x.pair&&/^\s*da giai ngan/.test(tail)&&!/giai ngan/.test(fold(item))){item='Giải ngân '+lc(item);head=item;hSure=1;pe=x.ue+tail.match(/^\s*da giai ngan/)[0].length}
        // %
        if(x.pct&&!cl){const own=q.n&&/ty le|he so|quan so khoe|do phu/.test(fold(q.t));if(own){cl='th'}else if(/(dat|bang|hoan thanh|uoc dat|uoc|la)\s*(khoang|gan|hon|tren)?\s*$/.test(pre)&&head&&(!q.n||fold(item)===fold(head))&&prevCol){cl='tl';if(!/^\s*(so voi )?(ke hoach|kh)/.test(tail))why.push('Câu không nói rõ là tỷ lệ so với kế hoạch')}else if(q.n){cl='th'}else{note('Tỷ lệ không rõ so với số nào');return}}
        if((cl==='tl'||cl==='ck')&&(!q.n||!sure))item=q.n&&sure?item:head||parent||secT||item;
        if((cl==='tl'||cl==='ck')&&group&&stem)item=group+' – '+(inside||'').toLocaleLowerCase('vi');
        item=cap(titleCase(item).replace(/\s+/g,' ').trim());if(!item){item='Giá trị thực hiện';why.push('Câu không nêu rõ chỉ tiêu')}
        // kỳ
        let per=null;{const seg=s.slice(0,x.i),m=[...fold(seg).matchAll(/(\d{1,2} thang( dau)?( nam)?( 20\d\d)?|thang ?\d{1,2}([ \/.-]*(nam )?20\d\d)?|quy ?(iv|i{1,3}|[1-4])(?![a-z])([ \/.-]*(nam )?20\d\d)?|(?<!cung ky )nam 20\d\d)/g)].filter(z=>!/(den ngay|cung ky|so voi|ngay \d{1,2})\s*$/.test(fold(seg).slice(0,z.index)));
          const z=m.pop();if(z){let zt=z[0];if(/^\d/.test(zt)&&!/20\d\d/.test(zt))zt=zt.replace(/( nam)?$/,'')+(yr?' nam '+yr:'');per=fixY(PER(zt.replace(/(\d+ thang)( dau)?( nam)?/,'$1 dau nam')))}}
        if(per)carP=per;else per=carP;
        if(!per&&secPer){if(secPer.next)why.push('Kế hoạch kỳ tới, câu không ghi rõ kỳ nào');else per=secPer}
        per=per||docPer;
        if(/luy ke/.test(F.slice(0,x.i))&&!/luy ke/.test(fold(item)))item+=' (lũy kế)';
        if(x.pct&&/^\s*(gia tri )?khoi luong/.test(tail)&&!/khoi luong/.test(fold(item))){item='Khối lượng hoàn thành';cl='th';why.length=0}
        if(proj&&!item.includes(proj))item=(item||'Giá trị thực hiện')+' – '+proj;
        // độ chắc chắn
        if(/lần lượt/.test(G.slice(0,x.i))){why.push('Câu nêu nhiều chỉ tiêu "lần lượt", cần xem số nào của chỉ tiêu nào');item=item.replace(/\s*lần lượt/i,'')}
        const ap=G.slice(0,x.i).match(APPROX);if(ap)why.push(`Câu viết "${s.slice(x.i-(ap[0].length),x.i).trim()}", không phải số chính xác`);
        if(x.no&&!x.pct&&lastU&&PRE.test(fold(lastU))){u=lastU}else if(x.no&&!x.pct){if(!q.n&&!head&&!parent){note('Không rõ chỉ tiêu và đơn vị tính');return}if(!sure&&!/:\s*$/.test(pre)){note('Không có đơn vị tính, không rõ nghĩa');return}if(!/quan so/.test(fold(item)))why.push('Không ghi đơn vị tính')}
        if(x.half&&x.k===1){}if(x.odd)why.push('Cách viết số có thể hiểu hai nghĩa');
        if(!sure&&item.split(' ').length>9)why.push('Tên chỉ tiêu chưa rõ');
        if(c.low&&[x.t,x.pair&&x.pair.t].some(t=>t&&c.low.has(t)))why.push('Chữ số đọc từ ảnh chưa chắc');
        if(!og&&!secOrg&&!c.org)why.push('Không rõ đơn vị nào');
        if(x.unit)lastU=u;else if(!x.no)lastU='';
        const add=(cl,v,d,i,e)=>{
          const dvt=x.pct?'%':x.k?(x.rate?({1e9:'tỷ đồng',1e6:'triệu đồng',1e3:'nghìn đồng',1:'đồng'}[x.k]||'đồng')+x.rate.replace('nguoi','người').replace('thang','tháng').replace('nam','năm').replace('ngay','ngày'):'triệu đồng'):u||(x.no&&/quan so/.test(fold(item))?'người':'');
          const z=x.k&&!x.rate?x.k/1e6:1;const V=+(v*z).toFixed(6),p10=.5*Math.pow(10,-d)*z;
          D.facts.push({item,dvt,col:cl,v:V,tol:p10,raw:s.slice(x.i,x.ue).trim(),org:og?og.name:secOrg||c.org||'',orgBy:og?'câu':secOrg?'mục':c.org?'tệp':'',per,s,i,e,line:li,why:why.slice(),sub:!!group&&!!stem})};
        if(x.pair){add('th',x.v,x.d,x.i,x.ue);add('kh',x.pair.v,x.pair.d,x.pair.i,x.ue)}else add(cl||'th',x.v,x.d,x.i,x.ue);
        if(!x.pct)prevCol=cl||'th';if(x.pair&&x.unit&&after&&!q.n)D.facts.slice(-2).forEach(f=>f.item='Số '+u+' '+after);
      });
    }
    if(!bullet&&head)parent=/:\s*$/.test(body)?head:parent;
  });
  check(D);return D;
}
/* soát chéo trong cùng văn bản: tỷ lệ ghi trong câu có khớp hai số không, một chỉ tiêu có nêu hai số khác nhau không */
const kOf=f=>[f.org,f.per?f.per.k:'',ck(f.item)].join('|');
const cc=new Map(),ck=s=>{if(!cc.has(s)){const q=B().canon(s);cc.set(s,(q.w.slice().sort().join(' ')||BM().nd(s))+q.per.join())}return cc.get(s)};
function check(D){
  const g={};D.facts.forEach(f=>(g[kOf(f)]=g[kOf(f)]||[]).push(f));
  Object.values(g).forEach(l=>{
    ['kh','th','tl','ck'].forEach(c=>{const x=l.filter(f=>f.col===c);for(let i=1;i<x.length;i++){if(x[i].dvt!==x[0].dvt)continue;if(Math.abs(x[i].v-x[0].v)<=x[i].tol+x[0].tol+1e-9)x[i].rep=1;else{x[i].why.push(`Văn bản nêu hai số khác nhau cho chỉ tiêu này: ${x[0].raw} và ${x[i].raw}`);x[0].why.push(`Văn bản nêu hai số khác nhau cho chỉ tiêu này: ${x[0].raw} và ${x[i].raw}`)}}});
    const a=l.find(f=>f.col==='th'&&f.dvt!=='%'),b=l.find(f=>f.col==='kh'&&f.dvt!=='%'),p=l.find(f=>f.col==='tl');
    if(a&&b&&p&&b.v&&a.dvt===b.dvt){const r=a.v/b.v*100,t=p.tol+r*(a.tol/Math.max(a.v,1e-9)+b.tol/b.v)+.06;if(Math.abs(r-p.v)>t){const m=`Câu ghi ${p.raw}, nhưng ${a.raw} so với kế hoạch là ${r.toLocaleString('vi-VN',{maximumFractionDigits:1})}%`;[a,b,p].forEach(f=>f.why.push(m))}else{[a,b,p].forEach(f=>f.ok2=1);p.why=p.why.filter(w=>!/không nói rõ là tỷ lệ/.test(w))}}});
}
root.LV={read,orgs,numbers,fold,ck,kOf};
})(typeof window!=='undefined'?window:globalThis);
