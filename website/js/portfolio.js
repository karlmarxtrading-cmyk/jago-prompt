'use strict';
(()=>{
 const {tr:t,copy}=window.Jago, $=s=>document.querySelector(s), all=[...document.querySelectorAll('.pf-piece')];
 if(!all.length)return;
 const search=$('#pf-search'),filter=$('#pf-filter'),more=$('#pf-more'),count=$('#pf-count'),batch=9;
 const links=[...document.querySelectorAll('a[data-locale]')],base=links.map(a=>a.getAttribute('href'));
 let limit=batch,subset='';
 const picks=[...document.querySelectorAll('[data-select-set]')];
 function button(label,run){
   const b=document.createElement('button');b.type='button';b.className='btn btn-ghost btn-sm';b.textContent=label;b.addEventListener('click',run);return b;
 }
 function remember(piece){
   const frag=piece?'#'+piece.id:'';
   links.forEach((a,i)=>a.setAttribute('href',base[i]+frag));
   if(location.hash!==frag)history.replaceState(null,'',location.pathname+location.search+frag);
 }
 function setup(el){
   if(el.querySelector('textarea'))return;
   const key=el.dataset.exampleId,raw=el.querySelector('pre').textContent,edit=el.querySelector('.pf-editor');
   const label=document.createElement('label'),input=document.createElement('textarea'),note=document.createElement('p'),actions=document.createElement('div');
   label.textContent=t('Revisi Anda','Your revision');input.rows=5;input.value=raw;input.id='revision-'+key;label.htmlFor=input.id;
   input.setAttribute('aria-describedby','task-'+key);input.maxLength=5000;
   actions.className='actions';note.setAttribute('role','status');
   const reset=button(t('Pulihkan asli','Restore original'),()=>{input.value=raw;note.textContent=t('Prompt asli dipulihkan.','Original restored.');input.focus()});
   function check(){
      const norm=s=>s.trim().replace(/\s+/g,' ');
      const msg=!norm(input.value)?t('Isi prompt terlebih dahulu.','Write a prompt first.'):norm(input.value)===norm(raw)?t('Masih sama. Ubah satu rincian sesuai latihan di atas.','Still identical. Change one detail from the exercise above.'):'';
      if(msg){note.textContent=msg;input.focus();return false}
      note.textContent=t('Teks berubah. Pertahankan pengaturan dan nilai hasil baru dengan pertanyaan di atas.','Text changed. Keep settings fixed and assess a new result with the question above.');return true;
   }
   const save=button(t('Unduh latihan','Download exercise'),()=>{
     if(!check())return;
     const text={id:key,module:el.dataset.module,original:raw,revision:input.value,observation:el.querySelector('.pf-note').textContent,exercise:el.querySelector('.pf-task').textContent,credit:el.querySelector('.pf-credit').innerText||el.querySelector('.pf-credit').textContent,source:el.querySelector('.pf-credit a').href,sha256:el.querySelector('.pf-credit > code:last-child').textContent,generated:false};
     window.jpDownload('Jago-'+key+'.json',JSON.stringify(text,null,2));
   });
   actions.append(button(t('Salin revisi','Copy revision'),()=>{if(check())copy(input.value)}),reset,save);
   input.addEventListener('input',()=>{note.textContent=''});
   edit.append(label,input,actions,note);
   const play=el.querySelector('.pf-play');
   if(play)play.addEventListener('click',()=>{
     let v=el.querySelector('video');
     if(!v){
       v=document.createElement('video');v.src=play.dataset.src;v.controls=true;v.playsInline=true;v.preload='none';v.poster=el.querySelector('img').src;
       v.setAttribute('aria-label',key+' · '+el.querySelector('strong').textContent);v.setAttribute('aria-describedby','observe-'+key);
       el.querySelector('.pf-screen').append(v);el.classList.add('pf-playing');
       if(el.dataset.latest==='1')checkpoints(el.querySelector('.pf-screen'),v);
     }
     v.focus();v.play().catch(()=>{note.textContent=t('Gunakan kontrol video atau buka berkas.','Use the video controls or open the file.')});
   });
 }
 function checkpoints(parent,video){
   const controls=document.createElement('div'),readout=document.createElement('span');
   controls.className='actions pf-checkpoints';controls.setAttribute('role','group');
   controls.setAttribute('aria-label',t('Jeda untuk mengamati','Pause to observe'));
   readout.setAttribute('role','status');
   // Some decoders report seeked at the pre-pause position during startup.
   // Correct a missed checkpoint at most twice. A new user action always wins.
   let pending=null;
   const release=()=>{pending=null};
   for(const event of ['pointerdown','keydown','emptied','error'])video.addEventListener(event,release);
   video.addEventListener('play',()=>{if(!video.paused)release()});
   video.addEventListener('seeked',()=>{
     const intent=pending;
     if(intent && video.paused && Math.abs(video.currentTime-intent.time)>.065 && intent.retries<2){
       intent.retries++;
       requestAnimationFrame(()=>{
         if(pending!==intent || !video.paused || video.seeking)return;
         if(Math.abs(video.currentTime-intent.time)>.065)video.currentTime=intent.time;
         else{release();readout.textContent=video.currentTime.toFixed(2)+' s'}
       });
       return;
     }
     release();
     readout.textContent=video.currentTime.toFixed(2)+' s';
   });
   for(const [fraction,label] of [[0,t('Awal','Start')],[.5,t('Tengah','Middle')],[1,t('Akhir','End')]]){
     const cue=button(label,()=>{
       if(!Number.isFinite(video.duration))return;
       video.pause();
       pending={time:fraction===1?Math.max(0,video.duration-.05):fraction*video.duration,retries:0};
       video.currentTime=pending.time;
     });
     cue.disabled=true;
     video.addEventListener('loadedmetadata',()=>{cue.disabled=false},{once:true});
     controls.append(cue);
   }
   controls.append(readout);parent.append(controls);
 }
 function update(){
   picks.forEach(b=>b.setAttribute('aria-pressed',String(subset===b.dataset.selectSet)));
   const q=search.value.trim().toLowerCase(),group=filter.value;
   let n=0;
   all.forEach(el=>{
     const pass=!subset||(subset==='latest'?el.dataset.latest==='1':subset==='new'?el.dataset.edition==='1':!!el.querySelector('.pf-pair'));
     const exactCase=/^cmp[0-9]{2}$/.test(q);
     const match=exactCase?el.dataset.case.toLowerCase()===q:(!q||el.querySelector('.pf-credit').textContent.toLowerCase().includes(q)||el.querySelector('summary').textContent.toLowerCase().includes(q)||[...el.querySelectorAll('pre')].some(n=>n.textContent.toLowerCase().includes(q))||el.querySelector('.pf-pair summary')?.textContent.toLowerCase().includes(q));
     const ok=pass&&(!group||group===el.dataset.module)&&match;
     el.hidden=!ok||++n>limit;
     if(el.hidden&&el.open){el.open=false;el.querySelector('video')?.pause()}
   });
   count.textContent=n?t('Menampilkan ','Showing ')+Math.min(n,limit)+t(' dari ',' of ')+n:t('Tidak ada yang cocok. Coba ID atau atur ulang.','No matches. Try an ID or reset the filters.');
   more.closest('.pf-more').hidden=n<=limit;
 }
 function reset(){subset='';filter.value='';search.value='';limit=batch}
 function apply(){limit=batch;update();remember(all.find(e=>e.open))}
 function jump(){
   const el=all.find(x=>'#'+x.id===location.hash);
   if(!el)return;
   reset();limit=Math.ceil((all.indexOf(el)+1)/batch)*batch;update();el.open=true;setup(el);
   requestAnimationFrame(()=>{el.querySelector('summary').focus({preventScroll:true});el.scrollIntoView({block:'start'})});
 }
 // Native details can receive a second Enter before its queued toggle event.
 // Prepare the clicked panel during capture so its target handler runs on this same click.
 document.addEventListener('click',event=>{
   const piece=event.target.closest('.pf-piece[open]');
   if(piece && event.target.closest('.pf-play'))setup(piece);
 },true);
 all.forEach(el=>el.addEventListener('toggle',()=>{
   if(!el.open){el.querySelector('video')?.pause();if(location.hash==='#'+el.id)remember(null);return}
   all.forEach(other=>{if(other!==el&&other.open)other.open=false});
   setup(el);remember(el);
   if(!el.hidden)requestAnimationFrame(()=>{if(el.open)el.scrollIntoView({block:'start'})});
 }));
 picks.forEach(b=>b.addEventListener('click',()=>{const next=subset===b.dataset.selectSet?'':b.dataset.selectSet;reset();subset=next;apply()}));
 search.addEventListener('input',apply);filter.addEventListener('change',apply);
 $('#pf-clear').addEventListener('click',()=>{reset();apply();search.focus()});
 more.addEventListener('click',()=>{
   const first=limit;limit+=batch;update();all.filter(x=>!x.hidden)[first]?.querySelector('summary').focus();
 });
 window.addEventListener('hashchange',jump);update();jump();
})();
