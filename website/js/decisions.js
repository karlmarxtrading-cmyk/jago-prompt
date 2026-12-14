(() => {
 'use strict';
 const menu=document.getElementById('jp-topic'), query=document.getElementById('jp-find');
 const choices=Array.from(document.querySelectorAll('.jp-choice'));
 const lang=document.documentElement.lang.startsWith('id');
 const fold=x=>x.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/\s+/g,' ').trim();
 // Read plain text only after a learner makes a query. innerText forces synchronous layout.
 let searchText;
 function filter(){
   const term=fold(query.value);
   const words=term ? term.split(' ') : [];
   if (term && !searchText) {
     searchText=choices.map(el=>fold([...el.children].map(node=>node.textContent).join(' ')));
   }
   let total=0, hits=0;
   choices.forEach((el,i)=>{
     const inGoal=menu.value==='all'||menu.value===el.dataset.group;
     el.hidden=!inGoal||!words.every(word=>searchText[i].includes(word));
     total+=Number(inGoal);
     hits+=Number(!el.hidden);
   });
   document.getElementById('jp-count').textContent=hits ?
    (lang?hits+' dari '+total+' latihan':hits+' of '+total+(total===1?' exercise':' exercises')):
    (lang?'Tidak ada hasil. Hapus kata kunci atau pilih semua tujuan.':'No matches. Clear the search or select all goals.');
 }
 function restore(){
   const val=new URL(location.href).searchParams.get('topic');
   menu.value=Array.from(menu.options).some(option=>option.value===val)?val:menu.options[0].value;
   filter();
 }
 menu.addEventListener('change',()=>{
   filter();
   try{
     const url=new URL(location.href);
     url.searchParams.set('topic',menu.value);
     history.replaceState(history.state,'',url);
     window.Jago.locales();
   }catch(e){ /* file:// can disallow history writes. Filtering is independent. */ }
 });
 query.addEventListener('input',filter);
 window.addEventListener('popstate',restore);
 window.addEventListener('pageshow',event=>{if(event.persisted)restore();});
 restore();
})();
