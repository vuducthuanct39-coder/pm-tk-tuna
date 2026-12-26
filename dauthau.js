/* Đọc biểu BM 10 (kết quả đấu thầu) và BM 11 (kế hoạch tiếp thị đấu thầu) của các đơn vị.
   Dùng chung trình duyệt và Node. Cần BM07 (bm07.js) cho nd, num, secOf, kvOf, lhOf. */
(function(root){
function make(BM){
const {nd,num,secOf}=BM;
const S=v=>v==null?'':String(v).trim();

function findHeader(rows){
  for(let i=0;i<Math.min(rows.length,40);i++){
    const r=rows[i]||[];let ten=-1,cdt=-1;
    for(let c=0;c<Math.min(r.length,12);c++){const t=nd(S(r[c]));
      if(ten<0&&/^(cong trinh|ten (du an|cong trinh|goi thau)|ten du an)/.test(t))ten=c;
      if(cdt<0&&/^chu dau tu/.test(t))cdt=c;}
    if(ten>=0&&cdt>=0)return {h:i,ten,cdt};
  }
  return null;
}
function mapCols(rows,h){
  const r1=rows[h]||[],r2=rows[h+1]||[];const m={};let width=0;
  for(let c=0;c<Math.min(Math.max(r1.length,r2.length),16);c++){
    const a=nd(S(r1[c])),b=nd(S(r2[c])),t=(a+' '+b).trim();if(!t)continue;width=c;
    const put=(k)=>{if(m[k]==null)m[k]=c};
    if(/^(tt|stt|so tt)$/.test(a))put('tt');
    else if(/^(cong trinh|ten )/.test(a))put('ten');
    else if(/^chu dau tu/.test(a))put('cdt');
    else if(/^trung/.test(b)||/^trung/.test(a))put('trung');
    else if(/^truot/.test(b)||/^truot/.test(a))put('truot');
    else if(/^cho/.test(b)||/^cho\b/.test(a))put('cho');
    else if(/^huy/.test(b))put('huy');
    else if(/chi dinh|^cdt$/.test(b)||/chi dinh thau/.test(a))put('cdth');
    else if(/^thoi gian/.test(a))put('thoi_gian');
    else if(/^nguon von/.test(a))put('nguon_von');
    else if(/^ghi chu/.test(a))put('ghi_chu');
    else if(/^(gia tri|ke hoach nam|dk thuc hien 12|du kien)/.test(a)&&m.gia_tri==null)put('gia_tri');
  }
  if(m.tt==null)m.tt=0;
  const sub=['trung','truot','cho','cdth','huy'].some(k=>m[k]!=null&&nd(S(r2[m[k]])));
  return {m,data:h+(sub?2:1),width};
}
function unitScale(rows,h,width){
  for(let i=h;i>=Math.max(0,h-8);i--){const r=rows[i]||[];
    for(let c=0;c<=Math.max(width,9);c++){const t=nd(S(r[c]));if(!/dvt|don vi tinh/.test(t))continue;
      if(/1[.,]?000 dong|nghin dong|ngan dong/.test(t))return {scale:1e-3,unit:'nghìn đồng'};
      if(/ty dong/.test(t))return {scale:1e3,unit:'tỷ đồng'};
      if(/trieu/.test(t))return {scale:1,unit:'triệu đồng'};
      if(/\bdong\b/.test(t))return {scale:1e-6,unit:'đồng'};}}
  return {scale:1,unit:'triệu đồng (mặc định)'};
}
const KQ=['trung','truot','cho','cdth','huy'];
const KQL={trung:'Trúng thầu',truot:'Trượt thầu',cho:'Chờ kết quả',cdth:'Chỉ định thầu',huy:'Hủy thầu'};
function inferSec(name){
  const n=nd(name).replace(/["“”'‘’]/g,' ');
  const pos=re=>{const m=n.match(re);return m?m.index:-1};
  const iB=pos(/ra pha|bom min|bmvn|rpbm|vat no/),iD=pos(/tham tra|lap hsmt|lap hsyc|lap hs|danh gia hs|khao sat|do dac|giam sat|tu van|\btv\b|thiet ke|lap (bao cao|du an|quy hoach|ho so|phuong an|dieu chinh)|kiem dinh|quan ly du an|tham dinh/),iX=pos(/thi cong|xay lap|xay dung moi|cai tao|sua chua/);
  if(iD>=0&&(iX<0||iD<iX))return 'D';
  if(iB>=0)return 'B';
  if(/dao tao|xuat khau lao dong/.test(n))return 'F';
  if(/^(goi thau[^:]*: ?)?(cung cap|mua ban|kinh doanh)/.test(n)&&!/lap dat/.test(n))return 'E';
  return 'A';
}
function parseSheet(ws,XLSX,kind,opt){
  opt=opt||{};
  const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true});
  const f=findHeader(rows);if(!f)return null;
  const {m,data,width}=mapCols(rows,f.h);
  let sc=unitScale(rows,f.h,width);
  if(/mac dinh/.test(nd(sc.unit))&&opt.defScale)sc={scale:opt.defScale.scale,unit:opt.defScale.unit+' (theo biểu còn lại của đơn vị)'};
  const g=(r,k)=>m[k]==null?'':r[m[k]];
  const recs=[];let ctx={sec:null,kv:null,lh:null,hinh:null},total=null;const notes=[];
  for(let i=data;i<rows.length;i++){
    const r=rows[i]||[];const tt=S(g(r,'tt')).replace(/\.0$/,''),ten=S(g(r,'ten')).replace(/\s+/g,' '),cdt=S(g(r,'cdt')).replace(/\s+/g,' ');
    const nn=nd(ten),ntt=nd(tt);
    if(!ten&&!cdt)continue;
    if(!tt&&(/:$/.test(nn)||/trong do|^ke hoach dau thau|^ket qua dau thau|cong trinh voi gia tri/.test(nn+' '+nd(cdt))))continue;
    if(/^(khong co|chua co)\b/.test(nn))continue;
    if(/^(nguoi lap|ghi chu|luu y|giam doc|truong ban|chi huy)/.test(nn)||/^nguoi lap/.test(ntt))break;
    if(/^tong cong|^tong so|^cong$/.test(nn)||/^tong/.test(ntt)){const v=num(g(r,'gia_tri'));if(v!=null&&total==null)total=v*sc.scale;continue}
    const gv=g(r,'gia_tri');const v=num(gv);
    const isGrp=!cdt&&(/^[ivx]+$|^[a-f]\.?$|^\*$/i.test(tt)||!tt||/^[ivx]+\.\d+$/i.test(tt))&&!/^\d+$/.test(tt);
    if(isGrp){
      const s=secOf(ten)||(/phan xay dung|^xay lap|^xay dung$/.test(nn)?'A':null);
      if(/^[A-F]$/.test(tt)||/^[ivx]+$/i.test(tt)||tt==='*'||!tt){ if(s){ctx.sec=s;ctx.kv=null;ctx.lh=null} }
      if(/ngoai (quan doi|quoc phong)|(cong trinh|ct) (nha nuoc|dan su)/.test(nn))ctx.kv='N';else if(/(quan doi|quoc phong)/.test(nn)&&nn.length<60)ctx.kv='Q';
      if(/(cong trinh|ct) (ha tang|giao thong)/.test(nn))ctx.lh='H';else if(/(cong trinh|ct) dan dung/.test(nn))ctx.lh='D';
      if(/chi dinh thau/.test(nn))ctx.hinh='cdth';else if(/dau thau/.test(nn))ctx.hinh='dt';
      continue;
    }
    const o={tt,ten,cdt,_row:i+1};
    o.gia_tri=v!=null?v*sc.scale:null;
    if(v==null&&S(gv)){o.gia_tri_text=S(gv);notes.push(`Dòng ${i+1}: giá trị ghi dạng chữ "${S(gv)}", chưa cộng vào tổng`)}
    if(kind==='kq'){
      let kq=null,kv=null;
      KQ.forEach(k=>{const x=S(g(r,k));if(!x||kq)return;kq=k;const n=num(x);if(n!=null&&n!==0)kv=n*sc.scale});
      if(!kq&&ctx.hinh==='cdth')kq='cdth';
      if(!kq){const gc=nd(S(g(r,'ghi_chu')));if(/trung/.test(gc))kq='trung';else if(/truot/.test(gc))kq='truot';else if(/chi dinh/.test(gc))kq='cdth';else if(/cho/.test(gc))kq='cho'}
      if(!kq)notes.push(`Dòng ${i+1}: chưa ghi kết quả (trúng/trượt/chờ/chỉ định), tạm xếp vào "Chờ kết quả"`);
      o.kq=kq||'cho';if(o.gia_tri==null&&kv!=null)o.gia_tri=kv;
    }else{
      o.thoi_gian=S(g(r,'thoi_gian'));o.nguon_von=S(g(r,'nguon_von'));
    }
    o.ghi_chu=S(g(r,'ghi_chu'));
    o.sec=ctx.sec||inferSec(ten);
    if(ctx.kv)o._kv=ctx.kv;if(ctx.lh)o._lh=ctx.lh;
    recs.push(o);
  }
  // kiểm tra độ lớn: ghi triệu đồng nhưng số liệu thực là nghìn đồng
  const pos=recs.map(x=>x.gia_tri).filter(x=>x>0).sort((a,b)=>a-b);
  if(sc.scale===1&&pos.length&&pos[Math.floor(pos.length/2)]>2e6){recs.forEach(x=>{if(x.gia_tri!=null)x.gia_tri/=1000});if(total!=null)total/=1000;
    notes.push(`Số liệu có độ lớn của nghìn đồng (dù biểu ghi ${sc.unit}), đã chia 1.000 để về triệu đồng – cần đơn vị xác nhận`);sc.scale=1e-3;sc.unit='nghìn đồng (đoán theo độ lớn)'}
  const sum=recs.reduce((a,x)=>a+(x.gia_tri||0),0);
  if(total!=null&&Math.abs(total-sum)>Math.max(1,Math.abs(total)*1e-4))notes.push(`Tổng các dòng chi tiết ${Math.round(sum).toLocaleString('vi-VN')} khác dòng Tổng cộng của đơn vị ${Math.round(total).toLocaleString('vi-VN')} (triệu đồng)`);
  if(sc.scale!==1)notes.push(`Đã quy đổi từ ${sc.unit} sang triệu đồng`);
  let yr=0;for(let i=f.h-1;i>=0&&!yr;i--){const y=(nd((rows[i]||[]).map(S).join(' ')).match(/nam (20\d\d)/)||[])[1];if(y)yr=+y}
  return {recs,total,scale:sc,notes,header:f.h+1,yr};
}
/* chọn sheet KQ năm Y1 và KH năm Y2 */
function pickSheets(wb,XLSX,Y){
  const c={kq:[],kh:[]};
  wb.SheetNames.forEach(n=>{
    const ws=wb.Sheets[n];if(!ws||!ws['!ref']||/^foxz|luu tru|^results$/i.test(n))return;
    const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',range:0}).slice(0,14);
    const f=findHeader(rows);if(!f)return;
    const {m}=mapCols(rows,f.h);
    const title=nd(rows.slice(0,f.h).map(r=>r.slice(0,12).join(' ')).join(' '));const nn=nd(n);
    const kind=(m.trung!=null||m.cdth!=null||/ket qua|kq/.test(nn+' '+title))&&!/ke hoach tiep thi/.test(title)?'kq':'kh';
    let s=0;
    const yr=kind==='kq'?Y.Y1:Y.Y2;
    if(nn.includes(String(yr)))s+=20;if(title.includes(String(yr)))s+=10;
    if(/nam|dk|du kien|bm ?1[01]/.test(nn))s+=8;
    if(/\b(t ?\d{1,2}|thang|quy|q ?[1-4i]|\d ?t)\b/.test(nn.replace(/20\d\d|\d\d-\d\d/g,'')))s-=15;
    if(/thang\/quy|thang \d|quy [iv1-4]/.test(title)&&!/nam/.test(title))s-=3;
    const yrs=(nn+' '+title).match(/20\d\d/g)||[];if(yrs.length&&!yrs.some(y=>+y===yr))s-=30;
    c[kind].push({name:n,score:s});
  });
  const best=a=>a.sort((x,y)=>y.score-x.score)[0]||null;
  return {kq:best(c.kq),kh:best(c.kh)};
}
return {findHeader,mapCols,parseSheet,pickSheets,KQ,KQL,inferSec};
}
if(typeof module!=='undefined')module.exports=make;else root.DauThau=make;
})(typeof window!=='undefined'?window:globalThis);
