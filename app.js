const CFG={chain:'base',token:'0x0c5142bc58f9a61ab8c3d2085dd2f4e550c5ce0b',pair:'0xea8b7ed6170e0ea3703dde6b496b065a8ececd7b'}; // Change token and pair together.
const TOKEN=CFG.token;
const b=document.querySelector('.menu'),n=document.getElementById('nav');
b.onclick=()=>{const v=n.classList.toggle('open');b.setAttribute('aria-expanded',v)};
n.querySelectorAll('a').forEach(a=>a.onclick=()=>{n.classList.remove('open');b.setAttribute('aria-expanded','false')});
const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('.tabs button')],TF=[["minute",5,60],["minute",15,60],["hour",1,60],["hour",4,60],["hour",1,24],["day",1,60],["hour",4,42],["day",1,30]];let pool=null;
tabs.forEach((t,i)=>{t.onclick=()=>{const active=$('.tabs .on');active.classList.remove('on');active.setAttribute('aria-pressed','false');t.classList.add('on');t.setAttribute('aria-pressed','true');if(pool)loadChart(i);}});
function chartMessage(value){
 const s=document.createElementNS('http://www.w3.org/2000/svg','text');
 for(const [k,v] of Object.entries({x:300,y:130,fill:'#9fb0ff','text-anchor':'middle','font-size':16}))s.setAttribute(k,v);
 s.textContent=value;$('#ch').replaceChildren(s);$('.ax').replaceChildren();
}
const money=n=>n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+(n/1e3).toFixed(1)+'K':'$'+Math.round(n);
const px=p=>p>=1?p.toFixed(2):p>0?p.toFixed(Math.min(14,-Math.floor(Math.log10(p))+2)):'0';
async function getJSON(url){const r=await fetch(url);if(!r.ok)throw Error('Market data unavailable');return r.json()}
async function live(){try {
const j=await getJSON('https://api.dexscreener.com/latest/dex/pairs/'+CFG.chain+'/'+CFG.pair);
const p=(j.pairs||[]).find(p=>p.chainId===CFG.chain&&p.pairAddress.toLowerCase()===CFG.pair.toLowerCase()&&p.baseToken.address.toLowerCase()===TOKEN.toLowerCase());if(!p)throw Error('Pool mismatch');
pool=CFG.pair;
setSwapPrice(p);
$('.pair h3').firstChild.textContent=p.baseToken.symbol+' / '+p.quoteToken.symbol+' ';
$('#chart-ca-label').textContent=p.baseToken.symbol.length>3?p.baseToken.symbol.slice(0,3)+'…':p.baseToken.symbol;
const price=Number(p.priceUsd),ch=Number(p.priceChange?.h24);
$('.price').firstChild.textContent=p.priceUsd&&Number.isFinite(price)?'$'+px(price)+' ':'— ';
const s=$('.price small');s.textContent=Number.isFinite(ch)?(ch>=0?'▲ +':'▼ ')+ch.toFixed(2)+'% (24h)':'';
s.style.color=ch>=0?'#2fd16b':'#ff4a52';
const v=[p.marketCap??p.fdv,p.liquidity?.usd,p.volume?.h24];
document.querySelectorAll('.stats b').forEach((e,i)=>e.textContent=v[i]!=null&&Number.isFinite(Number(v[i]))?money(Number(v[i])):'—');
loadChart(tabs.findIndex(t=>t.classList.contains('on')));
}catch(e){chartMessage('Market data unavailable. Open DEX Screener.');}}
let req=0;
async function loadChart(i){const id=++req;chartMessage('Loading candles…');try{const[u,a,limit]=TF[i]||TF[2];
const r=await getJSON('https://api.geckoterminal.com/api/v2/networks/'+CFG.chain+'/pools/'+pool+'/ohlcv/'+u+'?aggregate='+a+'&limit='+limit+'&currency=usd');
const l=r.data.attributes.ohlcv_list.filter(c=>Array.isArray(c)&&c.length>=6&&c.slice(0,6).every(Number.isFinite)).slice().reverse();
if(l.length<3)throw Error('Not enough candles');if(id===req)drawLive(l)
}catch(e){if(id===req)chartMessage('Candles unavailable. Open DEX Screener.');}}
function drawLive(l){const N=l.length,w=600/N;let hi=Math.max(...l.map(c=>c[2])),lo=Math.min(...l.map(c=>c[3]));const vm=Math.max(...l.map(c=>c[5]))||1,pad=(hi-lo)*.08||hi*.05;hi+=pad;lo-=pad;const y=v=>10+(hi-v)/(hi-lo)*185;let h='';
for(let i=0;i<=4;i++){const yy=10+i*185/4;h+=`<line x1="0" x2="600" y1="${yy}" y2="${yy}" stroke="#ffffff14"/>`}
l.forEach((c,i)=>{const up=c[4]>=c[1],col=up?'#2fd16b':'#ff4a52',x=i*w+w/2;
h+=`<line x1="${x}" x2="${x}" y1="${y(c[2])}" y2="${y(c[3])}" stroke="${col}" stroke-width="1.8"/><rect x="${x-w*.3}" y="${Math.min(y(c[1]),y(c[4]))}" width="${w*.6}" height="${Math.max(2,Math.abs(y(c[1])-y(c[4])))}" fill="${col}"/><rect x="${x-w*.3}" y="${260-c[5]/vm*34-2}" width="${w*.6}" height="${c[5]/vm*34+2}" fill="${col}" opacity=".55"/>`});
$('#ch').innerHTML=h;const last=l[l.length-1][4];let a='';for(let i=0;i<=4;i++){const yy=10+i*185/4;a+=`<li style="top:${yy/2.6}%">${px(hi-(hi-lo)*i/4)}</li>`}
$('.ax').innerHTML=a+`<li class="cur" style="top:${y(last)/2.6}%">${px(last)}</li>`}
const dx=$('.card .btn.dark');dx.href='https://dexscreener.com/'+CFG.chain+'/'+CFG.pair;dx.target='_blank';dx.rel='noopener noreferrer';
const contractUrl='https://basescan.org/token/'+TOKEN;
$('#test-contract').href=contractUrl;
$('#contract-explorer').href=contractUrl;
$('#contract-address').textContent=TOKEN;
$('#copy-contract').onclick=async()=>{
  const status=$('#copy-status');
  try{await navigator.clipboard.writeText(TOKEN);status.textContent='Copied.';}
  catch{status.textContent='Could not copy automatically. Open BaseScan to copy the address.';}
};
const abbreviated=address=>address.slice(0,4)+'…'+address.slice(-4);
function chartAddress(buttonId,valueId,address,kind){
 const button=$(buttonId);
 $(valueId).textContent=abbreviated(address);
 button.title=address;
 button.onclick=async()=>{
  const status=$('#chart-copy-status');
  try{await navigator.clipboard.writeText(address);status.textContent=kind+' copied';}
  catch{status.textContent='Copy unavailable';}
 };
}
chartAddress('#chart-copy-ca','#chart-ca',TOKEN,'CA');
chartAddress('#chart-copy-pair','#chart-pair',CFG.pair,'PAIR');
let swapRate=null;
const wethAddress='0x4200000000000000000000000000000000000006';
function syncSwapLink(){
 const input=$('#swap-amount');
 const href=new URL('https://app.uniswap.org/swap');
 href.searchParams.set('chain',CFG.chain);
 href.searchParams.set('inputCurrency',wethAddress);
 href.searchParams.set('outputCurrency',TOKEN);
 const amount=input.value.trim();
 if(/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(amount)&&Number.isFinite(Number(amount))&&Number(amount)>0){
  href.searchParams.set('field','input');
  href.searchParams.set('value',amount.startsWith('.')?'0'+amount:amount);
 }
 $('#swap-on-uniswap').href=href.href;
}
function updateSwap(){
 syncSwapLink();
 const amount=$('#swap-amount').valueAsNumber, out=$('#swap-estimate');
 if(!swapRate||!(amount>0)||!Number.isFinite(amount)){out.textContent='—';return;}
 const estimate=amount/swapRate;
 out.textContent=Number.isFinite(estimate)?estimate.toLocaleString('en-US',{maximumSignificantDigits:7}):'—';
}
function setSwapPrice(p){
 const price=Number(p.priceNative);
 if(p.quoteToken.symbol.toUpperCase()==='WETH'&&Number.isFinite(price)&&price>0){swapRate=price;$('#swap-status').textContent='';updateSwap();}
}
$('#swap-amount').addEventListener('input',updateSwap);
syncSwapLink();
chartMessage('Loading market data…');live();

(()=>{
 const hero=document.getElementById('hero-toss');
 const layer=document.getElementById('coin-bursts');
 if(!hero||!layer)return;
 const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
 let heroVisible=true, pointer=null, scrollTimer=0;
 const enabled=()=>!document.hidden;
 const restart=()=>{
  if(!enabled()||reduced.matches)return;
  hero.classList.remove('is-tossing');
  void hero.offsetWidth;
  hero.classList.add('is-tossing');
 };
 if('IntersectionObserver' in window){
  new IntersectionObserver(([entry])=>{heroVisible=entry.isIntersecting;}, {threshold:.15}).observe(hero);
 }
 window.setInterval(()=>{if(heroVisible)restart();},2000);
 const clamp=(n,limit)=>Math.min(limit-12,Math.max(12,n));
 function burst(x,y,count){
  if(!enabled())return;
  while(layer.children.length>=4)layer.firstElementChild.remove();
  const origin=document.createElement('span');
  origin.className='coin-origin';
  origin.style.left=clamp(x,window.innerWidth)+'px';
  origin.style.top=clamp(y,window.innerHeight)+'px';
  const dir=x<55?1:x>window.innerWidth-55?-1:0;
  if(reduced.matches){origin.classList.add('coin-origin-still');count=1;}
  for(let n=0;n<count;n++){
   const spark=document.createElement('span');
   spark.className='coin-spark';
   const sx=dir?dir*(n*13+15):(n-(count-1)/2)*28;
   const sy=y<90?62:-64;
   spark.style.setProperty('--arc-x',sx+'px');
   spark.style.setProperty('--arc-y',sy+'px');
   spark.style.setProperty('--finish-x',(sx*1.7)+'px');
   spark.style.setProperty('--finish-y',(sy+30)+'px');
   spark.style.setProperty('--lag',(n*55)+'ms');
   const disk=document.createElement('span');
   disk.className='coin-spark-disk';
   spark.append(disk);origin.append(spark);
  }
  layer.append(origin);
  window.setTimeout(()=>origin.remove(),1000);
 }
 document.addEventListener('click',event=>{
  const button=event.target instanceof Element?event.target.closest('button,[role="button"],a[href],summary'):null;
  if(!button||button.matches(':disabled,[aria-disabled="true"]'))return;
  const rect=button.getBoundingClientRect();
  burst(rect.left+rect.width/2,rect.top+rect.height/2,3);
 },{capture:true,passive:true});
 window.addEventListener('pointermove',event=>{
  if(event.pointerType==='mouse')pointer={x:event.clientX,y:event.clientY};
 },{passive:true});
 window.addEventListener('scroll',()=>{
  window.clearTimeout(scrollTimer);
  if(!enabled())return;
  scrollTimer=window.setTimeout(()=>{
   const point=pointer||{x:window.innerWidth*.55,y:window.innerHeight*.55};
   burst(point.x,point.y,2);
  },210);
 },{passive:true});
})();
