import {BRAND_PRODUCT_CARDS,validBrandProduct} from '/brand-product-cards.mjs';
import {WALMART_PRODUCTS} from '/walmart-card.mjs';
import {hardware} from './hardware.mjs';
import {mountCardActions} from '/quanta-card-actions.mjs?v=20261030-live-share1';
import {picks,estimate,money,directories} from './compare.mjs';
const $=id=>document.getElementById(id);
// December 18 checks: unavailable photo, retired SKU, and unconfirmed listing.
const unavailable=new Set(['pepe-brooke','levis-501-dark','carhartt-dearborn-black']);
const products=[...hardware,...picks,...BRAND_PRODUCT_CARDS.filter(p=>validBrandProduct(p)&&!unavailable.has(p.id)),
 ...WALMART_PRODUCTS.map(p=>({...p,title:p.name,brand:'Walmart',region:'US'}))];
if(window.self!==window.top && new URLSearchParams(location.search).has('embedded')){
 document.querySelector('header').hidden=true;
}
const icon=url=>'https://www.google.com/s2/favicons?sz=128&domain='+encodeURIComponent(new URL(url).hostname);
for(const [name,url] of [['Carhartt','https://www.carhartt.com/'],['Shop LC','https://www.shoplc.com/'],['Maurices','https://www.maurices.com/'],['RadioShack','https://www.radioshack.com/'],["Spencer’s",'https://www.spencersonline.com/']]){
 const a=document.createElement('a'),img=new Image();
 a.href=url;a.target='_blank';a.rel='noopener noreferrer';
 img.alt='';img.src=icon(url);img.onerror=()=>img.remove();
 a.append(img,name+' ↗');$('more').append(a);
}
for(const [title,url] of directories){
 const a=document.createElement('a');
 a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=title+' ↗';
 $('catalogs').append(a);
}
function budget(){
 const input=$('limit');
 return input.value!==''&&input.validity.valid?Math.round(input.valueAsNumber*100):null;
}
const key='qp:mall:list:v1';
let saved=[];
try{
 const ids=JSON.parse(localStorage.getItem(key)||'[]');
 if(Array.isArray(ids))saved=products.filter(p=>ids.includes(p.id));
}catch{}
function review(){
 $('count').textContent='Review list ('+saved.length+')';
 const amounts=saved.map(p=>estimate(p)).filter(x=>x!==null);
 const sum=amounts.reduce((a,b)=>a+b,0);
 const missing=saved.length-amounts.length;
 const cap=budget();
 $('total').textContent=!saved.length?'':[
  'Estimated subtotal '+money(sum)+' before tax and delivery.',
  missing?missing+' unpriced item(s) excluded.':'',
  cap===null?'':sum>cap?money(sum-cap)+' over budget.':missing?'Full total unknown.':money(cap-sum)+' left before fees.'
 ].join(' ');
 $('list').replaceChildren();
 if(!saved.length)$('list').textContent='Your shopping list is empty.';
 for(const p of saved){
  const row=document.createElement('div'),link=document.createElement('a'),remove=document.createElement('button');
  row.className='row';
  link.href=p.url;link.target='_blank';link.rel='noopener noreferrer';
  link.textContent=[p.brand,p.title,p.variant,estimate(p)!==null?money(p.cents):null].filter(Boolean).join(' · ')+' ↗';
  remove.textContent='Remove';remove.onclick=()=>toggle(p);
  row.append(link,remove);$('list').append(row);
 }
}
function toggle(p){
 saved=saved.includes(p)?saved.filter(x=>x!==p):[...saved,p];
 try{localStorage.setItem(key,JSON.stringify(saved.map(x=>x.id)))}
 catch{$('storage').textContent='This list is available only until you leave the page.'}
 review();show(index);
}
let items=[],index=0;
function show(i){
 $('product').hidden=!items.length;
 if(!items.length){
  for(const button of $('activities').children)button.setAttribute('aria-pressed','false');
  $('status').textContent='No products found. Try another store or search.';return}
 index=(i+items.length)%items.length;
 const p=items[index];
 $('status').textContent=(index+1)+' of '+items.length+' items';
 $('name').textContent=p.title;
 $('variant').textContent=p.sku ? p.variant+' · '+p.sku : '';
 $('actions').replaceChildren();
 if(p.sku||p.group){
  const bar=mountCardActions($('actions'),{...p,name:p.brand+' '+p.title+' '+(p.variant||''),
   route:'/shopping-mall/?item='+encodeURIComponent(p.id)},
   {showPreview:false,showOriginal:false,showSearch:false});
  if(window.self!==window.top)bar.querySelector('[data-action=build]')?.remove();
 }
 for(const button of $('activities').children)button.setAttribute('aria-pressed',String(button.dataset.id===p.id));
 $('brand').textContent=p.brand+' · '+p.region;
 $('description').textContent=p.description;
 $('merchant').href=p.url;
 $('add').textContent=saved.includes(p)?'Remove from list':'Add to list';
 $('add').onclick=()=>toggle(p);
 $('logo').hidden=false;
 $('logo').src=icon(p.url);
 $('offer').hidden=!p.group;
 const price=estimate(p);
 $('amount').textContent=price===null?'Check price':money(price);
 $('asof').textContent=price===null?'Price needs an update':'US estimate · '+p.observed+' · before tax & shipping';
 $('merchant').textContent=p.group?'View at '+p.brand+' ↗':'Check price ↗';
 $('alternatives').replaceChildren();
 if(p.group)for(const other of items.filter(x=>x!==p&&x.group===p.group)){
  const btn=document.createElement('button');
  btn.textContent=other.brand+' · '+other.title+(estimate(other)!==null?' · '+money(other.cents):'');
  btn.onclick=()=>{show(items.indexOf(other));$('merchant').focus({preventScroll:true})};
  $('alternatives').append(btn);
 }
 $('photo').hidden=!p.image;$('unavailable').hidden=true;
 if(p.image){
 $('photo').alt=p.title;$('photo').src=p.image;}else $('photo').removeAttribute('src');
 $('prev').disabled=$('next').disabled=items.length<2;
}
$('logo').onerror=()=>{$('logo').hidden=true};
$('photo').onerror=()=>{$('unavailable').hidden=false;$('photo').hidden=true};
function filter(){
 const term=$('query').value.trim().toLowerCase();
 const mode=$('lane').value,cap=budget();
 review();
 items=products.filter(p=>{
  if(!mode)return true;
  if(mode==='compare')return p.group&&picks.some(x=>x.group===p.group&&x.brand!==p.brand);
  const amount=estimate(p);
  return cap!==null&&amount!==null&&(mode==='limit'?amount<=cap:amount>cap);
 }).filter(p=>(!$('store').value||p.brand===$('store').value)&&
  [p.brand,p.title,p.description,p.category,p.sku,p.variant,p.activity].join(' ').toLowerCase().includes(term));
 show(0);
 if(!items.length&&['limit','plan'].includes(mode))$('status').textContent=cap===null?
  'Enter a valid budget.':'No matching recent estimates. Try All products for store prices.';

}
for(const brand of new Set(products.map(p=>p.brand)))$('store').add(new Option(brand,brand));
$('lane').onchange=$('limit').oninput=$('query').oninput=$('store').onchange=filter;
$('prev').onclick=()=>show(index-1);
$('next').onclick=()=>show(index+1);
let start;
$('photo').onpointerdown=e=>{start=e;e.target.setPointerCapture(e.pointerId)};
$('photo').onpointercancel=()=>{start=null};
$('photo').onpointerup=e=>{
 if(!start||e.pointerId!==start.pointerId)return;
 const delta=e.clientX-start.clientX;
 if(Math.abs(delta)>Math.max(50,Math.abs(e.clientY-start.clientY)*1.5))show(index+(delta<0?1:-1));
 start=null;
};
for(const p of hardware){
 const button=document.createElement('button');
 button.textContent=p.activity;
 button.dataset.id=p.id;
 button.onclick=()=>{
  $('lane').value='';$('query').value='';$('store').value='';
  items=products;show(items.indexOf(p));
 };
 $('activities').append(button);
}
review();filter();
const requested=new URLSearchParams(location.search).get('item');
const selected=items.findIndex(p=>p.id===requested);
if(selected>=0)show(selected);
// Recheck on return from a merchant tab without resetting the selected product.
let lastPrices=picks.map(p=>estimate(p)).join();
function refreshEstimates(){
 const prices=picks.map(p=>estimate(p)).join();
 if(prices===lastPrices)return;
 lastPrices=prices;
 const selected=items[index];
 filter();
 if(items.includes(selected))show(items.indexOf(selected));
}
window.addEventListener('pageshow',refreshEstimates);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshEstimates()});
setInterval(refreshEstimates,60000);
