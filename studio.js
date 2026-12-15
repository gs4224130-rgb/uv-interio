// All visualisation runs in this browser. No file payload leaves the device.
function previewWall(code){
 drawer('Try a finish on a wall',`<div class="stack"><div class="flex"><label>Finish<select id="finish">${byCat('Panels').map(x=>`<option value="${x.id}" ${x.id===code?'selected':''}>${x.name}</option>`).join('')}</select></label><label>Use your own room photo<input type="file" accept="image/jpeg,image/png,image/webp" id="room"></label></div><p class="sub">Your photo stays in this browser. This visual guide approximates colour, texture and scale. Never use it for exact measurements.</p>
 <p id="hint" role="status">Tap four wall corners clockwise, starting at the top left. You can also adjust the sample below.</p>
 <canvas id="canvas" width="900" height="680" tabindex="0" aria-label="Room preview. Mark corners by tapping or use numeric coordinates below."></canvas>
 <div class="flex"><button id="corners" class="chip">Mark wall</button><button id="exclude" class="chip">Exclude area</button><button id="undoPt" class="chip">Undo</button><button id="resetWall" class="chip">Reset</button></div>
 <div class="flex"><label>Wall width (ft)<input id="wallFeet" type="number" min="1" max="60" value="10"></label><label>Sample width (in)<input id="sheetInches" type="number" value="12" min="1" max="120"></label><label>Direction<select id="orient"><option>Vertical</option><option>Horizontal</option></select></label></div>
 <div class="flex"><label>Before / after<input type="range" id="reveal" value="100"></label><label>Texture strength<input type="range" id="strength" value="86"></label><label>Lighting<select id="glow"><option>Day</option><option>Evening</option></select></label></div>
 <details><summary>Set wall corners by percentage</summary><div class="flex" id="coords"></div><button id="usecoords" class="chip">Use coordinates</button></details>
 <div class="flex"><button id="openFinish" class="btn">View finish</button><button id="downloadWall" class="btn out">Save preview</button></div></div>`,true);
 const canvas=$('#canvas'),ctx=canvas.getContext('2d'),room=new Image(),sample=new Image(),tile=document.createElement('canvas');
 let wall=[],holes=[],buffer=[],mode='wall',custom=false,pending=0;
 const preset=[[.019,.04],[.959,.045],[.964,.84],[.02,.84]];
 const hint=s=>$('#hint').textContent=s;
 function reset(){wall=custom?[]:preset.slice();holes=[];buffer=[];mode='wall';coords();draw()}
 function coords(){$('#coords').innerHTML=(wall.length===4?wall:preset).map(([a,b],i)=>`<div><label>Corner ${i+1} X<input type="number" min="0" max="100" value="${Math.round(a*100)}"></label><label>Y<input type="number" min="0" max="100" value="${Math.round(b*100)}"></label></div>`).join('')}
 const path=ps=>{ctx.beginPath();ps.forEach(([x,y],i)=>ctx[i?'lineTo':'moveTo'](x*canvas.width,y*canvas.height));ctx.closePath()};
 function draw(){
  if(!room.naturalWidth||!room.complete||!sample.naturalWidth||!sample.complete||!pop.open||!canvas.isConnected)return;
  let w=canvas.width,h=canvas.height;
  ctx.drawImage(room,0,0,w,h);
  if(wall.length===4&&(!buffer.length||mode==='hole')){
   const angle=$('#orient').value==='Horizontal',n=Math.min(100,Math.max(1,Math.round((+$('#wallFeet').value||10)*12/(+$('#sheetInches').value||12))));
   tile.width=1000;tile.height=800;
   const c=tile.getContext('2d');if(angle){c.translate(1000,0);c.rotate(Math.PI/2)}
   const len=angle?800:1000;
   for(let k=0;k<n;k++)c.drawImage(sample,Math.floor(k*len/n),0,Math.ceil(len/n)+1,angle?1000:800);
   ctx.save();ctx.beginPath();ctx.rect(0,0,w*$('#reveal').value/100,h);ctx.clip();
   path(wall);ctx.clip();for(const hole of holes){path(hole);ctx.rect(0,0,w,h);ctx.clip('evenodd')}
   ctx.globalAlpha=$('#strength').value/100;
   // A cross-section per pixel follows the left and right edges of a quadrilateral.
   const xy=wall.map(([x,y])=>[x*w,y*h]),top=Math.min(...xy.map(p=>p[1])),bottom=Math.max(...xy.map(p=>p[1]));
   const paint=()=>{for(let y=Math.floor(top);y<bottom;y++){
    const xs=[];
    for(let j=0;j<4;j++){let [a,b]=xy[j],[d,e]=xy[(j+1)%4];if(y>=Math.min(b,e)&&y<Math.max(b,e))xs.push(a+(d-a)*(y-b)/(e-b))}
    if(xs.length===2)ctx.drawImage(tile,0,Math.max(0,Math.floor((y-top)/(bottom-top)*799)),1000,1,Math.min(...xs),y,Math.max(1,Math.abs(xs[0]-xs[1])),1)
   }};
   paint();ctx.globalCompositeOperation='multiply';ctx.globalAlpha=.27;ctx.drawImage(room,0,0,w,h);ctx.restore();
  }
  if($('#glow').value==='Evening'){ctx.fillStyle='#8b470038';ctx.fillRect(0,0,w,h)}
  if(buffer.length){path(buffer);ctx.strokeStyle='#fff';ctx.lineWidth=3;ctx.stroke();buffer.forEach(([x,y])=>{ctx.beginPath();ctx.arc(x*w,y*h,w*.009,0,Math.PI*2);ctx.fillStyle='#ffcd75';ctx.fill()})}
 }
 room.onload=()=>{let s=Math.min(1,1250/Math.max(room.naturalWidth,room.naturalHeight));canvas.width=room.naturalWidth*s;canvas.height=room.naturalHeight*s;reset()};
 room.onerror=()=>hint('Could not read this image. Choose a JPEG, PNG or WebP.');
 sample.onload=draw;sample.src=lookup[code].image;room.src='panel-03.webp';
 $('#room').onchange=e=>{
  let f=e.target.files[0];if(!f)return;
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>10*1024*1024)return hint('Choose a JPEG, PNG or WebP up to 10 MB.');
  const r=new FileReader();r.onload=()=>{custom=true;room.src=r.result;hint('Tap top left, top right, bottom right, then bottom left.')};r.readAsDataURL(f)
 };
 $('#finish').onchange=e=>sample.src=lookup[e.target.value].image;
 for(let k of ['wallFeet','sheetInches','orient','strength','reveal','glow'])$('#'+k).oninput=()=>{cancelAnimationFrame(pending);pending=requestAnimationFrame(draw)};
 $('#corners').onclick=()=>{buffer=[];mode='wall';hint('Tap the four corners of the wall, clockwise.');draw()};
 $('#exclude').onclick=()=>{if(wall.length<4)return hint('Mark the wall first.');buffer=[];mode='hole';hint('Tap four corners of a door, window or furniture to keep it visible.');draw()};
 canvas.onclick=e=>{
  let r=canvas.getBoundingClientRect();buffer.push([(e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height]);
  if(buffer.length===4){if(mode==='hole')holes.push(buffer);else{wall=buffer;holes=[];coords()}buffer=[];mode='wall';hint('Preview ready. Drag Before / after to compare.')}
  else hint('Corner '+buffer.length+' of 4 marked.');
  draw()
 };
 $('#undoPt').onclick=()=>{if(buffer.length)buffer.pop();else if(holes.length)holes.pop();else if(wall.length){buffer=wall.slice(0,3);wall=[]}draw()};
 $('#resetWall').onclick=reset;
 $('#usecoords').onclick=()=>{const v=[...$('#coords').querySelectorAll('input')].map(x=>Math.min(100,Math.max(0,+x.value))/100);wall=Array.from({length:4},(_,j)=>v.slice(j*2,j*2+2));buffer=[];draw()};
 $('#openFinish').onclick=()=>{pop.close();location.hash='item/'+$('#finish').value};
 $('#downloadWall').onclick=()=>{try{const a=document.createElement('a');a.download='UV-Interio-'+$('#finish').value+'.jpg';a.href=canvas.toDataURL('image/jpeg',.93);a.click()}catch{hint('Open the hosted version to export your preview.')}}
}
function wallPlanner(p){
 drawer('Plan the materials',`<div class="stack"><p><b>${p.name} · ${p.id}</b></p><p>Measure each full wall from edge to edge and floor to ceiling. Enter the supplier’s usable dimensions after overlap. All sizes use the selected unit.</p>
 <div class="flex"><label>Unit<select id="measureUnit"><option>Feet</option><option>Metres</option><option>Inches</option></select></label><label>Install<select id="direction"><option>Vertical</option><option>Horizontal</option></select></label></div>
 <div id="walls"></div><button class="chip" id="addWall">+ Add another wall</button>
 <div class="flex"><label>Usable panel width<input id="usable" type="number" min="0" step="any"></label><label>Panel length<input id="length" type="number" min="0" step="any"></label></div>
 <div class="flex"><label>Pieces per pack<input type="number" id="pack" min="1" value="1"></label><label>Extra material (%)<input type="number" id="extra" min="0" max="50" value="0"></label></div>
 <div id="estimate" class="box" role="status"></div><button id="applyArea" class="btn">Use gross area for quote</button>
 <small>Openings reduce the visible area. They may still need a full strip. The pack estimate assumes no offcut reuse and no joins along the run. Confirm the cutting plan with the installer.</small></div>`,true);
 let id=0,area=0;
 function add(){
  id++;$('#walls').insertAdjacentHTML('beforeend',`<div class="onewall"><b>Wall ${id}</b><div class="flex"><label>Width<input type="number" min="0" step="any"></label><label>Height<input type="number" min="0" step="any"></label><label>Openings (area)<input type="number" min="0" step="any" value="0"></label><button class="chip">Remove</button></div></div>`);
  $('#walls').lastElementChild.querySelector('button').onclick=e=>{e.target.closest('.onewall').remove();calc()};calc()
 }
 function calc(){
  let values=[...document.querySelectorAll('.onewall')].map(el=>[...el.querySelectorAll('input')].map(x=>+x.value));
  let v=$('#direction').value==='Vertical',factor=[1,3.280839895,1/12][$('#measureUnit').selectedIndex],width=+$('#usable').value,len=+$('#length').value,pack=+$('#pack').value,extra=+$('#extra').value;
  let output=$('#estimate');$('#applyArea').disabled=true;
  if(!values.length||values.some(([x,y,z])=>!(x>0&&y>0&&z>=0&&z<x*y))||!Number.isInteger(pack)||pack<1||extra<0||extra>50){output.textContent='Enter positive wall sizes, smaller openings, a whole pack size and 0–50% extra.';return}
  let gross=0,visible=0,count=0,edge=0,tooLong=false;
  for(let [x,y,z] of values){gross+=x*y;visible+=x*y-z;edge+=2*(x+y);if((v?y:x)>len)tooLong=true;if(width>0)count+=Math.ceil((v?x:y)/width)}
  area=Math.ceil(gross*factor**2*(1+extra/100));
  if(!(area>=1&&area<=100000)){output.textContent='Outside estimate range. Ask for a site quote.';return}
  const packs=Math.ceil(count*(1+extra/100)/pack);
  output.innerHTML=`Visible area ${(visible*factor**2).toFixed(2)} sq ft<br>Full perimeter ${(edge*factor).toFixed(1)} ft<br>Gross area with allowance ${area} sq ft<br>${width<=0||len<=0?'Add the supplier dimensions to estimate packs.':tooLong?'Panel is shorter than the run. A joined layout needs review.':count+' strips before allowance · '+packs+' packs including allowance'}`;$('#applyArea').disabled=false;
 }
 add();$('#walls').parentElement.addEventListener('input',calc);$('#addWall').onclick=add;$('#applyArea').onclick=()=>{pop.close();$('#qty').value=area;$('#qty').dispatchEvent(new Event('input',{bubbles:true}));$('#area').textContent=area+' sq ft including allowance · '+money(area*avg(p));$('#width').value=$('#height').value=''}
}
