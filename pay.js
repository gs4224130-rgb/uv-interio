// Call only after an explicitly requested pickup reservation.
async function launchPayment(ref,key,amount){
 const status=document.querySelector('#payment-state'),button=document.querySelector('#pay-now');
 const post=async(path,extra={})=>{
  const res=await fetch(SHOP.api+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({ref,key,...extra})});
  const r=await res.json();if(!res.ok)throw Error(r.error);return r
 };
 button.disabled=true;
 status.textContent='Preparing secure checkout…';
 try{
  if(!window.Razorpay)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='https://checkout.razorpay.com/v1/checkout.js';s.onload=ok;s.onerror=no;document.head.appendChild(s)});
  const order=await post('/start');if(order.amount!==amount*100)throw Error('Amount changed');
  const checkout=new window.Razorpay({...order,name:'UV INTERIO',description:'Showroom pickup '+ref,
   modal:{ondismiss(){if(!status.dataset.paid)status.textContent='Keep your reference. Check the payment status with the showroom before paying again.'}},
   handler:async proof=>{
    status.textContent='Confirming your payment…';
    try{let receipt=await post('/check',proof);if(!receipt.paid)throw Error();status.dataset.paid='true';status.textContent='Payment confirmed. Save '+ref+' and '+proof.razorpay_payment_id+'. Wait for your pickup notice.';button.remove()}
    catch{status.textContent='Payment pending verification. Do not pay again. Call the showroom with '+ref+'.'}
   }});
  checkout.open()
 }catch{status.textContent='Could not confirm online checkout. Contact UV Interio with '+ref+' before making another payment.'}
}
