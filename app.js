const CFG={token:'',chain:'base'}; // paste the token contract address here to go live
const TOKEN=(new URLSearchParams(location.search).get('token')||CFG.token||'').trim();
const b=document.querySelector('.menu'),n=document.getElementById('nav');
b.onclick=()=>{const v=n.classList.toggle('open');b.setAttribute('aria-expanded',v)};
n.querySelectorAll('a').forEach(a=>a.onclick=()=>{n.classList.remove('open');b.setAttribute('aria-expanded','false')});
const $=s=>document.querySelector(s),tabs=[...document.querySelectorAll('.tabs button')],TF=[['minute',5],['minute',15],['hour',1],['hour',4],['day',1]];let pool=null;
tabs.forEach((t,i)=>{t.dataset.s=[7,3,1,5,9][i];t.onclick=()=>{$('.tabs .on').classList.remove('on');t.classList.add('on');pool?loadChart(i):draw(+t.dataset.s)}});
function draw(seed){let s=seed*9301+49297,r=()=>(s=(s*9301+49297)%233280)/233280;
const N=34,svg=document.getElementById('ch');let h='',p=14,cs=[];
for(let i=0;i<N;i++){const t=i/N,trend=t<.85?.1+t*.95:.9-(t-.85)*2.2,tgt=trend*56+(r()-.5)*13,o=p,c=o+(tgt-o)*.5+(r()-.5)*14;cs.push([o,c,Math.max(o,c)+r()*6,Math.min(o,c)-r()*6,r()]);p=c}
for(let i=0;i<=5;i++)h+=`<line x1="0" x2="600" y1="${i*46+8}" y2="${i*46+8}" stroke="#ffffff14"/>`;
const w=600/N;cs.forEach((c,i)=>{const up=c[1]>=c[0],col=up?'#2fd16b':'#ff4a52',x=i*w+w/2,y=v=>215-v*2.9;
h+=`<line x1="${x}" x2="${x}" y1="${y(c[2])}" y2="${y(c[3])}" stroke="${col}" stroke-width="1.4"/><rect x="${x-w*.3}" y="${Math.min(y(c[0]),y(c[1]))}" width="${w*.6}" height="${Math.max(2,Math.abs(y(c[0])-y(c[1])))}" fill="${col}"/><rect x="${x-w*.3}" y="${260-c[4]*34-4}" width="${w*.6}" height="${c[4]*34+4}" fill="${col}" opacity=".55"/>`});
svg.innerHTML=h}

const money=n=>n>=1e9?'$'+(n/1e9).toFixed(2)+'B':n>=1e6?'$'+(n/1e6).toFixed(2)+'M':n>=1e3?'$'+(n/1e3).toFixed(1)+'K':'$'+Math.round(n);
const px=p=>p>=1?p.toFixed(2):p>0?p.toFixed(Math.min(14,-Math.floor(Math.log10(p))+2)):'0';
async function live(){try{
const j=await (await fetch('https://api.dexscreener.com/latest/dex/tokens/'+TOKEN)).json();
const ps=(j.pairs||[]).filter(p=>p.chainId===CFG.chain).sort((a,b)=>(b.liquidity?.usd||0)-(a.liquidity?.usd||0));if(!ps.length)throw 0;
const p=ps[0];pool=p.pairAddress;const ch=+(p.priceChange?.h24||0);
$('.pair h3').firstChild.textContent='$'+p.baseToken.symbol.replace(/^\$/,'').toUpperCase()+' / '+p.quoteToken.symbol+' ';
$('.price').firstChild.textContent='$'+px(+p.priceUsd)+' ';const s=$('.price small');s.textContent=(ch>=0?'\u25B2 +':'\u25BC ')+ch.toFixed(2)+'% (24h)';s.style.color=ch>=0?'#2fd16b':'#ff4a52';
const v=[p.marketCap||p.fdv||0,p.liquidity?.usd||0,p.volume?.h24||0];document.querySelectorAll('.stats b').forEach((e,i)=>e.textContent=money(v[i]));
const buy=$('.card .btn.lime');buy.href='https://app.uniswap.org/swap?chain='+CFG.chain+'&outputCurrency='+TOKEN;buy.target='_blank';buy.rel='noopener';
const dx=$('.card .btn.dark');dx.href=p.url;dx.target='_blank';dx.rel='noopener';
const bs=$('.wide');bs.href='https://basescan.org/token/'+TOKEN;bs.target='_blank';bs.rel='noopener';
$('.addr span').textContent=TOKEN.slice(0,6)+'...'+TOKEN.slice(-4);$('.addr').style.cursor='pointer';$('.addr').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(TOKEN);
document.querySelectorAll('.prev,.note').forEach(e=>e.style.display='none');
loadChart(+[...tabs].findIndex(t=>t.classList.contains('on')));
}catch(e){}}
async function loadChart(i){const svg=$('#ch');try{const[u,a]=TF[i];
const r=await (await fetch('https://api.geckoterminal.com/api/v2/networks/'+CFG.chain+'/pools/'+pool+'/ohlcv/'+u+'?aggregate='+a+'&limit=60&currency=usd')).json();
const l=r.data.attributes.ohlcv_list.slice().reverse();if(l.length<3)throw 0;drawLive(l)}catch(e){svg.innerHTML='<text x="300" y="130" fill="#9fb0ff" text-anchor="middle" font-size="16">Chart unavailable right now</text>';$('.ax').innerHTML=''}}
function drawLive(l){const N=l.length,w=600/N;let hi=Math.max(...l.map(c=>c[2])),lo=Math.min(...l.map(c=>c[3]));const vm=Math.max(...l.map(c=>c[5]))||1,pad=(hi-lo)*.08||hi*.05;hi+=pad;lo-=pad;const y=v=>10+(hi-v)/(hi-lo)*185;let h='';
for(let i=0;i<=4;i++){const yy=10+i*185/4;h+=`<line x1="0" x2="600" y1="${yy}" y2="${yy}" stroke="#ffffff14"/>`}
l.forEach((c,i)=>{const up=c[4]>=c[1],col=up?'#2fd16b':'#ff4a52',x=i*w+w/2;
h+=`<line x1="${x}" x2="${x}" y1="${y(c[2])}" y2="${y(c[3])}" stroke="${col}" stroke-width="1.8"/><rect x="${x-w*.3}" y="${Math.min(y(c[1]),y(c[4]))}" width="${w*.6}" height="${Math.max(2,Math.abs(y(c[1])-y(c[4])))}" fill="${col}"/><rect x="${x-w*.3}" y="${260-c[5]/vm*34-2}" width="${w*.6}" height="${c[5]/vm*34+2}" fill="${col}" opacity=".55"/>`});
$('#ch').innerHTML=h;const last=l[l.length-1][4];let a='';for(let i=0;i<=4;i++){const yy=10+i*185/4;a+=`<li style="top:${yy/2.6}%">${px(hi-(hi-lo)*i/4)}</li>`}
$('.ax').innerHTML=a+`<li class="cur" style="top:${y(last)/2.6}%">${px(last)}</li>`}
draw(1);if(TOKEN)live();
