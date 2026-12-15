'use strict';
const $=(s,root=document)=>root.querySelector(s), main=$('main'), pop=$('dialog');
const esc=v=>String(v??'').replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
const icons={arrow:'M4 12h16m-7-7 7 7-7 7',back:'M20 12H4m7-7-7 7 7 7',up:'M5 19 19 5M5 5h14v14',search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0Zm-2 6 6 6',heart:'M12 21C9 18 2 14 2 8a5.3 5.3 0 0 1 10-2 5.3 5.3 0 0 1 10 2c0 6-7 10-10 13Z',bag:'M4 7h16l1 14H3ZM8 9V6a4 4 0 1 1 8 0v3',menu:'M2 6h20M2 12h20M2 18h13',close:'M5 5l14 14M5 19 19 5',pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13ZM15 9a3 3 0 1 1-6 0 3 3 0 1 1 6 0',plus:'M4 12h16M12 4v16',minus:'M4 12h16'};
const icon=x=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[x]}"/></svg>`;
const btn=(label,hash='shop',style='btn',ico='arrow')=>`<a class="${style}" href="#${hash}">${label}${icon(ico)}</a>`;
const ib=(label,x,act,cl='')=>`<button class="icon ${cl}" aria-label="${label}" title="${label}" data-act="${act}">${icon(x)}</button>`;
const brand=`<a href="#home" class="brand" aria-label="UV Interio home"><svg viewBox="0 0 48 38" aria-hidden="true"><path d="M2 4v17a12 12 0 0 0 24 0V4M9 4v17a8.5 8.5 0 0 0 17 0M18 4l13 29L45 4M37 4l-9.5 20"/></svg>UV INTERIO</a>`;
const lookup=Object.fromEntries(RANGE.map(p=>[p.id,p]));
const byCat=k=>RANGE.filter(x=>x.category===k), cats=['Panels','Jhoomars','Lamps','Tables','Pendants','Walls'];
const labels={Panels:'Wall panels',Jhoomars:'Jhoomars',Lamps:'Lamps',Tables:'Tables',Pendants:'Pendants',Walls:'Room ideas',All:'All designs'};
const maps='https://www.google.com/maps/dir/?api=1&destination='+encodeURIComponent('UV INTERIO, '+SHOP.address);
const call=`<a href="tel:+${SHOP.phone}">+91 98732 70573</a>`, wa=t=>'https://wa.me/'+SHOP.whatsapp+'?text='+encodeURIComponent(t);
const outside=(href,t,cl='btn')=>`<a class="${cl}" href="${esc(href)}" target="_blank" rel="noopener noreferrer">${t}${icon('up')}</a>`;
const greet='Namaste UV INTERIO! I would like to visit your Tijara showroom. Could you confirm the timings and share the location pin?';
const money=n=>'₹'+Math.round(n).toLocaleString('en-IN');
const avg=p=>{const a=GUIDES[p.group]?.[1];return a?Math.round(a.reduce((x,y)=>x+y,0)/a.length):0};
const unit=p=>p.group==='panel'?'sq ft':'pc';
const ref=p=>p.group?`${money(avg(p))} / ${unit(p)} · ${p.group==='panel'?'midpoint':'sample avg.'}`:'Ask for a project quote';
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem('uv3-'+k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem('uv3-'+k,JSON.stringify(v))}catch{}};
let saved=new Set(read('saved',[]).filter(i=>lookup[i])), bag=read('bag',{}),compare=read('compare',[]).filter(i=>lookup[i]),recent=read('recent',[]).filter(i=>lookup[i]);
let settings={},page='',args=new URLSearchParams(),heroIndex=0,shown=12,contact={},lastCode='',undo=null,localOnly=false,toastTimer;
const bagIDs=()=>Object.keys(bag).filter(i=>lookup[i]&&bag[i]>0);
const itemURL=p=>window.UV_PREVIEW?'#item/'+p.id:'design-'+p.id+'.html';
const idOf=p=>'item/'+p.id;
const pic=(p,fast=false)=>typeof p.image==='number'?`<span class="pic atlas" style="--x:${p.image%4};--y:${Math.floor(p.image/4)}"><img src="studio.webp" alt="${esc(p.name+' · '+p.details)}" loading="${fast?'eager':'lazy'}"></span>`:`<span class="pic"><img loading="${fast?'eager':'lazy'}" decoding="async" src="${esc(p.image)}" alt="${esc(p.name+' · '+p.details)}"></span>`;
function notice(s){clearTimeout(toastTimer);let e=pop.open?$('#msg'):$('#toast');if(e)e.textContent=s;toastTimer=setTimeout(()=>{if(e)e.textContent=''},3200)}
function frame(){
 $('header').innerHTML=ib('Menu','menu','menu','mobile')+brand+'<nav aria-label="Main" class="nav">'+[['shop','Collection'],['studio','Room Studio'],['about','Our story'],['visit','Showroom']].map(([k,l])=>`<a href="#${k}" ${page===k?'aria-current="page"':''}>${l}</a>`).join('')+'</nav><div class="tools">'+ib('Search','search','search')+'<span class="line"></span>'+ib('Saved designs','heart','saved')+ib('Shopping bag','bag','bag')+'</div>';badges();
 $('footer').innerHTML=`<div class="footgrid"><div>${brand}<p>Aapke Sapno Ka Ghar</p><p>Near Jain Honda, Alwar Road<br>Tijara, Rajasthan, India</p></div><div><b>Explore</b><a href="#shop">All collections</a><a href="#studio">Room Studio</a><a href="#about">Our story</a><a href="#visit">Visit the showroom</a></div><div><b>Help</b><a href="#guide">Price guide</a><a href="#help">Delivery &amp; returns</a><a href="#privacy">Privacy</a><a href="#help">Order support</a>${SHOP.api&&!localOnly?'<button data-act="track">Track request</button>':''}</div><div><b>Contact</b>${call}<a href="${wa(greet)}" rel="noopener" target="_blank">WhatsApp the team ↗</a><p>${SHOP.hours} IST</p></div></div><div class="row"><span>© ${new Date().getFullYear()} UV INTERIO</span><span>Designed for homes in India</span><a href="#home">Back to home ↑</a></div>`;
}
function badges(){for(const [key,n] of [['bag',bagIDs().length],['saved',saved.size]]){let el=$('header [data-act="'+key+'"]');el.querySelector('.badge')?.remove();if(n)el.insertAdjacentHTML('beforeend',`<span class="badge">${n}</span>`)}}
function like(p){return ib((saved.has(p.id)?'Unsave ':'Save ')+p.name,'heart','save:'+p.id,saved.has(p.id)?'liked':'')}
function card(p){return `<article class="card"><div class="photo"><a href="${itemURL(p)}">${pic(p)}</a>${like(p)}${p.source==='AI concept'?'<span class="note">AI concept</span>':''}</div><a href="${itemURL(p)}"><span class="tag">${labels[p.category]} · ${p.id}</span><strong>${esc(p.name)}</strong><p>${esc(p.details)}</p><div class="price">${price(p)}</div></a></article>`}
const offer=p=>settings[p.id]?.active?settings[p.id]:null;
const price=p=>offer(p)?money(offer(p).price)+' / '+unit(p)+(offer(p).stock?' · Pickup':' · Sold out'):ref(p);
const grid=a=>'<div class="grid">'+a.map(card).join('')+'</div>';
const heading=(k,h,t,hash)=>`<div class="row heading"><div>${k?'<div class="tag">'+k+'</div>':''}<h2>${h}</h2></div>${t?btn(t,hash,'underline','up'):''}</div>`;
const photos=[
 ['amber.webp','Sunlit living room with fluted walnut walls and glass chandelier','Amber Lounge · AI concept','The art of<br><i>living well.</i>','Explore collection','shop','ST-14',69,25],
 ['panel-03.webp','Warm wood panels and a floating console','The Walnut Edit · room idea','Walls with<br><i>character.</i>','Explore wall panels','shop?cat=Panels','UVF-02',65,50],
 ['light-01.webp','Crystal chandelier in warm light','The Crystal Edit · design idea','A softer<br><i>kind of light.</i>','Explore jhoomars','shop?cat=Jhoomars','LT-01',55,24]
];
function scene(){
 let [src,alt,label,h,t,hash,id,x,y]=photos[heroIndex];
 return `<img src="${src}" alt="${alt}" fetchpriority="high"><div class="herotext"><div><div class="kicker">Interiors &amp; lighting · Tijara</div><h1>${h}</h1><div class="flex">${btn(t,hash,'btn pale','up')}${btn('Visit showroom','visit','underline','pin')}</div></div></div><a class="spot" href="#${idOf(lookup[id])}" style="left:${x}%;top:${y}%" aria-label="View related design ${lookup[id].name}"><span>${lookup[id].name} ↗</span></a><div class="herofoot"><div class="dots">0${heroIndex+1}<div class="meter"><b style="width:${(heroIndex+1)*100/3}%"></b></div>03</div><div class="flex"><span class="scene" aria-live="polite">${label}</span>${ib('Previous room','back','prev')}${ib('Next room','arrow','next')}</div></div>`;
}
function home(){return `<section class="hero" aria-label="Featured room concepts">${scene()}</section><section class="pad">${heading('','Shop by category','View all','shop')}<div class="categories">${['RM-03','ST-14','ST-10','ST-01','ST-13'].map((id,i)=>`<a class="tile" href="#shop?cat=${cats[i]}">${pic(lookup[id])}<span class="row">${labels[cats[i]]}${icon('up')}</span></a>`).join('')}</div></section>
 <section class="pad sand">${heading('Selected by UV Interio','The warm edit','Explore all','shop')}${grid(['UVF-02','JH-01','ST-02','ST-09'].map(i=>lookup[i]))}<p class="spaced sub">Category estimates are for planning. Ask for a confirmed quote. <a href="#guide">Price sources</a></p></section>
 <section class="pad split"><div class="photo">${pic(lookup['RM-01'])}</div><div class="info"><div class="kicker">Room Studio</div><h2>Find a combination<br><i>that feels like you.</i></h2><p>Pair a wall finish with a light and a table. Save your favourites, then bring your moodboard into the showroom.</p>${btn('Create a room','studio','btn','up')}</div></section>${visitBlock()}`}
function visitBlock(){return `<section class="sand pad split"><div class="info"><div class="kicker">Tijara · Rajasthan</div><h2>See it in<br><i>real light.</i></h2><p>Compare wood grains, gold accents and glass finishes in person. Bring a room photo for a second opinion.</p><div>${SHOP.address}<br>${SHOP.hours} · ${call}</div>${btn('Plan a visit','visit')}</div><div class="photo"><img src="showroom-wide.webp" loading="lazy" alt="Lighting display in the Tijara showroom"></div></section>`}
const intro=(k,h,p)=>`<div class="intro"><span class="kicker">${k}</span><h1>${h}</h1><p>${p}</p></div>`;
function norm(q){return q.toLowerCase().replace(/झूमर|chand[ae]lier[s]?|jh?u+mar[s]?|jh?oomars?/g,'jhoomar').replace(/लकड़ी/g,'wood').replace(/पैनल|panels|pannels|louvers|louvres|wpc|pvc/g,'panel').replace(/gray/g,'grey').replace(/टेबल/g,'table').replace(/लैंप|लैम्प/g,'lamp').replace(/([a-z]+)[- ]+(\d+)/g,'$1$2').replace(/[^\p{L}\p{N} ]/gu,' ').trim()}
const matches=(p,q)=>{let text=norm([p.id,p.name,p.category,p.details,p.tone,p.group,p.source,p.origin,offer(p)?.spec,...Object.values(p.specs||{}),p.category==='Panels'?'fluted panel':light(p)?'lighting light':''].join(' '));return norm(q).split(/\s+/).every(w=>text.includes(w))};
const light=p=>['Jhoomars','Lamps','Pendants'].includes(p.category);
function shop(){
 return intro('UV INTERIO · TIJARA','The collection','Browse finish samples, showroom lights and design ideas. Planning prices use small retail samples. <a href="#guide">How we estimate</a>')+`<section class="catalog"><div class="chips">${['All',...cats].map(k=>`<button data-act="cat:${k}">${labels[k]}</button>`).join('')}</div><div class="filters"><input id="find" type="search" placeholder="Search walnut, jhoomar, UVF-02…" aria-label="Search collection" value="${esc(args.get('q'))}"><select id="tone" aria-label="Style"><option value="">All styles</option>${['wood','light','stone','dark','gold','marble','crystal','brass'].map(t=>`<option value="${t}">${t[0].toUpperCase()+t.slice(1)}</option>`).join('')}</select><select id="method" aria-label="Buying method"><option value="">All purchase options</option><option value="pickup">Ready for pickup order</option><option value="ask">Enquire first</option><option value="ideas">Design ideas</option></select><select id="sort" aria-label="Sort"><option value="">Featured</option><option value="az">Name A–Z</option><option value="origin">Country of origin</option><option value="low">Budget ↑</option><option value="high">Budget ↓</option></select></div><div class="row"><span id="count" role="status"></span><button data-act="reset">Reset filters</button></div><div id="results"></div></section>`
}
function results(reset=false){
 if(reset)shown=12;
 let category=args.get('cat')||'All',q=$('#find').value,sort=$('#sort').value,tone=$('#tone').value;
 let method=$('#method').value;
 let a=RANGE.filter(p=>(!method||(method==='pickup'?offer(p)?.stock>0:method==='ask'?!offer(p)?.stock:['AI concept','Room inspiration'].includes(p.source)))&&(category==='All'||category===p.category)&&matches(p,q)&&(!tone||(p.tone===tone||(!['wood','light','stone','dark'].includes(tone)&&matches(p,tone)))));
 $('.chips').querySelectorAll('button').forEach(b=>{let on=b.dataset.act==='cat:'+category;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
 if(sort==='origin')a.sort((a,b)=>(a.origin||'zzzz').localeCompare(b.origin||'zzzz'));else if(sort==='az')a.sort((a,b)=>a.name.localeCompare(b.name));else if(sort){const cost=p=>offer(p)?.price||avg(p);a.sort((x,y)=>unit(x).localeCompare(unit(y))||(!cost(x)-!cost(y))||(cost(x)-cost(y))*(sort==='low'?1:-1))}
 $('#count').textContent=a.length+' design'+(a.length===1?'':'s')+(['low','high'].includes(sort)?' · sorted within each unit':'');
 $('#results').innerHTML=a.length?grid(a.slice(0,shown))+(shown<a.length?`<button class="btn more" data-act="more">Load more · ${shown} of ${a.length}</button>`:''):empty('No matches yet','Try a finish, a shorter name or the code printed on a sample.',outside(wa('Please help me find '+q.slice(0,80)),'Ask on WhatsApp'));
 for(let [k,v] of Object.entries({q,sort,tone,method})){if(v)args.set(k,v);else args.delete(k)}
 try{history.replaceState(null,'','#shop'+(args.size?'?'+args:''))}catch{}
}
function empty(h,p,b=btn('Explore collection')){return `<div class="empty"><h3>${h}</h3><p>${p}</p>${b}</div>`}
function mini(p,end='',desc=''){return `<div class="minicard"><a href="${itemURL(p)}">${pic(p)}</a><div><a href="${itemURL(p)}"><b>${p.name}</b></a><small>${p.id} · ${price(p)}</small>${desc}</div>${end}</div>`}
function details(k,html){return `<details><summary>${k}</summary>${html}</details>`}
function measure(){return `<div class="measure"><b>Estimate a wall</b><div class="flex"><label>Width<input type="number" min=".01" max="1000" step="any" id="width" placeholder="10"></label><label>Height<input type="number" min=".01" max="1000" step="any" id="height" placeholder="9"></label><label>Unit<select id="units"><option>ft</option><option>m</option></select></label></div><output id="area">Enter measurements or ask for help sizing.</output><p class="sub">Gross wall area only. Cuts, wastage, pack sizes and labour need confirmation.</p></div>`}
function measureChange(){
 let w=+$('#width').value,h=+$('#height').value,n=Math.ceil(w*h*($('#units').value==='m'?10.7639104:1));
 if(!(w>0&&h>0&&n<=100000&&n>0&&w<=1000&&h<=1000)){ $('#area').textContent='Enter two positive dimensions within the estimate range.';return}
 let p=lookup[lastCode];$('#area').textContent=n+' sq ft rounded up · about '+money(n*avg(p));$('#qty').value=n
}
function product(p){
 lastCode=p.id;recent=[p.id,...recent.filter(i=>i!==p.id)].slice(0,5);save('recent',recent);
 let panel=p.category==='Panels',wall=p.category==='Walls',alt=byCat(p.category).filter(x=>x.id!==p.id);
 let specific=panel?'Ask for the base material, usable width, length, joint style, pack size, matching trims and current shade batch.':light(p)?'Share your ceiling height and room size. Confirm the fixture dimensions, weight, light source, bulb inclusion and installation requirements with the showroom.':wall?'Bring a photo of your wall and the approximate width and height. Ask which samples give the closest effect.':'Share the available floor space. Confirm dimensions, materials and sourcing with the showroom.';
 return `<div class="crumbs"><a href="#shop">Collection</a> / <a href="#shop?cat=${p.category}">${labels[p.category]}</a> / ${p.id}</div>
 <div class="pad split detail"><button class="photo" data-act="zoom:${p.id}" aria-label="Enlarge ${p.name}">${pic(p,true)}</button><div class="info"><div class="row full"><span class="tag">${p.source} · ${p.id}</span>${like(p)}</div><h1>${p.name}</h1><p>${p.details}</p>
 <div><div class="price">${price(p)}</div><p class="sub">${offer(p)?esc(offer(p).spec):p.source==='AI concept'?'Illustrative design only. Ask about sourcing a similar piece.':'Confirm the exact model, finish and availability before ordering.'}</p>
 ${!offer(p)&&p.group?'<p class="sub">Indicative category budget only. <a href="#guide">See price basis</a></p>':''}</div>
 ${panel?`<div class="full"><small>Switch finish</small><div class="rail swatches">${byCat('Panels').map(x=>`<a href="#item/${x.id}" class="${x===p?'on':''}" aria-label="${x.name}" title="${x.name}">${pic(x)}</a>`).join('')}</div></div>${measure()}<div class="flex"><button class="underline" data-act="plan:${p.id}">Plan multiple walls</button><button class="underline" data-act="wall:${p.id}">Try on my wall</button></div>`:''}
 <div class="flex"><label>${panel?'Area in sq ft':'Quantity'} <input id="qty" type="number" min="1" max="100000" step="1" value="1" style="width:110px"></label><button class="btn" data-act="add:${p.id}">${offer(p)?.stock?'Add to bag':wall?'Add room idea':'Add to quote'} ${icon('plus')}</button></div>
 <div class="flex"><a class="underline" href="${wa('Hello UV INTERIO, please share availability and pricing for '+p.name+' ('+p.id+').')}" target="_blank" rel="noopener" id="ask">Ask on WhatsApp ${icon('up')}</a><button class="underline" data-act="compare:${p.id}">Compare ${icon('plus')}</button></div>
 ${p.specs?details('Product specifications','<dl>'+Object.entries(p.specs).map(([k,v])=>'<dt><b>'+esc(k)+'</b></dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+(p.origin?'<p>Country of origin '+esc(p.origin)+'</p>':'')):''}
 ${details('What to check','<p>'+specific+'</p>')+details('Pickup, delivery & returns','<p>Ask for transport, installation and return terms in writing before paying. <a href="#help">See order help</a></p>')+details('Share this design','<p><button data-act="copy" class="underline">Copy link</button></p>')}
 </div></div><section class="pad sand">${heading('Similar styles','You may also like','View range','shop?cat='+p.category)}${grid(alt.slice(0,4))}</section>`
}


function studio(){
 const sets=[byCat('Panels'),RANGE.filter(light),byCat('Tables')], names=['Wall finish','Light','Table'];
 let ids=sets.map((a,j)=>a.find(p=>p.id===args.get('s'+j))?.id||['UVF-02','ST-14','ST-01'][j]);
 const count=sets.reduce((n,a)=>a.length*n,1);
 return `<section class="pad split"><div class="board">${ids.map(i=>`<a title="${lookup[i].name}" href="#item/${i}">${pic(lookup[i],true)}</a>`).join('')}</div><div class="info"><div class="kicker">Room Studio · ${count.toLocaleString('en-IN')} combinations</div><h1>Build a moodboard.</h1><p>Pair samples with lighting and furniture ideas. Open any image to see its source and budget. Some references are AI concepts.</p><div class="full">${sets.map((a,j)=>`<label>${names[j]}<select data-set="${j}">${a.map(x=>`<option value="${x.id}" ${x.id===ids[j]?'selected':''}>${x.name}</option>`).join('')}</select></label>`).join('')}</div><div class="flex"><button class="btn" data-act="board">Quote this look ${icon('bag')}</button><button class="btn out" data-act="wall">Try on a wall</button><button class="btn out" data-act="shuffle">Shuffle</button><button class="underline" data-act="copy">Copy link</button></div><small>One square foot of wall finish is included initially. Edit your wall area in the bag.</small></div></section>
 <section class="pad sand">${heading('Wall inspiration','The room gallery','All rooms','shop?cat=Walls')}${grid(byCat('Walls').slice(0,4))}</section>`
}
function visit(){return `<section class="pad split"><div class="info"><div class="kicker">Alwar Road · Tijara</div><h1>Visit the<br><i>showroom.</i></h1><h3>${SHOP.hours}</h3><p>${SHOP.address}, India<br>${call}</p><p>Call ahead for holiday hours and display availability. Bring a room photo, approximate dimensions and your shortlist.</p><div class="flex">${outside(maps,'Directions')+outside(wa(greet),'Ask for the pin','btn out')}</div><small>Maps uses the shop name and landmark. Confirm the entrance with our team.</small><button class="underline" data-act="question">Plan a visit or ask a question ${icon('arrow')}</button></div><div class="photo" style="aspect-ratio:1"><img src="showroom-front.webp" alt="UV Interio entrance near Jain Honda, Tijara"></div></section>${visitBlock()}`}
function about(){return `<section class="pad split"><div class="info"><div class="kicker">UV INTERIO · Our story</div><h1>Aapke Sapno<br><i>Ka Ghar.</i></h1><p>On Alwar Road in Tijara, we bring wall finishes and lighting into the same room. Hold a walnut sample under a warm pendant. Move it into daylight. That small change can decide a whole wall.</p><p>Explore PVC panels, WPC louvers, UV sheets, charcoal panels, jhoomars and decorative lighting. Use Room Studio to bring your ideas together before a visit.</p>${btn('Find the showroom','visit')}</div><div class="photo"><img src="showroom-interior.webp" alt="UV Interio showroom display"></div></section><section class="pad sand">${heading('Start with a surface','Explore real finishes','See panels','shop?cat=Panels')}${grid(byCat('Panels').slice(0,4))}</section>`}
function guide(){return `<section class="support pad"><div class="tag">Planning figures · 15 December 2026</div><h1>How we estimate</h1><p>Indicative category budgets are based on a small selection of listed Indian retail prices. We round the arithmetic mean to the nearest rupee. For fluted panels we use the midpoint of a published range.</p><p>These figures are independent of the designs pictured here. They are neither UV Interio sale prices nor market-wide averages. Confirm exact materials, quantities, taxes, freight and installation in a written quote.</p>
 ${Object.entries(GUIDES).map(([k,[n,values,url,src,u]])=>`<h3>${n} · ${money(avg({group:k}))} / ${u}</h3><p>${values.map(money).join(k==='panel'?' – ':' · ')}<br><a href="${url}" target="_blank" rel="noopener">${src} ↗</a></p>`).join('')}${btn('Browse collection')}</section>`}
function help(){return `<section class="support pad"><h1>Orders &amp; support</h1>${SHOP.api&&!localOnly?'<button class="btn" data-act="track">Track request or view quote</button>':''}<p>Call ${call} or message UV Interio between ${SHOP.hours}. For an existing order include the order reference and item code.</p>
 ${details('How do quotes work?','<p>Add products to your bag and check the quantities. Send the prepared message in WhatsApp. The team confirms availability, precise dimensions, prices and any taxes, freight or installation fees in writing. A quote request does not reserve stock.</p>')}
 ${details('Can I collect or arrange delivery?','<p>Ask for pickup in Tijara or send a PIN code for a delivery quote. Long panels, heavy fixtures and remote addresses need a transport check. Wait for a ready-for-collection message before you travel.</p>')}
 ${details('What about installation or a custom cut?','<p>Confirm measurements, surface preparation, fittings, labour and installation charges separately. Check custom work and cancellation terms before approving any cut.</p>')}
 ${details('Returns, damage and refunds','<p>Get the return period, warranty, return transport cost and refund process for the specific item in writing before purchase. If goods arrive damaged, incomplete or different from the order, retain the packaging if possible and contact the showroom. Include a photo if convenient. Consumer rights remain unaffected.</p>')}
 ${details('How do I change or cancel a request?','<p>Use your original conversation or call the showroom with your reference. Ask for written confirmation of the change and any amount to be refunded.</p>')}
 <div class="flex spaced">${outside(wa('Hello UV INTERIO, I need help with an order. Reference '),'Order help')+btn('Visit us','visit','btn out')}</div></section>`}
function privacy(){return `<section class="support pad"><h1>Privacy at UV Interio</h1><p>Your bag, saved designs, comparisons and recent designs are stored locally in this browser when available. No account is needed. Clearing them removes them from this device.</p><button data-act="forget" class="underline">Clear my local lists</button><p>When you open WhatsApp, the prepared message is passed to WhatsApp. Review it and press Send to contact the shop. Maps and external price sources have their own privacy practices.</p><p>If you use a connected showroom request form, the team receives the details you submit to respond, prepare a quote or manage a reservation. Avoid sending passwords, payment details or unnecessary personal information. For data questions or a deletion request call ${call}.</p>${btn('Order help','help')}</section>`}
function render(){
 if(pop.open)pop.close();
 const old=page, [path='',query='']=location.hash.slice(1).split('?');
 page=path||(location.pathname.match(/design-([A-Z0-9-]+)\.html$/)?.[1]?'item/'+location.pathname.match(/design-([A-Z0-9-]+)\.html$/)[1]:'')||({'about.html':'about','services.html':'shop','contact.html':'visit'}[location.pathname.split('/').pop()]||'home');
 page=({collections:'shop','panel-lab':'shop','lighting-edit':'shop',founder:'about',map:'visit',main:'home'})[page]||page;
 args=new URLSearchParams(query);if(path==='panel-lab')args.set('cat','Panels');if(path==='lighting-edit')args.set('cat','Jhoomars');
 const p=page.startsWith('item/')?lookup[page.split('/')[1]]:null;
 const func={shortlist,home,visit,about,shop,studio,help,guide,privacy};
 let title=({shortlist:'Shared shortlist',home:'Wall panels, jhoomars & lighting in Tijara',shop:'Collection',visit:'Visit the Tijara showroom',studio:'Room Studio',guide:'Price guide',help:'Order help',privacy:'Privacy',about:'Our story'})[page];
 document.title=(p?.name||title||'Design not found')+' | UV INTERIO';
 frame();main.innerHTML=p?.id?product(p):Object.hasOwn(func,page)?func[page]():'<div class="pad">'+empty('Design unavailable','Explore another finish or ask the showroom about the design code.')+'</div>';
 if(page==='shop'){
  $('#method').value=args.get('method')||'';$('#tone').value=args.get('tone')||'';$('#sort').value=args.get('sort')||'';shown=12;results();
 }
 if(!(old==='studio'&&page==='studio')){window.scrollTo(0,0);main.focus({preventScroll:true})}
}
function drawer(title,html,wide=false){
 pop.className=wide?'wide':'';pop.innerHTML=`<div class="row heading"><h3>${title}</h3>${ib('Close','close','close')}</div><div id="msg" role="status"></div>${html}`;
 if(!pop.open)pop.showModal();else $('button',pop)?.focus();pop.scrollTop=0;
}
function shortlist(){
 const codes=[...new Set((args.get('ids')||'').split(','))].filter(i=>Object.hasOwn(lookup,i)).slice(0,100);
 return intro('UV Interio','Shared shortlist','A read-only selection. Hearts save designs to this device.')+'<div class="pad">'+grid(codes.map(i=>lookup[i]))+'<br>'+btn('Explore all designs')+'</div>'
}
function savedList(){drawer('Saved designs',saved.size?Array.from(saved).map(i=>mini(lookup[i],like(lookup[i]))).join('')+'<div class="flex spaced"><button data-act="all" class="btn">Add all to quote</button><button data-act="shareList" class="underline">Share list</button><button data-act="print" class="underline">Print list</button></div>':empty('Save a favourite','Tap the heart beside any design to keep it here.'))}
function compareList(){
 drawer('Compare designs',compare.length?'<div class="compare">'+compare.map(i=>{let p=lookup[i];return `<article>${pic(p)}<h3 class="spaced">${p.name}</h3><p>${p.id} · ${p.source}</p><p>${p.details}</p><p>${price(p)}</p>${btn('Details',idOf(p),'underline')}<button class="spaced" data-act="uncompare:${i}">Remove</button></article>`}).join('')+'</div><p>Choose Compare on another design to add it here. Up to three at a time.</p><br>'+btn('Find another','shop'):empty('Choose a design','Open a design and use Compare.'),true)
}
function search(){
 drawer('Find a design',`<input aria-label="Search designs" class="full" type="search" id="query" placeholder="Try jhumar, झूमर, walnut or UVF-02"><div class="spaced" id="hits"></div>`);$('#query').focus();hits()
}
function hits(){
 let q=$('#query').value.trim(),a=q?RANGE.filter(p=>matches(p,q)):(recent.length?recent.map(x=>lookup[x]):['ST-14','UVF-02','ST-01','ST-10'].map(i=>lookup[i]));
 $('#hits').innerHTML='<div class="chips">'+cats.filter(c=>!q||norm(labels[c]).includes(norm(q))).map(c=>'<a class="chip" href="#shop?cat='+c+'">'+labels[c]+'</a>').join('')+'</div>'+`<span class="tag">${q?a.length+' results':recent.length?'Recently viewed':'Explore designs'}</span>`+a.slice(0,6).map(p=>mini(p)).join('')+'<br>'+btn(q?'See results':'All designs','shop?q='+encodeURIComponent(q));
}
function priceForLine(i){
 const p=lookup[i],a=offer(p),value=a?.price||avg(p);
 return (value?(a?'Subtotal ':'Estimate ')+money(value*bag[i]):'Quote required')+(a&&a.stock<bag[i]?' · Insufficient pickup stock':'')
}
function bagView(){
 const ids=bagIDs(),total=ids.reduce((n,i)=>n+(offer(lookup[i])?.price||avg(lookup[i]))*bag[i],0);
 const payable=ids.length&&ids.every(i=>offer(lookup[i])?.stock>=bag[i]);
 const sq=ids.filter(i=>unit(lookup[i])==='sq ft').reduce((sum,i)=>sum+bag[i],0);
 const recover=undo?'<button data-act="undo" class="underline">Undo last removal</button>':'';
 drawer('Your bag',recover+(ids.length?ids.map(i=>mini(lookup[i],ib('Remove '+lookup[i].name,'close','remove:'+i),`<div class="flex">${ib('Decrease','minus','dec:'+i)}<input aria-label="${lookup[i].name} quantity" data-line="${i}" type="number" min="1" max="100000" value="${bag[i]}">${ib('Increase','plus','inc:'+i)}<small>${unit(lookup[i])}</small></div><small>${priceForLine(i)}</small>${lookup[i].group==='panel'?'<button class="underline" data-act="swap:'+i+'">Change finish</button>':''}`)).join('')+`<div class="stack spaced"><div class="row"><b>${payable?'Pickup total':'Planning estimate'}</b><h3>${money(total)}</h3></div><p class="sub">${sq?'Total wall area '+sq+' sq ft. ':''}${payable?'Pay at the showroom after your reservation is confirmed.':'Only priced lines included. Based on category estimates, before freight or fitting. Confirm all costs and availability with the showroom.'}</p>
 ${payable?'<button class="btn" data-act="reserve">Reserve for pickup</button>':''}<button class="btn ${payable?'out':''}" data-act="quote">Request a quote ${icon('arrow')}</button><div class="flex"><button class="underline" data-act="print">Print list</button>${btn('Keep exploring','shop','underline')}</div></div>`:empty('Your bag is empty','Add a design to build a quote or reserve confirmed stock.')))
}
function message(mode){
 const form=$('#request');const a=Object.fromEntries(new FormData(form));
 let lines=mode==='question'?[]:bagIDs().map(i=>i+' '+lookup[i].name+' × '+bag[i]+' '+unit(lookup[i])+(lookup[i].source==='AI concept'?' (similar design)':''));
 return ['Namaste UV INTERIO! '+(mode==='question'?'I would like to plan a visit.':'Please confirm availability and send an itemised quote.'),...lines,a.name&&'Name — '+a.name,a.pin&&'PIN — '+a.pin,a.service,a.reply,a.preferred&&'Preferred time — '+a.preferred,a.notes].filter(Boolean).join('\n')
}
function request(mode){
 let reserve=mode==='reserve',online=Boolean(SHOP.api&&!localOnly);
 let lines=mode==='question'?[]:bagIDs().map(i=>({id:i,qty:bag[i],price:offer(lookup[i])?.price||0}));
 drawer(reserve?'Reserve for pickup':mode==='question'?'Plan a visit':'Request a quote',`<form id="request" class="stack"><p>${reserve?'Tijara pickup only. Reserve first and pay at pickup or online where available.':mode==='question'?'Ask the showroom to confirm a time before you travel.':'We’ll confirm the exact products, availability and total with you.'}</p>
 ${lines.length?'<div class="box">'+lines.map(l=>`<div>${lookup[l.id].name} · ${l.id} × ${l.qty} ${unit(lookup[l.id])}</div>`).join('')+(reserve?'<b>Total '+money(lines.reduce((s,l)=>s+l.qty*l.price,0))+'</b>':'')+'</div>':''}
 <label>Name ${online?'':'(optional)'}<input name="name" autocomplete="name" maxlength="60" ${online?'required':''}></label>
 ${online?'<label>Mobile number<input name="phone" type="tel" required maxlength="18" autocomplete="tel"></label>':''}
 ${reserve?'':'<div class="flex"><label>PIN code (optional)<input name="pin" inputmode="numeric" maxlength="6" pattern="[1-9][0-9]{5}"></label><label>Interested in<select name="service"><option>Showroom visit</option><option '+(mode==='quote'?'selected':'')+'>Materials only</option><option>Delivery estimate</option><option>Installation estimate</option><option>Measurement help</option><option>Sample viewing</option><option>Spare part request</option><option>Trade pricing</option></select></label></div>'}
 <details><summary>Contact preferences</summary><label>Reply by<select name="reply"><option>WhatsApp</option><option>Phone call</option></select></label><label>Preferred time<select name="preferred"><option value="">Any opening hour</option><option>9 AM to noon</option><option>Noon to 5 PM</option><option>5 PM to 9 PM</option></select></label></details>
 <label>Notes (optional)<textarea name="notes" rows="3" maxlength="450" placeholder="Room size, preferred time or questions"></textarea></label>
 <p class="sub">${online?'Submitting shares these details with UV Interio for this request.':'Review the message in WhatsApp and press Send there. Your request is not sent until then.'} <a href="#privacy">Privacy</a></p>
 <button type="submit" class="btn">${online?reserve?'Confirm pickup reservation':'Submit enquiry':'Continue to WhatsApp'} ${icon('up')}</button>
 ${!reserve?'<button type="button" class="underline" data-act="copytext">Copy request</button>':''}<p id="formstatus" role="status"></p></form>`);
 let form=$('#request');form.dataset.mode=mode;
 const key=crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint8Array(16))).join('');
 form.onsubmit=async e=>{
  e.preventDefault();const data=Object.fromEntries(new FormData(form)),send=$('button[type=submit]',form),status=$('#formstatus',form);
  if(!online&&wa(message(mode)).length>5000){status.textContent='Large list. Use Copy request and paste the text into WhatsApp to keep every line.';return}if(!online){window.open(wa(message(mode)),'_blank','noopener,noreferrer');status.textContent='If WhatsApp did not open, copy your request or call 98732 70573.';return}
  send.disabled=true;status.textContent='Submitting…';
  try{
   data.service=[data.service,data.reply,data.preferred].filter(Boolean).join(' · ');
   const res=await fetch(SHOP.api+'/requests',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,key,mode,lines}),signal:AbortSignal.timeout(12000)});
   let r=await res.json();if(!res.ok||!r.ref)throw Error(r.error||'Could not confirm. Retry with the same form.');
   if(reserve){bag={};undo=null;save('bag',bag);badges();for(const l of lines)if(settings[l.id])settings[l.id].stock-=l.qty}
   const paidOption=reserve&&SHOP.payment;
   drawer('Request received',`<div class="stack"><h2 style="overflow-wrap:anywhere">${esc(r.ref)}</h2><p>Private lookup code (keep safe)</p><code style="overflow-wrap:anywhere">${esc(key)}</code><button id="trackReceipt" class="underline">Track this request</button><p>Save this reference. Call during opening hours for an update. ${reserve?'Wait for confirmation before pickup.':''}</p>${lines.map(l=>'<div>'+l.id+' × '+l.qty+'</div>').join('')}${reserve?'<b>Pickup total '+money(r.total)+'</b>':''}${paidOption?'<button class="btn" id="pay-now">Pay online with Razorpay</button><p id="payment-state" role="status"></p>':''}${call}<button data-act="print" class="btn">Print receipt</button></div>`);$('#trackReceipt').onclick=()=>track(r.ref,key);if(paidOption)$('#pay-now').onclick=()=>launchPayment(r.ref,key,r.total);
  }catch(e){status.textContent=e.message+' Check with the showroom if unsure. Your details are still here.';send.disabled=false}
 }
}


async function copy(text){
 try{await navigator.clipboard.writeText(text);notice('Copied')}catch{let e=document.createElement('textarea');e.value=text;e.className='full';e.setAttribute('aria-label','Copy this text');(pop.open?$('#msg'):main).prepend(e);e.select()}
}
function setLine(id,n){if(!lookup[id])return;if(n===0){undo=[id,bag[id]];delete bag[id]}else{bag[id]=Math.min(100000,Math.max(1,Math.round(Number(n)||1)))}save('bag',bag);badges()}
function mix(random=false){
 let params=new URLSearchParams();
 document.querySelectorAll('[data-set]').forEach(el=>params.set('s'+el.dataset.set,random?el.options[Math.floor(Math.random()*el.length)].value:el.value));
 location.hash='studio?'+params
}
document.addEventListener('click',e=>{
 let productLink=e.target.closest('a[href^="design-"]');
 if(productLink&&!(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)){
  e.preventDefault();if(pop.open)pop.close();
  location.hash='item/'+productLink.getAttribute('href').slice(7,-5);return
 }
 let link=e.target.closest('a[href^="#"]');
 if(link){if(pop.open)pop.close();if(link.hash==='#main'){e.preventDefault();main.focus();return}if(location.hash===link.hash){e.preventDefault();window.scrollTo(0,0)}return}
 let button=e.target.closest('[data-act]');if(!button)return;
 let [action,id]=button.dataset.act.split(':'),p=lookup[id];
 switch(action){
 case 'track':track();break;
 case 'close':pop.close();break;
 case 'menu':drawer('Menu','<nav class="drawerlinks"><a href="#home">Home</a><a href="#shop">Collection</a><a href="#studio">Room Studio</a><a href="#about">Our story</a><a href="#visit">Showroom</a><a href="#guide">Price guide</a><a href="#help">Help</a></nav><br>'+call);break;
 case 'next':case 'prev':heroIndex=(heroIndex+(action==='next'?1:2))%3;$('.hero').innerHTML=scene();$('.hero [data-act="'+action+'"]').focus({preventScroll:true});break;
 case 'search':search();break;
 case 'save':if(saved.has(id))saved.delete(id);else saved.add(id);save('saved',[...saved]);badges();document.querySelectorAll('[data-act="save:'+id+'"]').forEach(b=>b.outerHTML=like(p));if(pop.open)savedList();else notice(saved.has(id)?'Saved to favourites':'Removed from favourites');break;
 case 'shareList':copy(location.protocol==='file:'?Array.from(saved).map(i=>i+' · '+lookup[i].name).join('\n'):location.href.split('#')[0]+'#shortlist?ids='+[...saved].join(','));break;
 case 'saved':savedList();break;
 case 'reset':args=new URLSearchParams();$('#method').value=$('#tone').value=$('#sort').value=$('#find').value='';results(true);break;
 case 'cat':args.set('cat',id);$('#tone').value='';results(true);break;
 case 'more':shown+=12;results();break;
 case 'add':if(!$('#qty').value||!$('#qty').reportValidity()){notice('Enter a whole quantity above zero.');return}setLine(id,(bag[id]||0)+Number($('#qty').value));bagView();break;
 case 'all':saved.forEach(i=>setLine(i,bag[i]||1));bagView();break;
 case 'inc':case 'dec':case 'remove':setLine(id,action==='remove'?0:bag[id]+(action==='inc'?1:-1));bagView();break;
 case 'swap':drawer('Change finish','<div class="stack">'+byCat('Panels').filter(x=>x.id!==id).map(x=>mini(x,'<button class="underline" data-act="replace:'+id+','+x.id+'">Use</button>')).join('')+'</div>');break;
 case 'replace':{let [from,to]=id.split(',');setLine(to,(bag[to]||0)+bag[from]);setLine(from,0);undo=null;bagView();break}
 case 'bag':bagView();break;
 case 'undo':if(undo)setLine(...undo);undo=null;bagView();break;
 case 'board':document.querySelectorAll('[data-set]').forEach(s=>setLine(s.value,bag[s.value]||1));bagView();break;
 case 'wall':previewWall(id||$('[data-set]').value);break;
 case 'plan':wallPlanner(p);break;
 case 'shuffle':mix(true);break;
 case 'compare':if(!compare.includes(id)){if(compare.length>=3){compareList();notice('Remove a design to add another.');return}compare.push(id)}save('compare',compare);compareList();break;
 case 'uncompare':compare=compare.filter(x=>x!==id);save('compare',compare);compareList();break;
 case 'zoom':drawer(p.name,'<button class="zoom full" data-act="enlarge" aria-label="Toggle zoom">'+pic(p,true)+'</button>',true);break;
 case 'enlarge':$('.zoom .pic').classList.toggle('big');break;
 case 'quote':case 'reserve':case 'question':request(action);break;
 case 'copy':if(page.startsWith('item/')&&location.protocol!=='file:'){copy(new URL('design-'+lastCode+'.html',location.href).href);break}copy(location.protocol==='file:'?'https://www.uvinterio.com/'+location.hash:location.href);break;
 case 'copytext':copy(message($('#request').dataset.mode));break;
 case 'print':window.print();break;
 case 'forget':drawer('Clear this device?','<p>This removes your bag, favourites, recent views and comparisons.</p><button class="btn spaced" data-act="confirmclear">Clear lists</button>');break;
 case 'confirmclear':saved.clear();bag={};recent=[];compare=[];undo=null;for(let k of ['bag','saved','recent','compare'])save(k,k==='bag'?{}:[]);pop.close();badges();notice('Lists cleared');break;
 }
});
document.addEventListener('input',e=>{
 const t=e.target;if(t.id==='query')hits();if(t.id==='find')results(true);
 if(['width','height','units'].includes(t.id))measureChange();
 if(['qty','width','height','units'].includes(t.id)&&$('#ask'))$('#ask').href=wa('Please confirm availability and pricing for '+lookup[lastCode].name+' ('+lastCode+'), '+$('#qty').value+' '+unit(lookup[lastCode])+'.')
});
document.addEventListener('change',e=>{
 let t=e.target;if(t.id==='tone'||t.id==='sort'||t.id==='method')results(true);
 if(t.dataset.line){setLine(t.dataset.line,+t.value||1);bagView()}
 if(t.hasAttribute('data-set'))mix()
});
document.addEventListener('keydown',e=>{if(e.key==='Enter'&&e.target.id==='query'){location.hash='shop?q='+encodeURIComponent(e.target.value);pop.close()}});
pop.addEventListener('click',e=>{if(e.target===pop&&e.clientX<pop.getBoundingClientRect().left)pop.close()});
window.addEventListener('hashchange',render);
async function start(){
 if(SHOP.api)try{
  let response=await fetch(SHOP.api+'/offers',{signal:AbortSignal.timeout(5000)});if(!response.ok)throw Error();settings=await response.json()
 }catch{localOnly=true}
 render()
}
start()

