'use strict';
(()=>{
 const {tr:t,copy,announce,get,locales}=Jago,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)]
 const download=window.jpDownload=(name,value)=>{let a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1800)}
 const video=$('video[data-file]')
 if(video){
  const start=()=>{if(!video.getAttribute('src'))video.src=video.dataset.file;video.play().catch(()=>announce(t('Gunakan tautan MP4.','Use the MP4 link.')))}
  $('.play').onclick=start;video.onclick=()=>{if(!video.getAttribute('src'))start()}
  video.onplay=()=>$('.play').hidden=true
 }
 if($('#guided')){
  const reveal=$('[class-notes]');reveal.addEventListener('click',e=>{if(!reveal.open&&!$('#guided').value.trim()){e.preventDefault();$('#guided').focus();announce(t('Tulis percobaan Anda dahulu.','Try writing an answer first.'))}})
 }
 if($('#draft')){
  $('#undo-draft').onclick=()=>$('#draft').value=$('#exact').textContent
  $('[data-dup]').onclick=()=>copy($('#draft').value)
 }
 let grades=$('.jp-grade')
 if(grades)grades.oninput=()=>{
  let a=all('.jp-grade select').map(x=>x.value)
  $('.jp-grade output').textContent=a.every(Boolean)&&$('.jp-grade textarea').value.trim()?t('Nilai Anda ','Your score ')+a.reduce((s,x)=>s+Number(x),0)+' / 16':t('Lengkapi nilai dan bukti.','Complete all scores and evidence.')
 }
 all('[data-save]').forEach(b=>b.onclick=()=>{
  let k=b.dataset.save,v=$('#'+k)?.value
  if(k==='exercise')v=$('#guided').value+'\n\n'+$('#transfer').value
  if(k==='grade')v=all('.jp-grade label').map(n=>n.firstChild.textContent+' · '+n.lastChild.value).join('\n')+'\n'+$('.jp-grade output').textContent
  if(v?.trim())download(document.documentElement.dataset.page+'-'+k+'.txt',v)
  else announce(t('Isi dahulu.','Fill in the fields first.'))
 })
 const allDone=all('[data-jdone]')
 for(let el of allDone)if(get('done.'+el.dataset.jdone)==='1')el.textContent=t('Selesai ✓','Completed ✓')
 if($('#resume')){
  let items=allDone.filter(x=>x.textContent)
  $('#resume').textContent=items.length+' / '+allDone.length+t(' modul ditandai selesai',' modules marked complete')
 }
 if($('#col-query')){
  let fields=all('.jp-filter input,.jp-filter select'),items=all('[data-item]')
  let u=new URL(location.href)
  for(let f of fields){let v=u.searchParams.get(f.id)||'';if(f.type==='checkbox')f.checked=v==='1';else f.value=v}
  function filter(){
   let count=0
   for(let e of items){
    e.hidden=!fields.every(f=>{let k=f.id.slice(4),v=f.value.trim().toLowerCase()
     if(k==='saved')return !f.checked||get('fav.'+e.dataset.item)==='1'
     if(k==='query')return (e.innerText+' '+e.dataset.item+' '+e.dataset.terms).toLowerCase().includes(v)
     return !v||e.dataset[k].split(' ').includes(v)
    });if(!e.hidden)count++
   }
   $('#col-total').textContent=count?count+' / '+items.length:t('Tidak ada hasil. Coba reset filter.','No matches. Try resetting filters.')
   for(let e of fields){let v=e.type==='checkbox'?e.checked?'1':'':e.value;if(v)u.searchParams.set(e.id,v);else u.searchParams.delete(e.id)}
   history.replaceState(null,'',u);locales()
  }
  fields.forEach(x=>x.oninput=filter);$('#col-reset').onclick=()=>{fields.forEach(x=>{x.value='';x.checked=false});filter()};document.addEventListener('jp-preferences',filter);filter()
 }
 const mode=$('#composer-mode')
 if(mode){
  const result=$('#builder-result'),preview=$('#builder-preview'),confirm=$('[data-copy="builder-result"]'),initial=$('#builder-state')
  let invalid=false;const quality=()=>{
   const type=mode.value,els=all('[data-composer="'+type+'"] textarea'),a=els.map(e=>e.value.trim()),bad=a.some(s=>!s)
   let problem=''
   if(!bad&&new Set(a).size===1)problem=t('Bedakan tujuan dan batasan.','Separate goals and constraints.')
   if(type==='video'&&a[3]&&!/\d+/.test(a[3]))problem=t('Cantumkan waktu dengan angka.','Give a numeric duration.')
   if(type==='image'&&a[0]&&a[0]===a[3])problem=t('Pisahkan subjek dan komposisi.','Distinguish subject and composition.')
   if(problem)initial.textContent=problem
   preview.value=result.textContent
   invalid=!!problem||bad;confirm.disabled=invalid
   all('[data-format]').forEach(b=>b.disabled=confirm.disabled)
  }
  preview.oninput=()=>{result.textContent=preview.value;confirm.disabled=invalid||!preview.value.trim()||all('[data-composer="'+mode.value+'"] textarea').some(x=>!x.value.trim());all('[data-format]').forEach(b=>b.disabled=confirm.disabled)}
  mode.addEventListener('change',quality);all('[data-builder-field]').forEach(x=>x.addEventListener('input',quality));quality()
  for(const b of all('[data-format]'))b.onclick=()=>{let ext=b.dataset.format,s=preview.value;download(mode.value+'.'+ext,ext==='json'?JSON.stringify({mode:mode.value,prompt:s},null,2):ext==='md'?'# '+mode.selectedOptions[0].textContent+'\n\n'+s:s)}
 }
})()
