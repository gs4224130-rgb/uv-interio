'use strict';
// Keep the permutation and order stable so all previous look codes stay valid.
const layers=['Room','Ceiling light','Coffee table','Floor décor'];
const choices=[
 ['Walnut & ivory','Travertine & rust','Oak & teal','Charcoal marble','Blush arch','Slate & leather','Woven cane','Olive & linen','Forest & rose','Jaipur arch'],
 ['Crystal tiers','Opal branches','Halo rings','Cane dome','Amber cascade','Pleated saucer','Glass cloud','Noir trio','Brass candelabra','Ribbon pendant'],
 ['Travertine drum','Ribbed walnut','Verde marble','Sculpted glass','Hammered gold','Teak oval','Lacquer red','Noir nesting pair','Oak sphere','Carrara oval'],
 ['Ficus in clay','Tripod lamp','Brass sculpture','Terrazzo planter','Paper lantern','Magnolia vase','Globe lamp','Ribbed cactus pot','Pampas vase','Emerald lamp']
];
const roomNames=['Sienna','Dune','Monsoon','Eclipse','Petal','Carbon','Palm','Sage','Gulmohar','Haveli'];
const roomColors=['#63381c','#a4542d','#0a464d','#4c413c','#ca8b79','#526070','#b68f5d','#72723a','#23402d','#c47043'];
const part=(k,v)=>'edit-'+k+'-'+v+'.webp';
const art=f=>window.UV_PREVIEW?ASSETS[f]:f;
const lookId=n=>'UV-'+String(n).padStart(5,'0');
const rooms=Array.from({length:10000},(_,i)=>{
 // 7367 is coprime to 10000. Each step changes the mood and visits a new tuple.
 let v=i*7367%10000;
 return {id:lookId(i+1),parts:[v%10,Math.floor(v/10)%10,Math.floor(v/100)%10,Math.floor(v/1000)]}
});
const roomById=new Map(rooms.map(r=>[r.id,r])), roomByParts=new Map(rooms.map(r=>[r.parts.join(''),r]));
const roomTitle=r=>roomNames[r.parts[0]]+' · '+choices[1][r.parts[1]];
const descriptionOf=r=>r.parts.map((v,k)=>choices[k][v]).join(' / ');
const wordsForRoom=r=>descriptionOf(r)+' '+roomNames[r.parts[0]]+' sofa wall panels lighting light coffee table decor '+([0,1,2,4,6,8,9].includes(r.parts[1])?'jhoomar chandelier':'pendant')+' '+['wood cream fluted','brown orange','wood blue','dark grey','pink','grey tan','natural woven','green','green pink','terracotta Rajasthan'][r.parts[0]];
const numberOfRoom=q=>/^(?:uv[\s-]*)?#?(\d{1,5})$/i.exec(q.trim())?.[1];
function findRooms(q,filters=[]){
 const number=numberOfRoom(q), search=number?'':norm(q).normalize('NFD').replace(/\p{M}/gu,'').split(/\s+/);
 const pool=number?[roomById.get(lookId(+number))].filter(Boolean):rooms;
 return pool.filter(r=>{
  if(r.parts.some((v,i)=>filters[i]!=null&&filters[i]!==''&&String(v)!==filters[i]))return false;
  if(!search[0])return true;
  r.search??=norm(wordsForRoom(r)).normalize('NFD').replace(/\p{M}/gu,'');
  return search.every(t=>r.search.includes(t))
 })
}
let keptRooms,returnToGallery='';
function initGallery(){keptRooms=new Set([read('rooms',[])].flat().filter(id=>roomById.has(id)))}
const textureCache=new Map();
function texture(file){
 if(!textureCache.has(file))textureCache.set(file,new Promise((ok,fail)=>{
  const img=new Image();img.onload=()=>ok(img);img.onerror=()=>{textureCache.delete(file);fail(Error(file))};img.src=art(file)
 }));
 return textureCache.get(file)
}
async function paintRoom(canvas,r){
 const [wall,lamp,table,deco]=await Promise.all(r.parts.map((v,k)=>texture(part(k,v))));
 const ctx=canvas.getContext('2d'),[a,b,c,d]=r.parts;
 ctx.setTransform(canvas.width/1000,0,0,canvas.width/1000,0,0);
 ctx.imageSmoothingQuality='high';ctx.drawImage(wall,0,0,1000,1000);
 function shade(x,y,w,h,opacity){
  ctx.save();ctx.translate(x,y);ctx.scale(w,h);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,'rgba(35,16,6,'+opacity+')');g.addColorStop(.54,'rgba(32,12,3,'+opacity*.62+')');g.addColorStop(1,'rgba(35,16,6,0)');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore()
 }
 const lw=[370,445,395,336,365,412,426,445,350,411][b],lh=lw*lamp.height/lamp.width;
 const top=[82,75,78,81,52,70,68,57,50,51][a];
 ctx.fillStyle='#3d2a18';ctx.fillRect(498,0,4,top+4);
 ctx.fillStyle='#c59962';ctx.fillRect(499,0,1.5,top+4);
 ctx.save();ctx.shadowColor='rgba(255,207,116,.55)';ctx.shadowBlur=canvas.width*.024;
 ctx.drawImage(lamp,500-lw/2,top,lw,lh);ctx.restore();
 const dh=[366,511,410,354,486,326,508,393,329,504][d],dw=dh*deco.width/deco.height,dx=878,dy=795;
 shade(dx+24,dy-3,dw*.75,27,.62);shade(dx,dy-4,dw*.37,14,.78);
 ctx.drawImage(deco,dx-dw/2,dy-dh,dw,dh);
 const tw=[410,490,466,474,397,520,446,474,442,488][c],th=tw*table.height/table.width;
 shade(522,851,tw*.72,78,.71);shade(504,854,tw*.53,42,.82);
 ctx.drawImage(table,500-tw/2,875-th,tw,th);
 canvas.dataset.ready='true'
}
const observeRooms=new IntersectionObserver(entries=>{
 for(let e of entries)if(e.isIntersecting){
  let c=e.target;observeRooms.unobserve(c);
  paintRoom(c,roomById.get(c.dataset.room)).catch(()=>{c.replaceWith('Preview unavailable. Open the design for details.')})
 }
},{rootMargin:'350px'});
function drawGallery(){observeRooms.disconnect();document.querySelectorAll('canvas[data-room]:not([data-ready])').forEach(c=>observeRooms.observe(c))}
function roomArt(r,width=500){
 return `<canvas data-room="${r.id}" width="${width}" height="${width}" role="img" aria-label="${esc(descriptionOf(r))}"></canvas>`
}
function roomLike(r){
 const active=keptRooms.has(r.id);
 return `<button class="icon roomheart ${active?'liked':''}" data-heart="${r.id}" aria-label="${active?'Unsave':'Save'} ${r.id}" aria-pressed="${active}">${icon('heart')}</button>`
}
function roomCard(r){
 return `<article class="lookcard"><a href="#look/${r.id}"><div class="artframe">${roomArt(r)}<span>Customise ${icon('arrow')}</span></div><div class="looktag"><span>${r.id}</span><span style="background:${roomColors[r.parts[0]]}"></span></div><strong>${roomTitle(r)}</strong></a>${roomLike(r)}</article>`
}
function gallerySaved(){
 return keptRooms.size?`<a class="btn full" href="#designs?saved=1">View saved rooms (${keptRooms.size}) ${icon('arrow')}</a><br>`:''
}
const newRooms=()=>rooms[Math.floor(Math.random()*rooms.length)];
function roomSearchLink(q){
 const number=numberOfRoom(q),r=number&&roomById.get(lookId(+number));
 if(r)return btn('Open room '+r.id,'look/'+r.id,'btn full');
 const n=q?findRooms(q).length:10000;
 return n?btn('Browse '+n.toLocaleString('en-IN')+' rooms','designs?q='+encodeURIComponent(q),'btn full'):''
}
function catalogueRooms(){
 const only=args.get('saved')==='1',q=args.get('q')||'';
 return `<section class="roomcatalog"><div class="gallerytop"><div><div class="kicker">UV INTERIO &nbsp; / &nbsp; Lookbook</div><h1>${only?'Saved':'10,000'} <i>room designs</i></h1><p>Open a room to change its lighting, table and décor. Each AI concept has a code for showroom enquiries.</p></div><div class="flex">${btn(only?'All designs':'Saved ('+keptRooms.size+')',only?'designs':'designs?saved=1','underline',only?'back':'heart')}<a href="#look/${newRooms().id}" class="btn">Surprise me ${icon('arrow')}</a></div></div>
 <form id="roomfilters"><label>Search<input type="search" name="q" value="${esc(q)}" placeholder="Walnut, crystal, UV-10000…" maxlength="100"></label><button type="button" class="showfilters" aria-expanded="false">Filters +</button>${layers.map((name,k)=>`<label>${name}<select name="p${k}"><option value="">Any</option>${choices[k].map((v,j)=>`<option value="${j}" ${args.get('p'+k)===String(j)?'selected':''}>${v}</option>`).join('')}</select></label>`).join('')}</form>
 <div class="row countline"><span id="rcount" role="status"></span><button data-clearrooms>Reset filters</button></div><div id="roomresults"></div></section>`
}
function updateRooms(reset=false){
 const form=$('#roomfilters'),params=new URLSearchParams(new FormData(form));
 for(let [k,v] of [...params])if(!v)params.delete(k);
 if(!reset&&[...params.keys()].some(k=>k.startsWith('p'))){
  form.classList.add('expanded');$('.showfilters').setAttribute('aria-expanded','true');$('.showfilters').textContent='Close −'
 }
 const only=args.get('saved')==='1';if(only)params.set('saved','1');
 let found=findRooms(params.get('q')||'',layers.map((_,k)=>params.get('p'+k)));
 if(only)found=found.filter(r=>keptRooms.has(r.id));
 const limit=24, max=Math.ceil(found.length/limit)||1, n=reset?1:Math.min(max,Math.max(1,parseInt(args.get('page'))||1));
 if(n>1)params.set('page',n);
 args=params;
 const where=()=>'#designs'+(params.size?'?'+params.toString():'');
 returnToGallery=where();
 if(location.hash!==returnToGallery)try{history.replaceState(null,'',returnToGallery)}catch{}
 const offset=(n-1)*limit;
 $('#rcount').textContent=found.length?`${offset+1}–${Math.min(offset+limit,found.length)} of ${found.length.toLocaleString('en-IN')} designs`:'0 designs';
 const jump=(j,label)=>{let url=new URLSearchParams(params);url.set('page',j);return `<a href="#designs?${url}">${label}</a>`};
 $('#roomresults').innerHTML=found.length?`<div class="lookgrid">${found.slice(offset,offset+limit).map(roomCard).join('')}</div>`+(max>1?`<form id="roompage">${n>1?jump(1,'First')+jump(n-1,'← Prev'):''}<label>Page <input type="number" min="1" max="${max}" required value="${n}" aria-label="Page number"> of ${max}</label><button>Go</button>${n<max?jump(n+1,'Next →')+jump(max,'Last'):''}</form>`:''):empty(only&&!keptRooms.size?'Your room collection is empty':'No matching rooms','Try a different combination or explore the full gallery.',btn('See all rooms','designs'));
 drawGallery()
}

let activeLayer=0,quotePiece=-1;
function roomMessage(r,k=-1){
 return `Namaste UV INTERIO! Please quote ${k<0?'this living room design':choices[k][r.parts[k]]+' from this design'}.
${r.id} · ${roomTitle(r)}
${layers.map((s,i)=>s+' — '+choices[i][r.parts[i]]).join('\n')}
Could you share available options, real photos and current prices?`+(location.protocol==='file:'?'':'\n'+location.href.split('#')[0]+'#look/'+r.id)
}
function lookPage(r){
 const [a]=r.parts;
 return `<section class="editor"><div class="row lookback"><a href="${esc(returnToGallery||'#designs')}">${icon('back')} Room gallery</a><a href="#designs?saved=1">Saved rooms ${icon('heart')}</a></div>
 <div class="roomwork"><div class="stage"><div class="artframe">${roomArt(r,1080)}${roomLike(r)}<span class="roomcode">${r.id}</span></div><div class="row savebar"><button data-download>Save image ↓</button><button data-roomcopy>${location.protocol==='file:'?'Copy details':'Copy link'} ${icon('up')}</button><button data-shuffle>Shuffle ↻</button></div></div>
 <div class="palette"><div class="kicker">Room studio &nbsp; / &nbsp; ${r.id}</div><h1>${roomNames[a]} <i>living</i></h1>
 <p>Choose a detail to change it in the room.</p>
 <div class="tabset">${layers.map((s,k)=>`<button data-layer="${k}" aria-pressed="${activeLayer===k}">${s}</button>`).join('')}</div>
 <div id="partgrid">${choices[activeLayer].map((v,i)=>`<button title="${v}" aria-label="${v}" aria-pressed="${r.parts[activeLayer]===i}" data-variant="${i}"><img src="${art(part(activeLayer,i))}" alt=""></button>`).join('')}</div>
 <div class="selectedart"><b>${choices[activeLayer][r.parts[activeLayer]]}</b><span>${r.parts[activeLayer]+1} / 10</span></div>
 <label class="askwhich">Request a quote for<select id="askpiece"><option value="-1">The complete look</option>${layers.map((s,k)=>`<option value="${k}" ${quotePiece===k?'selected':''}>${s} · ${choices[k][r.parts[k]]}</option>`).join('')}</select></label>
 ${outside(wa(roomMessage(r,quotePiece)),'Enquire on WhatsApp','btn full askroom')}
 <p class="fineprint">AI design concept. The showroom confirms real finishes, prices and availability. <a href="#guide">See price guide</a></p>
 </div></div></section>`
}
function swapLook(r,focus){
 const route='look/'+r.id;
 if(page!==route){page=route;history.replaceState(null,'','#'+route)}
 document.title=roomTitle(r)+' | UV INTERIO';
 const y=scrollY;main.innerHTML=lookPage(r);drawGallery();window.scrollTo(0,y);
 if(matchMedia('(max-width:740px)').matches&&focus.startsWith('[data-variant')&&$('.stage').getBoundingClientRect().bottom<180)$('.stage').scrollIntoView({block:'start'});
 $(focus)?.focus({preventScroll:true})
}
async function saveRoomImage(r){
 const poster=document.createElement('canvas');poster.width=1080;poster.height=1330;
 await paintRoom(poster,r);
 const ctx=poster.getContext('2d');ctx.resetTransform();ctx.fillStyle='#f7f0df';ctx.fillRect(0,1080,1080,250);
 ctx.fillStyle='#46191c';ctx.font='bold 27px DM';ctx.fillText('UV INTERIO     /     '+r.id,45,1137);
 ctx.font='42px Fr';ctx.fillText(roomTitle(r),45,1195);
 ctx.font='25px DM';ctx.fillText(descriptionOf(r),45,1245,995);
 ctx.fillText('AI room concept     •     Tijara, Rajasthan     •     +91 98732 70573',45,1294);
 const a=document.createElement('a');a.download=r.id+'.jpg';a.href=poster.toDataURL('image/jpeg',.95);a.click()
}
document.addEventListener('submit',e=>{
 if(e.target.id==='roompage'){e.preventDefault();args.set('page',$('input',e.target).value);location.hash='designs?'+args}
 if(e.target.id==='roomfilters'){e.preventDefault();updateRooms(true)}
});
document.addEventListener('input',e=>{if(e.target.closest('#roomfilters'))updateRooms(true)});
document.addEventListener('change',e=>{
 if(e.target.id==='askpiece'){
  quotePiece=+e.target.value;$('.askroom').href=wa(roomMessage(roomById.get(page.slice(5)),quotePiece))
 }
});
document.addEventListener('click',e=>{
 const button=e.target.closest('button');if(!button)return;
 const d=button.dataset;
 if(d.heart){
  const id=d.heart,was=keptRooms.delete(id);if(!was)keptRooms.add(id);
  save('rooms',[...keptRooms]);badges();button.outerHTML=roomLike(roomById.get(id));
  if(page==='designs'){
   if(args.get('saved'))updateRooms();
   else $('.gallerytop .underline').firstChild.nodeValue='Saved ('+keptRooms.size+')'
  }
  notice(was?'Removed from saved rooms':'Room saved');return
 }
 if(button.classList.contains('showfilters')){
  const show=$('#roomfilters').classList.toggle('expanded');
  button.setAttribute('aria-expanded',show);button.textContent=show?'Close −':'Filters +'
 }
 if('clearrooms' in d){$('#roomfilters').querySelectorAll('input,select').forEach(v=>v.value='');updateRooms(true)}
 if(!page.startsWith('look/'))return;
 const r=roomById.get(page.slice(5));if(!r)return;
 if('layer' in d){activeLayer=+d.layer;swapLook(r,'[data-layer="'+activeLayer+'"]')}
 if('variant' in d){
  const p=[...r.parts];p[activeLayer]=+d.variant;
  swapLook(roomByParts.get(p.join('')),'[data-variant="'+d.variant+'"]')
 }
 if('shuffle' in d)swapLook(newRooms(),'[data-shuffle]');
 if('download' in d)saveRoomImage(r).catch(()=>notice('Image export unavailable. Copy the design details instead.'));
 if('roomcopy' in d)copy(location.protocol==='file:'?r.id+' · '+descriptionOf(r):location.href)
});
const volumes=[
 ['edit-cover.webp','The golden hour','Cloud light, ivory sofa and a sculptural stone table in warm sunlight',[[56,20,'Opal light','designs?p1=1'],[25,38,'Walnut walls','shop?cat=Panels'],[59,79,'Coffee tables','shop?cat=Tables']]],
 ['amber.webp','Amber afterglow','A chandelier in a walnut-panelled lounge',[[67,25,'Chandeliers','shop?cat=Jhoomars'],[40,57,'Wall panels','shop?cat=Panels']]],
 ['panel-03.webp','The walnut study','Warm wood panels and a floating console',[[60,42,'Explore panels','shop?cat=Panels']]]
];
function spread(){
 const [file,title,alt,points]=volumes[heroIndex];
 return `<img src="${art(file)}" alt="${alt}" fetchpriority="high">${points.map(([x,y,name,url])=>`<a href="#${url}" class="hot" aria-label="${name}" style="left:${x}%;top:${y}%">${icon('plus')}<span>${name} ↗</span></a>`).join('')}<div class="row colphon"><span aria-live="polite">0${heroIndex+1} &nbsp; / &nbsp; 03 &nbsp; &nbsp; ${title}</span><div class="flex">${ib('Previous room','back','prev')}${ib('Next room','arrow','next')}</div></div>`
}
function home(){
 let picks=['0100','3436','9662','7821'].map(x=>roomByParts.get(x));
 return `<section class="front"><div class="introcopy"><div class="kicker">The living room edit</div><h1>Make it<br><i>yours.</i></h1><p>From the first panel to the last light. Explore 10,000 ways to bring a room together.</p><div class="leadlinks">${btn('Explore 10,000 designs','designs')}${btn('Shop pieces','shop','underline','up')}</div></div><div class="cover">${spread()}</div></section>
 <nav class="quick" aria-label="Shop by category">${['Panels','Jhoomars','Tables','Lamps','Pendants'].map((k,i)=>`<a href="#shop?cat=${k}">${labels[k]} ${icon('up')}</a>`).join('')}</nav>
 <section class="pad pickrooms">${heading('01 &nbsp; / &nbsp; The lookbook','Find your <i>style.</i>','All rooms','designs')}
 <div class="lookgrid">${picks.map(roomCard).join('')}</div><p class="spaced">Explore AI room concepts. Swap pieces, save a favourite and ask us for a quote.</p></section>
 <section class="pieces pad">${heading('02 &nbsp; / &nbsp; The collection','Start with <i>one piece.</i>','Shop all','shop')}
 <div class="piecegrid">${[[1,0,'Crystal tiers','designs?p1=0'],[2,2,'Verde marble','designs?p2=2'],[3,9,'Emerald lamp','designs?p3=9'],[1,3,'Woven cane','designs?p1=3'],[2,3,'Sculpted glass','designs?p2=3']].map(([k,v,t,hash])=>`<a href="#${hash}"><img src="${art(part(k,v))}" loading="lazy" alt=""><strong>${t} ${icon('up')}</strong><span>View in 1,000 rooms</span></a>`).join('')}</div></section>
 <section class="pad split"><div class="photo">${pic(lookup['RM-01'])}</div><div class="info"><div class="kicker">03 &nbsp; / &nbsp; Panel studio</div><h2>Try a finish on<br><i>your own wall.</i></h2><p>Open a panel and try it on a photo of your room. Your picture stays on this device.</p>${btn('Choose a wall panel','shop?cat=Panels','btn','up')}</div></section>${visitBlock()}`
}
