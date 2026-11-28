const N=216;
const DEF={oil:100,gas:2300,opex:10,capex:1000,disc:15,ratio:2400,boe:172.4,start:'2026-01',rates:[0, 0, 144.82, 139.64, 134.47, 129.5, 124.86, 120.25, 115.94, 111.65, 107.52, 103.93, 100.08, 96.5, 92.93, 89.6, 86.29, 83.1, 80.12, 77.16, 74.4, 71.65, 69, 66.69, 64.22, 61.92, 59.63, 57.5, 55.37, 53.32, 51.41, 49.51, 47.74, 45.97, 44.27, 42.79, 41.21, 39.73, 38.26, 36.89, 35.53, 34.22, 32.99, 31.77, 30.63, 29.5, 28.41, 27.43, 26.41, 25.47, 24.52, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],extra:{1:200,13:500}};
const INP=[['oil','Oil price','$/bbl',1],['gas','Gas price','$/MMscf',10],['opex','Opex & royalty','$/bbl',0.5],['capex','Total initial expenditure','K$',50],['disc','Discount rate','%',0.5],['ratio','Gas/oil ratio','scf/bbl',50],['boe','BOE per MMscf','boe',0.1],['start','First month','',0]];
let s;
function calc(s){
  const [y0,m0]=s.start.split('-').map(Number),dt=i=>Date.UTC(y0,m0-1+i,1),d0=dt(0),rows=[];let L=0,M=0;
  for(let i=0;i<N;i++){
    const B=(dt(i+1)-dt(i))/864e5,C=s.rates[i]||0,D=C*s.ratio/1e6,E=B*C,F=B*D,G=E*s.oil,H=F*s.gas,J=s.opex*C*B,I=s.extra[i]||0;
    const K=(H+G-J)/1000-I,dK=K/Math.pow(1+s.disc/100,(dt(i)-d0)/864e5/365);
    L=i?L+K:K-s.capex;M=i?M+dK:dK-s.capex;rows.push({date:dt(i),B,C,D,E,F,G,H,I,J,K,L,M});
  }
  const yr=[];
  for(let y=0;y<N/12;y++){
    const b=rows.slice(12*y,12*y+12),dy=b.reduce((a,r)=>a+r.B,0),Y=y0+y,nx=y<N/12-1?Y+1:0;
    const T=b.reduce((a,r)=>a+r.C*r.B,0)/dy,U=b.reduce((a,r)=>a+r.D*r.B,0)/dy,V=(Y/4-Math.floor(nx/4))===0?366:365;
    yr.push({Y,T,U,V,W:V*T,X:V*U});
  }
  const oil=yr.reduce((a,r)=>a+r.W,0)/1e6,gas=yr.reduce((a,r)=>a+r.X,0)/1000,boe=oil*1e6+gas*1000*s.boe,last=rows[N-1];
  const npv=r=>rows.reduce((a,q,i)=>a+(q.K-(i?0:s.capex))/Math.pow(1+r,(q.date-d0)/864e5/365),0);
  let irr=null,lo=-0.99,hi=100;
  if(npv(lo)*npv(hi)<0){for(let k=0;k<100;k++){const mid=(lo+hi)/2;if(npv(lo)*npv(mid)<=0)hi=mid;else lo=mid}irr=(lo+hi)/2}
  const pback=k=>{const i=rows.findIndex(q=>q[k]>=0);if(i<0)return null;if(!i)return{m:0,date:rows[0].date};
    const p=rows[i-1][k],c=rows[i][k],f=-p/(c-p);return{m:i-1+f,date:rows[i-1].date+f*(rows[i].date-rows[i-1].date)}};
  const div=(a,b)=>b?a/b:null;
  return{rows,yr,res:{oil,gas,boe,udcBoe:div(s.capex*1000,boe),udcBbl:div(s.capex*1000/1e6,oil),udcMscf:div(s.capex*1000/1e6,gas),pu:last.L/1000,pd:last.M/1000,irr,pb:pback('L'),pbd:pback('M')}};
}
const parse=t=>t.split(/\r?\n/).map(l=>parseFloat(l.split(/[\t;]+/).pop().replace(/[,\s]/g,''))).filter(v=>!isNaN(v));
if(typeof module!=='undefined')module.exports={calc,DEF,parse};
const $=id=>document.getElementById(id);
const fmt=(v,d=0)=>v==null||!isFinite(v)?'—':v.toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const mon=t=>new Date(t).toLocaleDateString('en-GB',{month:'short',year:'numeric',timeZone:'UTC'});
const COLS=[['Date',''],['DOM','days'],['Oil/cond. rate','bbl/d'],['Gas rate','MMscf/d'],['Oil volume','bbl'],['Gas volume','MMscf'],['Oil value','$'],['Gas value','$'],['Extra CAPEX','K$'],['OPEX','$'],['Net value','K$'],['Cum. undiscounted','K$'],['Cum. discounted','K$']];
let cells=[],last;
function init(){
  s=JSON.parse(JSON.stringify(DEF));
  $('inputs').innerHTML=INP.map(([k,l,u,st])=>`<label>${l}<span>${u||'month &amp; year'}</span><input id="in_${k}" data-k="${k}" type="${k=='start'?'month':'number'}" step="${st}" value="${s[k]}"></label>`).join('');
  $('monthly').innerHTML='<thead><tr>'+COLS.map(c=>`<th>${c[0]}<small>${c[1]}</small></th>`).join('')+'</tr></thead><tbody>'+
    Array.from({length:N},(_,i)=>'<tr>'+COLS.map((c,j)=>j==2?`<td><input type="number" step="any" data-r="${i}" value="${s.rates[i]||''}"></td>`:j==8?`<td><input type="number" step="any" data-e="${i}" value="${s.extra[i]||''}"></td>`:'<td></td>').join('')+'</tr>').join('')+'</tbody>';
  cells=[...$('monthly').tBodies[0].rows].map(r=>[...r.cells]);update();
}
function update(){
  last=calc(s);const {rows,yr,res}=last;
  rows.forEach((r,i)=>{const v=[mon(r.date),r.B,null,fmt(r.D,3),fmt(r.E,0),fmt(r.F,2),fmt(r.G,0),fmt(r.H,0),null,fmt(r.J,0),fmt(r.K,1),fmt(r.L,1),fmt(r.M,1)];
    v.forEach((x,j)=>{if(x!==null)cells[i][j].textContent=x});});
  const k=[['Oil reserve',fmt(res.oil,4),'MMstb'],['Gas reserve',fmt(res.gas,4),'Bscf'],['Total',fmt(res.boe,0),'BOE'],['Unit dev. cost',fmt(res.udcBoe,2),'$/BOE'],['Unit dev. cost',fmt(res.udcBbl,2),'$/bbl'],['Unit dev. cost',fmt(res.udcMscf,2),'$/Mscf'],['Undiscounted profit',fmt(res.pu,3),'MM$'],['Discounted profit',fmt(res.pd,3),'MM$'],['IRR',res.irr==null?'—':fmt(res.irr*100,1),'% per year'],
    ['Payback',res.pb?fmt(res.pb.m,1):'—',res.pb?'months · '+mon(res.pb.date):'not reached'],['Discounted payback',res.pbd?fmt(res.pbd.m,1):'—',res.pbd?'months · '+mon(res.pbd.date):'not reached']];
  $('kpis').innerHTML=k.map(a=>`<div class="kpi"><span>${a[0]}</span><b>${a[1]}</b><span>${a[2]}</span></div>`).join('');
  $('annual').innerHTML='<thead><tr><th>Year</th><th>Avg oil rate<small>bbl/d</small></th><th>Avg gas rate<small>MMscf/d</small></th><th>Days</th><th>Oil<small>bbl</small></th><th>Gas<small>MMscf</small></th></tr></thead><tbody>'+
    yr.map(r=>`<tr><td>${r.Y}</td><td>${fmt(r.T,2)}</td><td>${fmt(r.U,3)}</td><td>${r.V}</td><td>${fmt(r.W,0)}</td><td>${fmt(r.X,2)}</td></tr>`).join('')+'</tbody>';
  const x=rows.map(r=>r.date);
  chart($('c1'),[{n:'Oil/cond. rate (bbl/d)',x,y:rows.map(r=>r.C),c:'#d92d20',a:0},{n:'Gas rate (MMscf/d)',x,y:rows.map(r=>r.D),c:'#12a150',a:1}],['Oil/cond. rate, bbl/d','Gas rate, MMscf/d']);
  chart($('c2'),[{n:'Undiscounted total value (K$)',x,y:rows.map(r=>r.L),c:'#2e6fd8',a:0},{n:'Discounted total value (K$)',x,y:rows.map(r=>r.M),c:'#f08c00',a:0}],['Profit, K$']);
}
function dl(name,head,body){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[head,...body].map(r=>r.join(',')).join('\n')],{type:'text/csv'}));a.download=name;a.click()}
function applyPaste(t,at,all){
  const v=parse(t),msg=$('pasteMsg');if(!v.length){msg.textContent='No numeric values found in the pasted text.';return}
  if(all)s.rates=Array(N).fill(0);let n=0;v.forEach((x,k)=>{if(at-1+k<N){s.rates[at-1+k]=x;n++}});
  document.querySelectorAll('[data-r]').forEach(e=>e.value=s.rates[e.dataset.r]||'');
  msg.textContent=`Applied ${n} values to months ${at}–${at+n-1}`+(n<v.length?` (${v.length-n} extra values beyond month ${N} ignored)`:'')+(all?'; all other months set to 0.':'.');update();
}
function nice(lo,hi){lo=Math.min(lo,0);hi=Math.max(hi,lo+1e-9);const raw=(hi-lo)/5,p=Math.pow(10,Math.floor(Math.log10(raw))),st=[1,2,2.5,5,10].map(m=>m*p).find(v=>v>=raw),a=Math.floor(lo/st)*st,b=Math.ceil(hi/st)*st,t=[];
  for(let v=a;v<=b+st/2;v+=st)t.push(+v.toFixed(10));return{lo:a,hi:b,t};}
function chart(el,S,titles){
  const W=900,H=380,m={l:70,r:titles[1]?70:20,t:30,b:55},x=S[0].x,x0=x[0],x1=x[x.length-1];
  const ax=[0,1].map(a=>{const y=S.filter(q=>q.a==a).flatMap(q=>q.y);return y.length?nice(Math.min(...y),Math.max(...y)):null});
  const sx=v=>m.l+(v-x0)/(x1-x0)*(W-m.l-m.r),sy=(a,v)=>H-m.b-(v-ax[a].lo)/(ax[a].hi-ax[a].lo)*(H-m.t-m.b);
  let g='';
  ax[0].t.forEach(v=>{g+=`<line class="gl" x1="${m.l}" x2="${W-m.r}" y1="${sy(0,v)}" y2="${sy(0,v)}"/><text class="tk" x="${m.l-6}" y="${sy(0,v)+4}" text-anchor="end">${fmt(v,Math.abs(ax[0].t[1]-ax[0].t[0])<1?2:0)}</text>`});
  if(ax[1])ax[1].t.forEach(v=>{g+=`<text class="tk" x="${W-m.r+6}" y="${sy(1,v)+4}">${fmt(v,Math.abs(ax[1].t[1]-ax[1].t[0])<1?2:0)}</text>`});
  const y0=new Date(x0).getUTCFullYear(),y1=new Date(x1).getUTCFullYear();
  for(let y=y0;y<=y1+1;y+=2){const t=Date.UTC(y,0,1);if(t<x0||t>x1)continue;g+=`<line class="gl" x1="${sx(t)}" x2="${sx(t)}" y1="${m.t}" y2="${H-m.b}"/><text class="tk" x="${sx(t)}" y="${H-m.b+16}" text-anchor="middle">${y}</text>`}
  g+=`<line class="ax" x1="${m.l}" x2="${m.l}" y1="${m.t}" y2="${H-m.b}"/><line class="ax" x1="${m.l}" x2="${W-m.r}" y1="${H-m.b}" y2="${H-m.b}"/>`;
  S.forEach(q=>{g+=`<polyline fill="none" stroke="${q.c}" stroke-width="2" points="${x.map((v,i)=>sx(v).toFixed(1)+','+sy(q.a,q.y[i]).toFixed(1)).join(' ')}"/>`});
  S.forEach((q,i)=>{g+=`<rect x="${m.l+i*250}" y="${H-16}" width="14" height="4" fill="${q.c}"/><text class="lg" x="${m.l+i*250+20}" y="${H-10}">${q.n}</text>`});
  g+=`<text class="tk" x="${m.l}" y="16">${titles[0]}</text>`+(titles[1]?`<text class="tk" x="${W-m.r}" y="16" text-anchor="end">${titles[1]}</text>`:'');
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}">${g}<line id="vl" class="ax" y1="${m.t}" y2="${H-m.b}" style="display:none"/></svg><div class="tip"></div>`;
  const svg=el.firstChild,vl=svg.querySelector('#vl'),tip=el.querySelector('.tip');
  svg.onmousemove=e=>{const r=svg.getBoundingClientRect(),px=(e.clientX-r.left)/r.width*W;if(px<m.l||px>W-m.r){svg.onmouseleave();return}
    const t=x0+(px-m.l)/(W-m.l-m.r)*(x1-x0);let i=x.findIndex(v=>v>=t);i=i<0?x.length-1:i;
    vl.setAttribute('x1',sx(x[i]));vl.setAttribute('x2',sx(x[i]));vl.style.display='';
    tip.innerHTML=`<b>${mon(x[i])}</b><br>`+S.map(q=>`${q.n}: ${fmt(q.y[i],2)}`).join('<br>`'.replace('`',''));
    tip.style.display='block';tip.style.left=Math.min(e.clientX-r.left+12,r.width-230)+'px';tip.style.top=(e.clientY-r.top+12)+'px'};
  svg.onmouseleave=()=>{vl.style.display='none';tip.style.display='none'};
}
if(typeof document!=='undefined'){
  document.addEventListener('input',e=>{const t=e.target;
    if(t.dataset.k){s[t.dataset.k]=t.dataset.k=='start'?(t.value||DEF.start):(parseFloat(t.value)||0)}
    else if(t.dataset.r!==undefined)s.rates[t.dataset.r]=parseFloat(t.value)||0;
    else if(t.dataset.e!==undefined)s.extra[t.dataset.e]=parseFloat(t.value)||0;else return;update()});
  document.addEventListener('paste',e=>{const t=e.target;if(t.dataset.r===undefined)return;
    const x=e.clipboardData.getData('text');if(parse(x).length>1){e.preventDefault();applyPaste(x,+t.dataset.r+1,false)}});
  $('pasteBox').addEventListener('paste',e=>{e.preventDefault();applyPaste(e.clipboardData.getData('text'),+$('pasteAt').value||1,true)});
  $('pasteBtn').onclick=()=>navigator.clipboard.readText().then(x=>applyPaste(x,+$('pasteAt').value||1,true)).catch(()=>{$('pasteMsg').textContent='Browser blocked clipboard access. Click the box below and press Ctrl+V (Cmd+V) instead.';$('pasteBox').focus()});
  $('clearRates').onclick=()=>{s.rates=Array(N).fill(0);document.querySelectorAll('[data-r]').forEach(e=>e.value='');$('pasteMsg').textContent='Forecast cleared.';update()};
  $('csvM').onclick=()=>dl('monthly-forecast.csv',COLS.map(c=>c[0]+(c[1]?` (${c[1]})`:'')),last.rows.map(r=>[new Date(r.date).toISOString().slice(0,10),r.B,r.C,r.D,r.E,r.F,r.G,r.H,r.I,r.J,r.K,r.L,r.M]));
  $('csvA').onclick=()=>dl('annual-summary.csv',['Year','Avg oil rate (bbl/d)','Avg gas rate (MMscf/d)','Days','Oil (bbl)','Gas (MMscf)'],last.yr.map(r=>[r.Y,r.T,r.U,r.V,r.W,r.X]));
  $('reset').onclick=()=>{$('pasteMsg').textContent='';init()};init();
}
