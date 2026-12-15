// Offline tool. Only import owned/licensed photographs. Never sets offers live.
import {readFileSync,existsSync,writeFileSync,mkdirSync,copyFileSync,statSync} from 'node:fs';
import {join,basename} from 'node:path';
import './range.js';
import './guides.js';
const [,,file,folder,apply]=process.argv;
const stop=(ok,msg)=>{if(!ok)throw Error(msg)};
const ids=new Set(RANGE.map(p=>p.id)), names=new Set(RANGE.map(p=>p.name.toLowerCase()));
if(file){
 const input=JSON.parse(readFileSync(file,'utf8'));
 stop(Array.isArray(input)&&input.length>0,'Supply an array');
 const allowed={Panels:['panel'],Jhoomars:['chandelier'],Pendants:['pendant'],Lamps:['lamp','wall'],Tables:['coffee','side']};
 for(const row of input){
  const {id,name,category,details,image,group,tone='',specs={},origin=''}=row;
  stop(/^[A-Z][A-Z0-9-]{2,24}$/.test(id)&&!ids.has(id),'Invalid or repeated ID '+id);
  stop(Object.hasOwn(allowed,category)&&allowed[category].includes(group),'Category or group mismatch '+id);
  stop([name,details,tone,origin].every(s=>typeof s==='string'&&!/[<>"&\x00-\x1f]/.test(s))&&name.trim()&&name.length<80&&details.length<180&&!names.has(name.toLowerCase()),'Check name and text '+id);
  stop(image===id+'.webp'&&basename(image)===image,'Photo must be named '+id+'.webp');
  const path=join(folder,image);
  stop(existsSync(path)&&statSync(path).size<1200000,'Supply an optimised photo under 1.2 MB for '+id);
  const header=readFileSync(path).subarray(0,12);stop(header.toString('ascii',0,4)==='RIFF'&&header.toString('ascii',8)==='WEBP','Check WebP format');
  stop(row.approved===true&&row.imageRights===true&&typeof specs==='object'&&Object.keys(specs).length>0&&Object.entries(specs).every(([k,v])=>k&&typeof v==='string'&&v.length<=250),'Verify specs and image rights '+id);
  ids.add(id);names.add(name.toLowerCase());RANGE.push({id,name,category,details,group,tone,origin,specs,image:'products/'+image,source:'Supplier reference'})
 }
 console.log('Validated',input.length,'new listings.',RANGE.length,'total.');
 if(apply!=='--apply'){console.log('Preview only. No files changed.');process.exit(0)}
 mkdirSync('products',{recursive:true});
 for(const row of input)copyFileSync(join(folder,row.image),join('products',row.image));
 writeFileSync('range.js','globalThis.RANGE = '+JSON.stringify(RANGE,null,1)+';\n');
}
// Refresh indexable public pages, links and fallback copy.
const encode=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const root='https://www.uvinterio.com/';
const template=readFileSync('index.html','utf8');
const script=template.slice(template.indexOf('<dialog'));
const pages=['','about.html','contact.html','services.html'];
function meta(f,title,desc,img='amber.webp'){
 return `<!doctype html><html lang="en-IN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${encode(title)} | UV INTERIO</title><meta name="description" content="${encode(desc)}"><link rel="canonical" href="${root+f}"><meta property="og:title" content="${encode(title)} · UV INTERIO"><meta property="og:image" content="${root+img}"><link rel="stylesheet" href="atelier.css"><link rel="icon" href="atelier.svg"></head><body><a href="#main" class="skip">Skip to content</a><header></header><main id="main" tabindex="-1"><div class="pad stack"><a href="index.html">UV INTERIO</a><h1>${encode(title)}</h1><p>${encode(desc)}</p>`
}
const close=`<a href="services.html">Browse all designs</a><a href="tel:+919873270573">Call 98732 70573</a></div></main><footer></footer>${script}`;
for (let p of RANGE){
 let f='design-'+p.id+'.html';pages.push(f);
 let desc=p.details+' · '+p.source+' · '+p.id+'. Ask for a quote in Tijara.';
 const img=typeof p.image==='number'?'amber.webp':p.image;
 writeFileSync(f,meta(f,p.name,desc,img)+`<a href="https://wa.me/919873270573?text=${encodeURIComponent('Please quote '+p.id+' '+p.name)}">Ask on WhatsApp</a>`+close);
}
for(const [f,title,desc,img] of [
 ['services.html','Wall finishes, lighting and furniture ideas','Explore wall panels, jhoomars, pendants and furniture inspiration in Tijara.','amber.webp'],
 ['contact.html','Visit UV INTERIO in Tijara','Near Jain Honda, Alwar Road, Tijara, Rajasthan. 9 AM to 9 PM. Call 98732 70573 to confirm availability.','showroom-front.webp'],
 ['about.html','Our showroom','Compare fluted panels, UV sheets and designer lighting together at the UV INTERIO showroom in Tijara.','showroom-wide.webp']
]){
 writeFileSync(f,meta(f,title,desc,img)+(f==='services.html'?RANGE.map(p=>`<a href="design-${p.id}.html">${encode(p.name)}</a>`).join(''):'')+close)
}
writeFileSync('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+pages.map(p=>'<url><loc>'+root+p+'</loc></url>').join('')+'</urlset>');
writeFileSync('robots.txt','User-agent: *\nAllow: /\nSitemap: '+root+'sitemap.xml\n');
console.log('Generated',pages.length,'public page entries');
