// Run with Node 24+. The public static shop also works without this service.
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {randomUUID,randomBytes,createHash,createHmac,timingSafeEqual} from 'node:crypto';
import {join} from 'node:path';
import {homedir} from 'node:os';
import './range.js';
import './shop-config.js';
const env=process.env;
const products=new Map(RANGE.map(x=>[x.id,x]));
const access=env.UV_ADMIN||'';
const payment=!!(access.length>=32&&env.RAZORPAY_KEY_ID&&env.RAZORPAY_KEY_SECRET&&env.RAZORPAY_WEBHOOK_SECRET&&env.UV_PAYMENTS==='enabled');
process.umask(0o077);
const db=new DatabaseSync(env.UV_DATA||join(homedir(),'uv-interio.sqlite'));
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000;
 CREATE TABLE IF NOT EXISTS offers(id TEXT PRIMARY KEY,price INTEGER,stock INTEGER,active INTEGER,spec TEXT,version INTEGER);
 CREATE TABLE IF NOT EXISTS orders(ref TEXT PRIMARY KEY,created TEXT,request_id TEXT UNIQUE,hash TEXT,body TEXT,total INTEGER,state TEXT,rid TEXT UNIQUE,payment TEXT);
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,created TEXT,ref TEXT,action TEXT);`);
const sql=q=>db.prepare(q), now=()=>new Date().toISOString(), audit=(ref,str)=>sql('INSERT INTO events(created,ref,action) VALUES(?,?,?)').run(now(),ref,str);
function tx(fn){db.exec('BEGIN IMMEDIATE');try{let r=fn();db.exec('COMMIT');return r}catch(e){db.exec('ROLLBACK');throw e}}
const hash=t=>createHash('sha256').update(t).digest('hex');
const equal=(a,b)=>timingSafeEqual(Buffer.from(hash(String(a))),Buffer.from(hash(String(b))));
const sign=(key,body)=>createHmac('sha256',key).update(body).digest('hex');
function check(ok,msg='Check your details and try again.',status=400){if(!ok)throw Object.assign(Error(msg),{status})}
const item=id=>sql('SELECT * FROM offers WHERE id=?').get(id);
const get=ref=>sql('SELECT * FROM orders WHERE ref=?').get(ref);
const index=all=>Object.fromEntries(sql('SELECT * FROM offers'+(all?'':' WHERE active=1')).all().map(o=>[o.id,o]));
const text=(s,n)=>{check(typeof s==='string'&&s.length<=n);return s.trim()};
const valid=(v,min,max)=>Number.isSafeInteger(v)&&v>=min&&v<=max;
const canSell=p=>p&&['Showroom photo','Finish sample','Design reference','Supplier reference'].includes(p.source)&&p.group;
function offerUpdate(x){
 check(canSell(products.get(x.id)),'Only verified catalogue references may be enabled.');
 const spec=text(x.spec,500);
 check(spec.length>8&&valid(x.price,1,10000000)&&valid(x.stock,0,1000000)&&typeof x.active==='boolean','Enter a verified spec, rupee price and stock.');
 check((item(x.id)?.version||0)===x.version,'Inventory changed. Refresh before adjusting stock.',409);
 sql('INSERT OR REPLACE INTO offers VALUES(?,?,?,?,?,?)').run(x.id,x.price,x.stock,+x.active,spec,x.version+1);
 audit(x.id,'Offer '+JSON.stringify(item(x.id)));return item(x.id)
}
function submit(x){
 const {mode,lines,key}=x, reserve=mode==='reserve';
 check(['reserve','question','quote'].includes(mode)&&Array.isArray(lines)&&lines.length<=100&&/^[\w-]{20,100}$/.test(text(key,100)));
 check(mode==='question'?lines.length===0:lines.length>0);
 const phone=text(x.phone,18).replace(/[\s()-]/g,'').replace(/^(?:\+91|91)(?=\d{10}$)/,'');
 check(/^[6-9]\d{9}$/.test(phone),'Enter a valid Indian mobile number.');
 const body={mode,phone,name:text(x.name,60),pin:text(x.pin||'',6),notes:text(x.notes||'',450),service:text(x.service||'',100),lines:[]};
 check(body.name.length&&(!body.pin||/^[1-9]\d{5}$/.test(body.pin)),'Check your name or PIN code.');
 const digest=hash(JSON.stringify(x)),old=sql('SELECT * FROM orders WHERE request_id=?').get(key);
 if(old){check(old.hash===digest,'That request was already saved. Contact the showroom.',409);return {ref:old.ref,total:old.total}}
 const chosen=new Set();let total=0;
 for(const l of lines){
  const p=products.get(l?.id);check(p&&!chosen.has(l.id)&&valid(l.qty,1,100000),'Check product codes and quantities.');
  chosen.add(l.id);let line={id:l.id,name:p.name,qty:l.qty,unit:p.group==='panel'?'sq ft':'pc'};
  if(reserve){
   let a=item(l.id);check(a?.active&&a.price===l.price&&a.stock>=l.qty,'Price or stock changed. Refresh and review the bag.',409);
   total+=a.price*l.qty;line.price=a.price;line.spec=a.spec;
   sql('UPDATE offers SET stock=stock-?,version=version+1 WHERE id=?').run(l.qty,l.id);
  }
  body.lines.push(line);
 }
 const ref='UV-'+randomBytes(7).toString('hex').toUpperCase();
 sql('INSERT INTO orders VALUES(?,?,?,?,?,?,?,NULL,NULL)').run(ref,now(),key,digest,JSON.stringify(body),total,reserve?'Reserved':'New');
 audit(ref,mode);return {ref,total}
}
function changeState({ref,state}){
 const o=get(text(ref,32));check(o,'Missing request',404);
 const legal={Accepted:['Closed'],New:['Contacted','Closed'],Contacted:['Quoted','Closed'],Quoted:['Closed','Contacted'],Reserved:['Ready','Cancelled'],Ready:['Collected','Cancelled'],Paid:['Ready (paid)'],'Ready (paid)':['Collected (paid)']};
 check(legal[o.state]?.includes(state),'Invalid status transition. Refresh the list.',409);
 if(state==='Cancelled')for(const l of JSON.parse(o.body).lines)sql('UPDATE offers SET stock=stock+?,version=version+1 WHERE id=?').run(l.qty,l.id);
 sql('UPDATE orders SET state=? WHERE ref=?').run(state,ref);audit(ref,state);return {state}
}
async function razor(path,body){
 const auth=Buffer.from(env.RAZORPAY_KEY_ID+':'+env.RAZORPAY_KEY_SECRET).toString('base64');
 let r=await fetch('https://api.razorpay.com/v1/'+path,{method:body?'POST':'GET',headers:{Authorization:'Basic '+auth,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(12000)});
 check(r.ok,'Payment confirmation unavailable. Contact the showroom before trying again.',502);return r.json()
}
function owner(x){
 let o=get(text(x.ref,32));check(o&&equal(o.request_id,x.key),'Request not available.',403);return o
}
async function gatewayOrder(x){
 check(payment,'Online payment is disabled.',403);const o=owner(x);
 check(o.total>0&&o.state==='Reserved'&&!o.rid,'Payment already started or unavailable.',409);
 sql("UPDATE orders SET state='Creating payment' WHERE ref=?").run(o.ref);
 try{
  const r=await razor('orders',{amount:o.total*100,currency:'INR',receipt:o.ref});
  check(r.amount===o.total*100&&r.currency==='INR'&&/^order_\w+$/.test(r.id));
  sql("UPDATE orders SET state='Payment pending',rid=? WHERE ref=?").run(r.id,o.ref);audit(o.ref,'Payment pending');
  return {order_id:r.id,key:env.RAZORPAY_KEY_ID,amount:r.amount,currency:'INR'}
 }catch(e){sql("UPDATE orders SET state='Reserved' WHERE ref=?").run(o.ref);throw e}
}
function settle(p){
 check(p&&p.status==='captured'&&p.captured===true&&p.currency==='INR'&&/^pay_\w+$/.test(p.id),'Payment pending.',409);
 const o=sql('SELECT * FROM orders WHERE rid=?').get(p.order_id);
 if(!o)return {ignored:true};
 check(p.amount===o.total*100&&(!o.payment||o.payment===p.id),'Payment requires review.',409);
 if(o.payment)return {paid:true};
 check(o.state==='Payment pending','Manual reconciliation required.',409);
 sql("UPDATE orders SET state='Paid',payment=? WHERE ref=?").run(p.id,o.ref);audit(o.ref,'Captured '+p.id);return {paid:true}
}
async function verify(x){
 const o=owner(x);check(payment&&o.rid&&o.rid===x.razorpay_order_id&&/^pay_\w+$/.test(x.razorpay_payment_id));
 check(equal(sign(env.RAZORPAY_KEY_SECRET,o.rid+'|'+x.razorpay_payment_id),x.razorpay_signature),'Check payment status with the showroom.',409);
 const p=await razor('payments/'+x.razorpay_payment_id);check(p.order_id===o.rid&&p.id===x.razorpay_payment_id);return tx(()=>settle(p))
}

db.exec(`CREATE TABLE IF NOT EXISTS quotes(ref TEXT,version INTEGER,created TEXT,valid TEXT,items TEXT,total INTEGER,terms TEXT,approved TEXT,PRIMARY KEY(ref,version));
CREATE TABLE IF NOT EXISTS tickets(number TEXT PRIMARY KEY,ref TEXT,created TEXT,reason TEXT,message TEXT,state TEXT,reply TEXT,request_key TEXT UNIQUE);
CREATE TABLE IF NOT EXISTS assignments(ref TEXT PRIMARY KEY,person TEXT,reason TEXT);`);
function quoteFor(ref){const q=sql('SELECT * FROM quotes WHERE ref=? ORDER BY version DESC LIMIT 1').get(ref);return q?{...q,items:JSON.parse(q.items)}:null}
function status(x){
 const o=owner(x);
 check(Date.now()-Date.parse(o.created)<90*86400000,'Lookup expired. Contact the showroom.',403);
 return {ref:o.ref,created:o.created,state:o.state,lines:JSON.parse(o.body).lines,total:o.total,quote:quoteFor(o.ref),
 tickets:sql('SELECT number,reason,state,reply,created FROM tickets WHERE ref=?').all(o.ref)}
}
function quote(x){
 const ref=text(x.ref,32),o=get(ref);
 check(o&&JSON.parse(o.body).mode==='quote'&&['New','Contacted','Quoted'].includes(o.state),'Only open quote requests can be priced.');
 const version=(quoteFor(ref)?.version||0)+1;
 check(version===x.version,'Another revision exists. Refresh first.',409);
 const validTo=text(x.valid,10),time=Date.parse(validTo+'T23:59:59+05:30');
 check(/^\d{4}-\d\d-\d\d$/.test(validTo)&&time>Date.now()&&time<Date.now()+90*86400000,'Choose an expiry within 90 days.');
 check(Array.isArray(x.items)&&x.items.length>0&&x.items.length<=100);
 const items=x.items.map(i=>{const name=text(i.name,120);check(name&&valid(i.qty,1,100000)&&valid(i.rate,0,10000000),'Check the line description, quantity and rate.');return {name,qty:i.qty,rate:i.rate}});
 const total=items.reduce((t,i)=>t+i.qty*i.rate,0),terms=text(x.terms,700);
 check(total>0&&terms.length>=10,'Specify measurements, tax and delivery assumptions.');
 sql('INSERT INTO quotes VALUES(?,?,?,?,?,?,?,NULL)').run(ref,version,now(),validTo,JSON.stringify(items),total,terms);
 sql("UPDATE orders SET state='Quoted' WHERE ref=?").run(ref);
 audit(ref,'Quote version '+version);return {version,total}
}
function accept(x){
 const s=status(x),q=s.quote;
 check(s.state==='Quoted'&&q&&q.version===x.version&&Date.parse(q.valid+'T23:59:59+05:30')>=Date.now(),'This quote changed or expired. Refresh and review.',409);
 sql('UPDATE quotes SET approved=? WHERE ref=? AND version=?').run(now(),s.ref,q.version);
 sql("UPDATE orders SET state='Accepted' WHERE ref=?").run(s.ref);audit(s.ref,'Accepted quote '+q.version);
 return status(x)
}
function ticket(x){
 const s=status(x),key=text(x.token,100),message=text(x.message,700),reason=text(x.reason,60);
 check(key.length>20&&message&&reason);
 const previous=sql('SELECT * FROM tickets WHERE request_key=?').get(key);
 if(!previous){
  const n='CARE-'+randomBytes(6).toString('hex').toUpperCase();
  sql("INSERT INTO tickets VALUES(?,?,?,?,?,'New','',?)").run(n,s.ref,now(),reason,message,key);
  audit(s.ref,'Opened '+n)
 }
 return status(x)
}
function respond(x){
 const n=text(x.number,25),reply=text(x.reply,700),state=x.state,t=sql('SELECT * FROM tickets WHERE number=?').get(n);
 check(t&&reply&&['Acknowledged','Under review','Resolved'].includes(state));
 sql('UPDATE tickets SET state=?,reply=? WHERE number=?').run(state,reply,n);
 audit(t.ref,n+' '+state);return {state}
}
function assign(x){
 const ref=text(x.ref,32),person=text(x.person,64),reason=text(x.reason||'',120);check(get(ref)&&person);
 sql('INSERT OR REPLACE INTO assignments VALUES(?,?,?)').run(ref,person,reason);
 audit(ref,'Assigned to '+person);return {ok:true}
}
function summary(){
 const a=sql("SELECT COUNT(*) count,COALESCE(SUM(total),0) sum FROM orders WHERE payment IS NOT NULL").get();
 const q=sql("SELECT COUNT(DISTINCT ref) count,COUNT(approved) accepted FROM quotes").get();
 const open=sql("SELECT COUNT(*) count FROM tickets WHERE state!='Resolved'").get().count;
 return {a,q,open}
}


const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css',webp:'image/webp',svg:'image/svg+xml',woff:'font/woff',txt:'text/plain',xml:'application/xml'};
const pub=new Set(['pay.js','gallery.js','edit-cover.webp',...Array.from({length:40},(_,i)=>'edit-'+Math.floor(i/10)+'-'+i%10+'.webp'),'index.html','services.html','about.html','contact.html','atelier.js','atelier.css','atelier.svg','shop-config.js','guides.js','range.js','desk.html','desk.js','workflow.js','studio.js','amber.webp','studio.webp','showroom-wide.webp','showroom-interior.webp','showroom-front.webp','DMSans_400Regular.woff','DMSans_700Bold.woff','Fraunces_400Regular.woff','Fraunces_400Regular_Italic.woff','dm-sans-OFL.txt','fraunces-OFL.txt','robots.txt','sitemap.xml',...RANGE.map(p=>'design-'+p.id+'.html'),...RANGE.map(p=>p.image)]);
const buckets=new Map();
function limit(ip){
 const t=Date.now(),b=buckets.get(ip)||[0,t];
 if(t-b[1]>60000){b[0]=0;b[1]=t}
 buckets.set(ip,b);check(++b[0]<=40,'Please wait a minute before retrying.',429)
}
setInterval(()=>{for(let [k,v] of buckets)if(Date.now()-v[1]>90000)buckets.delete(k)},120000).unref();
const server=createServer(async(req,res)=>{
 const json=(r,s=200)=>{res.writeHead(s,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(JSON.stringify(r))};
 res.setHeader('Referrer-Policy','no-referrer');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('X-Frame-Options','DENY');
 try{
 const path=req.url.split('?')[0],post=req.method==='POST';
 if(!path.startsWith('/api/')){
  let f=path.slice(1)||'index.html';check(pub.has(f)&&['HEAD','GET'].includes(req.method),'Not found',404);
  let data=readFileSync(new URL(f,import.meta.url));
  if(f==='shop-config.js')data=Buffer.from(data.toString()+'\nSHOP.api='+(access.length>=32?'"/api"':'""')+'; SHOP.payment='+payment+';');
  res.writeHead(200,{'Content-Type':types[f.split('.').pop()],'Cache-Control':/webp$|woff$/.test(f)?'public, max-age=86400':'no-cache'});res.end(data);return
 }
 if(req.method==='GET'&&path==='/api/offers')return json(index(false));
 if(path!=='/api/webhook')limit(req.socket.remoteAddress);
 const staff=path.startsWith('/api/staff');
 if(staff){
  check(access.length>=32&&equal(req.headers.authorization,'Bearer '+access),'Staff sign-in required.',401);
  if(req.method==='GET'&&path==='/api/staff')return json({stats:summary(),tasks:sql('SELECT * FROM assignments').all(),quotes:sql('SELECT * FROM quotes ORDER BY created DESC LIMIT 500').all(),tickets:sql('SELECT * FROM tickets ORDER BY created DESC LIMIT 500').all(),orders:sql('SELECT ref,state,created,total,body,rid,payment FROM orders ORDER BY created DESC LIMIT 500').all().map(o=>({...o,body:JSON.parse(o.body)})),offers:index(true),events:sql('SELECT * FROM events ORDER BY id DESC LIMIT 100').all()})
 }
 check(post&&req.headers['content-type']?.split(';')[0]==='application/json','Expected JSON',415);
 let parts=[],size=0;for await(const chunk of req){size+=chunk.length;check(size<32768,'Request too large.',413);parts.push(chunk)}
 const raw=Buffer.concat(parts),x=JSON.parse(raw.toString());check(x&&typeof x==='object');
 if(path==='/api/webhook'){
  check(payment&&equal(sign(env.RAZORPAY_WEBHOOK_SECRET,raw),req.headers['x-razorpay-signature']),'Invalid signature',403);
  return json(x.event==='payment.captured'?tx(()=>settle(x.payload.payment.entity)):{ignored:true})
 }
 if(path==='/api/requests')return json(tx(()=>submit(x)));
 if(path==='/api/status')return json(status(x));
 if(path==='/api/accept')return json(tx(()=>accept(x)));
 if(path==='/api/ticket')return json(tx(()=>ticket(x)));
 if(path==='/api/staff/respond')return json(tx(()=>respond(x)));
 if(path==='/api/staff/assign')return json(tx(()=>assign(x)));
 if(path==='/api/staff/quote')return json(tx(()=>quote(x)));
 if(path==='/api/start')return json(await gatewayOrder(x));
 if(path==='/api/check')return json(await verify(x));
 if(path==='/api/staff/offer')return json(tx(()=>offerUpdate(x)));
 if(path==='/api/staff/state')return json(tx(()=>changeState(x)));
 check(false,'Not found',404)
 }catch(e){json({error:e.status?e.message:'Could not process this request. Please contact the shop.'},e.status||(e instanceof SyntaxError?400:500))}
});
server.listen(Number(env.PORT||8787),env.HOST||'127.0.0.1',()=>console.log('UV Interio ready on port',server.address().port));

