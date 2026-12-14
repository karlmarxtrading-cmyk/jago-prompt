'use strict';
(()=>{
 const $=id=>document.getElementById('jf-'+id), {tr,get,announce}=window.Jago;
 if($('find')){
  const list=[...document.querySelectorAll('[data-study]')];
  let limit=12;
  function update(){
   const q=$('find').value.trim().toLowerCase().split(/\s+/), cat=$('cat').value;
   let n=0;
   for(const card of list){
    const s=(card.dataset.query+' '+card.textContent).toLowerCase();
    card.hidden=!!((cat&&card.dataset.topic!==cat)||($('save').checked&&get('fav.'+card.dataset.study)!=='1')||q.some(w=>!s.includes(w))|| ++n>limit);
   }
   $('total').textContent=n?Math.min(limit,n)+tr(' dari ',' of ')+n+tr(' latihan',' studies'):tr('Tidak ada hasil. Coba kata lain atau atur ulang filter.','No results. Try another term or reset the filters.');
   $('more').hidden=n<=limit;
  }
  for(const id of ['find','cat','save'])$(id).addEventListener('input',()=>{limit=12;update();});
  $('reset').onclick=()=>{$('find').value=$('cat').value='';$('save').checked=false;limit=12;update();$('find').focus();};
  $('more').onclick=()=>{const i=limit;limit+=12;update();list.filter(c=>!c.hidden)[i]?.focus();};
  window.addEventListener('pageshow',update);update();
 }
 if($('play')){
  const vs=[...document.querySelectorAll('.jf-view video')],main=vs[0];
  const frame=i=>{$('scrub').value=String(i);$('frame').textContent=(i+1)+' / 41';};
  let sync=false;
  function stop(){sync=false;for(const v of vs)v.pause();}
  $('pause').onclick=stop;
  $('play').onclick=async()=>{
   stop();
   let t=vs.some(v=>v.ended)?0:main.currentTime;
   try{sync=true;await Promise.all(vs.map(v=>{v.currentTime=t;v.playbackRate=main.playbackRate;return v.play();}));}
   catch(err){if(sync){stop();announce(tr('Gunakan tombol pemutar masing-masing.','Use the individual players.'));}}
  };
  $('scrub').oninput=()=>{stop();let i=Number($('scrub').value);for(const v of vs)v.currentTime=i/8+0.01;frame(i);};
  main.ontimeupdate=()=>{
   frame(Math.min(40,Math.floor(main.currentTime*8)));
   if(sync&&!vs.some(v=>v.paused||v.seeking)&&Math.abs(main.currentTime-vs[1].currentTime)>.22)vs[1].currentTime=main.currentTime;
  };
  main.onended=()=>{sync=false;};
 }
 if($('export'))$('export').onclick=()=>{
  const key=document.documentElement.dataset.page;
  const note={study:key,language:document.documentElement.lang,title:document.querySelector('h1').textContent,
   choice:$('choose')?.value,observation:$('evidence').value.trim(),nextChange:$('test').value.trim(),
   sourceIDs:[...document.querySelectorAll('.jf-in pre')].map(p=>p.id.slice(4))};
  if(!note.observation||!note.nextChange||note.observation===note.nextChange){
   $('feedback').textContent=tr('Pisahkan bukti yang terlihat dari perubahan yang ingin diuji.','Separate the visible evidence from the change to test.');
   $(note.observation?'test':'evidence').focus();return;
  }
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([JSON.stringify(note,null,2)],{type:'application/json'}));
  a.download='jago-'+key+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
  $('feedback').textContent=tr('Bandingkan catatan Anda dengan ulasan. Adakah bagian yang belum dijelaskan oleh prompt?','Compare your notes with the review. Is anything still unexplained by the prompt?');
 };
})();
