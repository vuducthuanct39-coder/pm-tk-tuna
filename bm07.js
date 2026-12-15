/* Bộ đọc và tổng hợp biểu BM 07/KHTC.DMCT – dùng chung cho trình duyệt và Node */
(function(root){
const nd=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/đ/g,'d').replace(/Đ/g,'d').toLowerCase().replace(/\s+/g,' ').trim();
const S=v=>v==null?'':String(v).trim();
function num(v){
  if(typeof v==='number')return isFinite(v)?v:null;
  if(v==null||v instanceof Date)return null;
  let s=String(v).trim().replace(/\s/g,'').replace(/%$/,'');
  if(!s||/^[-–]$/.test(s))return null;
  if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s))s=s.replace(/\./g,'').replace(',','.');
  else if(/^-?\d+,\d+$/.test(s))s=s.replace(',','.');
  else if(/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s))s=s.replace(/,/g,'');
  if(!/^-?\d+(\.\d+)?$/.test(s))return null;
  return parseFloat(s);
}

/* 48 cột chuẩn của BM 07 */
const COLS=[
['tt','TT','t'],['ten','Tên công trình/ Gói thầu (Hạng mục công trình)','t'],['so_hd','Số hợp đồng','t'],['ngay_ky','Ngày ký hợp đồng','t'],
['cdt','Chủ đầu tư','t'],['dia_diem','Địa điểm xây dựng','t'],['nguon_von','Nguồn vốn','t'],['loai_hd','Loại hợp đồng','t'],
['khoi_cong','Thời điểm khởi công','t'],['hoan_thanh','Thời điểm hoàn thành theo HĐ, PLHĐ','t'],['gt_hd','Giá trị HĐ/PLHĐ','n'],
['kh1_sx','Kế hoạch năm {Y1} – Giá trị SX','n'],['kh1_dt','Kế hoạch năm {Y1} – Doanh thu','n'],
['sx_truoc','GTSX đến hết 31/12/{Y0}','n'],['sx_11t','GTSX 11 tháng đầu năm {Y1}','n'],['sx_t12','GTSX dự kiến tháng 12','n'],['sx_nam','GTSX dự kiến thực hiện năm {Y1}','n'],['sx_lk','GTSX lũy kế từ khởi công','n'],
['dt_truoc','Doanh thu đến hết 31/12/{Y0}','n'],['dt_11t','Doanh thu 11 tháng','n'],['dt_t12','Doanh thu dự kiến tháng 12','n'],['dt_nam','Doanh thu dự kiến thực hiện năm {Y1}','n'],['dt_lk','Doanh thu lũy kế từ khởi công','n'],
['tt_truoc','Thanh toán A-B đến hết 31/12/{Y0}','n'],['tt_11t','Thanh toán A-B 11 tháng','n'],['tt_nam','Thanh toán A-B dự kiến năm','n'],['tt_lk','Thanh toán A-B lũy kế','n'],
['cdt_truoc','Tiền CĐT trả đến hết 31/12/{Y0}','n'],['cdt_11t','Tiền CĐT trả 11 tháng','n'],['cdt_nam','Tiền CĐT trả dự kiến năm','n'],['cdt_lk','Tiền CĐT trả lũy kế','n'],
['do_dang','Giá trị SX dở dang theo SL báo cáo','n'],
['kh2_tong','KH năm {Y2} – Tổng cộng','n'],['kh2_ct','KH năm {Y2} – CT chuyển tiếp','n'],['kh2_moi','KH năm {Y2} – CT khởi công mới','n'],['kh2_tc','KH năm {Y2} – CT đang tiếp cận','n'],
['kh2_sx','KH năm {Y2} – GTSX cộng','n'],['kh2_sx1','KH năm {Y2} – GTSX quý I','n'],['kh2_sx2','KH năm {Y2} – GTSX quý II','n'],['kh2_sx3','KH năm {Y2} – GTSX quý III','n'],['kh2_sx4','KH năm {Y2} – GTSX quý IV','n'],
['kh2_dt','KH năm {Y2} – Doanh thu cộng','n'],['kh2_dt1','KH năm {Y2} – Doanh thu quý I','n'],['kh2_dt2','KH năm {Y2} – Doanh thu quý II','n'],['kh2_dt3','KH năm {Y2} – Doanh thu quý III','n'],['kh2_dt4','KH năm {Y2} – Doanh thu quý IV','n'],
['kh_von','Kế hoạch vốn (CĐT) của công trình','n'],['ghi_chu','Ghi chú','t']
].map(([k,l,t],i)=>({k,l,t,i}));
const KEYS=COLS.map(c=>c.k);
const SECTIONS=[['A','Xây lắp'],['B','Rà phá bom mìn'],['C','Sản xuất khác'],['D','Tư vấn TK, TVGS…'],['E','Kinh doanh thương mại'],['F','Đào tạo, xuất khẩu lao động']];
const CHECK=['gt_hd','kh1_sx','kh1_dt','sx_nam','dt_nam','kh2_tong','kh2_sx','kh2_dt'];

function secOf(name){
  const n=nd(name);
  if(/dao tao|xuat khau lao dong|xkld/.test(n))return 'F';
  if(/tu van|tvgs|thiet ke/.test(n))return 'D';
  if(/xay lap|xay dung/.test(n))return 'A';
  if(/bom min|ra pha|vat no|bmvn|rpbm/.test(n))return 'B';
  if(/san xuat/.test(n))return 'C';
  if(/thuong mai|kinh doanh|xang dau/.test(n))return 'E';
  return null;
}

/* Lưới giá trị có điền ô gộp */
function grid(ws,XLSX){
  const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true,blankrows:true});
  return {rows,merges:ws['!merges']||[]};
}
function fillMerged(rows,merges,r0,r1){
  const g=rows.slice(r0,r1+1).map(r=>r.slice());
  const w=Math.max(...g.map(r=>r.length));g.forEach(r=>{while(r.length<w)r.push('')});
  merges.forEach(m=>{
    if(m.e.r<r0||m.s.r>r1)return;
    const v=(rows[m.s.r]||[])[m.s.c];
    if(S(v)==='')return;
    // ô gộp hỏng (bên trong có chữ khác) thì bỏ qua
    let other=0;
    for(let r=m.s.r;r<=m.e.r;r++)for(let c=m.s.c;c<=m.e.c;c++){if((r!==m.s.r||c!==m.s.c)&&S((rows[r]||[])[c])!=='')other++}
    if(other)return;
    for(let r=Math.max(m.s.r,r0);r<=Math.min(m.e.r,r1);r++)for(let c=m.s.c;c<=m.e.c;c++){if(S(g[r-r0][c])==='')g[r-r0][c]=v}
  });
  // bổ sung: ô trống ở tầng trên lấy theo ô bên trái nếu tầng dưới còn tiêu đề (thay cho ô gộp bị hỏng)
  for(let r=0;r<g.length-1;r++){
    for(let c=1;c<w;c++){
      if(S(g[r][c])!==''||S(g[r][c-1])==='')continue;
      const below=g.slice(r+1).some(x=>S(x[c])!=='');
      const sameParent=r===0||S(g[r-1][c])===S(g[r-1][c-1]);
      if(below&&sameParent&&!/^(tt|stt)$/i.test(S(g[r][c-1])))g[r][c]=g[r][c-1];
    }
  }
  return g;
}

/* Tìm sheet BM 07 và dòng tiêu đề */
function findHeader(rows){
  for(let i=0;i<Math.min(40,rows.length);i++){
    const r=rows[i]||[];
    if(r.some(c=>nd(c).includes('ten cong trinh'))){
      const blk=rows.slice(i,i+3).flat().map(nd).join(' ');
      return {h:i,score:(/ke hoach nam 20\d\d/.test(blk)?2:0)+(blk.includes('doanh thu')?1:0)+(blk.includes('thanh toan')?1:0)};
    }
  }
  return null;
}
function pickSheets(wb,XLSX){
  const out=[];
  wb.SheetNames.forEach(n=>{
    const ws=wb.Sheets[n];if(!ws||!ws['!ref'])return;
    const rows=XLSX.utils.sheet_to_json(ws,{header:1,defval:'',raw:true,blankrows:true});
    const f=findHeader(rows);
    if(!f||f.score<3)return;
    let sc=f.score*10+Math.min(rows.length,400)/100;
    const nn=nd(n);
    if(/bm\s*-?\s*0?7/.test(nn))sc+=30;
    if(/tong hop|th chi tieu|bieu mau$|xxxx/.test(nn))sc-=15;
    out.push({name:n,score:sc});
  });
  return out.sort((a,b)=>b.score-a.score);
}

/* Ghép cột theo tên tiêu đề */
function headerInfo(rows,merges,h){
  // khối tiêu đề kết thúc tại dòng đánh số (1)(2)... hoặc khi gặp dữ liệu
  let end=h+1;
  for(let i=h+1;i<Math.min(h+6,rows.length);i++){
    const r=(rows[i]||[]).map(S).filter(Boolean);
    const numLike=r.filter(c=>/^\(?\d+(\s*=.*)?\)?$|^\d+\.0$/.test(c)).length;
    if(r.length>=5&&numLike>=r.length*.6){return {h,end:i-1,numRow:i,data:i+1}}
    const c0=S((rows[i]||[])[0]);
    if(/^[A-F]$|^[IVX]+$|^\d+$/.test(c0)&&i>h+1){end=i-1;return {h,end,numRow:-1,data:i}}
    end=i;
  }
  return {h,end:Math.min(end,h+2),numRow:-1,data:Math.min(end,h+2)+1};
}
function colPaths(rows,merges,hi){
  const g=fillMerged(rows,merges,hi.h,hi.end);
  const w=Math.max(...g.map(r=>r.length));
  const paths=[];
  for(let c=0;c<w;c++){
    const p=[];
    g.forEach(r=>{const v=S(r[c]).replace(/\s+/g,' ');if(v&&p[p.length-1]!==v)p.push(v)});
    paths.push(p);
  }
  return paths;
}
function detectYears(paths){
  let y2=0;
  paths.forEach(p=>p.forEach(t=>{const m=nd(t).match(/(?:ke hoach|kh) nam (20\d\d)/);if(m)y2=Math.max(y2,+m[1])}));
  if(!y2)y2=new Date().getFullYear()+1;
  return {Y0:y2-2,Y1:y2-1,Y2:y2};
}
function autoMap(paths,Y){
  const m={};
  const set=(k,c)=>{if(m[k]==null)m[k]=c};
  paths.forEach((p,c)=>{
    const a=nd(p[0]),b=nd(p[1]),cc=nd(p[2]),last=nd(p[p.length-1]),all=p.map(nd).join(' | ');
    const tail=nd(p.slice(1).join(' '));
    if(!a)return;
    if(/^(s?tt|so tt)$/.test(a))return set('tt',c);
    if(a.includes('ten cong trinh'))return set('ten',c);
    if(a.startsWith('ghi chu'))return set('ghi_chu',c);
    if(/^gia tri (hd|hop dong)/.test(a))return set('gt_hd',c);
    if(a.startsWith('thong tin')){
      if(b.includes('so hop dong'))return set('so_hd',c);
      if(b.includes('ngay ky'))return set('ngay_ky',c);
      if(b.includes('chu dau tu'))return set('cdt',c);
      if(b.includes('dia diem'))return set('dia_diem',c);
      if(b.includes('nguon von'))return set('nguon_von',c);
      if(b.includes('loai hop dong'))return set('loai_hd',c);
      if(b.includes('tien do')){if(cc.includes('khoi cong'))return set('khoi_cong',c);if(cc.includes('hoan thanh'))return set('hoan_thanh',c)}
      if(b.includes('gia tri'))return set('gt_hd',c);
      return;
    }
    const ky=a.match(/(?:ke hoach|kh) nam (20\d\d)/);
    if(ky&&+ky[1]!==Y.Y2){
      if(/\bsx\b|san xuat|gtsx/.test(b))return set('kh1_sx',c);
      if(b.includes('doanh thu'))return set('kh1_dt',c);
      return;
    }
    if(ky&&+ky[1]===Y.Y2){
      if(b.includes('ke hoach von'))return set('kh_von',c);
      if(b.includes('tong cong'))return set('kh2_tong',c);
      if(b.includes('chia ra')||/chuyen tiep|khoi cong moi|tiep can/.test(cc)){
        if(cc.includes('chuyen tiep'))return set('kh2_ct',c);
        if(cc.includes('khoi cong moi'))return set('kh2_moi',c);
        if(cc.includes('tiep can'))return set('kh2_tc',c);
      }
      const q=cc.match(/quy\s*(iv|iii|ii|i)\b/);
      const k=/gtsx|san xuat|\bsx\b/.test(b)?'kh2_sx':b.includes('doanh thu')?'kh2_dt':null;
      if(k){
        if(q)return set(k+({i:1,ii:2,iii:3,iv:4}[q[1]]),c);
        if(!cc||cc.includes('cong'))return set(k,c);
      }
      return;
    }
    let sec=null;
    if(a.includes('thuc hien')&&/gtsx|san xuat|\bsx\b/.test(a))sec='sx';
    else if(a.includes('thuc hien')&&a.includes('doanh thu'))sec='dt';
    else if(a.includes('thanh toan a'))sec='tt';
    else if(a.includes('tien cdt')||a.includes('tien a tra')||a.includes('tam ung va thanh toan'))sec='cdt';
    if(sec){
      if(b.includes('den het'))return set(sec+'_truoc',c);
      if(b.includes('luy ke'))return set(sec+'_lk',c);
      const t=tail;
      if(/thang 12/.test(t)&&/du kien|dk/.test(t))return set(sec+'_t12',c);
      if(/11 thang|thuc hien thang/.test(t))return set(sec+'_11t',c);
      if(/(du kien|dk).*(thuc hien )?nam|thuc hien 12 thang|thuc hien nam|uoc/.test(t))return set(sec+'_nam',c);
      return;
    }
    if(a.includes('do dang'))return set('do_dang',c);
  });
  return m;
}

/* Đơn vị tính */
function detectScale(rows,h,map,data){
  const top=rows.slice(0,h+3).flat().map(nd).join(' | ');
  let m=top.match(/(dvt|don vi tinh)\s*:?\s*([a-z ]{2,20})/);
  if(m){const u=m[2];if(u.includes('trieu'))return {scale:1,unit:'triệu đồng'};if(/nghin|ngan/.test(u))return {scale:1e-3,unit:'nghìn đồng'};if(u.includes('ty'))return {scale:1e3,unit:'tỷ đồng'};if(u.includes('dong'))return {scale:1e-6,unit:'đồng'}}
  // đoán theo độ lớn: tổng GTSX/kế hoạch cả năm của một đơn vị
  let tot=0;
  for(const k of ['sx_nam','kh2_sx','kh1_sx','kh2_tong']){if(map[k]==null)continue;tot=data.reduce((a,r)=>{const x=num(r[map[k]]);return a+(x>0?x:0)},0);if(tot>0)break}
  if(tot>2e10)return {scale:1e-6,unit:'đồng (đoán theo độ lớn số)'};
  if(tot>8e6)return {scale:1e-3,unit:'nghìn đồng (đoán theo độ lớn số)'};
  return {scale:1,unit:'triệu đồng (mặc định)'};
}

/* Tên đơn vị */
const JUNK=/^(tong cong ty 789|cong ty 789 mien trung|so:|bao cao|bm|dvt|don vi tinh|phu luc|cong hoa|doc lap|tong cong ty thanh an$|tong cong ty thanh an \(|don vi\s*:?\s*\.*$)/;
function detectUnit(rows,h){
  const c=[];
  rows.slice(0,h).forEach(r=>r.slice(0,8).forEach(v=>S(v).split(/\n/).forEach(t=>{t=t.trim();if(t&&!JUNK.test(nd(t))&&!/^\.+$/.test(t)&&t.length<70)c.push(t)})));
  const good=c.filter(t=>/(cong ty|ban|trung tam|chi nhanh|cong truong|xi nghiep|doan|ban dh|bdh)/.test(nd(t)));
  return good[good.length-1]||'';
}

/* Đọc 1 sheet thành danh sách công trình */
function parseSheet(ws,XLSX,opt={}){
  const {rows,merges}=grid(ws,XLSX);
  const f=findHeader(rows);if(!f)throw new Error('Không thấy dòng tiêu đề "Tên công trình"');
  const hi=headerInfo(rows,merges,f.h);
  const paths=colPaths(rows,merges,hi);
  const Y=opt.years||detectYears(paths);
  const map=Object.assign(autoMap(paths,Y),opt.map||{});
  if(map.tt==null)map.tt=0;if(map.ten==null)map.ten=1;
  const data=rows.slice(hi.data);
  const get=(r,k)=>map[k]==null?'':r[map[k]];
  // phân loại dòng
  const isNumKey=k=>COLS[KEYS.indexOf(k)].t==='n';
  const NK=KEYS.filter(isNumKey);
  const SUBG=/^(cac )?(cong trinh|ct|goi thau|du an)\s*(chuyen tiep|khoi cong moi|dang tiep can|tiep can|quan he tiep|du kien|da hoan thanh|hoan thanh|da thi cong|dang thi cong|tam dung)|^xay lap co hop dong|^cong trinh quan he|^[^a-z0-9]*(cac )?(cong trinh|ct) (trong |ngoai )?(quan doi|quoc phong)|^[^a-z0-9]*(cac )?(cong trinh|ct) (dan dung|ha tang|giao thong)/;
  const L=[];
  let stop=false;
  data.forEach((r,i)=>{
    const tt=S(get(r,'tt')).replace(/\.0$/,''),name=S(get(r,'ten')).replace(/\s+/g,' '),ntt=nd(tt),nn=nd(name);
    const hasNum=NK.some(k=>{const v=num(get(r,k));return v!==null&&v!==0});
    if(stop)return;
    if(/^nguoi lap|^ngay .* thang .* nam/.test(ntt)||/^nguoi lap/.test(nn)){stop=true;return}
    if(!tt&&!name&&!hasNum)return;
    if(/^tong cong|^tong so|^cong$|^tong$/.test(ntt)||/^tong cong|^tong so cong|^cong toan/.test(nn)||(/^t$/.test(ntt)&&/tong/.test(nn))){L.push({k:'tot',r,i});return}
    if(!name&&!hasNum)return;
    if(/^ghi chu|^- cac cong trinh|^\+ ?so cong trinh|^\+ ?gia tri/.test(nn))return;
    if(/^[A-F]$/.test(tt)){const s=secOf(name);L.push({k:s?'sec':'grp',sec:s,r,i,tt,name,hasNum});return}
    if(/^[a-z]$/.test(tt)||/^[a-e]\d+$/i.test(tt)||/^[ivx]+[.,]\d+/i.test(tt)||/^[A-Z]\.$/.test(tt)||/^[ivx]+$/i.test(tt)||tt==='*'||SUBG.test(nn)){L.push({k:'grp',r,i,tt,name,hasNum});return}
    if(/^[-+•]$/.test(tt)){L.push({k:'sub',r,i,tt,name,hasNum});return}
    if(!name)return; // dòng không tên
    L.push({k:'row',r,i,tt,name,hasNum});
  });
  // dòng không số thứ tự mà bằng tổng các dòng đánh số ngay sau nó là dòng nhóm
  const KEYCHK=['gt_hd','sx_nam','kh2_sx','kh1_sx','sx_lk','dt_nam'].filter(k=>map[k]!=null);
  L.forEach((x,j)=>{
    if(x.k!=='row'||x.tt||!x.hasNum)return;
    let k=j+1;const kids=[];while(L[k]&&L[k].k==='row'&&/^\d/.test(L[k].tt)){kids.push(L[k]);k++}
    if(!kids.length)return;
    const ok=KEYCHK.some(c=>{const v=num(get(x.r,c));if(!v)return false;const sm=kids.reduce((a,y)=>a+(num(get(y.r,c))||0),0);return Math.abs(sm-v)<=Math.max(1,Math.abs(v)*1e-4)});
    if(ok)x.k='grp';
  });
  // dòng số có dòng con dạng 1 -> 1.1 là dòng nhóm
  L.forEach((x,j)=>{if(x.k!=='row'||!/^\d+$/.test(x.tt))return;const n=L[j+1];if(n&&n.k==='row'&&n.tt.startsWith(x.tt+'.'))x.k='grp'});
  // hạng mục (-, +): lấy khi dòng cha không có số
  L.forEach((x,j)=>{if(x.k!=='row')return;let k=j+1;const subs=[];while(L[k]&&L[k].k==='sub')subs.push(L[k++]);if(!subs.length)return;
    if(!x.hasNum&&subs.some(s=>s.hasNum)){x.k='grp';subs.forEach(s=>s.k='row')}});
  L.forEach(x=>{if(x.k==='sub')x.k='skip'});
  // nhóm / mục không có dòng chi tiết thì tự là một dòng
  const style=t=>/^[ivx]+$/i.test(t)?'R':/^[ivx]+[.,]\d+/i.test(t)?'R2':/^[a-e]\d+$/i.test(t)?'LD':/^[A-Z]\.?$/.test(t)?'U':/^[a-z]\.?$/.test(t)?'l':/^\d/.test(t)?'N':t==='*'?'S':'E';
  const depth={};L.forEach(x=>{if(x.k==='grp'){const st=style(x.tt);if(depth[st]==null)depth[st]=Object.keys(depth).length}});
  const same=(x,y)=>NK.every(k=>(num(get(x.r,k))||0)===(num(get(y.r,k))||0));
  L.forEach((x,j)=>{
    if((x.k!=='grp'&&x.k!=='sec')||!x.hasNum)return;
    let k=j+1;while(L[k]&&L[k].k==='skip')k++;
    const n=L[k];
    if(!n||n.k==='tot'||n.k==='sec'){x.leaf=true;return}
    if(x.k==='grp'&&n.k==='grp'){
      // dòng nhóm kế tiếp là con nếu mọi số liệu của nó không vượt dòng này
      const child=NK.every(k=>{const a=num(get(n.r,k));if(!a)return true;const b=num(get(x.r,k))||0;return Math.abs(a)<=Math.abs(b)*1.000001+0.001});
      if(!child)x.leaf=true;
    }
  });
  let cur=opt.defaultSec||'A',hadSec=false;
  const items=[],totals=[],secRows={};
  for(let i=f.h+1;i<hi.data;i++){const r=rows[i]||[];const cnt=NK.filter(k=>num(get(r,k))).length;if(cnt>=3&&!/^\(?\d+\)?$/.test(S(get(r,'tt'))))totals.push(r)}
  // ngữ cảnh nhóm của đơn vị: trong/ngoài Quân đội, dân dụng/hạ tầng
  let kv=null,kvSt=null,lh=null,lhSt=null;
  L.forEach(x=>{
    if(x.k==='tot'){totals.push(x.r);return}
    if(x.k==='sec'){cur=x.sec;hadSec=true;secRows[cur]=x.r;kv=lh=kvSt=lhSt=null;if(x.leaf)items.push({...x,sec:cur});return}
    if(x.k==='grp'||x.k==='skip'){
      const n=nd(x.name||''),st=style(x.tt||'');
      const k=/ngoai (quan doi|quoc phong|quan)|^[^a-z0-9]*(cac )?(cong trinh|ct) (nha nuoc|dan su|dia phuong)/.test(n)?'N':/(trong )?(quan doi|quoc phong)/.test(n)&&n.length<60?'Q':null;
      const h=/^[^a-z0-9]*(cac )?(cong trinh|ct) (ha tang|giao thong)/.test(n)?'H':/^[^a-z0-9]*(cac )?(cong trinh|ct) dan dung/.test(n)?'D':null;
      if(k){kv=k;kvSt=st;lh=null;lhSt=null}else if(kvSt!=null&&st===kvSt&&x.k==='grp'){kv=null;kvSt=null}
      if(h){lh=h;lhSt=st}else if(lhSt!=null&&st===lhSt&&x.k==='grp'){lh=null;lhSt=null}
    }
    if(x.k==='row'||x.leaf)items.push({...x,sec:cur,_kv:kv,_lh:lh});
  });
  const sc=opt.scale!=null?{scale:opt.scale,unit:opt.unitLabel||''}:detectScale(rows,f.h,map,items.map(x=>x.r));
  const conv=(r,k)=>{
    const c=COLS[KEYS.indexOf(k)],v=get(r,k);
    if(c.t==='n'){const n=num(v);return n==null?null:n*sc.scale}
    if(v instanceof Date)return v.toLocaleDateString('vi-VN');
    if(typeof v==='number'&&/ngay_ky|khoi_cong|hoan_thanh/.test(k)&&v>20000&&v<80000){const d=new Date(Math.round((v-25569)*864e5));return d.toLocaleDateString('vi-VN',{timeZone:'UTC'})}
    return S(v);
  };
  const recs=items.map(x=>{const o={sec:x.sec,_row:hi.data+x.i+1};if(x._kv)o._kv=x._kv;if(x._lh)o._lh=x._lh;KEYS.forEach(k=>o[k]=conv(x.r,k));if(x.tt!=null&&!o.tt)o.tt=x.tt;return o});
  const tot={};CHECK.forEach(k=>{tot[k]=totals.length?conv(totals[0],k):null});
  // bù chênh lệch theo dòng tổng của đơn vị
  const adj=[];
  if(opt.balance!==false){
    const mk=(sec,diff,why)=>{const o={sec,_adj:true,tt:'',ten:'Giá trị chưa chi tiết theo công trình ('+why+')'};KEYS.forEach(k=>{if(isNumKey(k))o[k]=diff[k]??null;else if(k!=='ten')o[k]=o[k]||''});adj.push(o)};
    const sum=(arr,k)=>arr.reduce((a,r)=>a+(r[k]||0),0);
    Object.entries(secRows).forEach(([sec,row])=>{
      const d={};let any=false;
      NK.forEach(k=>{const t=conv(row,k);if(t==null)return;const v=sum(recs.filter(r=>r.sec===sec),k);const df=t-v;if(Math.abs(df)>0.5&&Math.abs(df)>Math.abs(t)*1e-6){d[k]=df;any=true}});
      if(any)mk(sec,d,'theo dòng mục '+sec+' của đơn vị');
    });
    if(totals.length){
      const all=recs.concat(adj),d={};let any=false;
      NK.forEach(k=>{const t=conv(totals[0],k);if(t==null)return;const df=t-sum(all,k);if(Math.abs(df)>0.5&&Math.abs(df)>Math.abs(t)*1e-6){d[k]=df;any=true}});
      if(any){const cnt={};recs.forEach(r=>cnt[r.sec]=(cnt[r.sec]||0)+1);const sec=Object.keys(cnt).sort((a,b)=>cnt[b]-cnt[a])[0]||'A';mk(sec,d,'theo dòng Tổng cộng của đơn vị')}
    }
  }
  adj.forEach(a=>{const same=recs.filter(x=>x.sec===a.sec);if(!same.length)return;const cQ=same.filter(x=>kvOf(x)==='Q').length;a._kv=cQ*2>=same.length?'Q':'N';
    const pool=same.filter(x=>kvOf(x)===a._kv);a._lh=pool.filter(x=>lhOf(x)==='H').length*2>pool.length?'H':'D'});
  return {paths,map,years:Y,scale:sc,recs,adj,total:totals.length?tot:null,hadSec,unit:detectUnit(rows,f.h),headerRow:f.h+1,dataRow:hi.data+1};
}

function check(p){
  const issues=[];
  if(!p.recs.length)issues.push({lv:'err',t:'Không lấy được công trình nào'});
  const miss=['gt_hd','kh1_sx','sx_nam','dt_nam','kh2_tong','kh2_sx','kh2_dt'].filter(k=>p.map[k]==null);
  if(miss.length)issues.push({lv:'warn',t:'Chưa ghép được cột: '+miss.map(k=>COLS[KEYS.indexOf(k)].l.replace(/\{Y(\d)\}/g,(_,i)=>p.years['Y'+i])).join('; ')});
  if(p.total){
    const diffs=[];
    CHECK.forEach(k=>{
      const t=p.total[k];if(t==null||p.map[k]==null)return;
      const s=p.recs.reduce((a,r)=>a+(r[k]||0),0);
      const d=s-t;
      if(Math.abs(d)>Math.max(1,Math.abs(t)*.005))diffs.push(`${api.label(k,p.years)}: tổng đơn vị ${fmt(t)}, cộng chi tiết ${fmt(s)}`);
    });
    if(diffs.length)issues.push({lv:'warn',t:'Chi tiết công trình chưa khớp dòng tổng – '+diffs.join('; ')+(p.adj&&p.adj.length?'. Đã thêm dòng "Giá trị chưa chi tiết theo công trình" để khớp tổng của đơn vị.':'')});
  }else issues.push({lv:'info',t:'Biểu không có dòng TỔNG CỘNG để đối chiếu'});
  if(p.scale.scale!==1)issues.push({lv:'info',t:'Đã quy đổi từ '+p.scale.unit+' sang triệu đồng'});
  return issues;
}
const fmt=v=>v==null?'':Number(v).toLocaleString('vi-VN',{maximumFractionDigits:1});

/* phân loại công trình theo mẫu BM 07: trong/ngoài Quân đội (Q/N), dân dụng công nghiệp/hạ tầng kỹ thuật (D/H) */
const RX_QD=/quan khu|\bqk ?\d|\/qk|quan chung|\bqchq\b|binh chung|binh doan|quan doan|su doan|\bsu \d|lu doan|trung doan|bo chqs|\bbchqs|chi huy quan su|ban chqs|\bbttm\b|\/bttm|\bbqp\b|\/bqp|tchckt|\btcct\b|\/tcct|cnqp|tong cuc (chinh tri|hau can|ky thuat|cong nghiep quoc phong)|bo tu lenh|\bbtl\b|bien phong|canh sat bien|nha may z ?\d|\bz ?\d{2,3}\b|\bkho k ?\d|quan doi|quoc phong|quan su|quan y|\bhoc vien (hau can|khoa hoc quan su|quan y|ky thuat quan su|chinh tri|phong khong|hai quan|luc quan|bien phong)|ban (qlda|quan ly du an) (166|9|6|t-?09)\b|nhiet doi viet ?- ?nga|co yeu|bv ?175|benh vien 1\d\d|\bbtlv\d|\bhq\b|lang chu tich/;
const RX_HT=/(^|\s)(tuyen duong|nang cap duong|mo rong duong|xay dung duong|cai tao duong|duong (giao thong|bo|noi|vao|tinh|huyen|xa|ven|truc|lien|dan sinh|ho chi minh|ra|cao toc|tuan tra|vanh dai|ket noi|dien)|^duong|cau (vuot|qua|tren|duong|cang|tau|song|treo|be tong|dan sinh|so)|^cau|ke (bao ve|chong|song|bien|ho|suoi|ben)|bo ke|^ke|de (bien|song|dieu|bao)|cong (thoat|hop|tron|ngan|qua duong|lay nuoc)|kenh|muong|ho chua|dap (tran|dang|ngan|dat)|cang|ben (cang|tau|xe|thuy|du thuyen)|san bay|nut giao|quoc lo|tinh lo|cao toc|duong sat|duong day|tram bien ap|tba|thoat nuoc|cap nuoc|nao vet|san nen|via he|ha tang|giao thong|thuy loi|chieu sang|xu ly nuoc|nuoc sach|ho dieu hoa|cap dien|luoi dien|htkt|kcn|khu cong nghiep|cum cong nghiep|tai dinh cu|khu do thi|khu dan cu)(\s|$)/;
const RX_DD=/(^|\s)(nha|truong|benh vien|tru so|doanh trai|ky tuc|hoi truong|nha may|kho|xuong|trung tam|bao tang|thu vien|nha van hoa|khach san|chung cu|khu nha|cai tao nha|toa nha|nha o|nha lam viec|nha an|nha khach|tram y te|trung tam y te|so chi huy|can cu|nha thi dau|cho)(\s|$)/;
function kvOf(r){
  if(r._kv)return r._kv;
  const nv=nd(r.nguon_von||'');
  if(/nsqp|quoc phong/.test(nv))return 'Q';
  const c=nd(r.cdt||'');
  if(c&&RX_QD.test(c)&&!/cong an/.test(c))return 'Q';
  if(!c&&RX_QD.test(nd(r.ten||'')))return 'Q';
  return 'N';
}
function lhOf(r){
  if(r._lh)return r._lh;
  const t=nd(r.ten||'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ');
  const tHT=RX_HT.test(t),tDD=RX_DD.test(t);
  if(tHT&&!tDD)return 'H';
  if(tDD&&!tHT)return 'D';
  if(tHT&&tDD){const iH=t.search(RX_HT),iD=t.search(RX_DD);return iH<iD?'H':'D'}
  const c=nd(r.cdt||'');
  if(/giao thong|duong sat|dien luc|luoi dien|cong trinh dien|nong nghiep|nn ?& ?ptnt|thuy loi|ha tang|phat trien quy dat|khu kinh te/.test(c))return 'H';
  return 'D';
}
/* thứ tự đơn vị theo khối */
const BLOCKS=[['I','KHỐI CÔNG TY MẸ'],['II','KHỐI CÔNG TY CỔ PHẦN'],['III','CÔNG TY THÀNH AN 11']];
const UNITS=[
 [0,'Công ty Thành An 141',/(^|\D)141(\D|$)/],[0,'Công ty Thành An 195',/(^|\D)195(\D|$)/],[0,'Công ty Thành An 116',/(^|\D)116(\D|$)/],[0,'Công ty Thành An 119',/(^|\D)119(\D|$)/],
 [0,'Công ty Thành An 171',/(^|\D)171(\D|$)/],[0,'Công ty Tư vấn Thành An 191',/(^|\D)191(\D|$)/],[0,'Trung tâm 161',/(^|\D)161(\D|$)/],
 [0,'Ban ĐHDA 11A',/\b11 ?a\b/],[0,'Ban ĐHDA 11B',/\b11 ?b\b/],[0,'Ban ĐHDA 11E',/\b11 ?e\b/],[0,'Ban ĐHDA 11N',/\b11 ?n\b/],[0,'Ban ĐHDA 11S',/\b11 ?s\b/],[0,'Ban ĐHDA R13',/\br ?13\b/],
 [0,'Công trường trực thuộc',/cong truong/],[0,'Trung tâm Giáo dục nghề nghiệp',/gdnn|ggnn|giao duc nghe|day nghe/],[0,'Trung tâm Xuất khẩu lao động',/xkld|xuat khau lao dong|ttxl ?ld/],
 [1,'Công ty CP Thành An 96',/(^|\D)96(\D|$)/],[1,'Công ty CP Thành An 665',/(^|\D)665(\D|$)/],[1,'Công ty CP Thành An 386',/(^|\D)(386|375)(\D|$)/],
 [2,'Công ty Thành An 11',/(thanh an|ta|cong ty) 11(?![\da-z])/]
];
function unitInfo(...txt){const t=txt.map(x=>nd(x||'')).join(' | ');for(let i=0;i<UNITS.length;i++){if(UNITS[i][2].test(t))return {i,block:UNITS[i][0],name:UNITS[i][1]}}return {i:999,block:0,name:null}}
function sortUnits(units){return units.slice().sort((a,b)=>{const x=unitInfo(a.name,a.folder||a.file),y=unitInfo(b.name,b.folder||b.file);return x.block-y.block||x.i-y.i||String(a.name).localeCompare(String(b.name))})}
/* các dòng bảng theo đơn vị: TỔNG CỘNG, khối, đơn vị (kể cả đơn vị trong danh sách chưa có số liệu) */
function blockRows(units){
  const out=[{type:'total'}];
  BLOCKS.forEach(([code,name],b)=>{
    const here=sortUnits(units.filter(u=>unitInfo(u.name,u.folder||u.file).block===b));
    const known=new Set(here.map(u=>unitInfo(u.name,u.folder||u.file).i));
    const list=[];UNITS.forEach((x,i)=>{if(x[0]!==b)return;here.filter(u=>unitInfo(u.name,u.folder||u.file).i===i).forEach(u=>list.push({u}));if(!known.has(i))list.push({u:null,name:x[1]})});
    here.filter(u=>unitInfo(u.name,u.folder||u.file).i===999).forEach(u=>list.push({u}));
    if(BLOCKS.length&&b===2&&list.length===1){out.push({type:'unit',block:b,code,u:list[0].u,name:list[0].u?list[0].u.name:list[0].name,single:true});return}
    out.push({type:'block',block:b,code,name,n:list.length});
    list.forEach((x,k)=>out.push({type:'unit',block:b,stt:k+1,u:x.u,name:x.u?x.u.name:x.name}));
  });
  return out;
}
const api={sortUnits,blockRows,BLOCKS,UNITS,unitInfo,kvOf,lhOf,nd,num,COLS,KEYS,SECTIONS,CHECK,secOf,findHeader,pickSheets,parseSheet,check,autoMap,colPaths,headerInfo,detectYears,label:(k,Y)=>COLS[KEYS.indexOf(k)].l.replace(/\{Y(\d)\}/g,(_,i)=>Y['Y'+i])};
if(typeof module!=='undefined')module.exports=api;else root.BM07=api;
})(typeof window!=='undefined'?window:globalThis);
