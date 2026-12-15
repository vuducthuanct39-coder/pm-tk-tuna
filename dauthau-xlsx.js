/* Xuất Excel tổng hợp kết quả đấu thầu năm Y1 và kế hoạch đấu thầu năm Y2, phân loại như BM 07 */
(function(root){
function build(ExcelJS,BM,units,opt){
  const Y=opt.years,{SECTIONS,kvOf,lhOf}=BM;
  units=BM.sortUnits(units);

  const wb=new ExcelJS.Workbook();wb.creator='Thống kê đa nguồn';wb.created=new Date();
  const F={name:'Times New Roman',size:11};
  const thin={style:'thin'},BD={top:thin,left:thin,bottom:thin,right:thin};
  const NUM='#,##0;-#,##0;"-"',PCT='0.0%';
  const colL=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  const KQK=['trung','truot','cho','cdth'];
  const TREE={
    A:[['I','Công trình trong Quân đội',[['I.1','Công trình dân dụng công nghiệp',x=>kvOf(x)==='Q'&&lhOf(x)==='D'],['I.2','Công trình hạ tầng kỹ thuật, đường giao thông',x=>kvOf(x)==='Q'&&lhOf(x)==='H']]],
       ['II','Công trình ngoài Quân đội',[['II.1','Công trình dân dụng công nghiệp',x=>kvOf(x)!=='Q'&&lhOf(x)==='D'],['II.2','Công trình hạ tầng kỹ thuật, đường giao thông',x=>kvOf(x)!=='Q'&&lhOf(x)==='H']]]],
    B:[['I','Công trình trong Quân đội',x=>kvOf(x)==='Q'],['II','Công trình ngoài Quân đội',x=>kvOf(x)!=='Q']]
  };
  const match=(kids,x)=>typeof kids==='function'?kids(x):kids.some(c=>match(c[2],x));
  // danh sách nhóm phẳng (dùng cho bảng phân loại)
  const GROUPS=[];
  SECTIONS.forEach(([L,name])=>{GROUPS.push({code:L,name,lv:0,f:x=>x.sec===L});
    const walk=(arr,lv,pre)=>arr.forEach(([t,n,k])=>{GROUPS.push({code:L+'.'+t,name:n,lv,f:x=>x.sec===L&&match(k,x)});if(typeof k!=='function')walk(k,lv+1)});
    if(TREE[L])walk(TREE[L],1)});

  function header(ws,ncol,title,sub,cols,widths){
    ws.columns=widths.map(w=>({width:w}));
    ws.mergeCells(1,1,1,4);Object.assign(ws.getCell(1,1),{value:(opt.top||'TỔNG CÔNG TY THÀNH AN').toUpperCase()});ws.getCell(1,1).font=F;ws.getCell(1,1).alignment={horizontal:'center'};
    ws.mergeCells(2,1,2,4);ws.getCell(2,1).value=(opt.org||'PHÒNG THAM MƯU - KẾ HOẠCH').toUpperCase();ws.getCell(2,1).font={...F,bold:true,underline:true};ws.getCell(2,1).alignment={horizontal:'center'};
    ws.mergeCells(4,1,4,ncol);ws.getCell(4,1).value=title;ws.getCell(4,1).font={...F,bold:true,size:14};ws.getCell(4,1).alignment={horizontal:'center',wrapText:true};ws.getRow(4).height=22;
    ws.mergeCells(5,1,5,ncol);ws.getCell(5,1).value=sub;ws.getCell(5,1).font={...F,italic:true};ws.getCell(5,1).alignment={horizontal:'center'};
    ws.getCell(6,ncol).value='ĐVT: Triệu đồng';ws.getCell(6,ncol).font={...F,italic:true};ws.getCell(6,ncol).alignment={horizontal:'right'};
    const st={font:{...F,bold:true},alignment:{horizontal:'center',vertical:'middle',wrapText:true},border:BD,fill:{type:'pattern',pattern:'solid',fgColor:{argb:'FFE8F1F5'}}};
    for(let r=7;r<=8;r++)for(let c=1;c<=ncol;c++)Object.assign(ws.getCell(r,c),st);
    cols.forEach(([r1,c1,r2,c2,t])=>{if(r1!==r2||c1!==c2)ws.mergeCells(7+r1,c1+1,7+r2,c2+1);ws.getCell(7+r1,c1+1).value=t});
    ws.getRow(7).height=24;ws.getRow(8).height=30;
    for(let c=1;c<=ncol;c++){const cell=ws.getCell(9,c);cell.value=`(${c})`;cell.font={...F,italic:true,size:10};cell.alignment={horizontal:'center'};cell.border=BD}
    ws.views=[{state:'frozen',xSplit:2,ySplit:9}];
    ws.pageSetup={paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.3,right:.3,top:.4,bottom:.4,header:.2,footer:.2},printTitlesRow:'7:9'};
    return 10;
  }
  function body(ws,kind,ncol,numCols,rowVals){
    let r=10;const first=r;
    const put=(c,v,s={})=>{const cell=ws.getCell(r,c+1);cell.value=v;cell.font={...F,...(s.font||{})};cell.border=BD;if(s.fill)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:s.fill}};if(numCols.includes(c))cell.numFmt=NUM;cell.alignment={vertical:'top',wrapText:c===1||c===2||c===ncol-1,horizontal:c===0?'center':undefined}};
    const sumRow=(at,tt,name,from,to,st)=>{const save=r;r=at;
      for(let c=0;c<ncol;c++){if(c===0)put(c,tt,st);else if(c===1)put(c,name,st);
        else if(numCols.includes(c)&&to>=from)put(c,{formula:`SUBTOTAL(9,${colL(c)}${from}:${colL(c)}${to})`},st);else put(c,null,st)}
      if(kind==='kq'){const cell=ws.getCell(at,3);} r=save};
    const all=units.flatMap(u=>(u[kind]?u[kind].recs:[]).map(x=>Object.assign(x,{_u:u.name})));
    const leaf=(filter,L)=>{let k=0;
      units.forEach(u=>{const list=(u[kind]?u[kind].recs:[]).filter(x=>x.sec===L&&filter(x));if(!list.length)return;
        const at=r;r++;k++;let n=0;
        list.forEach(x=>{const v=rowVals(x);v[0]=`${k}.${++n}`;v.forEach((y,c)=>put(c,y));r++});
        sumRow(at,String(k),u.name,at+1,r-1,{font:{bold:true,italic:true},fill:'FFF6FAFB'});
      })};
    const node=(tt,name,kids,L,lv)=>{const at=r;r++;
      if(typeof kids==='function')leaf(kids,L);else kids.forEach(([t,n,k])=>node(t,n,k,L,lv+1));
      sumRow(at,tt,name,at+1,r-1,{font:{bold:true,italic:lv>1},fill:lv>1?'FFEFF6F8':'FFE5F0F3'})};
    SECTIONS.forEach(([L,name])=>{const at=r;r++;
      if(TREE[L])TREE[L].forEach(([t,n,k])=>node(t,n,k,L,1));else leaf(()=>true,L);
      sumRow(at,L,name,at+1,r-1,{font:{bold:true},fill:'FFDDEBF0'})});
    sumRow(r,'','TỔNG CỘNG',first,r-1,{font:{bold:true},fill:'FFFFE3EC'});r++;
    return r;
  }
  function sign(ws,r,ncol){
    r+=1;const sig=[[1,'NGƯỜI LẬP'],[Math.max(3,ncol-3),(opt.signer||'TRƯỞNG PHÒNG').toUpperCase()]];
    sig.forEach(([c,t])=>{const cell=ws.getCell(r,c+1);cell.value=t;cell.font={...F,bold:true};cell.alignment={horizontal:'center'}});
    if(opt.signerName){const cell=ws.getCell(r+5,sig[1][0]+1);cell.value=opt.signerName;cell.font={...F,bold:true};cell.alignment={horizontal:'center'}}
  }

  /* Sheet 1: kết quả đấu thầu Y1 */
  const s1=wb.addWorksheet(`KQ dau thau ${Y.Y1}`);
  const n1=9;
  header(s1,n1,`TỔNG HỢP KẾT QUẢ ĐẤU THẦU VÀ CHỈ ĐỊNH THẦU NĂM ${Y.Y1}`,`(Tổng hợp từ biểu BM 10 của ${units.filter(u=>u.kq).length} đơn vị; phân loại theo mẫu BM 07)`,
    [[0,0,1,0,'TT'],[0,1,1,1,'Tên công trình/ Gói thầu'],[0,2,1,2,'Chủ đầu tư'],[0,3,1,3,'Giá trị'],[0,4,0,7,'Kết quả'],[1,4,1,4,'Trúng thầu'],[1,5,1,5,'Trượt thầu'],[1,6,1,6,'Chờ kết quả'],[1,7,1,7,'Chỉ định thầu'],[0,8,1,8,'Ghi chú']],
    [7,60,34,14,13,13,13,13,30]);
  let e1=body(s1,'kq',n1,[3,4,5,6,7],x=>{const v=['',x.ten,x.cdt,x.gia_tri,null,null,null,null,[x.ghi_chu,x.kq==='huy'?'Hủy thầu':'',x.gia_tri_text?('Giá trị ghi: '+x.gia_tri_text):''].filter(Boolean).join('; ')];
    const i={trung:4,truot:5,cho:6,cdth:7,huy:5}[x.kq];if(i)v[i]=x.gia_tri;return v});
  sign(s1,e1,n1);

  /* Sheet 2: kế hoạch đấu thầu Y2 */
  const s2=wb.addWorksheet(`KH dau thau ${Y.Y2}`);
  const n2=7;
  header(s2,n2,`TỔNG HỢP KẾ HOẠCH TIẾP THỊ ĐẤU THẦU NĂM ${Y.Y2}`,`(Tổng hợp từ biểu BM 11 của ${units.filter(u=>u.kh).length} đơn vị; phân loại theo mẫu BM 07)`,
    [[0,0,1,0,'TT'],[0,1,1,1,'Tên công trình/ Gói thầu'],[0,2,1,2,'Chủ đầu tư'],[0,3,1,3,'Giá trị dự kiến'],[0,4,1,4,'Thời gian dự kiến'],[0,5,1,5,'Nguồn vốn'],[0,6,1,6,'Ghi chú']],
    [7,60,34,15,16,20,30]);
  let e2=body(s2,'kh',n2,[3],x=>['',x.ten,x.cdt,x.gia_tri,x.thoi_gian,x.nguon_von,[x.ghi_chu,x.gia_tri_text?('Giá trị ghi: '+x.gia_tri_text):''].filter(Boolean).join('; ')]);
  sign(s2,e2,n2);

  /* bảng theo đơn vị chia khối: TỔNG CỘNG, I. Khối công ty mẹ, II. Khối công ty cổ phần, Công ty Thành An 11 */
  function renderBlocks(ws,start,ncol,vals,sumIdx,pct,noteIdx,missingNote){
    const rows=BM.blockRows(units);const L=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
    const fill=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}});
    let r=start;const pos=rows.map(x=>{const at=r;r++;return at});
    const topRows=[];
    rows.forEach((x,k)=>{const at=pos[k];
      const st=x.type==='total'?{font:{...F,bold:true},fill:fill('FFFFE3EC')}:x.type==='block'||x.single?{font:{...F,bold:true},fill:fill('FFDDEBF0')}:{font:F};
      const v=new Array(ncol).fill(null);
      if(x.type==='total'){v[1]='TỔNG CỘNG'}
      else if(x.type==='block'){v[0]=x.code;v[1]=x.name;topRows.push(at);
        const a=at+1,b=at+x.n;sumIdx.forEach(c=>v[c]={formula:`SUM(${L(c)}${a}:${L(c)}${b})`})}
      else{v[0]=x.single?x.code:x.stt;v[1]=x.single?x.name.toUpperCase():x.name;if(x.single)topRows.push(at);
        if(x.u){const w=vals(x.u);w.forEach((y,c)=>{if(c>1&&y!==undefined)v[c]=y})}else if(noteIdx!=null)v[noteIdx]=missingNote}
      pct.forEach(([c,f])=>{v[c]={formula:f(at)}});
      v.forEach((y,c)=>{const cell=ws.getCell(at,c+1);cell.value=y;cell.font=st.font;cell.border=BD;if(st.fill)cell.fill=st.fill;cell.alignment={vertical:'top',wrapText:c===1||c===noteIdx,horizontal:c===0?'center':undefined}});
    });
    const t=pos[0];sumIdx.forEach(c=>{ws.getCell(t,c+1).value={formula:topRows.map(n=>L(c)+n).join('+')||'0'}});
    return {end:r,fmt:(c,f)=>{for(let i=start;i<r;i++)ws.getCell(i,c+1).numFmt=f}};
  }

  /* Sheet 3: theo đơn vị */
  const s3=wb.addWorksheet('Tong hop theo don vi');
  const H3=['STT','Đơn vị','Số gói tham gia','Giá trị tham gia','Trúng thầu – số gói','Trúng thầu – giá trị','Chỉ định thầu – số gói','Chỉ định thầu – giá trị','Trượt – số gói','Trượt – giá trị','Chờ – số gói','Chờ – giá trị','Tỷ lệ trúng + chỉ định (theo giá trị)',`KH ${Y.Y2} – số gói`,`KH ${Y.Y2} – giá trị`,'Ghi chú'];
  s3.columns=H3.map((h,i)=>({width:i===1?34:i===0?6:i===15?34:13}));
  s3.mergeCells(1,1,1,H3.length);s3.getCell(1,1).value=`TỔNG HỢP CÔNG TÁC ĐẤU THẦU THEO ĐƠN VỊ – KẾT QUẢ NĂM ${Y.Y1}, KẾ HOẠCH NĂM ${Y.Y2}`;s3.getCell(1,1).font={...F,bold:true,size:13};s3.getCell(1,1).alignment={horizontal:'center'};
  s3.mergeCells(2,1,2,H3.length);s3.getCell(2,1).value='ĐVT: Triệu đồng';s3.getCell(2,1).font={...F,italic:true};s3.getCell(2,1).alignment={horizontal:'right'};
  H3.forEach((h,i)=>{const c=s3.getCell(4,i+1);c.value=h;c.font={...F,bold:true};c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.border=BD;c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE8F1F5'}}});s3.getRow(4).height=48;
  const cnt=(l,k)=>l.filter(x=>x.kq===k||(k==='truot'&&x.kq==='huy')).length,val=(l,k)=>l.filter(x=>x.kq===k||(k==='truot'&&x.kq==='huy')).reduce((a,x)=>a+(x.gia_tri||0),0),tot=l=>l.reduce((a,x)=>a+(x.gia_tri||0),0);
  {const rb=renderBlocks(s3,5,H3.length,u=>{const a=u.kq?u.kq.recs:[],b=u.kh?u.kh.recs:[];
      if(!u.kq&&!u.kh)return [null,null,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,undefined,u.missingNote||'Không có biểu BM 10, BM 11'];
      return [null,null,a.length,tot(a),cnt(a,'trung'),val(a,'trung'),cnt(a,'cdth'),val(a,'cdth'),cnt(a,'truot'),val(a,'truot'),cnt(a,'cho'),val(a,'cho'),undefined,b.length,tot(b),[u.kq?'':'Không có biểu BM 10',u.kh?'':'Không có biểu BM 11'].filter(Boolean).join('; ')]},
    [2,3,4,5,6,7,8,9,10,11,13,14],[[12,r=>`IF(D${r}=0,"",(F${r}+H${r})/D${r})`]],15,'Chưa có biểu đấu thầu');
   [2,3,4,5,6,7,8,9,10,11,13,14].forEach(c=>rb.fmt(c,NUM));rb.fmt(12,PCT);}

  /* Sheet 4: theo phân loại */
  const s4=wb.addWorksheet('Tong hop theo phan loai');
  const H4=['Mã','Phân loại','Số gói tham gia','Giá trị tham gia','Trúng thầu','Chỉ định thầu','Trượt','Chờ','Tỷ lệ trúng + chỉ định',`KH ${Y.Y2} – số gói`,`KH ${Y.Y2} – giá trị`];
  s4.columns=H4.map((h,i)=>({width:i===1?50:i===0?9:14}));
  s4.mergeCells(1,1,1,H4.length);s4.getCell(1,1).value=`TỔNG HỢP ĐẤU THẦU THEO LĨNH VỰC VÀ PHÂN LOẠI CÔNG TRÌNH (THEO MẪU BM 07)`;s4.getCell(1,1).font={...F,bold:true,size:13};s4.getCell(1,1).alignment={horizontal:'center'};
  s4.mergeCells(2,1,2,H4.length);s4.getCell(2,1).value='ĐVT: Triệu đồng';s4.getCell(2,1).font={...F,italic:true};s4.getCell(2,1).alignment={horizontal:'right'};
  H4.forEach((h,i)=>{const c=s4.getCell(4,i+1);c.value=h;c.font={...F,bold:true};c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.border=BD;c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE8F1F5'}}});s4.getRow(4).height=36;
  const allKQ=units.flatMap(u=>u.kq?u.kq.recs:[]),allKH=units.flatMap(u=>u.kh?u.kh.recs:[]);
  let r4=5;const top=[];
  GROUPS.forEach(g=>{const a=allKQ.filter(g.f),b=allKH.filter(g.f);if(!g.lv)top.push(r4);
    const v=[g.code,(g.lv?'   '.repeat(g.lv):'')+g.name,a.length,tot(a),val(a,'trung'),val(a,'cdth'),val(a,'truot'),val(a,'cho'),{formula:`IF(D${r4}=0,"",(E${r4}+F${r4})/D${r4})`},b.length,tot(b)];
    v.forEach((x,j)=>{const c=s4.getCell(r4,j+1);c.value=x;c.font={...F,bold:!g.lv,italic:g.lv>1};c.border=BD;if(j>=2)c.numFmt=j===8?PCT:NUM;if(!g.lv)c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFDDEBF0'}}});r4++});
  for(let j=1;j<=H4.length;j++){const c=s4.getCell(r4,j);c.border=BD;c.font={...F,bold:true};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFFFE3EC'}}}
  s4.getCell(r4,2).value='TỔNG CỘNG';
  ['C','D','E','F','G','H','J','K'].forEach(L=>{const c=s4.getCell(`${L}${r4}`);c.value={formula:top.map(n=>L+n).join('+')};c.numFmt=NUM});
  s4.getCell(`I${r4}`).value={formula:`IF(D${r4}=0,"",(E${r4}+F${r4})/D${r4})`};s4.getCell(`I${r4}`).numFmt=PCT;

  /* Sheet 5: rà soát */
  const s5=wb.addWorksheet('Ra soat so lieu');
  const H5=['STT','Đơn vị','Biểu','Tệp nguồn','Sheet','ĐVT gốc','Số dòng','Nội dung cần kiểm tra'];
  s5.columns=[{width:6},{width:30},{width:8},{width:55},{width:26},{width:24},{width:9},{width:90}];
  H5.forEach((h,i)=>{const c=s5.getCell(1,i+1);c.value=h;c.font={...F,bold:true};c.border=BD;c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFE8F1F5'}}});
  let r5=2,n5=0;
  units.concat(opt.missing||[]).forEach(u=>{n5++;
    const parts=[['kq','BM 10'],['kh','BM 11']];
    parts.forEach(([k,lbl],j)=>{const p=u[k];const notes=p?(p.notes.length?p.notes:['Đạt']):[u.missingNote||'Không có biểu trong thư mục của đơn vị'];
      notes.forEach((t,m)=>{const v=[j||m?'':n5,j||m?'':u.name,m?'':lbl,m?'':(p?p.file:''),m?'':(p?p.sheet:''),m?'':(p?p.scale.unit:''),m?'':(p?p.recs.length:''),t];
        v.forEach((y,q)=>{const c=s5.getCell(r5,q+1);c.value=y;c.font={...F,color:/Đạt/.test(t)?undefined:{argb:'FF9A5A00'}};c.border=BD;c.alignment={vertical:'top',wrapText:q===7||q===3}});r5++})});
  });
  return wb;
}
const api={build};
if(typeof module!=='undefined')module.exports=api;else root.DauThauX=api;
})(typeof window!=='undefined'?window:globalThis);
