/* Xuất BM 07 tổng hợp bằng ExcelJS – dùng chung trình duyệt và Node */
(function(root){
function build(ExcelJS,BM,units,opt){
  const Y=opt.years,{COLS,KEYS,SECTIONS}=BM;
  units=BM.sortUnits(units);
  const NC=COLS.length;
  const isN=i=>COLS[i].t==='n';
  const wb=new ExcelJS.Workbook();wb.creator='Thống kê đa nguồn';wb.created=new Date();
  const F={name:'Times New Roman',size:11};
  const thin={style:'thin'},B={top:thin,left:thin,bottom:thin,right:thin};
  const NUM='#,##0;-#,##0;"-"';
  const col=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
  const roman=n=>{const m=[[1000,'M'],[900,'CM'],[500,'D'],[400,'CD'],[100,'C'],[90,'XC'],[50,'L'],[40,'XL'],[10,'X'],[9,'IX'],[5,'V'],[4,'IV'],[1,'I']];let s='';m.forEach(([v,r])=>{while(n>=v){s+=r;n-=v}});return s};

  const s0=wb.addWorksheet('Tong quan',{views:[{showGridLines:false}],pageSetup:{paperSize:9,orientation:'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0}});
  /* ---------- Sheet 1: BM 07 tổng hợp ---------- */
  const ws=wb.addWorksheet('BM 07 tong hop',{views:[{state:'frozen',xSplit:2,ySplit:10}],
    pageSetup:{paperSize:8,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.3,right:.3,top:.4,bottom:.4,header:.2,footer:.2},printTitlesRow:'7:10'}});
  const TW={2:15,3:11,4:24,5:18,6:14,7:12,8:11,9:12};ws.columns=COLS.map((c,i)=>({width:i===0?6:i===1?44:i===NC-1?28:c.t==='n'?13:(TW[i]||14)}));
  const put=(r,c,v,st={})=>{const cell=ws.getCell(r,c+1);cell.value=v;cell.font={...F,...(st.font||{})};if(st.al)cell.alignment=st.al;if(st.b)cell.border=B;if(st.fill)cell.fill={type:'pattern',pattern:'solid',fgColor:{argb:st.fill}};if(st.nf)cell.numFmt=st.nf;return cell};
  ws.mergeCells(1,1,1,10);put(1,0,(opt.top||'TỔNG CÔNG TY THÀNH AN').toUpperCase(),{al:{horizontal:'center'}});
  ws.mergeCells(2,1,2,10);put(2,0,(opt.org||'PHÒNG THAM MƯU - KẾ HOẠCH').toUpperCase(),{font:{bold:true,underline:true},al:{horizontal:'center'}});
  ws.mergeCells(1,NC-5,1,NC);put(1,NC-6,'BM: 07/KHTC.DMCT',{font:{italic:true},al:{horizontal:'right'}});
  ws.mergeCells(4,1,4,NC);put(4,0,`BÁO CÁO TỔNG HỢP DANH MỤC CÔNG TRÌNH THỰC HIỆN NĂM ${Y.Y1}, KẾ HOẠCH NĂM ${Y.Y2}`,{font:{bold:true,size:14},al:{horizontal:'center'}});
  ws.mergeCells(5,1,5,NC);put(5,0,`(Tổng hợp từ báo cáo BM 07 của ${units.length} đơn vị)`,{font:{italic:true},al:{horizontal:'center'}});
  ws.mergeCells(6,NC-5,6,NC);put(6,NC-6,'ĐVT: Triệu đồng',{font:{italic:true},al:{horizontal:'right'}});
  const H=[[0,0,2,0,'TT'],[0,1,2,1,'Tên công trình/ Gói thầu\n(Hạng mục công trình)'],[0,2,0,10,'Thông tin về hợp đồng'],
    [1,2,2,2,'Số hợp đồng'],[1,3,2,3,'Ngày ký hợp đồng'],[1,4,2,4,'Chủ đầu tư'],[1,5,2,5,'Địa điểm xây dựng'],[1,6,2,6,'Nguồn vốn'],[1,7,2,7,'Loại hợp đồng'],[1,8,1,9,'Tiến độ thi công'],[2,8,2,8,'Thời điểm khởi công'],[2,9,2,9,'Thời điểm hoàn thành theo HĐ, PLHĐ'],[1,10,2,10,'Giá trị HĐ/PLHĐ'],
    [0,11,0,12,`Kế hoạch năm ${Y.Y1}`],[1,11,2,11,'Giá trị SX'],[1,12,2,12,'Doanh thu'],
    [0,13,0,17,'Thực hiện GTSX (chi tiết công trình, hợp đồng)'],[1,13,2,13,`Đến hết 31/12/${Y.Y0}`],[1,14,1,16,`Năm ${Y.Y1}`],[2,14,2,14,'11 tháng đầu năm'],[2,15,2,15,'Dự kiến tháng 12'],[2,16,2,16,'Dự kiến thực hiện năm'],[1,17,2,17,'Lũy kế từ khởi công đến kỳ báo cáo'],
    [0,18,0,22,'Thực hiện doanh thu (chi tiết công trình, hợp đồng)'],[1,18,2,18,`Đến hết 31/12/${Y.Y0}`],[1,19,1,21,`Năm ${Y.Y1}`],[2,19,2,19,'11 tháng'],[2,20,2,20,'Dự kiến tháng 12'],[2,21,2,21,'Dự kiến thực hiện năm'],[1,22,2,22,'Lũy kế từ khởi công đến kỳ báo cáo'],
    [0,23,0,26,'Giá trị thanh toán A-B'],[1,23,2,23,`Đến hết 31/12/${Y.Y0}`],[1,24,1,25,`Năm ${Y.Y1}`],[2,24,2,24,'11 tháng'],[2,25,2,25,'Dự kiến năm'],[1,26,2,26,'Lũy kế từ khởi công đến kỳ báo cáo'],
    [0,27,0,30,'Tiền CĐT tạm ứng và thanh toán'],[1,27,2,27,`Đến hết 31/12/${Y.Y0}`],[1,28,1,29,`Năm ${Y.Y1}`],[2,28,2,28,'11 tháng'],[2,29,2,29,'Dự kiến năm'],[1,30,2,30,'Lũy kế từ khởi công đến kỳ báo cáo'],
    [0,31,2,31,'Giá trị sản xuất dở dang theo SL báo cáo'],
    [0,32,0,46,`Kế hoạch năm ${Y.Y2} (chi tiết công trình, hợp đồng)`],[1,32,2,32,'Tổng cộng'],[1,33,1,35,'Chia ra'],[2,33,2,33,'Công trình chuyển tiếp'],[2,34,2,34,'Công trình khởi công mới'],[2,35,2,35,'Công trình đang tiếp cận'],
    [1,36,1,40,'GTSX'],[2,36,2,36,'Cộng'],[2,37,2,37,'Quý I'],[2,38,2,38,'Quý II'],[2,39,2,39,'Quý III'],[2,40,2,40,'Quý IV'],
    [1,41,1,45,'Doanh thu'],[2,41,2,41,'Cộng'],[2,42,2,42,'Quý I'],[2,43,2,43,'Quý II'],[2,44,2,44,'Quý III'],[2,45,2,45,'Quý IV'],[1,46,2,46,'Kế hoạch vốn (CĐT) của công trình'],
    [0,47,2,47,'Ghi chú']];
  const R0=7;
  for(let r=R0;r<R0+4;r++)for(let c=0;c<NC;c++)put(r,c,null,{b:1,font:{bold:true},al:{horizontal:'center',vertical:'middle',wrapText:true},fill:'FFD9EAD3'});
  H.forEach(([r1,c1,r2,c2,t])=>{if(r1!==r2||c1!==c2)ws.mergeCells(R0+r1,c1+1,R0+r2,c2+1);put(R0+r1,c1,t,{b:1,font:{bold:true},al:{horizontal:'center',vertical:'middle',wrapText:true},fill:'FFD9EAD3'})});
  ws.getRow(R0).height=30;ws.getRow(R0+1).height=30;ws.getRow(R0+2).height=48;
  for(let c=0;c<NC;c++)put(R0+3,c,`(${c+1})`,{b:1,font:{italic:true,size:10},al:{horizontal:'center'}});

  let r=R0+4;const first=r;
  const secRowsIdx=[];const unitStats={};
  const valOf=(rec,i)=>{const v=rec[KEYS[i]];return v==null||v===''?null:v};
  const bodyRow=(rec,tt,style)=>{
    for(let c=0;c<NC;c++){
      let v=c===0?tt:valOf(rec,c);
      if(c===NC-1&&rec._adj)v=(v?v+'; ':'')+'Phần chênh giữa chi tiết và dòng tổng của đơn vị';
      put(r,c,v,{b:1,nf:isN(c)?NUM:undefined,font:style.font||{},al:{vertical:'top',wrapText:!isN(c),horizontal:c===0||(c>=3&&c<=9&&c!==4&&c!==5)?'center':undefined},fill:rec._doubt&&rec._doubt[KEYS[c]]?'FFFFEB84':style.fill});
      if(rec._doubt&&rec._doubt[KEYS[c]])ws.getCell(r,c+1).note='Chưa đối chiếu bản gốc: '+rec._doubt[KEYS[c]];
    }
    r++;
  };
  const sumRow=(tt,name,from,to,style,res)=>{
    put(r,0,tt,{b:1,font:style.font,al:{horizontal:'center'},fill:style.fill});
    put(r,1,name,{b:1,font:style.font,fill:style.fill,al:{wrapText:true}});
    for(let c=2;c<NC;c++){
      if(isN(c)&&to>=from)put(r,c,{formula:`SUBTOTAL(9,${col(c)}${from}:${col(c)}${to})`,result:res?res[c]:undefined},{b:1,nf:NUM,font:style.font,fill:style.fill});
      else put(r,c,null,{b:1,fill:style.fill});
    }
    return r++;
  };
  const sums=list=>{const o=[];for(let c=0;c<NC;c++)if(isN(c))o[c]=list.reduce((a,x)=>a+(Number(valOf(x,c))||0),0);return o};
  // cây nhóm theo mẫu BM 07
  const kvOf=BM.kvOf,lhOf=BM.lhOf;
  const TREE={
    A:[['I','Công trình trong Quân đội',[['I.1','Công trình dân dụng công nghiệp',x=>kvOf(x)==='Q'&&lhOf(x)==='D'],['I.2','Công trình hạ tầng kỹ thuật, đường giao thông',x=>kvOf(x)==='Q'&&lhOf(x)==='H']]],
       ['II','Công trình ngoài Quân đội',[['II.1','Công trình dân dụng công nghiệp',x=>kvOf(x)!=='Q'&&lhOf(x)==='D'],['II.2','Công trình hạ tầng kỹ thuật, đường giao thông',x=>kvOf(x)!=='Q'&&lhOf(x)==='H']]]],
    B:[['I','Công trình trong Quân đội',x=>kvOf(x)==='Q'],['II','Công trình ngoài Quân đội',x=>kvOf(x)!=='Q']]
  };
  const listOf=u=>u.recs.concat(opt.includeAdj===false?[]:u.adj);
  // dòng bù chênh lệch: xếp vào nhóm có nhiều công trình nhất của đơn vị trong mục đó
  units.forEach(u=>{const L2=listOf(u);L2.filter(x=>x._adj).forEach(a=>{const same=u.recs.filter(x=>x.sec===a.sec);
    if(!same.length)return;const cQ=same.filter(x=>kvOf(x)==='Q').length;a._kv=cQ*2>=same.length?'Q':'N';
    const pool=same.filter(x=>kvOf(x)===a._kv);const cH=pool.filter(x=>lhOf(x)==='H').length;a._lh=cH*2>pool.length?'H':'D'})});
  const grpStat=[];
  const leaf=(filter,L)=>{
    let k=0;
    units.forEach(u=>{
      const list=listOf(u).filter(x=>x.sec===L&&filter(x));if(!list.length)return;
      const uAt=r;r++;k++;let n=0;
      list.forEach(x=>bodyRow(x,x._adj?'':`${k}.${++n}`,{font:x._adj?{italic:true,color:{argb:'FF7A4B00'}}:{}}));
      const save=r;r=uAt;sumRow(String(k),u.name,uAt+1,save-1,{font:{bold:true,italic:true},fill:'FFF7FBF5'},sums(list));r=save;
      const st=unitStats[u.name]||(unitStats[u.name]={});st[L]=(st[L]||0)+list.length;
    });
  };
  const node=(tt,name,kids,L,lv,path)=>{
    const at=r;r++;
    if(typeof kids==='function')leaf(kids,L);else kids.forEach(([t,n,k])=>node(t,n,k,L,lv+1,path+' – '+n));
    const save=r;r=at;
    const sel=all.filter(x=>x.sec===L&&(typeof kids==='function'?kids(x):kids.some(function f(c){return typeof c[2]==='function'?c[2](x):c[2].some(f)})));
    sumRow(tt,name,at+1,save-1,{font:{bold:true,italic:lv>1},fill:lv>1?'FFF0F7EC':'FFE2EFDA'},sums(sel));r=save;
    grpStat.push({L,tt,name:path,list:sel});
  };
  const all=units.flatMap(listOf);
  SECTIONS.forEach(([L,name])=>{
    const secAt=r;r++;
    if(TREE[L])TREE[L].forEach(([t,n,k])=>node(t,n,k,L,1,name+' – '+n));
    else leaf(()=>true,L);
    const save=r;r=secAt;sumRow(L,name,secAt+1,save-1,{font:{bold:true},fill:'FFC6E0B4'},sums(all.filter(x=>x.sec===L)));r=save;
    secRowsIdx.push(secAt);
  });
  const last=r-1;
  sumRow('','TỔNG CỘNG',first,last,{font:{bold:true},fill:'FFFFF2CC'},sums(all));
  r++;
  const note=[['- Các công trình đã hoàn thành chưa lập hồ sơ quyết toán:',null,''],['+ Số công trình:',null,'Công trình (Gói thầu)'],['+ Giá trị sản lượng thực hiện:',null,'Triệu đồng'],['+ Giá trị đã lập hồ sơ thanh toán:',null,'Triệu đồng'],
    [`- Các công trình đã hoàn thành năm ${Y.Y1} đã lập quyết toán:`,null,'Công trình (Gói thầu)'],[`+ Giá trị đã lập hồ sơ quyết toán năm ${Y.Y1}:`,null,'Triệu đồng']];
  note.forEach(([t,v,d])=>{put(r,1,t,{font:/^-/.test(t)?{bold:true}:{}});if(d){put(r,2,v,{nf:NUM});put(r,3,d)}r++});
  r++;ws.mergeCells(r,2,r,17);put(r,1,'Ghi chú: Đánh giá mức độ hoàn thành so với kế hoạch (Vượt, đạt, không đạt), nguyên nhân cụ thể.',{font:{italic:true}});
  r+=3;
  const sig=[[2,'NGƯỜI LẬP'],[14,'CƠ QUAN KẾ HOẠCH'],[22,'CƠ QUAN TÀI CHÍNH'],[38,(opt.signer||'CHỈ HUY ĐƠN VỊ').toUpperCase()]];
  sig.forEach(([c,t])=>{ws.mergeCells(r,c+1,r,c+6);put(r,c,t,{font:{bold:true},al:{horizontal:'center'}})});
  if(opt.signerName){ws.mergeCells(r+5,39,r+5,44);put(r+5,38,opt.signerName,{font:{bold:true},al:{horizontal:'center'}})}

  /* bảng theo đơn vị chia khối: TỔNG CỘNG, I. Khối công ty mẹ, II. Khối công ty cổ phần, Công ty Thành An 11 */
  function renderBlocks(ws,start,ncol,vals,sumIdx,pct,noteIdx,missingNote){
    const rows=BM.blockRows(units);const L=i=>{let s='';i++;while(i>0){const m=(i-1)%26;s=String.fromCharCode(65+m)+s;i=Math.floor((i-1)/26)}return s};
    const fill=a=>({type:'pattern',pattern:'solid',fgColor:{argb:a}});
    let r=start;const pos=rows.map(x=>{const at=r;r++;return at});
    const topRows=[];
    rows.forEach((x,k)=>{const at=pos[k];
      const st=x.type==='total'?{font:{...F,bold:true},fill:fill('FFFFF2CC')}:x.type==='block'||x.single?{font:{...F,bold:true},fill:fill('FFC6E0B4')}:{font:F};
      const v=new Array(ncol).fill(null);
      if(x.type==='total'){v[1]='TỔNG CỘNG'}
      else if(x.type==='block'){v[0]=x.code;v[1]=x.name;topRows.push(at);
        const a=at+1,b=at+x.n;sumIdx.forEach(c=>v[c]={formula:`SUM(${L(c)}${a}:${L(c)}${b})`})}
      else{v[0]=x.single?x.code:x.stt;v[1]=x.single?x.name.toUpperCase():x.name;if(x.single)topRows.push(at);
        if(x.u){const w=vals(x.u);w.forEach((y,c)=>{if(c>1&&y!==undefined)v[c]=y})}else if(noteIdx!=null)v[noteIdx]=missingNote}
      pct.forEach(([c,f])=>{v[c]={formula:f(at)}});
      v.forEach((y,c)=>{const cell=ws.getCell(at,c+1);cell.value=y;cell.font=st.font;cell.border=B;if(st.fill)cell.fill=st.fill;cell.alignment={vertical:'top',wrapText:c===1||c===noteIdx,horizontal:c===0?'center':undefined}});
    });
    // ghi sẵn kết quả công thức để điện thoại, phần xem trước cũng hiện số
    const val=(at,c)=>{const v=ws.getCell(at,c+1).value;return v&&v.formula!=null?v.result||0:Number(v)||0};
    rows.forEach((x,k)=>{if(x.type==='block')sumIdx.forEach(c=>{let a=0;for(let i=1;i<=x.n;i++)a+=val(pos[k]+i,c);const q=ws.getCell(pos[k],c+1);q.value={formula:q.value.formula,result:a}})});
    const t=pos[0];sumIdx.forEach(c=>{ws.getCell(t,c+1).value={formula:topRows.map(n=>L(c)+n).join('+')||'0',result:topRows.reduce((a,n)=>a+val(n,c),0)}});
    pct.forEach(([c,f])=>pos.forEach(at=>{const m=f(at).match(/([A-Z]+)\d+\/([A-Z]+)\d+\)$/),ix=q=>q.split('').reduce((a,ch)=>a*26+ch.charCodeAt(0)-64,0)-1,d=val(at,ix(m[2]));ws.getCell(at,c+1).value={formula:f(at),result:d?val(at,ix(m[1]))/d:''}}));
    return {end:r,fmt:(c,f)=>{for(let i=start;i<r;i++)ws.getCell(i,c+1).numFmt=f}};
  }

  /* ---------- Sheet 2: tổng hợp theo đơn vị ---------- */
  const s2=wb.addWorksheet('Tong hop theo don vi',{views:[{state:'frozen',xSplit:2,ySplit:4}],pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});
  const head2=['STT','Đơn vị','Số công trình','Giá trị HĐ/PLHĐ',`KH ${Y.Y1} GTSX`,`KH ${Y.Y1} doanh thu`,`Ước TH ${Y.Y1} GTSX`,`Ước TH ${Y.Y1} doanh thu`,'% GTSX ước TH/KH','% DT ước TH/KH','GTSX dở dang',`KH ${Y.Y2} GTSX`,`KH ${Y.Y2} doanh thu`,`% KH ${Y.Y2}/ước TH ${Y.Y1} (GTSX)`,'Kết quả rà soát'];
  s2.columns=head2.map((h,i)=>({width:i===1?34:i===14?60:i===0?6:14}));
  s2.mergeCells(1,1,1,head2.length);Object.assign(s2.getCell(1,1),{value:`TỔNG HỢP CHỈ TIÊU THEO ĐƠN VỊ – THỰC HIỆN NĂM ${Y.Y1}, KẾ HOẠCH NĂM ${Y.Y2}`});s2.getCell(1,1).font={...F,bold:true,size:13};s2.getCell(1,1).alignment={horizontal:'center'};
  s2.mergeCells(2,1,2,head2.length);s2.getCell(2,1).value='ĐVT: Triệu đồng';s2.getCell(2,1).font={...F,italic:true};s2.getCell(2,1).alignment={horizontal:'right'};
  const hr=s2.getRow(4);head2.forEach((h,i)=>{const c=hr.getCell(i+1);c.value=h;c.font={...F,bold:true};c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.border=B;c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9EAD3'}}});hr.height=45;
  const S=(list,k)=>list.reduce((a,x)=>a+(Number(x[k])||0),0);
  {const rb=renderBlocks(s2,5,head2.length,u=>{const L2=u.recs.concat(opt.includeAdj===false?[]:u.adj);
      return [null,null,u.recs.length,S(L2,'gt_hd'),S(L2,'kh1_sx'),S(L2,'kh1_dt'),S(L2,'sx_nam'),S(L2,'dt_nam'),undefined,undefined,S(L2,'do_dang'),S(L2,'kh2_sx'),S(L2,'kh2_dt'),undefined,
        (u.issues||[]).filter(x=>x.lv!=='info').map(x=>x.t).join('\n')||'Khớp dòng tổng của đơn vị']},
    [2,3,4,5,6,7,10,11,12],[[8,r=>`IF(E${r}=0,"",G${r}/E${r})`],[9,r=>`IF(F${r}=0,"",H${r}/F${r})`],[13,r=>`IF(G${r}=0,"",L${r}/G${r})`]],14,'Chưa có số liệu BM 07');
   [2,3,4,5,6,7,10,11,12].forEach(c=>rb.fmt(c,NUM));[8,9,13].forEach(c=>rb.fmt(c,'0.0%'));}

  /* ---------- Sheet 3: theo lĩnh vực ---------- */
  const s3=wb.addWorksheet('Theo linh vuc');
  const head3=['Mã','Lĩnh vực','Số công trình',`KH ${Y.Y1} GTSX`,`Ước TH ${Y.Y1} GTSX`,'% TH/KH',`Ước TH ${Y.Y1} doanh thu`,`KH ${Y.Y2} GTSX`,`KH ${Y.Y2} doanh thu`];
  s3.columns=head3.map((h,i)=>({width:i===1?70:i===0?8:15}));
  head3.forEach((h,i)=>{const c=s3.getCell(1,i+1);c.value=h;c.font={...F,bold:true};c.border=B;c.alignment={horizontal:'center',vertical:'middle',wrapText:true};c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9EAD3'}}});
  const lines3=[];SECTIONS.forEach(([L,name])=>{lines3.push([L,name,all.filter(x=>x.sec===L),true]);grpStat.filter(g=>g.L===L).sort((a,b)=>a.tt.localeCompare(b.tt)).forEach(g=>lines3.push([L+'.'+g.tt,g.name,g.list,false]))});
  lines3.forEach(([L,name,list,top],i)=>{
    const rw=i+2;
    const v=[L,name,list.filter(x=>!x._adj).length,S(list,'kh1_sx'),S(list,'sx_nam'),{formula:`IF(D${rw}=0,"",E${rw}/D${rw})`},S(list,'dt_nam'),S(list,'kh2_sx'),S(list,'kh2_dt')];
    v.forEach((x,j)=>{const c=s3.getCell(rw,j+1);c.value=x;c.font={...F,bold:top,italic:!top};c.border=B;if(j>=2)c.numFmt=j===5?'0.0%':NUM});
  });
  const t3=lines3.length+2;
  ['','TỔNG CỘNG'].forEach((x,j)=>{s3.getCell(t3,j+1).value=x});
  const topR=lines3.map((x,i)=>x[3]?i+2:0).filter(Boolean);
  ['C','D','E','G','H','I'].forEach(L=>{s3.getCell(`${L}${t3}`).value={formula:topR.map(n=>L+n).join('+')};s3.getCell(`${L}${t3}`).numFmt=NUM});
  s3.getCell(`F${t3}`).value={formula:`IF(D${t3}=0,"",E${t3}/D${t3})`};s3.getCell(`F${t3}`).numFmt='0.0%';
  for(let j=1;j<=head3.length;j++){const c=s3.getCell(t3,j);c.font={...F,bold:true};c.border=B}

  /* ---------- Sheet 4: rà soát ---------- */
  const s4=wb.addWorksheet('Ra soat so lieu');
  const head4=['STT','Đơn vị','Tệp nguồn','Sheet','ĐVT gốc','Số công trình','Mức','Nội dung cần kiểm tra'];
  s4.columns=[{width:6},{width:30},{width:50},{width:18},{width:22},{width:12},{width:12},{width:90}];
  head4.forEach((h,i)=>{const c=s4.getCell(1,i+1);c.value=h;c.font={...F,bold:true};c.border=B;c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9EAD3'}}});
  let r4=2,n4=0;
  units.forEach(u=>{
    const iss=(u.issues||[]);const list=iss.length?iss:[{lv:'ok',t:'Khớp dòng tổng của đơn vị'}];
    list.forEach((x,j)=>{
      const v=[j?'':++n4,j?'':u.name,j?'':u.file,j?'':u.sheet,j?'':u.unitLabel,j?'':u.recs.length,{err:'Lỗi',warn:'Cần xem',info:'Ghi chú',ok:'Đạt'}[x.lv]||x.lv,x.t];
      v.forEach((y,k)=>{const c=s4.getCell(r4,k+1);c.value=y;c.font={...F,color:x.lv==='warn'?{argb:'FF9A5A00'}:x.lv==='err'?{argb:'FFC00030'}:undefined};c.border=B;c.alignment={vertical:'top',wrapText:k===7||k===2}});
      r4++;
    });
  });
  /* ---------- Ô số chưa đối chiếu với bản scan, ảnh ---------- */
  const td=units.flatMap(u=>(u.todo||[]).map(t=>({u,t})));
  if(td.length){const s5=wb.addWorksheet('O so can soat');s5.columns=[{width:6},{width:28},{width:40},{width:56},{width:36},{width:18},{width:38}];
    ['STT','Đơn vị','Tệp nguồn','Công trình','Chỉ tiêu','Số đọc được','Lý do'].forEach((h,i)=>{const c=s5.getCell(1,i+1);c.value=h;c.font={...F,bold:true};c.border=B;c.fill={type:'pattern',pattern:'solid',fgColor:{argb:'FFD9EAD3'}}});
    td.forEach(({u,t},i)=>[i+1,u.name,u.file,t.ten,t.label,t.raw,t.why].forEach((v,k)=>{const c=s5.getCell(i+2,k+1);c.value=v;c.font=F;c.border=B;c.alignment={vertical:'top',wrapText:k>1};if(typeof v==='number'&&k)c.numFmt='#,##0.##'}))}
  /* ---------- Trang tổng quan: số chính, biểu đồ, điểm cần chú ý ---------- */
  s0.columns=Array.from({length:10},()=>({width:11.5}));
  const p0=(r,c1,c2,v,o={})=>{s0.mergeCells(r,c1,r,c2);const c=s0.getCell(r,c1);c.value=v;c.font={...F,size:o.s||11,bold:!!o.b,italic:!!o.i,color:o.c?{argb:o.c}:undefined};c.alignment={horizontal:o.al||'left',vertical:'middle',wrapText:true};if(o.nf)c.numFmt=o.nf;if(o.fill)for(let q=c1;q<=c2;q++)s0.getCell(r,q).fill={type:'pattern',pattern:'solid',fgColor:{argb:o.fill}};return c};
  const T0=k=>S(all,k),k1=T0('kh1_sx'),th=T0('sx_nam'),d1=T0('kh1_dt'),dn=T0('dt_nam'),k2=T0('kh2_sx'),d2=T0('kh2_dt'),dd=T0('do_dang'),pc=(a,b)=>b?(a/b*100).toLocaleString('vi-VN',{maximumFractionDigits:1})+'%':'–';
  p0(1,1,10,`TỔNG QUAN SỐ LIỆU THỰC HIỆN NĂM ${Y.Y1}, KẾ HOẠCH NĂM ${Y.Y2}`,{b:1,s:15,al:'center'});s0.getRow(1).height=28;
  p0(2,1,10,`Tổng hợp ${units.length} đơn vị, ${all.filter(x=>!x._adj).length.toLocaleString('vi-VN')} công trình. Đơn vị tính: tỷ đồng`,{i:1,al:'center'});
  const REF=c=>`'Tong hop theo don vi'!${c}5/1000`;
  [[`Ước TH GTSX ${Y.Y1}`,'G',th,`đạt ${pc(th,k1)} KH`],[`Ước TH doanh thu ${Y.Y1}`,'H',dn,`đạt ${pc(dn,d1)} KH`],[`KH GTSX ${Y.Y2}`,'L',k2,`bằng ${pc(k2,th)} ước TH`],[`KH doanh thu ${Y.Y2}`,'M',d2,`bằng ${pc(d2,dn)} ước TH`],['GTSX dở dang','K',dd,'chuyển sang năm sau']].forEach(([l,c,v,s],i)=>{const a=i*2+1,f=i?'FFF1F6F2':'FFC6E0B4';p0(4,a,a+1,l,{al:'center',fill:f});p0(5,a,a+1,{formula:REF(c),result:v/1000},{b:1,s:20,al:'center',nf:'#,##0',fill:f});p0(6,a,a+1,s,{al:'center',i:1,fill:f})});
  s0.getRow(5).height=32;let r0=8;
  const low=units.map(u=>{const L=listOf(u);return {n:u.name,a:S(L,'kh1_sx'),b:S(L,'sx_nam')}}).filter(x=>x.a>0&&x.b/x.a<.8).sort((a,b)=>a.b/a.a-b.b/b.a),bad=units.filter(u=>(u.issues||[]).some(i=>/chưa khớp dòng tổng/.test(i.t))),nt=[];
  if(td.length)nt.push(`Còn ${td.length} ô số đọc từ bản scan, ảnh chụp chưa đối chiếu (ô nền vàng ở trang BM 07, danh sách ở trang "O so can soat").`);
  if(low.length)nt.push(`${low.length} đơn vị ước đạt dưới 80% kế hoạch: ${low.map(x=>`${x.n} (${pc(x.b,x.a)})`).join(', ')}.`);
  if(bad.length)nt.push(`${bad.length} đơn vị có chi tiết công trình chưa khớp dòng tổng: ${bad.map(u=>u.name).join(', ')}.`);
  if(nt.length){p0(r0++,1,10,'Điểm cần chú ý',{b:1,s:13});nt.forEach(t=>{p0(r0,1,10,'- '+t);s0.getRow(r0).height=16*Math.ceil(t.length/105)+2;r0++});r0++}
  (opt.charts||[]).forEach(c=>{const id=wb.addImage({base64:c.png,extension:'png'}),w=800,h=Math.round(c.h*w/c.w);s0.addImage(id,{tl:{col:0.1,row:r0-1},ext:{width:w,height:h}});r0+=Math.ceil(h/20)+1});
  wb.calcProperties={fullCalcOnLoad:true};
  return wb;
}
const api={build};
if(typeof module!=='undefined')module.exports=api;else root.BM07X=api;
})(typeof window!=='undefined'?window:globalThis);
