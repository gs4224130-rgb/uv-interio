'use strict';
function track(ref='',key=''){
 drawer('Track a request',`<form class="stack" id="lookup"><p>Enter the reference and private code from your receipt. Available for 90 days.</p><label>Reference<input name="ref" required maxlength="32" value="${esc(ref)}"></label><label>Private code<input name="key" type="password" value="${esc(key)}" autocomplete="off" maxlength="100" required></label><button class="btn">Check status</button></form><div id="record" class="spaced"></div>`);
 const form=$('#lookup'),record=$('#record');
 async function load(route='status',extra={}){
  let auth=Object.fromEntries(new FormData(form));auth.ref=auth.ref.trim().toUpperCase();auth.key=auth.key.trim();
  record.textContent='Checking…';
  try{
   const r=await fetch(SHOP.api+'/'+route,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...auth,...extra})});
   const o=await r.json();if(!r.ok)throw Error(o.error);
   let q=o.quote;
   record.innerHTML=`<div class="box stack"><b>${esc(o.ref)} · ${esc(o.state)}</b>${o.lines.map(l=>`<div>${esc(l.name)} × ${l.qty} ${esc(l.unit)}</div>`).join('')}${o.total?money(o.total):''}
   ${q?`<h3>Quote ${q.version}</h3>${q.items.map(l=>`<div>${esc(l.name)} · ${l.qty} × ${money(l.rate)} = ${money(l.qty*l.rate)}</div>`).join('')}<b>Total ${money(q.total)}</b><p>${esc(q.terms)}</p><p>Valid through ${esc(q.valid)} IST</p>${o.state==='Quoted'?'<button class="btn" id="agree">Approve this version</button>':''}${q.approved?'<b>Approved</b>':''}`:''}</div>
   <button data-act="print" class="spaced underline">Print record</button>
   ${o.tickets.map(t=>`<p class="spaced">${esc(t.number)} · ${esc(t.reason)} · ${esc(t.state)}<br>${esc(t.reply)}</p>`).join('')}
   <form class="stack" id="case"><h3>Get order help</h3><label>Issue<select name="reason">${['Change request','Cancel request','Transit damage','Wrong item','Missing part','Partial return','Warranty','Other'].map(t=>'<option>'+t+'</option>').join('')}</select></label><label>Details<textarea required maxlength="700" name="message"></textarea></label><button class="btn">Request help</button></form>`;
   if($('#agree'))$('#agree').onclick=()=>{if(confirm('Approve quote '+q.version+' for '+money(q.total)+'? No money will be taken.'))load('accept',{version:q.version})};
   const token=crypto.randomUUID();$('#case').onsubmit=e=>{e.preventDefault();load('ticket',{token,...Object.fromEntries(new FormData(e.target))})}
  }catch(e){record.textContent=e.message}
 }
 form.onsubmit=e=>{e.preventDefault();load()};if(ref&&key)load()
}
