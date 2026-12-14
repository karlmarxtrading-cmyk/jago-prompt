'use strict';
(() => {
 const {tr,get,prefs,locales}=Jago,root=document.documentElement.dataset.root,la=document.documentElement.lang;
 const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];
 const global=!!$('#global-query'),input=$(global?'#global-query':'#query'),results=$(global?'#global-results':'#results'),count=$(global?'#global-count':'#results-count'),pageSize=24;
 const fields=all('[data-filter]');
 let entries=[],loaded=false,pageNo=1,waiting=false,changed=false;
 const ready=()=>{waiting=false;results.removeAttribute('aria-busy');};
 function refresh(){
   if(loaded){pageNo=1;render(true);}
   else changed=true;
 }
 const normalize=s=>s.toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
 const sets=['kamera camera','gambar image photo foto','video film','belajar learning learn','cahaya lighting light','suara audio sound voice','aturan rules rule','pendidikan education teaching','pencarian search retrieval','matematika mathematics math','latihan exercise practice','logika logic','data privacy privasi','soal problems questions','visualisasi visualization'];
 function aliases(word){return new Set([word,...sets.filter(s=>s.split(' ').includes(word)).flatMap(s=>s.split(' '))]);}
 function state(){
   const p=new URLSearchParams(location.search);input.value=p.get('q')||'';
   for(const f of fields)if(f.type==='checkbox')f.checked=p.get(f.dataset.filter)==='1';else f.value=p.get(f.dataset.filter)||'';
   pageNo=Math.max(1,Number.parseInt(p.get('p')||results.dataset.initial||'1',10)||1);
 }
 function sync(){
   const u=new URL(location.href);const keys=['q','p',...fields.map(f=>f.dataset.filter)];keys.forEach(k=>u.searchParams.delete(k));
   if(input.value.trim())u.searchParams.set('q',input.value.trim());
   for(const f of fields){const val=f.type==='checkbox'?(f.checked?'1':''):f.value;if(val)u.searchParams.set(f.dataset.filter,val);}
   if(pageNo!==1||Number(results.dataset.initial)>1)u.searchParams.set('p',String(pageNo));history.replaceState(null,'',u);locales();
 }
 const make=(tag,cls='',str='')=>{const n=document.createElement(tag);if(cls)n.className=cls;n.textContent=str;return n;};
 function button(text,handler){const b=make('button','btn btn-ghost btn-sm',text);b.type='button';b.addEventListener('click',handler);return b;}
 function display(rows){
   results.replaceChildren();
   for(const r of rows){
    const el=make('article','card'),ey=make('span','category',r.id.includes(':')||r.id.startsWith('term-')?r.label:r.id+' · '+r.label),h=make('h3'),a=make('a','',r.t);a.href=root+r.url;h.append(a);el.append(ey,h);
    if(r.check){el.append(make('p','small',r.check));el.append(make('span','source',r.evidence));const actions=make('div','actions');const cp=make('button','btn btn-ghost btn-sm',r.copyLabel||tr('Salin asli','Copy original'));cp.type='button';cp.dataset.cardcopy=r.id;cp.dataset.raw=r.original;const fav=make('button','btn btn-ghost btn-sm');fav.type='button';fav.dataset.fav=r.id;actions.append(cp,fav);el.append(actions);}
    results.append(el);
   }
   prefs();
 }
 function render(updateURL=false){
   if(!loaded)return;
   const query=normalize(input.value),tokens=query?query.split(' ').map(aliases):[];
   let ranked=[];
   const filters=Object.fromEntries(fields.map(f=>[f.dataset.filter,f.type==='checkbox'?f.checked:f.value]));
   for(const item of entries){
    if(filters.saved&&get('fav.'+item.id)!=='1')continue;
    if(['cat','level','kind','media','collection'].some(k=>filters[k]&&filters[k]!==item[k]))continue;
    if(tokens.some(set=>![...set].some(w=>item.searchable.includes(w))))continue;
    let score=0;if(query){if(normalize(item.id)===query)score=100;else if(item.normalTitle===query)score=80;else if(item.normalTitle.startsWith(query))score=50;else if(item.normalTitle.includes(query))score=30;else if(tokens.some(s=>[...s].some(w=>item.normalTitle.includes(w))))score=10;}
    ranked.push({item,score});
   }
   if(filters.sort==='title')ranked.sort((a,b)=>a.item.t.localeCompare(b.item.t,la));else if(filters.sort!=='collection')ranked.sort((a,b)=>b.score-a.score);
   const total=ranked.length,max=Math.max(1,Math.ceil(total/pageSize));pageNo=Math.min(pageNo,max);
   if(updateURL)sync();
   count.textContent=total?total+' '+tr('hasil',total===1?'result':'results')+' · '+tr('Halaman','Page')+' '+pageNo+' / '+max:tr('Tidak ada hasil. Coba kata lain atau hapus filter.','No results. Try another term or reset the filters.');
   display(ranked.slice((pageNo-1)*pageSize,pageNo*pageSize).map(x=>x.item));
   let nav=$('#pagination');if(!nav){nav=make('nav','pager');nav.id='pagination';nav.setAttribute('aria-label',tr('Halaman hasil','Result pages'));results.after(nav);}
   nav.replaceChildren();
   const turn=n=>{pageNo=n;render(true);count.scrollIntoView({block:'center'});count.tabIndex=-1;count.focus({preventScroll:true});};
   if(pageNo>1)nav.append(button(tr('← Sebelumnya','← Previous'),()=>turn(pageNo-1)));
   if(max>1)nav.append(make('span','small',pageNo+' / '+max));
   if(pageNo<max)nav.append(button(tr('Selanjutnya →','Next →'),()=>turn(pageNo+1)));
   if(!total&&global)nav.append(button(tr('Hapus pencarian','Clear search'),()=>{input.value='';pageNo=1;render(true);input.focus();}));
 }
 async function load(){
  if(waiting)return;
  waiting=true;
  results.setAttribute('aria-busy','true');
  count.textContent=tr('Menyiapkan pencarian…','Preparing search…');
  try{
   const groups=['practical','genmedia','extension',...(global?['topics']:[])];
   const parts=await Promise.all(groups.map(async c=>{const r=await fetch(root+'data/search/'+la+'-'+c+'.json');if(!r.ok)throw Error();return await r.json();}));
   entries=parts.flat();entries.forEach(v=>{v.normalTitle=normalize(v.t);v.searchable=normalize(v.id+' '+v.t+' '+v.terms);});loaded=true;ready();if(changed)pageNo=1;render(changed);
  }catch{ready();count.textContent=tr('Indeks belum tersedia. Coba lagi atau gunakan tautan halaman statis.','The index could not be loaded. Retry or use the static page links.');count.append(' ',button(tr('Coba lagi','Retry'),load));}
 }
 state();let timer;input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(refresh,110);});
 fields.forEach(f=>f.addEventListener('change',refresh));
 $('#reset-filter')?.addEventListener('click',()=>{input.value='';fields.forEach(f=>{if(f.type==='checkbox')f.checked=false;else f.value='';});refresh();input.focus();});
 window.addEventListener('popstate',()=>{state();render();});document.addEventListener('jp-preferences',()=>{if(fields.some(f=>f.dataset.filter==='saved'&&f.checked))render();});load();
})();
