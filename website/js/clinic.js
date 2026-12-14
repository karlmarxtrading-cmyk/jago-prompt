'use strict';
(()=>{
 const root=document.documentElement, lang=root.lang, id=root.dataset.page, {tr}=window.Jago;
 const $=sel=>document.querySelector(sel), all=sel=>Array.from(document.querySelectorAll(sel));
 const checks=all('[data-item-check]'), attempts=[];
 function download(data,type,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 }
 for(const [i,el] of checks.entries()){
  const field=el.querySelector('input'),feedback=el.querySelector('.jc-status'),key=el.querySelector('.jc-key'),ans=key.querySelector('span').textContent;
  const exact=(i===0&&['PA05','PA25'].includes(id))||(i===1&&['PA10','PA19'].includes(id));
  const norm=s=>exact?s:s.trim().normalize('NFC').toLowerCase();
  const clear=()=>{key.hidden=true;feedback.textContent='';delete el.dataset.outcome;field.removeAttribute('aria-invalid');};
  clear();field.oninput=clear;
  el.querySelector('[data-clear]').onclick=()=>{clear();field.value='';field.focus();};
  function test(){
   if(!field.value.trim()){clear();feedback.textContent=tr('Isi jawaban terlebih dahulu.','Enter an answer first.');field.focus();return;}
   const match=norm(field.value)===norm(ans);
   el.dataset.outcome=match?'match':'review';field.setAttribute('aria-invalid',String(!match));key.hidden=false;
   feedback.textContent=match?tr('Sesuai acuan. Jelaskan bukti yang mendukung jawaban Anda.','Matches the reference. Explain the supporting evidence.'):tr('Belum sesuai. Periksa syarat berikut lalu coba lagi.','Check this constraint and try again.');
   attempts.push({step:i+1,answer:field.value,reference:ans,match,at:new Date().toISOString()});
  }
  el.querySelector('[data-try]').onclick=test;
  field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();test();}};
 }
 $('#jc-report').onclick=()=>{
  const values={guided:$('#guided').value,transfer:$('#transfer').value,reflection:$('#jc-reflect').value};
  const missing=checks.find(q=>!q.dataset.outcome),incomplete=missing?.querySelector('input')||['#guided','#transfer','#jc-reflect'].map($).find(el=>!el.value.trim());
  const msg=$('#jc-message');
  if(incomplete){msg.textContent=tr('Coba dua soal, isi kedua tugas dan tulis refleksi sebelum ekspor.','Attempt both checks, complete both tasks and write a reflection before export.');incomplete.focus();return;}
  const evidence={module:id,language:lang,issued:new Date().toISOString(),title:$('h1').textContent,
   archive:['A','B'].map(k=>({variant:k,output:$('#response-'+k).textContent})),
   ...values,attempts,checks:checks.map(el=>({question:el.querySelector('label').textContent,result:el.dataset.outcome})),
   selfAssessment:all('.jp-grade select').map(el=>el.value||null),support:$('.jp-grade textarea').value,
   listening:$('#jc-heard')?.value||null,artifact:$('#jc-spec')?.textContent||$('#jc-type')?.textContent||null,observed:$('.jc-result')?.textContent||null,veto:$('.jc-scale dd').textContent,review:'PENDING_REVIEW'};
  download(JSON.stringify(evidence,null,2),'application/json','Jago-'+id+'-'+lang+'.json');
  msg.textContent=tr('Catatan diunduh. Penilaian karya terbuka tetap memerlukan peninjau.','Notes downloaded. Open-ended work still needs review.');
 };
 const box=$('.jc-bench');if(!box)return;
 const i=Number(box.dataset.instrument),input=$('#jc-control'),sw=$('#jc-switch'),out=$('.jc-result'),spec=$('#jc-spec');
 let on=false;
 function draw(){
  const n=Number(input?.value);
  box.classList.toggle('jc-on',on);if(sw)sw.setAttribute('aria-pressed',String(on));
  if(i===25){
   $('#jc-type').textContent=input.value;
   out.textContent=input.value==='PAGI'?tr('PAGI cocok persis. Teks dapat dipilih.','Exact match for PAGI. The type is selectable.'):tr('Judul berbeda. Periksa kapital dan jumlah huruf.','Headline differs. Check capitals and letter count.');
  }
  if(i===27)out.textContent=(on?tr('Kain biru. ','Blue upholstery. '):tr('Kain burgundi. ','Burgundy upholstery. '))+tr('Dua jendela utara dan satu pintu barat tetap di tempatnya.','Both north windows and the west door remain fixed.');
  if(i===28)out.textContent=(on?tr('Syal biru. ','Blue scarf. '):tr('Syal burgundi. ','Burgundy scarf. '))+tr('Lensa yang tampak dari kiri ke kanan berjumlah 2, 2 dan 1.','Visible lenses from left to right are 2, 2 and 1.');
  if(i===29){
   all('.jc-chart meter')[1].value=n;all('.jc-chart span')[1].textContent=$('#jc-b').textContent=n;
   out.textContent='A = 12 · B = '+n+tr(' · Selisih absolut ',' · Absolute difference ')+Math.abs(n-12);
  }
  if(i===30){
   const points=on?[0,1,4,5]:[0,2,5,6];
   all('.jc-cut').forEach((el,j)=>el.textContent=points[j]+'–'+points[j+1]+' s');
   out.textContent=tr('Durasi total ','Runtime ')+points[3]+tr(' detik. Aksi tetap tiga detik.',' seconds. The action still lasts three seconds.');
  }
  if(i===31){
   $('#jc-subject').setAttribute('cx',40+n*65);$('#jc-camera').setAttribute('x',29+(on?0:n*65));
   out.textContent=n+' s · '+tr('perpindahan relatif ','relative travel ')+(on?n:0)+' m';
  }
  if(i===32){
   $('#jc-input-image').hidden=!on;
   spec.textContent=JSON.stringify({mode:on?'I':'T',input:on?'IMG001':null,duration_s:2,preserve:tr('siluet teko','kettle silhouette'),motion:tr('sapuan cahaya','light sweep')},null,2);
   out.textContent=tr('Kontrak siap diperiksa. Belum ada hasil pasangan T/I ini.','Contract ready for inspection. There are no outputs for this T/I pair yet.');
  }
  if(i===33)out.textContent=on?tr('Kedua gagang ke kanan, isi sejajar.','Both handles point right. Levels align.'):tr('Gagang kedua di kiri. Periksa perbedaan arah.','The second handle is on the left. Check the direction mismatch.');
  if(i===35){
   const [a,b,c]=all('.jc-scores select').map(x=>Number(x.value));
   out.textContent=((2*a+b+c)/4).toFixed(2)+' / 4 · '+(on?tr('TAHAN · ada veto','HOLD · veto active'):tr('Periksa bukti izin sebelum keputusan.','Check permissions before deciding.'));
  }
  if(i===36)$('.jc-script time').textContent='[1.40 – '+((1400+n)/1000).toFixed(2)+' s]';
  if(i===36)out.textContent=tr('Jeda ','Pause ')+n+tr(' ms · sisa waktu ucapan ',' ms · speech budget ')+(4000-n)+' ms';
  if(i===38){
   const t=(n/1000).toFixed(3);
   spec.textContent='WEBVTT\n\n00:00:01.000 --> 00:00:0'+t+'\n'+tr('Buka kelas','Open the class')+'\n\n00:00:03.000 --> 00:00:05.000\n'+tr('Pilih jadwal','Choose a time')+'\n';
   $('#jc-vtt').disabled=n>3000;
   out.textContent=n>3000?tr('Tumpang tindih ','Overlap ')+(n-3000)+' ms':n===3000?tr('Batas tepat bertemu.','The cues meet exactly.'):tr('Jeda ','Gap ')+(3000-n)+' ms';
  }
  if(i===39)out.textContent=n+' s · '+(n===6?tr('Durasi cocok. Periksa isi.','Duration matches. Review content.'):tr('TAHAN · minta revisi audio. Selisih ','HOLD · request an audio revision. Difference ')+Math.abs(n-6)+' s');
 }
 if(sw)sw.onclick=()=>{on=!on;draw();};
 if(input)input.oninput=draw;
 if(i===27)$('#jc-mask').onclick=()=>$('#jc-mask').setAttribute('aria-pressed',String(box.classList.toggle('jc-mask')));
 if(i===35)all('.jc-scores select').forEach((el,index)=>{el.value=String([4,2,3][index]);el.onchange=draw;});
 if(i===38)$('#jc-vtt').onclick=()=>download(spec.textContent,'text/vtt','Jago-PA38-'+lang+'.vtt');
 for(const sound of all('.jc-player audio')){
  sound.onplay=()=>{for(const x of all('audio,video'))if(x!==sound)x.pause();};
  sound.ontimeupdate=()=>all('.jc-cues p').forEach((q,j)=>q.classList.toggle('jc-said',!sound.ended&&sound.currentTime>=(j?2.29:0)&&sound.currentTime<(j?4:2.22)));
  sound.onended=()=>all('.jc-cues p').forEach(q=>q.classList.remove('jc-said'));
 }
 draw();
})();
