import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
import {randomUUID, randomBytes,createHmac} from 'node:crypto';
import {once} from 'node:events';
const admin=randomBytes(32).toString('hex');
const child=spawn(process.execPath,['server.mjs'],{cwd:new URL('.',import.meta.url),env:{...process.env,UV_ADMIN:admin,UV_DATA:':memory:',HOST:'127.0.0.1',PORT:'0',UV_PAYMENTS:'disabled'},stdio:['ignore','pipe','inherit']});
try{
 const output=String((await once(child.stdout,'data'))[0]);
 const origin='http://127.0.0.1:'+output.match(/port (\d+)/)[1];
 async function req(path,body,status=200,staff=false){
 const r=await fetch(origin+'/api/'+path,{method:body?'POST':'GET',headers:{'Content-Type':'application/json',Authorization:staff?'Bearer '+admin:''},body:body?JSON.stringify(body):undefined});
 const j=await r.json();assert.equal(r.status,status,JSON.stringify(j));return j
 }
 for(let file of ['','about.html','contact.html','services.html','desk.html','range.js','atelier.css','studio.webp','shop-config.js'])assert.equal((await fetch(origin+'/'+file)).status,200);
 for(let file of ['server.mjs','.env','uv-interio.sqlite'])assert.equal((await fetch(origin+'/'+file)).status,404);
 await req('staff',null,401);
 const offer={id:'UVF-02',active:true,price:220,stock:3,spec:'Test model only, per square foot',version:0};
 await req('staff/offer',{...offer,id:'ST-10'},400,true);
 await req('staff/offer',offer,200,true);await req('staff/offer',offer,409,true);
 let order={key:randomUUID(),mode:'reserve',name:'QA',phone:'+91 90000 00000',lines:[{id:offer.id,qty:2,price:220}]};
 for(let [qty,price,status] of [[0,220,400],[-1,220,400],[2,1,409],[1.5,220,400],[4,220,409]])await req('requests',{...order,lines:[{id:offer.id,qty,price}]},status);
 await req('requests',{...order,lines:[...order.lines,...order.lines]},400);
 let r=await req('requests',order);assert.equal(r.total,440);
 assert.equal((await req('requests',order)).ref,r.ref);
 await req('requests',{...order,notes:'changed'},409);
 await req('requests',{...order,key:randomUUID()},409);
 assert.equal((await req('offers'))[offer.id].stock,1);
 await req('staff/state',{ref:r.ref,state:'Paid'},409,true);
 await req('staff/state',{ref:r.ref,state:'Cancelled'},200,true);
 await req('staff/state',{ref:r.ref,state:'Cancelled'},409,true);
 assert.equal((await req('offers'))[offer.id].stock,3);
 let one={...order,key:randomUUID(),lines:[{id:offer.id,qty:3,price:220}]};
 const races=await Promise.all([one,{...one,key:randomUUID()}].map(x=>fetch(origin+'/api/requests',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(x)})));
 assert.deepEqual(races.map(r=>r.status).sort(),[200,409]);assert.equal((await req('offers'))[offer.id].stock,0);
 const key=randomUUID(),quote=await req('requests',{...order,key,mode:'quote'});
 const customer={key,ref:quote.ref};
 await req('status',{...customer,key:'wrong'},403);
 let data={ref:quote.ref,version:1,valid:new Date(Date.now()+86400000).toISOString().slice(0,10),terms:'Test quote only. Pickup only.',items:[{name:'UVF-02',qty:2,rate:210}]};
 assert.equal((await req('staff/quote',data,200,true)).total,420);
 await req('staff/quote',{...data,version:2},200,true);
 await req('accept',{...customer,version:1},409);
 assert.equal((await req('accept',{...customer,version:2})).state,'Accepted');
 const t={...customer,reason:'Change request',message:'Test message',token:randomUUID()};
 let ticket=(await req('ticket',t)).tickets[0];
 assert.equal((await req('ticket',t)).tickets.length,1);
 await req('staff/respond',{number:ticket.number,state:'Acknowledged',reply:'Test reply'},200,true);
 assert.equal((await req('status',customer)).tickets[0].reply,'Test reply');
 console.log('PASS · guest lookup, revised quote, stale acceptance, duplicate support tickets and replies')
 await req('requests',{...order,key:randomUUID(),mode:'question',lines:[],notes:'नमस्ते'});
 assert.equal((await req('staff',null,200,true)).orders.length,4);
 await req('start',{ref:r.ref,key:order.key},403);await req('webhook',{},403);
 console.log('PASS · stock, quotes, validation, repeat requests, concurrent reservations, access controls and disabled payments')
}finally{child.kill()}

