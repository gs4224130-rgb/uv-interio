'use strict';
const $=id=>document.getElementById(id);
let key='',orders=[],offers={};
const e=t=>String(t??'').replace(/[<>&"']/g,x=>'&#'+x.charCodeAt(0)+';');
const statuses={Accepted:['Closed'],New:['Contacted','Closed'],Contacted:['Quoted','Closed'],Quoted:['Closed','Contacted'],Reserved:['Ready','Cancelled'],Ready:['Collected','Cancelled'],Paid:['Ready (paid)'],'Ready (paid)':['Collected (paid)']};
function list(){
 $('orders').innerHTML=orders.filter(o=>JSON.stringify(o).toLowerCase().includes($('filter').value.toLowerCase())).map(o=>{
 const b=o.body;
 return `<section class="box"><span class="tag">${e(o.ref)} · ${e(o.state)} · ${new Date(o.created).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} IST</span>
 <h3>${e(b.name)} · ${e(b.mode)}</h3><p>${e(b.phone)} · ${e(b.pin)} · ${e(b.service)}</p>
 ${b.lines.map(l=>`<div>${e(l.id)} ${e(l.name)} × ${l.qty} ${l.unit} ${l.price?' @ ₹'+l.price:''}</div>`).join('')}
 <p>${e(b.notes)}</p>${o.total?'₹'+o.total.toLocaleString('en-IN'):''} ${e(o.rid)} ${e(o.payment)}
 <p>Assigned to ${e(tasks.find(t=>t.ref===o.ref)?.person||'nobody')}</p><div class="flex"><button class="underline" data-assign="${o.ref}">Assign</button>${b.mode==='quote'&&['New','Contacted','Quoted'].includes(o.state)?'<button class="underline" data-build="'+o.ref+'">Price quote</button>':''}${(statuses[o.state]||[]).map(s=>`<button class="btn" data-ref="${o.ref}" data-state="${s}">${s}</button>`).join('')}</div></section>`
 }).join('')||'No matching requests.';
}
function fields(){
 let o=offers[$('sku').value]||{};
 $('amount').value=o.price??'';$('units').value=o.stock??0;$('description').value=o.spec||'';$('active').checked=!!o.active;
}
async function invoke(path='',data){
 $('error').textContent='';
 try{
 let res=await fetch('/api/staff'+path,{method:data?'POST':'GET',headers:{'Authorization':'Bearer '+key,'Content-Type':'application/json'},body:data?JSON.stringify(data):undefined});
 let r=await res.json();if(!res.ok)throw Error(r.error);if(data)return invoke();
 $('desk').hidden=false;$('login').hidden=true;orders=r.orders;offers=r.offers;
 $('totals').textContent=orders.length+' recent requests · '+orders.filter(x=>x.state==='New').length+' new · '+orders.filter(x=>x.state==='Payment pending').length+' pending payments';
 $('log').textContent=r.events.map(x=>[x.created,x.ref,x.action].join(' ')).join('\n');$('log').style.whiteSpace='pre-wrap';
 business(r);list();fields()
 }catch(err){$('error').textContent=err.message;window.scrollTo(0,0)}
}
$('sku').innerHTML=RANGE.filter(p=>p.group&&!['AI concept','Room inspiration'].includes(p.source)).map(p=>`<option value="${p.id}">${e(p.id+' · '+p.name)} / ${p.group==='panel'?'sq ft':'pc'}</option>`).join('');
$('sku').onchange=fields;$('filter').oninput=list;$('refresh').onclick=()=>invoke();$('logout').onclick=()=>location.reload();
$('login').onsubmit=event=>{event.preventDefault();key=event.target.elements.key.value;event.target.reset();invoke()};
$('stock').onsubmit=event=>{event.preventDefault();let id=$('sku').value;invoke('/offer',{id,price:+$('amount').value,stock:+$('units').value,spec:$('description').value,active:$('active').checked,version:offers[id]?.version||0})};
$('orders').onclick=event=>{let {ref,state,build,assign}=event.target.dataset;if(build)return compose(orders.find(o=>o.ref===build));if(assign){const person=prompt('Assigned staff member');if(person)invoke('/assign',{ref:assign,person});return}if(ref&&state&&confirm('Mark '+ref+' as '+state+'?'))invoke('/state',{ref,state})};
let idle;
function lock(){clearTimeout(idle);idle=setTimeout(()=>{if(key)location.reload()},900000)}
document.addEventListener('pointerdown',lock);document.addEventListener('keydown',lock);lock();

let historyRows=[],tasks=[];
function business(r){
 historyRows=r.quotes;tasks=r.tasks;
 $('totals').textContent+=' · '+r.stats.open+' open cases · '+r.stats.q.accepted+' accepted out of '+r.stats.q.count+' quoted · ₹'+r.stats.a.sum.toLocaleString('en-IN')+' captured before refunds';
 $('care').innerHTML=r.tickets.map(t=>`<form class="box stack" data-no="${t.number}"><b>${e(t.ref)} · ${t.number} · ${e(t.reason)}</b><span>${e(t.message)}</span><small>${e(t.state)} · received ${e(t.created)}</small><label>Reply<textarea name="reply" required maxlength="700">${e(t.reply)}</textarea></label><label>Progress<select name="state"><option>Acknowledged</option><option>Under review</option><option>Resolved</option></select></label><button class="btn">Update case</button></form>`).join('')||'No cases';
}
$('care').onsubmit=event=>{event.preventDefault();invoke('/respond',{number:event.target.dataset.no,...Object.fromEntries(new FormData(event.target))})};
function compose(o){
 const box=$('builder'),versions=historyRows.filter(q=>q.ref===o.ref),q=versions[0],version=(q?.version||0)+1;
 box.innerHTML=`<h3>Quote ${version} · ${o.ref}</h3><p>Include all charges, applicable tax and any transport or installation amounts as separate lines.</p><div id="lines"></div><button type="button" id="addCharge" class="underline">Add charge</button><p id="sum"></p><label>Valid through (IST)<input required type="date" name="valid"></label><label>Terms and measurement assumptions<textarea required name="terms" maxlength="700" minlength="10">${e(q?.terms)}</textarea></label><button class="btn">Issue quote version ${version}</button><button class="underline" type="button" id="exit">Close</button>${versions.map(row=>`<p>v${row.version} · ₹${row.total} · ${e(row.valid)} · ${e(row.terms)} · ${JSON.parse(row.items).map(x=>e(x.name)+' × '+x.qty+' @ '+x.rate).join(', ')}</p>`).join('')}`;
 box.hidden=false;
 function data(){return [...document.querySelectorAll('#lines .charge')].map(d=>{const [n,a,b]=d.querySelectorAll('input');return {name:n.value,qty:+a.value,rate:+b.value}})}
 function sum(){$('sum').textContent='₹'+data().reduce((s,x)=>s+x.qty*x.rate,0).toLocaleString('en-IN')}
 function line(i={}){
  $('lines').insertAdjacentHTML('beforeend',`<div class="charge flex"><label>Item<input required maxlength="120" value="${e(i.name)}"></label><label>Qty<input required type="number" min="1" value="${i.qty||1}"></label><label>₹ per unit<input required type="number" min="0" value="${i.rate??''}"></label><button type="button">Remove</button></div>`);
  $('lines').lastElementChild.querySelector('button').onclick=ev=>{ev.target.closest('.charge').remove();sum()};sum()
 }
 (q?JSON.parse(q.items):o.body.lines).forEach(line);$('lines').oninput=sum;$('addCharge').onclick=()=>line();$('exit').onclick=()=>box.hidden=true;
 box.scrollIntoView();box.onsubmit=async event=>{event.preventDefault();await invoke('/quote',{ref:o.ref,items:data(),version,...Object.fromEntries(new FormData(box))});if(!$('error').textContent)box.hidden=true}
}
