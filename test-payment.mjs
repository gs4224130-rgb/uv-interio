// No external traffic. Intercept the gateway inside the server process.
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {createHmac,randomBytes,randomUUID} from 'node:crypto';
const key=()=>randomBytes(32).toString('hex'),secret=key(),hook=key(),admin=key();
const signature=(a,b)=>createHmac('sha256',a).update(b).digest('hex');
const mock=`let i=0;globalThis.fetch=async (url,options)=>{
 if(url==='https://api.razorpay.com/v1/orders'){
 const body=JSON.parse(options.body);return Response.json({...body,id:'order_'+(++i)})
 }
 if(url==='https://api.razorpay.com/v1/payments/pay_mock')return Response.json({id:'pay_mock',status:'captured',captured:true,amount:18000,currency:'INR',order_id:'order_1'});
 throw Error('Unexpected request')
};await import('./server.mjs')`;
const child=spawn(process.execPath,['--input-type=module','-e',mock],{cwd:new URL('.',import.meta.url),env:{...process.env,UV_ADMIN:admin,UV_DATA:':memory:',HOST:'127.0.0.1',PORT:'0',RAZORPAY_KEY_ID:'rzp_test_mock',RAZORPAY_KEY_SECRET:secret,RAZORPAY_WEBHOOK_SECRET:hook,UV_PAYMENTS:'enabled'},stdio:['ignore','pipe','inherit']});
try{
 const port=String((await once(child.stdout,'data'))[0]).match(/port (\d+)/)[1];
 async function request(path,data,status=200,sign=false){
 const body=JSON.stringify(data);
 const response=await fetch('http://127.0.0.1:'+port+'/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+admin,'X-Razorpay-Signature':sign?signature(hook,body):'invalid'},body});
 const result=await response.json();assert.equal(response.status,status,JSON.stringify(result));return result
 }
 await request('staff/offer',{id:'UVF-02',active:true,price:180,stock:2,spec:'Test inventory only',version:0});
 const reserve=async()=>{
 let id=randomUUID();
 const {ref}=await request('requests',{mode:'reserve',key:id,name:'Tester',phone:'9000000000',lines:[{id:'UVF-02',qty:1,price:180}]});
 let order=await request('start',{ref,key:id});assert.equal(order.amount,18000);
 return {ref,key:id,razorpay_order_id:order.order_id}
 };
 const first=await reserve();
 await request('start',first,409);
 const proof={...first,razorpay_payment_id:'pay_mock',razorpay_signature:signature(secret,'order_1|pay_mock')};
 await request('check',{...proof,razorpay_signature:'invalid'},409);
 assert.equal((await request('check',proof)).paid,true);
 const second=await reserve();
 const payload={event:'payment.captured',payload:{payment:{entity:{id:'pay_2',status:'captured',captured:true,amount:18000,currency:'INR',order_id:second.razorpay_order_id}}}};
 await request('webhook',payload,403);payload.payload.payment.entity.amount=5;
 await request('webhook',payload,409,true);payload.payload.payment.entity.amount=18000;
 assert.equal((await request('webhook',payload,200,true)).paid,true);
 assert.equal((await request('webhook',payload,200,true)).paid,true);
 await request('staff/state',{ref:second.ref,state:'Cancelled'},409);
 console.log('PASS · simulated gateway creation, signature, amount, capture and duplicate webhook verification')
}finally{child.kill()}
