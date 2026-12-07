const tg = window.Telegram?.WebApp;
if (tg) { tg.ready(); tg.expand(); }
const headers = {'Content-Type':'application/json'};
if (tg?.initData) headers['X-Telegram-Init-Data'] = tg.initData;
let state = {player:null, horses:[], market:[]};
const $ = id => document.getElementById(id);
async function api(url, options={}) {
  const res = await fetch(url,{...options,headers:{...headers,...(options.headers||{})}});
  const data = await res.json().catch(()=>({error:'Unexpected server response'}));
  if(!res.ok) throw new Error(data.error||'Request failed');
  return data;
}
function notice(msg,error=false){const n=$('notice');n.textContent=msg;n.className='notice'+(error?' error':'');n.classList.remove('hidden');window.scrollTo({top:0,behavior:'smooth'});setTimeout(()=>n.classList.add('hidden'),5000)}
function esc(s){return String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function horseCard(h, market=false){
 return `<article class="horse-card"><div class="horse-art">♞</div><div class="horse-title"><h3>${esc(h.name)}</h3><span class="tag">${esc(h.breed)}</span></div>
 <div class="meta">${esc(h.color)} · ${h.sex==='mare'?'Mare':'Stallion'} · ${(h.ageMonths/12).toFixed(1)} years</div>
 <div class="stats"><div class="stat"><span>SPEED</span><b>${h.speed}</b></div><div class="stat"><span>STAMINA</span><b>${h.stamina}</b></div><div class="stat"><span>STRENGTH</span><b>${h.strength}</b></div></div>
 ${market?`<div class="meta">Seller: ${esc(h.sellerName||'Player')} · Health ${h.health}%</div><div class="card-actions"><button class="gold-btn" onclick="buyHorse(${h.id})">BUY · ${h.listedPrice} HS</button></div>`:
 `<div class="meta">Health ${h.health}% · ID #${h.id}</div>${h.listedPrice?`<div class="card-actions"><button class="danger-btn" onclick="cancelListing(${h.id})">CANCEL LISTING</button><span class="tag">FOR SALE · ${h.listedPrice} HS</span></div>`:''}`}</article>`;
}
function render(){
 $('balance').textContent=Number(state.player.horseshoes).toLocaleString();
 $('horse-count').textContent=`${state.horses.length} HORSES`;
 $('horse-list').innerHTML=state.horses.length?state.horses.map(h=>horseCard(h)).join(''):'<div class="empty">Your stable is empty.</div>';
 const opts=(filter)=>state.horses.filter(filter).map(h=>`<option value="${h.id}">${esc(h.name)} · ${esc(h.breed)}</option>`).join('');
 $('list-horse').innerHTML=opts(h=>!h.listedPrice)||'<option value="">No eligible horses</option>';
 $('sire').innerHTML=opts(h=>h.sex==='stallion'&&h.ageMonths>=36)||'<option value="">No eligible stallion</option>';
 $('dam').innerHTML=opts(h=>h.sex==='mare'&&h.ageMonths>=36)||'<option value="">No eligible mare</option>';
 $('market-list').innerHTML=state.market.length?state.market.map(h=>horseCard(h,true)).join(''):'<div class="empty">No player listings available right now.</div>';
}
async function load(){try{const d=await api('/api/me');state.player=d.player;state.horses=d.horses;render();await loadMarket();await loadBreedings();await loadTransactions()}catch(e){notice(e.message,true)}}
async function loadMarket(){state.market=await api('/api/market');render()}
async function buyHorse(id){if(!confirm('Buy this horse at the listed price?'))return;try{await api('/api/market/buy',{method:'POST',body:JSON.stringify({horseId:id})});notice('Purchase completed. Ownership transferred.');await load()}catch(e){notice(e.message,true)}}
async function cancelListing(id){try{await api('/api/market/cancel',{method:'POST',body:JSON.stringify({horseId:id})});notice('Listing cancelled.');await load()}catch(e){notice(e.message,true)}}
$('list-form').addEventListener('submit',async e=>{e.preventDefault();try{await api('/api/market/list',{method:'POST',body:JSON.stringify({horseId:Number($('list-horse').value),price:Number($('list-price').value)})});notice('Horse listed on the market.');$('list-price').value='';await load()}catch(e){notice(e.message,true)}});
$('breed-form').addEventListener('submit',async e=>{e.preventDefault();try{const d=await api('/api/breed',{method:'POST',body:JSON.stringify({sireId:Number($('sire').value),damId:Number($('dam').value)})});notice(d.message);await load()}catch(e){notice(e.message,true)}});
async function loadBreedings(){try{const rows=await api('/api/breedings');$('breedings').innerHTML=rows.length?rows.map(b=>`<div class="record"><span>Pair #${b.sire_id} × #${b.dam_id}</span><b>${b.status==='completed'?'FOAL BORN':'DUE '+new Date(b.due_at).toLocaleString()}</b></div>`).join(''):'No breeding activity yet.'}catch(e){}}
async function loadTransactions(){try{const rows=await api('/api/transactions');$('transactions').innerHTML=rows.length?rows.map(t=>`<div class="record"><span>Horse #${t.horse_id} · ${t.buyer_id===state.player.id?'Purchase':'Sale'}</span><b>${Number(t.price).toLocaleString()} HS</b></div>`).join(''):'No transactions yet.'}catch(e){}}
document.querySelectorAll('.tab').forEach(b=>b.addEventListener('click',()=>{document.querySelectorAll('.tab,.panel').forEach(x=>x.classList.remove('active'));b.classList.add('active');$(b.dataset.tab).classList.add('active');if(b.dataset.tab==='market')loadMarket()}));
$('refresh-market').addEventListener('click',()=>loadMarket().catch(e=>notice(e.message,true)));
load();
setInterval(()=>{if(document.visibilityState==='visible')loadBreedings()},30000);
