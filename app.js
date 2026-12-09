const CFG={chain:'base',token:'',pair:''}; // Set the official Base RASSO contract and RASSO/WETH pool.
const TOKEN=CFG.token;
const isAddress=x=>/^0x[0-9a-f]{40}$/i.test(x)&&!/^0x0{40}$/i.test(x);
const configured=isAddress(TOKEN)&&isAddress(CFG.pair)&&TOKEN.toLowerCase()!==CFG.pair.toLowerCase();
const b=document.querySelector('.menu'),n=document.getElementById('nav');
b.onclick=()=>{const v=n.classList.toggle('open');b.setAttribute('aria-expanded',v)};
n.querySelectorAll('a').forEach(a=>a.onclick=()=>{n.classList.remove('open');b.setAttribute('aria-expanded','false')});
const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('.tabs button')],TF=[["minute",5,60],["minute",15,60],["hour",1,60],["hour",4,60],["hour",1,24],["day",1,60],["hour",4,42],["day",1,30]];let pool=null;
tabs.forEach((t,i)=>{t.onclick=()=>{const active=$('.tabs .on');active.classList.remove('on');active.setAttribute('aria-pressed','false');t.classList.add('on');t.setAttribute('aria-pressed','true');if(pool)loadChart(i);}});
function chartMessage(value){
 const empty=$('#chart-empty');empty.textContent=value;empty.hidden=false;
 $('#ch').replaceChildren();$('.ax').replaceChildren();
}
const money=n=>n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+(n/1e3).toFixed(1)+'K':'$'+Math.round(n);
const px=p=>p>=1?p.toFixed(2):p>0?p.toFixed(Math.min(14,-Math.floor(Math.log10(p))+2)):'0';
async function getJSON(url){const r=await fetch(url);if(!r.ok)throw Error('Market data unavailable');return r.json()}
let refreshing=false,lastPoll=0,waitingUntil=0,lastCandles=0;
async function live(){
 if(!configured||document.hidden||refreshing||Date.now()<waitingUntil)return;
 refreshing=true;lastPoll=Date.now();
 try {
const j=await getJSON('https://api.dexscreener.com/latest/dex/pairs/'+CFG.chain+'/'+CFG.pair);
const p=(j.pairs||[]).find(p=>p.chainId===CFG.chain&&p.pairAddress.toLowerCase()===CFG.pair.toLowerCase()&&p.baseToken.address.toLowerCase()===TOKEN.toLowerCase()&&p.quoteToken?.address?.toLowerCase()===wethAddress);if(!p)throw Error('Pool mismatch');
if(!pool){pool=CFG.pair;enableMarket();}
setSwapPrice(p);


const price=Number(p.priceUsd),ch=Number(p.priceChange?.h24);
$('.price').firstChild.textContent=p.priceUsd&&Number.isFinite(price)?'$'+px(price)+' ':'— ';
const s=$('.price small');s.textContent=p.priceChange?.h24!=null&&Number.isFinite(ch)?(ch>=0?'▲ +':'▼ ')+ch.toFixed(2)+'% (24h)':'';
s.style.color=ch>=0?'#2fd16b':'#ff4a52';
const v=[p.marketCap,p.liquidity?.usd,p.volume?.h24];
document.querySelectorAll('.stats b').forEach((e,i)=>e.textContent=v[i]!=null&&Number.isFinite(Number(v[i]))?money(Number(v[i])):'—');
await loadChart(tabs.findIndex(t=>t.classList.contains('on')),true);
}catch(e){
 waitingUntil=Date.now()+60000;
 if(!pool){chartMessage('Official pool not verified yet.');$('#chart-market-status').textContent='Market data unavailable. The site will retry automatically.';}
 else {swapRate=null;updateSwap();$('#chart-market-status').textContent='Showing previous market data. Update failed.';}
}finally{refreshing=false;}}
let req=0;
async function loadChart(i,background=false){const id=++req;if(!background||!lastCandles){lastCandles=0;chartMessage('Loading candles…');$('#chart-market-status').textContent='Fetching candles for '+tabs[i].textContent+'.';}try{const[u,a,limit]=TF[i]||TF[2];
const r=await getJSON('https://api.geckoterminal.com/api/v2/networks/'+CFG.chain+'/pools/'+pool+'/ohlcv/'+u+'?aggregate='+a+'&limit='+limit+'&currency=usd');
const l=r.data.attributes.ohlcv_list.filter(c=>Array.isArray(c)&&c.length>=6&&c.slice(0,6).every(Number.isFinite)).slice().reverse();
if(!l.length)throw Error('No candles');
if(id===req){drawLive(l);$('#chart-empty').hidden=true;lastCandles=Date.now();$('#chart-market-status').textContent='Updated '+new Date(lastCandles).toLocaleTimeString()+' · Refreshes about every minute';}
}catch(e){if(id===req){if(!lastCandles){chartMessage('Candles not available yet.');$('#chart-market-status').textContent='View the pool on DEX Screener.';}
else $('#chart-market-status').textContent='Showing candles last fetched at '+new Date(lastCandles).toLocaleTimeString()+'.';}}}
function drawLive(l){const N=l.length,w=600/N;let hi=Math.max(...l.map(c=>c[2])),lo=Math.min(...l.map(c=>c[3]));const vm=Math.max(...l.map(c=>c[5]))||1,pad=(hi-lo)*.08||hi*.05||1e-12;hi+=pad;lo-=pad;const y=v=>10+(hi-v)/(hi-lo)*185;let h='';
for(let i=0;i<=4;i++){const yy=10+i*185/4;h+=`<line x1="0" x2="600" y1="${yy}" y2="${yy}" stroke="#ffffff14"/>`}
l.forEach((c,i)=>{const up=c[4]>=c[1],col=up?'#2fd16b':'#ff4a52',x=i*w+w/2;
h+=`<line x1="${x}" x2="${x}" y1="${y(c[2])}" y2="${y(c[3])}" stroke="${col}" stroke-width="1.8"/><rect x="${x-w*.3}" y="${Math.min(y(c[1]),y(c[4]))}" width="${w*.6}" height="${Math.max(2,Math.abs(y(c[1])-y(c[4])))}" fill="${col}"/><rect x="${x-w*.3}" y="${260-c[5]/vm*34-2}" width="${w*.6}" height="${c[5]/vm*34+2}" fill="${col}" opacity=".55"/>`});
$('#ch').innerHTML=h;const last=l[l.length-1][4];let a='';for(let i=0;i<=4;i++){const yy=10+i*185/4;a+=`<li style="top:${yy/2.6}%">${px(hi-(hi-lo)*i/4)}</li>`}
$('.ax').innerHTML=a+`<li class="cur" style="top:${y(last)/2.6}%">${px(last)}</li>`}
function enableMarket(){
 const dx=$('#chart-dex');dx.href='https://dexscreener.com/'+CFG.chain+'/'+CFG.pair;dx.hidden=false;
 for(const id of ['#chart-contract','#contract-explorer']){const link=$(id);link.href='https://basescan.org/token/'+TOKEN;link.hidden=false;}
 $('#contract-address').textContent=TOKEN;$('#copy-contract').disabled=false;$('#chart-addresses').hidden=false;
 chartAddress('#chart-copy-ca','#chart-ca',TOKEN,'CA');chartAddress('#chart-copy-pair','#chart-pair',CFG.pair,'PAIR');
 tabs.forEach(t=>{t.disabled=false;});
 $('#swap-amount').disabled=false;
 $('#swap-on-uniswap').removeAttribute('aria-disabled');
 $('#swap-state').textContent='BASE · POOL VERIFIED';
 $('#swap-note').textContent='Indicative estimate only. Review the live quote and confirm any swap on Uniswap.';
 $('#launch-buy-status').textContent='Use the official RASSO contract on Base.';
 $('#faq-launch-state').textContent='The official pool is linked above. Verify the full address in the Token section before you swap.';
 document.querySelectorAll('.launch-cta').forEach(cta=>{cta.firstChild.textContent='BUY $RASSO ';});
}
$('#copy-contract').onclick=async()=>{
 if(!pool)return;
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
let swapRate=null;
const wethAddress='0x4200000000000000000000000000000000000006';
function syncSwapLink(){
 if(!pool)return;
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
 swapRate=Number.isFinite(price)&&price>0?price:null;updateSwap();
}
$('#swap-amount').addEventListener('input',updateSwap);
if(configured){
 void live();
 window.setInterval(()=>void live(),60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-lastPoll>=60000)void live();});
}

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

(()=>{
 const button=document.getElementById('swap-connect-wallet');
 if(!button)return;
 const status=document.getElementById('swap-wallet-status');
 const picker=document.getElementById('swap-wallet-picker');
 let choosing=false;
 const wallets=[];
 let active=null, address='', chain='', busy=false, onAccounts, onChain, onDisconnect;
 const print=message=>{status.textContent=message;};
 const render=()=>{
  button.textContent=address?'DISCONNECT FROM PAGE':'CONNECT WALLET';
  if(!address){print('');return;}
  const short=address.slice(0,6)+'…'+address.slice(-4);
  print(short+(chain==='0x2105'?' · Base':chain?' · Switch to Base in your wallet to use the Base swap.':' · Network unavailable'));
 };
 const known=provider=>wallets.findIndex(w=>w.provider===provider);
 const addWallet=(provider,name)=>{
  if(!provider||typeof provider.request!=='function'||known(provider)>=0)return;
  wallets.push({provider,name:typeof name==='string'&&name.trim()?name.trim().slice(0,64):'Browser wallet'});
 };
 const redrawPicker=()=>{
  picker.replaceChildren();
  wallets.forEach(({provider,name})=>{
   const option=document.createElement('button');
   option.type='button';option.textContent=name;
   option.addEventListener('click',()=>void connect(provider));
   picker.append(option);
  });
  picker.hidden=false;
 };
 window.addEventListener('eip6963:announceProvider',event=>{
  const count=wallets.length;
  addWallet(event.detail?.provider,event.detail?.info?.name);
  if(choosing&&!busy&&!active&&wallets.length!==count)redrawPicker();
 });
 window.dispatchEvent(new Event('eip6963:requestProvider'));
 function forget(){
  if(active&&typeof active.removeListener==='function'){
   active.removeListener('accountsChanged',onAccounts);
   active.removeListener('chainChanged',onChain);
   active.removeListener('disconnect',onDisconnect);
  }
  active=null;address='';chain='';
 }
 const validAccount=accounts=>Array.isArray(accounts)&&typeof accounts[0]==='string'&&/^0x[0-9a-fA-F]{40}$/.test(accounts[0])?accounts[0]:'';
 const refreshChain=async(provider)=>{
  try{const next=await provider.request({method:'eth_chainId'});if(active===provider&&address){chain=typeof next==='string'?next.toLowerCase():'';render();}}
  catch{if(active===provider&&address){chain='';render();}}
 };
 button.addEventListener('click',async()=>{
  if(busy)return;
  if(active){forget();choosing=false;picker.hidden=true;render();print('Disconnected from this page. Manage site permissions in your wallet.');return;}
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  if(!wallets.length){
   const fallback=window.ethereum;
   if(Array.isArray(fallback?.providers)){
    for(const provider of fallback.providers)addWallet(provider,provider?.isMetaMask?'MetaMask':'Browser wallet '+(wallets.length+1));
   }
   if(!wallets.length)addWallet(fallback,'Browser wallet');
  }
  if(!wallets.length){print('No browser wallet found. Open RASSO in your wallet browser, or use Open in Uniswap.');return;}
  if(wallets.length>1){
   choosing=true;redrawPicker();picker.firstElementChild?.focus();
   print('Multiple wallets detected. Tap the wallet you want to use.');return;
  }
  await connect(wallets[0].provider);
 });
 async function connect(provider){
  if(busy||active)return;
  choosing=false;picker.hidden=true;
  busy=true;button.disabled=true;print('Confirm the connection in your wallet.');
  try{
   const accounts=await provider.request({method:'eth_requestAccounts'});
   address=validAccount(accounts);
   if(!address){print('No account shared.');return;}
   active=provider;picker.hidden=true;
   onAccounts=next=>{if(active!==provider)return;address=validAccount(next);if(!address)forget();render();};
   onChain=next=>{if(active!==provider)return;chain=typeof next==='string'?next.toLowerCase():'';render();};
   onDisconnect=()=>{if(active!==provider)return;forget();render();};
   if(typeof provider.on==='function'){
    provider.on('accountsChanged',onAccounts);
    provider.on('chainChanged',onChain);
    provider.on('disconnect',onDisconnect);
   }
   render();
   void refreshChain(provider);
  }catch(error){
   forget();
   print(error?.code===4001?'Connection declined.':error?.code===-32002?'Open your wallet to finish the pending connection.':'Could not connect. Check your wallet and try again.');
  }finally{busy=false;button.disabled=false;}
 }
})();
