/* Dashboard: thẻ số, biểu đồ cột ngang, cơ cấu, vòng tròn — HTML/SVG thuần, co giãn theo màn hình */
(function(root){
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ty=v=>(v||0)/1000; // triệu -> tỷ
const f0=v=>Math.round(v||0).toLocaleString('vi-VN');
const f1=v=>(Math.round((v||0)*10)/10).toLocaleString('vi-VN');
const pc=(a,b)=>b?Math.round(a/b*1000)/10:null;
const pcs=(a,b)=>{const p=pc(a,b);return p==null?'–':p.toLocaleString('vi-VN')+'%'};
const sn=s=>String(s||'').replace(/^Công ty CP Thành An /,'Cty CP ').replace(/^Công ty (Tư vấn )?Thành An /,'Cty ').replace(/^Ban ĐHDA /,'Ban ').replace(/^Trung tâm Giáo dục nghề nghiệp/,'TT GDNN').replace(/^Trung tâm Xuất khẩu lao động/,'TT XKLĐ').replace(/^Trung tâm /,'TT ');
const COL=['var(--c1)','var(--c5)','var(--c2)','var(--c7)','var(--c3)','var(--c9)','var(--c4)','var(--c8)','var(--c10)','var(--c6)'];

function kpis(list){return `<div class="dk">${list.map(k=>`<div class="dk1${k.hot?' hot':''}"><span>${esc(k.l)}</span><b>${esc(k.v)}</b><em>${esc(k.s||'')}</em></div>`).join('')}</div>`}
function card(title,sub,body,wide){return `<article class="dc${wide?' wide':''}"><h3>${esc(title)}</h3>${sub?`<p class="small">${esc(sub)}</p>`:''}${body}</article>`}
/* thanh % hoàn thành, mốc 100% */
function pctBars(rows){
  const max=Math.max(120,...rows.map(r=>r.p||0));
  return `<div class="pb">${rows.map(r=>r.head?`<div class="pbh">${esc(r.head)}</div>`:`<div class="pbr"><span class="pbn" title="${esc(r.name)}">${esc(r.name)}</span><span class="pbt"><i style="width:${Math.min(100,(r.p||0)/max*100)}%" class="${(r.p||0)>=100?'ok':(r.p||0)>=80?'mid':'low'}"></i><s style="left:${100/max*100}%"></s></span><b>${r.p==null?'–':f1(r.p)+'%'}</b></div>`).join('')}</div><p class="small leg"><i class="sw ok"></i>Đạt, vượt kế hoạch <i class="sw mid"></i>Đạt 80–100% <i class="sw low"></i>Dưới 80% <i class="sw ln"></i>Mốc 100%</p>`;
}
/* hai thanh so sánh mỗi đơn vị */
function pairBars(rows,la,lb){
  const max=Math.max(1,...rows.flatMap(r=>[r.a||0,r.b||0]));
  return `<div class="pr">${rows.map(r=>r.head?`<div class="pbh">${esc(r.head)}</div>`:`<div class="prr"><span class="pbn" title="${esc(r.name)}">${esc(r.name)}</span><span class="prt"><i class="a" style="width:${(r.a||0)/max*100}%"></i><i class="b" style="width:${(r.b||0)/max*100}%"></i></span><b>${f0(ty(r.a))}<br><em>${f0(ty(r.b))}</em></b></div>`).join('')}</div><p class="small leg"><i class="sw a"></i>${esc(la)} <i class="sw b"></i>${esc(lb)} (tỷ đồng)</p>`;
}
/* thanh cơ cấu 100% + chú thích */
function stack(parts){
  const tot=parts.reduce((a,p)=>a+Math.max(0,p.v||0),0)||1;
  return `<div class="st">${parts.map((p,i)=>p.v>0?`<i style="width:${p.v/tot*100}%;background:${p.c||COL[i%COL.length]}" title="${esc(p.l)}"></i>`:'').join('')}</div>
  <ul class="stl">${parts.map((p,i)=>`<li><i class="sw" style="background:${p.c||COL[i%COL.length]}"></i><span>${esc(p.l)}</span><b>${f0(ty(p.v))}</b><em>${pcs(p.v,tot)}</em></li>`).join('')}</ul>`;
}
/* vòng tròn */
function donut(parts,center,sub){
  const tot=parts.reduce((a,p)=>a+Math.max(0,p.v||0),0)||1;let a0=-Math.PI/2;const R=80,r=52;
  const arc=(a1,a2)=>{const L=a2-a1>Math.PI?1:0,p=(a,R)=>[100+R*Math.cos(a),100+R*Math.sin(a)];const[x1,y1]=p(a1,R),[x2,y2]=p(a2,R),[x3,y3]=p(a2,r),[x4,y4]=p(a1,r);return `M${x1} ${y1}A${R} ${R} 0 ${L} 1 ${x2} ${y2}L${x3} ${y3}A${r} ${r} 0 ${L} 0 ${x4} ${y4}Z`};
  const segs=parts.map((p,i)=>{const v=Math.max(0,p.v||0);if(!v)return '';let a1=a0,a2=a0+v/tot*Math.PI*2-1e-4;a0=a2;if(v/tot>.9999)a2=a1+Math.PI*2-1e-3;return `<path d="${arc(a1,a2)}" fill="${p.c||COL[i]}"/>`}).join('');
  return `<div class="dn"><svg viewBox="0 0 200 200" role="img" aria-label="${esc(center+' '+sub)}">${segs}<text x="100" y="98" text-anchor="middle" class="dnv">${esc(center)}</text><text x="100" y="120" text-anchor="middle" class="dns">${esc(sub)}</text></svg>
  <ul class="stl">${parts.map((p,i)=>`<li><i class="sw" style="background:${p.c||COL[i]}"></i><span>${esc(p.l)}</span><b>${f0(ty(p.v))}</b><em>${pcs(p.v,tot)}</em></li>`).join('')}</ul></div>`;
}
/* thanh chồng theo đơn vị (giá trị) */
function unitStack(rows,keys){
  const max=Math.max(1,...rows.map(r=>keys.reduce((a,k)=>a+(r[k.k]||0),0)));
  return `<div class="pr">${rows.map(r=>{if(r.head)return `<div class="pbh">${esc(r.head)}</div>`;const t=keys.reduce((a,k)=>a+(r[k.k]||0),0);
    return `<div class="prr"><span class="pbn" title="${esc(r.name)}">${esc(r.name)}</span><span class="ust">${keys.map(k=>r[k.k]>0?`<i style="width:${r[k.k]/max*100}%;background:${k.c}" title="${esc(k.l)}: ${f0(ty(r[k.k]))} tỷ"></i>`:'').join('')}</span><b>${f0(ty(t))}</b></div>`}).join('')}</div>
  <p class="small leg">${keys.map(k=>`<i class="sw" style="background:${k.c}"></i>${esc(k.l)}`).join(' ')} (tỷ đồng)</p>`;
}

function build(BM,U,DT,Y){
  const S=(l,k)=>l.reduce((a,r)=>a+(Number(r[k])||0),0);
  const all=u=>u.recs.concat(u.adj||[]);
  let out='';
  if(U.length){
    const R=U.flatMap(all);
    const kh1=S(R,'kh1_sx'),th=S(R,'sx_nam'),kh2=S(R,'kh2_sx'),dt=S(R,'dt_nam'),dt1=S(R,'kh1_dt'),dd=S(R,'do_dang');
    const n=U.reduce((a,u)=>a+u.recs.length,0);
    const p1=pc(th,kh1),p2=pc(kh2,th);
    out+=`<div class="dhead"><h3 class="dfind">Ước thực hiện GTSX năm ${Y.Y1} ${p1==null?'':'đạt '+f1(p1)+'% kế hoạch'+(p1>=100?' (vượt '+f1(p1-100)+'%)':'')}; kế hoạch năm ${Y.Y2} ${p2==null?'':(p2>=100?'tăng '+f1(p2-100)+'%':'giảm '+f1(100-p2)+'%')} so với ước thực hiện.</h3>
    <p class="small">Tổng hợp ${U.length} đơn vị, ${f0(n)} công trình. Đơn vị tính trong biểu đồ: tỷ đồng.</p></div>`;
    out+=kpis([{l:`Ước TH GTSX ${Y.Y1}`,v:f0(ty(th)),s:`tỷ đồng · đạt ${pcs(th,kh1)} KH`,hot:1},{l:`Ước TH doanh thu ${Y.Y1}`,v:f0(ty(dt)),s:`tỷ đồng · đạt ${pcs(dt,dt1)} KH`},{l:`Kế hoạch GTSX ${Y.Y2}`,v:f0(ty(kh2)),s:`tỷ đồng · bằng ${pcs(kh2,th)} ước TH`},{l:'GTSX dở dang chuyển sang',v:f0(ty(dd)),s:`tỷ đồng · ${f0(n)} công trình`}]);
    // theo khối/đơn vị
    const rows=[];const rowsP=[];
    BM.blockRows(U).forEach(x=>{if(x.type==='total')return;
      if(x.type==='block'){rows.push({head:x.code+'. '+x.name});rowsP.push({head:x.code+'. '+x.name});return}
      if(!x.u)return;const L=all(x.u);
      if(x.single){rows.push({head:x.code+'. '+x.name});rowsP.push({head:x.code+'. '+x.name})}
      rows.push({name:sn(x.name),a:S(L,'sx_nam'),b:S(L,'kh2_sx')});rowsP.push({name:sn(x.name),p:pc(S(L,'sx_nam'),S(L,'kh1_sx'))})});
    // cơ cấu
    const Q=r=>BM.kvOf(r)==='Q',H=r=>BM.lhOf(r)==='H';
    const parts=[
      {l:'Xây lắp trong QĐ – dân dụng, công nghiệp',f:r=>r.sec==='A'&&Q(r)&&!H(r)},{l:'Xây lắp trong QĐ – hạ tầng, giao thông',f:r=>r.sec==='A'&&Q(r)&&H(r)},
      {l:'Xây lắp ngoài QĐ – dân dụng, công nghiệp',f:r=>r.sec==='A'&&!Q(r)&&!H(r)},{l:'Xây lắp ngoài QĐ – hạ tầng, giao thông',f:r=>r.sec==='A'&&!Q(r)&&H(r)},
      {l:'Rà phá bom mìn trong QĐ',f:r=>r.sec==='B'&&Q(r)},{l:'Rà phá bom mìn ngoài QĐ',f:r=>r.sec==='B'&&!Q(r)},
      {l:'Sản xuất khác',f:r=>r.sec==='C'},{l:'Tư vấn TK, TVGS',f:r=>r.sec==='D'},{l:'Kinh doanh thương mại',f:r=>r.sec==='E'},{l:'Đào tạo, xuất khẩu lao động',f:r=>r.sec==='F'}]
      .map(p=>({l:p.l,v:S(R.filter(p.f),'sx_nam')}));
    const XQ=R.filter(r=>r.sec==='A'||r.sec==='B');
    out+=`<div class="dg">`;
    out+=card(`Mức hoàn thành kế hoạch GTSX ${Y.Y1} theo đơn vị`,`Ước thực hiện so với kế hoạch năm ${Y.Y1}`,pctBars(rowsP));
    out+=card(`Ước TH ${Y.Y1} và kế hoạch ${Y.Y2} theo đơn vị`,'Giá trị sản xuất, tỷ đồng',pairBars(rows,`Ước TH ${Y.Y1}`,`KH ${Y.Y2}`));
    out+=card(`Cơ cấu GTSX ước thực hiện ${Y.Y1} theo lĩnh vực`,'Phân loại theo mẫu BM 07',stack(parts.filter(p=>p.v>0)),true);
    out+=card('Xây lắp và rà phá bom mìn: trong và ngoài Quân đội',`GTSX ước thực hiện ${Y.Y1}`,donut([{l:'Trong Quân đội',v:S(XQ.filter(Q),'sx_nam'),c:'var(--c1)'},{l:'Ngoài Quân đội',v:S(XQ.filter(r=>!Q(r)),'sx_nam'),c:'var(--c2)'}],pcs(S(XQ.filter(Q),'sx_nam'),S(XQ,'sx_nam')),'trong Quân đội'));
    const kb=BM.SECTIONS.map(([L,n])=>({l:n,a:S(R.filter(r=>r.sec===L),'sx_nam'),b:S(R.filter(r=>r.sec===L),'kh2_sx')})).filter(x=>x.a||x.b);
    out+=card(`Kế hoạch ${Y.Y2} so với ước TH ${Y.Y1} theo lĩnh vực`,'Tỷ đồng',pairBars(kb.map(x=>({name:x.l,a:x.a,b:x.b})),`Ước TH ${Y.Y1}`,`KH ${Y.Y2}`));
    out+=`</div>`;
  }
  if(DT&&DT.length){
    const KQ=DT.flatMap(u=>u.kq?u.kq.recs:[]),KH=DT.flatMap(u=>u.kh?u.kh.recs:[]);
    const v=(l,k)=>l.filter(x=>k?x.kq===k||(k==='truot'&&x.kq==='huy'):1).reduce((a,x)=>a+(x.gia_tri||0),0);
    const tot=v(KQ),tr=v(KQ,'trung'),cd=v(KQ,'cdth'),tu=v(KQ,'truot'),ch=v(KQ,'cho');
    out+=`<div class="dhead"><h3 class="dfind">Công tác đấu thầu năm ${Y.Y1}: trúng thầu và chỉ định thầu đạt ${pcs(tr+cd,tot)} giá trị tham gia; kế hoạch tiếp thị năm ${Y.Y2} ${f0(ty(v(KH)))} tỷ đồng.</h3></div>`;
    out+=kpis([{l:`Gói thầu tham gia ${Y.Y1}`,v:f0(KQ.length),s:`${f0(ty(tot))} tỷ đồng`},{l:'Trúng thầu và chỉ định',v:f0(ty(tr+cd)),s:`tỷ đồng · ${pcs(tr+cd,tot)}`,hot:1},{l:'Trượt thầu',v:f0(ty(tu)),s:`tỷ đồng · ${KQ.filter(x=>x.kq==='truot'||x.kq==='huy').length} gói`},{l:`Kế hoạch đấu thầu ${Y.Y2}`,v:f0(ty(v(KH))),s:`tỷ đồng · ${KH.length} gói`}]);
    const keys=[{k:'trung',l:'Trúng thầu',c:'var(--c1)'},{k:'cdth',l:'Chỉ định thầu',c:'var(--c5)'},{k:'truot',l:'Trượt',c:'var(--c3)'},{k:'cho',l:'Chờ kết quả',c:'var(--c2)'}];
    const rows=[];BM.blockRows(DT).forEach(x=>{if(x.type==='total')return;if(x.type==='block'){rows.push({head:x.code+'. '+x.name});return}if(!x.u||!x.u.kq)return;
      const L=x.u.kq.recs;rows.push({name:sn(x.name),trung:v(L,'trung'),cdth:v(L,'cdth'),truot:v(L,'truot'),cho:v(L,'cho')})});
    const Q=r=>BM.kvOf(r)==='Q',H=r=>BM.lhOf(r)==='H';
    const cat=[{l:'Xây lắp trong QĐ',f:r=>r.sec==='A'&&Q(r)},{l:'Xây lắp ngoài QĐ – dân dụng, công nghiệp',f:r=>r.sec==='A'&&!Q(r)&&!H(r)},{l:'Xây lắp ngoài QĐ – hạ tầng, giao thông',f:r=>r.sec==='A'&&!Q(r)&&H(r)},{l:'Rà phá bom mìn',f:r=>r.sec==='B'},{l:'Tư vấn',f:r=>r.sec==='D'},{l:'Lĩnh vực khác',f:r=>!/[ABD]/.test(r.sec)}];
    out+=`<div class="dg">`;
    out+=card(`Kết quả đấu thầu ${Y.Y1} theo đơn vị`,'Giá trị gói thầu theo kết quả, tỷ đồng',unitStack(rows.filter(r=>r.head||(r.trung+r.cdth+r.truot+r.cho)>0),keys),true);
    out+=card(`Cơ cấu kết quả ${Y.Y1}`,'Theo giá trị',donut(keys.map(k=>({l:k.l,v:v(KQ,k.k),c:k.c})),pcs(tr+cd,tot),'trúng + chỉ định'));
    out+=card(`Kế hoạch đấu thầu ${Y.Y2} theo phân loại`,'Tỷ đồng',stack(cat.map((c,i)=>({l:c.l,v:v(KH.filter(c.f))})).filter(p=>p.v>0)));
    out+=`</div>`;
  }
  return out||'<p class="small">Chưa có số liệu để vẽ biểu đồ.</p>';
}
const CSS=`
:root{--c1:light-dark(#12924a,#3fcf7c);--c2:light-dark(#f2b705,#ffd24d);--c3:light-dark(#d32f2f,#ff6b6b);--c4:light-dark(#8fd19e,#2f7a4c);--c5:light-dark(#0b4d2a,#a8ecc0);--c6:light-dark(#c3cfc8,#40564a);--c7:light-dark(#ffe58a,#8a6d10);--c8:light-dark(#2f3b34,#cfdcd4);--c9:light-dark(#f07b3f,#ff9d6b);--c10:light-dark(#7d8c84,#8fa197)}
.dhead{margin:6px 0 4px}.dfind{font-size:clamp(22px,2.6vw,30px);max-width:980px}
.dk{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,150px),1fr));gap:12px;margin:16px 0 18px}
.dk1{border-radius:16px;padding:16px 18px;background:var(--soft);display:flex;flex-direction:column;gap:2px}
.dk1 span{font-size:14px;font-weight:600;color:var(--mute)}.dk1 b{font:800 clamp(34px,4vw,48px)/1 "Sofia Sans Condensed",sans-serif}.dk1 em{font-style:normal;font-size:13.5px;color:var(--mute)}
.dk1{border-top:5px solid var(--c1)}.dk1:nth-child(2){border-top-color:var(--c2)}.dk1:nth-child(4){border-top-color:var(--c3)}.dk1.hot{background:var(--acc,#0f7a3d);color:var(--acc-ink,#fff);border-top-color:var(--c2)}.dk1.hot span,.dk1.hot em{color:var(--acc-ink,#fff)}
.dg{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,460px),1fr));gap:16px;margin-bottom:26px}
.dc{border:1px solid var(--line);border-radius:16px;padding:18px;background:var(--card)}.dc.wide{grid-column:1/-1}
.dc h3{font-size:22px;margin-bottom:2px}.dc>.small{margin:0 0 12px}
.pb,.pr{display:grid;gap:7px}
.pbh{font-weight:700;font-size:13px;color:var(--mute);margin-top:8px;border-bottom:1px solid var(--line);padding-bottom:3px}
.pbr,.prr{display:grid;grid-template-columns:minmax(0,9.5em) minmax(0,1fr) 4.2em;gap:10px;align-items:center;font-size:14px}
.pbn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pbr>b,.prr>b{text-align:right;font-variant-numeric:tabular-nums;font-size:13.5px;line-height:1.2}.prr>b em{font-style:normal;color:var(--mute);font-weight:600}
.pbt{position:relative;height:16px;background:var(--soft);border-radius:4px}
.pbt i{position:absolute;inset:0 auto 0 0;background:var(--c6);border-radius:4px}.pbt i.ok{background:var(--c1)}.pbt i.mid{background:var(--c2)}.pbt i.low{background:var(--c3)}
.pbt s{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink);text-decoration:none}
.prt{display:grid;gap:3px}.prt i{display:block;height:9px;border-radius:3px;min-width:2px}.prt i.a{background:var(--c5)}.prt i.b{background:var(--c2)}
.ust{display:flex;height:16px;background:var(--soft);border-radius:4px;overflow:hidden}.ust i{display:block;height:100%}
.leg{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin:12px 0 0}
.sw{display:inline-block;width:12px;height:12px;border-radius:3px;background:var(--c6);vertical-align:middle;margin-right:5px}.sw.ok{background:var(--c1)}.sw.mid,.sw.b{background:var(--c2)}.sw.low{background:var(--c3)}.sw.a{background:var(--c5)}.sw.ln{width:3px;background:var(--ink)}
.st{display:flex;height:34px;border-radius:8px;overflow:hidden;margin:6px 0 14px;gap:2px}.st i{display:block;height:100%;min-width:3px}
.stl{list-style:none;padding:0;margin:0;display:grid;gap:6px}
.stl li{display:grid;grid-template-columns:auto minmax(0,1fr) auto 4em;gap:8px;align-items:center;font-size:14px}
.stl li b,.stl li em{text-align:right;font-variant-numeric:tabular-nums}.stl li em{font-style:normal;color:var(--mute)}
.dn{display:grid;grid-template-columns:minmax(0,190px) minmax(0,1fr);gap:16px;align-items:center}
.dn svg{width:100%;height:auto}.dnv{font:800 30px "Sofia Sans Condensed",sans-serif;fill:var(--ink)}.dns{font-size:12px;fill:var(--mute)}
@media(max-width:600px){.dn{grid-template-columns:1fr}.dn svg{max-width:200px;margin:auto}.pbr,.prr{grid-template-columns:minmax(0,7.5em) minmax(0,1fr) 4em;font-size:13px}.dc{padding:14px}}
`;
const api={build,CSS};
if(typeof module!=='undefined')module.exports=api;else root.Dash=api;
})(typeof window!=='undefined'?window:globalThis);
