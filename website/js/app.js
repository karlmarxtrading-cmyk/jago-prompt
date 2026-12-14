'use strict';
(() => {
 const root=document.documentElement, english=root.lang==='en', tr=(id,en)=>english?en:id;
 const $=(s,el=document)=>el.querySelector(s);
 const $$=(s,el=document)=>[...el.querySelectorAll(s)];
 const memory=new Map();
 const transferKey='jp.language-transfer';
 const discardTransfer=()=>{try{sessionStorage.removeItem(transferKey);}catch{}};
 let available=true, opt=false;
 function savingEnabled(){
   if(!available)return false;
   try{opt=localStorage.getItem('jp.store')!=='off';return opt;}
   catch{available=false;return false;}
 }
 if(savingEnabled())try{localStorage.setItem('jp.probe','1');localStorage.removeItem('jp.probe');}catch{available=false;}
 function get(key){
   if(available && opt) {try{return localStorage.getItem('jp.'+key);}catch{available=false;}}
   return memory.get(key)??null;
 }
 function put(key,value){
   if(value===null) memory.delete(key);else memory.set(key,value);
   if(savingEnabled()){try{if(value===null)localStorage.removeItem('jp.'+key);else localStorage.setItem('jp.'+key,value);}catch{available=false;}}
 }
 let timer;
 function announce(t){const n=$('#toast');n.textContent=t;clearTimeout(timer);timer=setTimeout(()=>{n.textContent='';},4400);}
 function manualCopy(text){
   const el=document.createElement('textarea');el.value=text;el.readOnly=true;el.setAttribute('aria-label',tr('Teks untuk disalin manual','Text for manual copying'));
   const dialog=document.createElement('dialog'),title=document.createElement('p'),close=document.createElement('button');close.className='btn btn-ghost';close.textContent=tr('Tutup','Close');
   title.textContent=tr('Pilih teks lalu gunakan perintah Salin pada perangkat Anda.','Select the text and use your device’s Copy command.');dialog.setAttribute('aria-label',tr('Salin manual','Manual copy'));dialog.append(title,el,close);document.body.append(dialog);
   const previous=document.activeElement;dialog.showModal();el.focus();el.select();
   dialog.addEventListener('close',()=>{dialog.remove();previous?.focus();},{once:true});close.addEventListener('click',()=>dialog.close());
 }
 async function copy(text){
   if(!text)return;
   try{if(!navigator.clipboard?.writeText)throw new Error();await navigator.clipboard.writeText(text);}
   catch{
     const old=document.activeElement,area=document.createElement('textarea');area.value=text;area.className='sr-only';area.readOnly=true;area.setAttribute('aria-label',tr('Teks yang disalin','Text to copy'));document.body.append(area);area.focus();area.select();
     let ok=false;try{ok=document.execCommand('copy')===true;}catch{}area.remove();old?.focus();
     if(!ok){manualCopy(text);return;}
   }
   announce(tr('Teks disalin.','Text copied.'));
 }
 function prefs(){
   $$('[data-fav]').forEach(b=>{const yes=get('fav.'+b.dataset.fav)==='1';b.setAttribute('aria-pressed',String(yes));b.textContent=yes?tr('Tersimpan','Bookmarked'):tr('Simpan','Bookmark');});
   $$('[data-complete]').forEach(b=>{const yes=get('done.'+b.dataset.complete)==='1';b.setAttribute('aria-pressed',String(yes));b.textContent=yes?tr('Selesai ✓','Completed ✓'):tr('Tandai selesai','Mark complete');});
   $$('[data-done-for]').forEach(n=>{n.textContent=get('done.'+n.dataset.doneFor)==='1'?tr('Selesai','Completed'):'';});
   $$('[data-progress-total]').forEach(n=>{const total=$$('[data-done-for]').filter(x=>get('done.'+x.dataset.doneFor)==='1').length;n.textContent=tr('Bab selesai pada perangkat ini','Chapters completed on this device')+' · '+total+' / '+$$('[data-done-for]').length;});
 }
 function locales(){
   $$('[data-locale]').forEach(a=>{const u=new URL(a.href);u.search=location.search;u.hash=location.hash;a.href=u.href;});
 }
 const menu=$('.main-nav'),menuBtn=$('.menu-toggle');
 function closeMenu(focus=false){menu.classList.remove('is-open');menuBtn.setAttribute('aria-expanded','false');if(focus)menuBtn.focus();}
 menuBtn.addEventListener('click',()=>{const open=!menu.classList.contains('is-open');menu.classList.toggle('is-open',open);menuBtn.setAttribute('aria-expanded',String(open));if(open)$('a',menu)?.focus();});
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.classList.contains('is-open'))closeMenu(true);});
 // A fixed mobile menu must never obscure the next keyboard target.
 document.addEventListener('focusin',e=>{
   if(menu.classList.contains('is-open') && !menu.contains(e.target) && e.target!==menuBtn)closeMenu();
 });
 document.addEventListener('click',e=>{if(!e.target.closest('.site-header'))closeMenu();});
 window.addEventListener('resize',()=>{if(window.innerWidth>1080)closeMenu();});
 window.addEventListener('hashchange',locales);window.addEventListener('popstate',locales);window.addEventListener('storage',e=>{
   if(e.key===null||e.key==='jp.store'){if(!savingEnabled())discardTransfer();}
   if(e.key===null)memory.clear();
   prefs();
 });
 document.addEventListener('click',async e=>{
   const b=e.target.closest('button');
   if(!b || b.disabled)return;
   if(b.dataset.copy)await copy(document.getElementById(b.dataset.copy)?.textContent??'');
   if(b.dataset.cardcopy && b.dataset.raw!==undefined){await copy(b.dataset.raw);}
   else if(b.dataset.cardcopy){
     try{const res=await fetch(new URL(root.dataset.root+'data/original/'+encodeURIComponent(b.dataset.cardcopy)+'.txt',document.baseURI));if(!res.ok)throw new Error();await copy(await res.text());}
     catch{announce(tr('Teks belum dapat dimuat. Buka halaman detail untuk menyalinnya.','The text could not be loaded. Open the detail page to copy it.'));}
   }
   for(const [attr,prefix] of [['fav','fav.'],['complete','done.']]){
     if(!b.dataset[attr])continue;
     const k=prefix+b.dataset[attr];put(k,get(k)==='1'?null:'1');prefs();
     if(!available||!opt)announce(tr('Disimpan hanya selama halaman ini terbuka.','Kept for this page session only.'));
     document.dispatchEvent(new Event('jp-preferences'));
   }
 });
 const edit=$('#edit-base');
 if(edit){
   const update=()=>{
     let value=edit.value;const fields=$$('[data-token]'),missing=[];
     const values=new Map();
     for(const input of fields){
       const token=input.dataset.token,needed=value.includes(token);
       const invalid=needed && !input.value.trim();
       input.required=needed;input.setAttribute('aria-invalid',String(invalid));
       if(invalid)input.setAttribute('aria-describedby','missing');else input.removeAttribute('aria-describedby');
       if(needed&&!input.value.trim())missing.push(token);
       if(needed&&input.value.trim())values.set(token,input.value);
     }
     // One pass ensures literal replacement, including $&, angle brackets and tokens typed inside values.
     if(values.size){const tokens=[...values.keys()].sort((a,b)=>b.length-a.length).map(t=>t.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));value=value.replace(new RegExp(tokens.join('|'),'g'),t=>values.get(t));}
     $('#filled').textContent=value;$('#missing').textContent=missing.length?tr('Isi bidang: ','Fill in: ')+missing.join(', '):'';
     $('[data-copy="filled"]').disabled=Boolean(missing.length)||!value.trim();
   };
   const reset=()=>{
     const source=document.getElementById($('#variant').value);
     edit.lang=source.lang;$('#filled').lang=source.lang;
     edit.value=source.textContent;update();
   };
   $('#variant').addEventListener('change',reset);$('#custom').addEventListener('input',update);reset();
 }
 const clear=$('#clear-store');
 if(clear){
   const toggle=$('#use-store');toggle.checked=available&&opt;toggle.disabled=!available;
   const update=()=>{$('#storage-state').textContent=!available?tr('Penyimpanan diblokir oleh browser. Halaman tetap dapat digunakan.','Browser storage is unavailable. Page features remain usable.'):opt?tr('Penyimpanan lokal aktif.','Local saving is on.'):tr('Preferensi hanya berlaku selama halaman terbuka.','Preferences last for this page session.');};update();
   const clearKeys=()=>{discardTransfer();try{for(const key of Object.keys(localStorage))if(key.startsWith('jp.'))localStorage.removeItem(key);}catch{available=false;}memory.clear();};
   window.addEventListener('storage',e=>{
     if(e.key===null||e.key==='jp.store'){toggle.checked=available&&opt;update();}
   });
   toggle.addEventListener('change',()=>{opt=toggle.checked;if(!opt)discardTransfer();try{localStorage.setItem('jp.store',opt?'on':'off');}catch{available=false;}update();});
   clear.addEventListener('click',()=>{if(!confirm(tr('Hapus bookmark, progres, langkah proyek, dan preferensi kelas dari browser ini?','Clear class bookmarks, progress, project steps and preferences from this browser?')))return;clearKeys();location.reload();});
 }
 const q=$('#gloss-search');if(q)q.addEventListener('input',()=>{const term=q.value.toLocaleLowerCase().trim();let count=0;$$('[data-term]').forEach(n=>{n.hidden=!n.textContent.toLocaleLowerCase().includes(term);if(!n.hidden)count++;});$('#gloss-count').textContent=count+' '+tr('istilah','terms');});
 const lightbox=$('#lightbox');if(lightbox){let source;
   $$('[data-lightbox]').forEach(a=>a.addEventListener('click',ev=>{ev.preventDefault();source=a;const im=$('#lightbox-img');im.src=a.href;im.alt=$('img',a).alt;$('#lightbox-caption').textContent=$('figcaption',a.parentElement).textContent;lightbox.showModal();$('#close-lightbox').focus();}));
   $('#close-lightbox').addEventListener('click',()=>lightbox.close());lightbox.addEventListener('close',()=>source?.focus());
 }
 // Carry a draft only during an explicit same-tab locale change. Never write text into the URL.
 const formFields=()=>[...$$('[data-token]'),...$$('[data-builder-field]'),...$$('[data-input]'),...$$('#project-title,#project-note')];
 const dirty=new Set();
 document.addEventListener('input',e=>dirty.add(e.target));
 document.addEventListener('change',e=>dirty.add(e.target));
 document.addEventListener('click',e=>{
   const link=e.target.closest('[data-locale]');
   if(!link||link.dataset.locale===root.lang||!savingEnabled()||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   try{
     const fields=formFields().map((el,index)=>dirty.has(el)?[index,el.value]:null).filter(Boolean);
     const variant=$('#variant'),draft=$('#edit-base');
     const state={page:root.dataset.page,to:link.dataset.locale,time:Date.now(),fields,mode:$('#composer-mode')?.value,step:$('#lab')?.dataset.stepNumber};
     if(variant && (dirty.has(variant)||dirty.has(draft)))state.textLang=document.getElementById(variant.value).lang;
     if(draft && dirty.has(draft))state.draft=draft.value;
     sessionStorage.setItem(transferKey,JSON.stringify(state));
   }catch{}
 });
 window.addEventListener('DOMContentLoaded',()=>{
   if(!savingEnabled()){discardTransfer();return;}
   try{
     const saved=sessionStorage.getItem(transferKey);if(!saved)return;
     sessionStorage.removeItem(transferKey);const state=JSON.parse(saved);
     if(!state||state.page!==root.dataset.page||state.to!==root.lang||!Number.isFinite(state.time))return;
     const age=Date.now()-state.time,fields=formFields(),mode=$('#composer-mode');
     if(age<0||age>60000||!Array.isArray(state.fields)||state.fields.length>fields.length)return;
     const valid=(el,v)=>!!el&&typeof v==='string'&&(el.tagName!=='SELECT'||[...el.options].some(o=>o.value===v));
     if(state.mode!==undefined&&!valid(mode,state.mode))return;
     const seen=new Set();
     for(const pair of state.fields){
       if(!Array.isArray(pair)||pair.length!==2)return;
       const [i,v]=pair;
       if(!Number.isInteger(i)||i<0||i>=fields.length||seen.has(i)||!valid(fields[i],v))return;
       seen.add(i);
     }
     const restore=(el,value,event)=>{if(valid(el,value)){el.value=value;el.dispatchEvent(new Event(event,{bubbles:true}));}};
     restore(mode,state.mode,'change');
     const variant=$('#variant');
     if(state.textLang&&variant){const choice=[...variant.options].find(o=>document.getElementById(o.value)?.lang===state.textLang);if(choice)restore(variant,choice.value,'change');}
     restore($('#edit-base'),state.draft,'input');
     for(const [index,value] of state.fields)restore(fields[index],value,'input');
     if(state.step)$('#lab')?.dispatchEvent(new CustomEvent('jp-restore-step',{detail:Number(state.step)}));
   }catch{}
 },{once:true});
 window.Jago={get,put,copy,announce,prefs,locales,tr};prefs();locales();
})();
