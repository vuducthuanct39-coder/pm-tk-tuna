/* Xuất Excel, Word cho các biểu do phần mềm tự lập */
(function(root){
const isN=v=>typeof v==='number'&&isFinite(v),G=()=>root.GOM;
const colL=n=>{let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=(n-m-1)/26}return s};
const low=s=>s.charAt(0).toLocaleLowerCase('vi')+s.slice(1);
const cap=s=>'TỔNG HỢP '+s.toLocaleUpperCase('vi').replace(/^(TỔNG HỢP|BÁO CÁO) /,'');
const perL=(P,V)=>V.kind==='ky'?`${P.pers[0].l} đến ${low(P.pers[P.pers.length-1].l)}`:V.per?V.per.l:P.pers.length?P.pers[P.pers.length-1].l:'';

/* ---------- Excel ---------- */
const F='Times New Roman',BD={style:'thin',color:{argb:'FF9DB3A5'}},box={top:BD,left:BD,bottom:BD,right:BD};
const fill=c=>({type:'pattern',pattern:'solid',fgColor:{argb:c}});
function sheetName(wb,n){let s=n.replace(/[\\\/?*\[\]:']/g,' ').replace(/\s+/g,' ').trim().slice(0,27)||'Bieu',k=s,i=2;while(wb.worksheets.some(w=>w.name.toLowerCase()===k.toLowerCase()))k=s.slice(0,25)+' '+i++;return k}
function put(ws,r,c,v,o={}){const x=ws.getCell(r,c);x.value=v;x.font={name:F,size:o.s||12,bold:!!o.b,italic:!!o.i,color:o.color?{argb:o.color}:undefined};x.alignment={vertical:'middle',horizontal:o.al||'left',wrapText:o.w!==false};if(o.fill)x.fill=fill(o.fill);if(o.box)x.border=box;if(o.nf)x.numFmt=o.nf;return x}
/* công thức chỉ ghi khi tính ra đúng bằng số đã có */
function formula(V,ri,ci,r0){
  const row=V.rows[ri],c=V.cols[ci],L=colL(ci+1),v=row.c[ci],num=i=>{const x=V.rows[i].c[ci];return isN(x)?x:0},ok=x=>isN(x)&&Math.abs(x-v)<=Math.max(1e-6,Math.abs(v)*1e-9);
  if(!isN(v)||c.cnt)return null;const R=r0+ri;
  if(c.delta){const a=ci-2,b=ci-1;return `${colL(b+1)}${R}-${colL(a+1)}${R}`}
  if(c.growth){return `${colL(ci-1)}${R}/${colL(ci-2)}${R}*100`}
  if(c.pct){if(c.ra==null)return null;const a=V.cols.findIndex(x=>x.src===c.ra&&!x.perk),b=V.cols.findIndex(x=>x.src===c.rb&&!x.perk);if(a<0||b<0||!row.c[b])return null;return ok(row.c[a]/row.c[b]*100)?`${colL(a+1)}${R}/${colL(b+1)}${R}*100`:null}
  if(c.sumRow){const f=V.cols.findIndex(x=>x.src===c.src),s=row.c.slice(f,ci).reduce((a,x)=>a+(isN(x)?x:0),0);return ok(s)?`SUM(${colL(f+1)}${R}:${colL(ci)}${R})`:null}
  if(c.avg||!row.kids||!row.kids.length||(row.ty!=='tot'&&row.ty!=='g'))return null;
  if(!ok(row.kids.reduce((a,i)=>a+num(i),0)))return null;const k=row.kids,a=k[0],b=k[k.length-1];
  if(V.rows.slice(a,b+1).every((x,q)=>k.includes(a+q)||x.ty==='sec'))return `SUM(${L}${r0+a}:${L}${r0+b})`;
  return k.length<=60?k.map(i=>L+(r0+i)).join('+'):null;
}
function table(ws,V,r){
  const n=V.cols.length,tx=V.cols.some(c=>c.t==='t'&&c.wide);
  V.cols.forEach((c,j)=>put(ws,r,j+1,c.name,{b:1,al:'center',fill:'FFE2EFDA',box:1,s:11.5}));
  const r0=r+1;V.rows.forEach((x,i)=>{const b=x.ty==='tot'||x.ty==='g',fl=x.ty==='tot'?'FFFFF2CC':x.ty==='g'?'FFF1F8EE':null;
    V.cols.forEach((c,j)=>{const v=x.c[j],f=formula(V,i,j,r0),dec=isN(v)&&(c.pct||V.dec&&V.dec[j]);put(ws,r0+i,j+1,f?{formula:f,result:v}:v==null?null:v,{b:b,i:x.ty==='sec',al:j===0||c.cnt?'center':c.t==='n'||isN(v)?'right':'left',box:1,fill:fl,nf:isN(v)&&j?(dec?'#,##0.0;-#,##0.0;0':'#,##0;-#,##0;0'):undefined,s:12})})});
  V.cols.forEach((c,j)=>{const ln=Math.max(...V.rows.slice(0,400).map(x=>String(isN(x.c[j])?Math.round(x.c[j]).toLocaleString('vi-VN'):x.c[j]??'').length),4),w=j===0?6:c.t==='n'?Math.min(20,Math.max(12,ln+3)):Math.min(c.wide||j===1?48:30,Math.max(12,ln*1.05+2)),col=ws.getColumn(j+1);col.width=Math.max(col.width||0,w)});
  const lines=(t,w)=>{let n=1,l=0;String(t).split(' ').forEach(x=>{if(l&&l+x.length+1>w){n++;l=x.length}else l+=x.length+(l?1:0)});return n};
  ws.getRow(r).height=Math.max(32,16*Math.max(...V.cols.map((c,j)=>lines(c.name,ws.getColumn(j+1).width-2.5)))+6);
  V.rows.forEach((x,i)=>{const k=Math.max(...V.cols.map((c,j)=>typeof x.c[j]==='string'?lines(x.c[j],(V.w&&V.w[j]||ws.getColumn(j+1).width)-1.5):1));if(k>1)ws.getRow(r0+i).height=16*k+2});
  return r0+V.rows.length;
}
function setDec(V){V.dec=V.cols.map((c,j)=>c.t==='n'&&!c.pct&&V.rows.some(r=>isN(r.c[j])&&Math.abs(r.c[j]-Math.round(r.c[j]))>1e-6))}
function topicSheet(wb,P,V,o,sub){
  setDec(V);const n=Math.max(3,V.cols.length),ws=wb.addWorksheet(sheetName(wb,(o.no?o.no+'. ':'')+P.name+(sub?' - chi tiết':'')),{pageSetup:{paperSize:9,orientation:n>7?'landscape':'portrait',fitToPage:true,fitToWidth:1,fitToHeight:0,margins:{left:.5,right:.4,top:.6,bottom:.6,header:.3,footer:.3}}});
  const line=(r,t,x)=>{ws.mergeCells(r,1,r,n);put(ws,r,1,t,{al:'center',...x})};
  let r=1;if(o.org){put(ws,r,1,o.org.toLocaleUpperCase('vi'),{b:1,w:false});r++}
  line(r++,cap(P.name)+(sub?' (CHI TIẾT)':''),{b:1,s:14});ws.getRow(r-1).height=P.name.length>50?40:24;
  const pl=perL(P,V);if(pl)line(r++,pl,{i:1});if(V.unit){ws.mergeCells(r,1,r,n);put(ws,r++,1,`Đơn vị tính: ${V.unit}`,{i:1,al:'right'})}else r++;
  const h=r;r=table(ws,V,r)+1;ws.views=[{state:'frozen',ySplit:h,xSplit:V.cols.length>6?2:0}];ws.pageSetup.printTitlesRow=`${h}:${h}`;
  if(V.rows.length>12)ws.autoFilter={from:{row:h,column:1},to:{row:h,column:V.cols.length}};
  const note=t=>{ws.mergeCells(r,1,r,n);put(ws,r,1,t,{i:1,s:11});ws.getRow(r).height=15*Math.ceil(t.length/(n>6?130:85));r++};
  if(V.miss)note('Lưu ý: '+V.miss);if(!sub)G().remarks(P).forEach(x=>note('- '+x));
  note('Nguồn: '+P.tabs.map(T=>G().lab(T)).join('; ')+'.');
  if(!sub&&o.chart){const id=wb.addImage({base64:o.chart.png,extension:'png'});ws.addImage(id,{tl:{col:0,row:r},ext:{width:640,height:Math.round(o.chart.h*640/o.chart.w)}})}
  return ws;
}
function xlsx(XJ,topics,o){ // topics: [{P,V,chart}]
  const wb=new XJ.Workbook();wb.creator='TUNA THỐNG KÊ';wb.calcProperties={fullCalcOnLoad:true};
  if(o.all){const ws=wb.addWorksheet('Tổng quan',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});let r=1;
    if(o.org)put(ws,r++,1,o.org.toLocaleUpperCase('vi'),{b:1,w:false});ws.mergeCells(r,1,r,6);put(ws,r++,1,'TỔNG QUAN SỐ LIỆU ĐÃ NẠP',{b:1,s:14,al:'center'});ws.mergeCells(r,1,r,6);put(ws,r++,1,`Đã đọc ${o.files} tệp, lập ${topics.length+(o.fixed||[]).length} biểu.`,{i:1,al:'center'});r++;
    const V={w:[0,0,0,0,0,70],cols:[{name:'TT',t:'i'},{name:'Tên biểu',t:'t',wide:1},{name:'Kỳ số liệu',t:'t'},{name:'Số đơn vị',t:'n',cnt:1},{name:'Số bảng nguồn',t:'n',cnt:1},{name:'Số liệu chính',t:'t'}],rows:topics.map(({P,V},i)=>({ty:'d',c:[i+1,P.name,perL(P,V),P.orgs.length||1,P.tabs.length,(G().remarks(P)[0]||'')]})).concat((o.fixed||[]).map((x,i)=>({ty:'d',c:[topics.length+i+1,x.name,x.per,x.n,x.n,x.t]})))};
    r=table(ws,V,r)+1;ws.getColumn(6).width=70;
    if(o.cross){setDec(o.cross);const w2=wb.addWorksheet('Chung theo đơn vị',{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});const n=o.cross.cols.length;w2.mergeCells(1,1,1,n);put(w2,1,1,'TỔNG HỢP CHUNG THEO ĐƠN VỊ',{b:1,s:14,al:'center'});w2.mergeCells(2,1,2,n);put(w2,2,1,'Mỗi cột lấy chỉ tiêu chính của một biểu; ô trống là đơn vị chưa có số liệu.',{i:1,al:'center'});table(w2,o.cross,4);w2.views=[{state:'frozen',ySplit:4,xSplit:2}]}}
  topics.forEach(({P,V,chart},i)=>{topicSheet(wb,P,V,{...o,chart,no:o.all?i+1:0});if(V.kind!=='ds'||V.cut){const D=G().view(P,'ds');if(P.views.some(v=>v[0]==='ds')&&D.rows.length>1&&D.rows.length<5000)topicSheet(wb,P,D,{...o,no:o.all?i+1:0},1)}});
  const is=topics.flatMap(({P})=>P.issues.map(x=>[P.name,x.lv==='warn'?'Cần xem':'Ghi chú',x.t]).concat(P.issues.flatMap(x=>(x.diff||[]).map(d=>[P.name,'Ô khác nhau',`${d.k} – ${d.c}: đang dùng ${G().fm(d.a)}; bản kia ${G().fm(d.b)}`]))));
  const list=(nm,h,L,w)=>{if(!L.length)return;const ws=wb.addWorksheet(nm,{pageSetup:{paperSize:9,orientation:'landscape',fitToPage:true,fitToWidth:1,fitToHeight:0}});table(ws,{w:[6,...w],cols:[{name:'TT',t:'i'},...h.map(x=>({name:x,t:'t'}))],rows:L.map((x,i)=>({ty:'d',c:[i+1,...x]}))},1);w.forEach((x,j)=>ws.getColumn(j+2).width=x);ws.views=[{state:'frozen',ySplit:1}]};
  list('Rà soát',['Biểu','Mức','Nội dung'],is,[34,14,100]);list('Số liệu lời văn',['Tệp','Đơn vị','Chỉ tiêu','Kỳ','Loại số','Số liệu','Xử lý','Câu gốc'],o.lv||[],[30,26,34,16,14,22,34,90]);list('Tệp không dùng',['Tệp, bảng','Lý do'],(o.drop||[]).map(d=>[d.n,d.why]),[60,90]);
  return wb;
}

/* ---------- Word ---------- */
function fit(V){ // vừa khổ A4 đứng: bỏ bớt cột chữ phụ, tối đa 8 cột
  let keep=V.cols.map((_,j)=>j),cut=[];const drop=f=>{while(keep.length>8){const j=keep.slice().reverse().find(f);if(j==null)break;keep=keep.filter(x=>x!==j);cut.push(V.cols[j].name)}};
  drop(j=>j>1&&V.cols[j].t==='t');drop(j=>j>1&&V.cols[j].t==='n'&&!V.cols[j].sumRow);return {keep:keep,cut};
}
async function docx(D,topics,o){
  const {Paragraph:P,TextRun:R,Table:Tb,TableRow:TR,TableCell:TC,AlignmentType:A,WidthType:W,BorderStyle:BS}=D,FX=D.TableLayoutType?D.TableLayoutType.FIXED:undefined,PW=9355,VA=D.VerticalAlign;
  const p=(t,x={})=>new P({alignment:x.al||A.JUSTIFIED,spacing:{before:x.b??0,after:x.a??120,line:x.line??312},indent:x.ind?{firstLine:567}:undefined,keepNext:x.kn,children:[new R({text:t,bold:x.bold,italics:x.it,size:x.size||28,font:F})]});
  const none={style:BS.NONE,size:0,color:'FFFFFF'},nob={top:none,bottom:none,left:none,right:none,insideHorizontal:none,insideVertical:none};
  const frame=(ws,cs)=>new Tb({width:{size:PW,type:W.DXA},columnWidths:ws,layout:FX,borders:nob,rows:[new TR({children:cs.map((c,i)=>new TC({width:{size:ws[i],type:W.DXA},margins:{left:0,right:0},borders:{top:none,bottom:none,left:none,right:none},children:c}))})]});
  const tc=(t,w,x)=>new TC({width:{size:w,type:W.DXA},verticalAlign:VA?VA.CENTER:undefined,margins:{left:60,right:60,top:20,bottom:20},shading:x.fill?{fill:x.fill,type:'clear',color:'auto'}:undefined,children:[new P({alignment:x.al,spacing:{before:0,after:0,line:252},children:[new R({text:String(t),bold:x.bold,italics:x.it,size:x.s||22,font:F})]})]});
  const tab=V=>{const {keep,cut}=fit(V),n=keep.length,w0=560,num=keep.filter(j=>V.cols[j].t==='n').length,tx=n-1-num,nw=Math.min(1500,Math.max(950,Math.floor((PW-w0)*(tx?.62:1)/Math.max(1,num)))),rest=PW-w0-nw*num,wd=keep.map((j,q)=>q===0?w0:V.cols[j].t==='n'?nw:0),ti=keep.map((j,q)=>q).filter(q=>q&&!wd[q]),un=ti.map(q=>q===1?2:1),us=un.reduce((a,b)=>a+b,0);ti.forEach((q,i)=>wd[q]=Math.floor(rest*un[i]/us));const s=n>7?20:22,big=V.cols.map((c,j)=>c.t==='n'&&V.rows.some(r=>isN(r.c[j])&&Math.abs(r.c[j])>=1e5));
    return [new Tb({width:{size:PW,type:W.DXA},columnWidths:wd,layout:FX,rows:[new TR({tableHeader:true,children:keep.map((j,q)=>tc(V.cols[j].name,wd[q],{bold:1,al:A.CENTER,fill:'E2EFDA',s}))}),...V.rows.map(r=>new TR({cantSplit:true,children:keep.map((j,q)=>tc(isN(r.c[j])&&j?G().fm(V.cols[j].pct?Math.round(r.c[j]*10)/10:big[j]?Math.round(r.c[j]):r.c[j]):r.c[j]??'',wd[q],{bold:r.ty==='tot'||r.ty==='g',it:r.ty==='sec',fill:r.ty==='tot'?'FFF2CC':undefined,s,al:q===0?A.CENTER:V.cols[j].t==='n'||isN(r.c[j])?A.RIGHT:A.LEFT}))}))]}),cut]};
  const d=new Date(),k=[],org=o.org||'Phòng Tham mưu - Kế hoạch',up=org===org.toLocaleUpperCase('vi'),orgS=up?org.toLocaleLowerCase('vi').replace(/^./,x=>x.toLocaleUpperCase('vi')).replace(/tham mưu/,'Tham mưu').replace(/kế hoạch/,'Kế hoạch').replace(/tài chính/,'Tài chính'):org;
  if(o.formal)k.push(frame([3900,5455],[[p((o.top||'CƠ QUAN CẤP TRÊN').toLocaleUpperCase('vi'),{al:A.CENTER,size:24,a:0,line:240}),p(org.toLocaleUpperCase('vi'),{al:A.CENTER,bold:1,size:24,a:0,line:240}),p('──────',{al:A.CENTER,size:16,a:60,line:240}),p(o.no||'Số:        /BC-TMKH',{al:A.CENTER,size:26,a:0})],[p('CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM',{al:A.CENTER,bold:1,size:24,a:0,line:240}),p('Độc lập - Tự do - Hạnh phúc',{al:A.CENTER,bold:1,size:26,a:0,line:240}),p('──────────────',{al:A.CENTER,size:16,a:60,line:240}),p(`${o.place||'..........'}, ngày ${d.getDate()} tháng ${d.getMonth()+1} năm ${d.getFullYear()}`,{al:A.CENTER,it:1,a:0})]]));
  const one=topics.length===1,pl0=one?perL(topics[0].P,topics[0].V):'';
  k.push(p('BÁO CÁO',{al:A.CENTER,bold:1,b:o.formal?360:0,a:0}),p(one?`Tổng hợp ${low(topics[0].P.name)}${pl0?', '+low(pl0):''}`:`Tổng hợp số liệu báo cáo của các đơn vị`,{al:A.CENTER,bold:1,a:0}),p('──────────',{al:A.CENTER,size:16,a:240}));
  const orgs=[...new Set(topics.flatMap(({P})=>P.orgs))],bad=[...new Set(topics.flatMap(({P})=>P.issues.filter(x=>x.lv==='warn').map(x=>x.t)))];
  k.push(p(o.intro?o.intro.replace('{org}',orgS):`Trên cơ sở số liệu báo cáo của ${orgs.length||1} cơ quan, đơn vị, ${orgS} tổng hợp, báo cáo như sau:`,{ind:1}));
  k.push(p('I. KẾT QUẢ TỔNG HỢP',{bold:1,b:120,kn:1}));
  topics.forEach(({P:X,V,chart},i)=>{const pl=perL(X,V);if(!one)k.push(p(`${i+1}. ${X.name}${pl?' ('+low(pl)+')':''}`,{bold:1,b:120,kn:1}));
    G().remarks(X).forEach(t=>k.push(p((one?'':'- ')+t,{ind:1})));
    let v=V,ex='';if(v.rows.length>45){const q=['donvi','nhom','noidung'].map(z=>X.views.some(y=>y[0]===z)&&G().view(X,z)).find(z=>z&&z.rows.length<=45);if(q){v=q;ex='Danh sách chi tiết tại phụ lục Excel kèm theo.'}else{v={...V,rows:V.rows.filter(r=>r.ty!=='d').concat([])};if(v.rows.length<2)v={...V,rows:V.rows.slice(0,30)};ex=`Biểu có ${V.n} dòng, báo cáo này nêu các dòng chính; chi tiết tại phụ lục Excel kèm theo.`}}
    if(v.unit)k.push(p(`Đơn vị tính: ${v.unit}`,{it:1,al:A.RIGHT,size:24,a:60,kn:1}));
    const [t,cut]=tab(v);k.push(t);if(cut.length)ex+=cut.length>6?`${ex?' ':''}Còn ${cut.length} cột không in tại đây, xem phụ lục Excel.`:`${ex?' ':''}Các cột không in tại đây: ${cut.reverse().join(', ')}.`;if(v.miss)ex+=(ex?' ':'')+v.miss;if(ex)k.push(p(ex,{it:1,size:24,b:60}));
    if(o.formal&&chart&&D.ImageRun)k.push(new P({alignment:A.CENTER,spacing:{before:160,after:120},children:[new D.ImageRun({data:Uint8Array.from(atob(chart.png),x=>x.charCodeAt(0)),transformation:{width:600,height:Math.round(chart.h*600/chart.w)}})]}))});
  k.push(p('II. KẾT QUẢ RÀ SOÁT SỐ LIỆU',{bold:1,b:240,kn:1}));
  if(bad.length){k.push(p('Qua rà soát, có các nội dung cần kiểm tra lại:',{ind:1}));bad.slice(0,12).forEach(t=>k.push(p(`- ${t}.`,{ind:1})));if(bad.length>12)k.push(p(`Còn ${bad.length-12} nội dung khác, chi tiết tại phụ lục Excel kèm theo.`,{ind:1}))}else k.push(p(o.okText||'Số liệu các biểu khớp với dòng tổng cộng do đơn vị báo cáo, không có số liệu trùng lặp.',{ind:1}));
  let s=3;const RM=['','I','II','III','IV','V'],sp=t=>t.split(/\n+/).map(x=>x.trim()).filter(Boolean);
  if(o.eval){k.push(p(`${RM[s++]}. ĐÁNH GIÁ CHUNG`,{bold:1,b:240,kn:1}));sp(o.eval).forEach(x=>k.push(p(x,{ind:1})))}
  if(!o.noTask||o.task)k.push(p(`${RM[s++]}. NHIỆM VỤ THỜI GIAN TỚI`,{bold:1,b:240,kn:1}));
  if(o.noTask&&!o.task);else if(o.task)sp(o.task).forEach(x=>k.push(p(x,{ind:1})));
  else{const t=[],lowU=[...new Set(topics.flatMap(({P})=>P.low||[]))].filter(x=>orgs.includes(x)),chk=orgs.filter(g=>bad.some(b=>b.includes(g)));
    t.push(`Chỉ huy các đơn vị: chịu trách nhiệm về số liệu đã báo cáo; tiếp tục chỉ đạo thực hiện các chỉ tiêu nêu tại Mục I, báo cáo đúng biểu, đúng thời hạn.`);
    if(lowU.length)t.push(`Các đơn vị đạt dưới 80% kế hoạch (${lowU.join(', ')}): làm rõ nguyên nhân, có biện pháp bảo đảm hoàn thành kế hoạch, báo cáo về ${orgS}.`);
    if(bad.length)t.push(`${chk.length?`Các đơn vị có số liệu cần xem lại (${chk.join(', ')})`:'Các đơn vị có số liệu nêu tại Mục II'}: kiểm tra, xác nhận số liệu đúng, gửi lại biểu đã chỉnh sửa.`);
    t.push(`${orgS}: tổng hợp, đối chiếu số liệu; đôn đốc các đơn vị nộp bổ sung, tham mưu Thủ trưởng chỉ đạo.`);
    if(topics.some(({P})=>P.cols.some(c=>c.unit)))t.push('Phòng Tài chính - Kế toán: phối hợp đối chiếu các số liệu về giá trị, kinh phí với sổ sách kế toán.');
    t.forEach((x,i)=>k.push(p(`${i+1}. ${x}`,{ind:1})))}
  k.push(p(`Trên đây là báo cáo tổng hợp${one?' '+low(topics[0].P.name):' số liệu của các đơn vị'}${o.formal?', kính báo cáo Thủ trưởng xem xét, chỉ đạo':''}./.`,{ind:1}));
  if(o.formal){const rc=sp(o.recv||'');k.push(new P({spacing:{before:120,after:0},children:[]}),frame([4300,5055],[[p('Nơi nhận:',{bold:1,it:1,size:24,al:A.LEFT,a:0,line:240}),...rc.map(x=>p(x,{size:22,al:A.LEFT,a:0,line:240}))],[p((o.sign||'THỦ TRƯỞNG').toLocaleUpperCase('vi'),{al:A.CENTER,bold:1,a:0,line:240}),p('',{a:1500}),p(o.name||'',{al:A.CENTER,bold:1,a:0})]]))}
  return D.Packer.toBlob(new D.Document({styles:{default:{document:{run:{font:F,size:28}}}},sections:[{properties:{page:{size:{width:11906,height:16838},margin:{top:1134,bottom:1134,left:1701,right:850}}},children:k}]}));
}
root.GOMX={xlsx,docx,perL};
})(typeof window!=='undefined'?window:globalThis);
