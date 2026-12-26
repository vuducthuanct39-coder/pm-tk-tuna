/* Soát số liệu: ô đọc chưa chắc (ảnh, scan) và phép cộng trong từng dòng công trình */
(function(root){
const REL=[['sx_nam',[['sx_11t','sx_t12']]],['sx_lk',[['sx_truoc','sx_nam'],['sx_truoc','sx_11t']]],['dt_nam',[['dt_11t','dt_t12']]],['dt_lk',[['dt_truoc','dt_nam'],['dt_truoc','dt_11t']]],
 ['tt_lk',[['tt_truoc','tt_nam'],['tt_truoc','tt_11t']]],['cdt_lk',[['cdt_truoc','cdt_nam'],['cdt_truoc','cdt_11t']]],
 ['kh2_tong',[['kh2_ct','kh2_moi','kh2_tc']]],['kh2_sx',[['kh2_sx1','kh2_sx2','kh2_sx3','kh2_sx4']]],['kh2_dt',[['kh2_dt1','kh2_dt2','kh2_dt3','kh2_dt4']]]];
const OK=70;
const at=(u,r,k)=>{const c=u.p.map&&u.p.map[k];if(c==null||!r._row||!u.wb)return null;const ref=XLSX.utils.decode_range(u.wb.Sheets[u.sheet]['!ref']).s;return {r:r._row-1,c,a:XLSX.utils.encode_cell({r:r._row-1+ref.r,c:c+ref.c})}};
const metaOf=(u,p)=>p&&u.meta&&u.meta[u.sheet]&&u.meta[u.sheet][p.r+','+p.c];
const rawOf=(u,p)=>{const c=u.wb.Sheets[u.sheet][p.a];return c?c.v:null};
function setRaw(u,a,v){const ws=u.wb.Sheets[u.sheet];if(v==null||v==='')delete ws[a];else ws[a]={t:'n',v}}
const sum=(r,ks)=>ks.reduce((a,k)=>a+(r[k]||0),0);

/* bản nhận dạng: nếu một trong hai lần đọc làm phép cộng khớp thì chọn lần đọc đó */
function settle(u){
  if(!u.ocr||!u.meta)return 0;const sc=u.p.scale.scale||1;let n=0;
  u.recs.forEach(r=>REL.forEach(([t,alts])=>{
    if(r[t]==null)return;const T=ks=>(ks.length*.5+.6)*sc,good=(tv,ks,get)=>Math.abs(tv-ks.reduce((a,k)=>a+get(k),0))<=T(ks),val=k=>r[k]||0;
    if(alts.some(ks=>ks.some(k=>r[k]!=null)&&good(r[t],ks,val)))return;
    const cand=[];alts.forEach(ks=>{if(!ks.some(k=>r[k]!=null))return;[t,...ks].forEach(k=>{const p=at(u,r,k),m=metaOf(u,p);if(!m||u.fixed[p.a]!==undefined)return;
      const tryv=[];if(m.alt!=null){const v=OCRX.toNumber(m.alt);if(v!=null)tryv.push(v)}const cur=rawOf(u,p);if(typeof cur==='number'&&cur>0&&(m.d||m.c<92))tryv.push(-cur);
      tryv.forEach(v=>{const g=q=>q===k?v*sc:val(q);if(good(g(t),ks,g))cand.push({a:p.a,v,k,m})})})});
    const uniq=[...new Map(cand.map(c=>[c.a+c.v,c])).values()];
    if(uniq.length===1){const c=uniq[0];setRaw(u,c.a,c.v);r[c.k]=c.v*sc;c.m.auto=1;n++}
  }));
  return n;
}
function run(B,u){
  const out=[],Y=u.p&&u.p.years,sc=u.p&&u.p.scale?u.p.scale.scale||1:1;u.sure=u.nnum=0;u.recs.forEach(r=>delete r._doubt);
  if(!u.wb)return out;
  const colOK={};
  if(u.ocr&&u.p.total)B.CHECK.forEach(k=>{const t=u.p.total[k];if(t==null||!t)return;const d=Math.abs(u.recs.reduce((a,r)=>a+(r[k]||0),0)-t);if(d<=(1+.5*Math.sqrt(u.recs.length))*sc)colOK[k]=1});
  u.recs.forEach(r=>{
    const good=new Set(),bad={};
    REL.forEach(([t,alts])=>{
      const L=alts.filter(ks=>ks.some(k=>r[k]));if(r[t]==null||!L.length)return;
      const strict=L.find(ks=>Math.abs(r[t]-sum(r,ks))<=(ks.length*.5+.6)*sc);
      if(strict){[t,...strict].forEach(k=>good.add(k));return}
      const ks=L[0],s=sum(r,ks);
      if(L.every(q=>Math.abs(r[t]-sum(r,q))>Math.max(1,2*sc,Math.abs(r[t])*.002)))bad[t]={ks,s};
    });
    B.COLS.forEach(c=>{if(c.t!=='n')return;const k=c.k,p=at(u,r,k);if(!p)return;const m=metaOf(u,p),raw=rawOf(u,p);
      if(raw==null||raw===''){if(!(m&&m.d))return}
      u.nnum++;
      if(u.fixed[p.a]!==undefined||!u.ocr){u.sure++;return}
      const sureSum=(good.has(k)||colOK[k])&&typeof raw==='number';
      if(sureSum){u.sure++;return}
      let why=m?(m.d||(m.c<OK?'Chữ số mờ':'')):'';
      let hint=null;
      for(const t in bad){const {ks}=bad[t];if(k===t||ks.includes(k)){if(!why&&(!m||m.c<90))why='Phép cộng trong dòng chưa khớp';const v=k===t?sum(r,ks):r[t]-sum(r,ks.filter(q=>q!==k));hint=Math.round(v/sc*100)/100}}
      if(typeof raw==='string'&&B.num(raw)==null&&raw!=='')why=why||'Không đọc ra số';
      if(!why){u.sure++;return}
      (r._doubt=r._doubt||{})[k]=why;
      out.push({t:'read',u,r,k,p,m,raw,why,hint,label:B.label(k,Y),w:Math.abs(r[k]||0)});
    });
    for(const t in bad){const {ks,s}=bad[t];const p=at(u,r,t);if(u.ocr||!p||u.fixed[p.a]!==undefined)continue;
      out.push({t:'calc',u,r,k:t,p,raw:rawOf(u,p),s:s/sc,ks,diff:(r[t]-s),label:B.label(t,Y),parts:ks.map(k=>B.label(k,Y).replace(/^.*– /,'')).join(' + '),w:Math.abs(r[t]-s)})}
  });
  return out;
}
root.SOAT={run,settle,at,metaOf,rawOf,setRaw,REL};
})(typeof window!=='undefined'?window:globalThis);
