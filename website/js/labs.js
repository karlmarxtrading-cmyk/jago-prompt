'use strict';
(() => {
 const {tr,put,get}=Jago,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)];const id=document.documentElement.lang==='id';
 const fmt=x=>x===null?tr('tidak terdefinisi','undefined'):Number(x).toLocaleString(id?'id-ID':'en-US',{maximumFractionDigits:3});
 const lab=$('#lab');
 if(lab){
  const kind=lab.dataset.lab,inputs=all('[data-input]'),num=k=>Number(inputs.find(x=>x.dataset.input===k).value),str=k=>inputs.find(x=>x.dataset.input===k).value;
  let step=0;const out=$('#lab-output'),run=$('#run');
  const view=document.createElement('div');view.className='lab-figure';out.before(view);
  function bars(pairs,max=1){
   const list=document.createElement('dl');list.className='lab-bars';
   for(const [label,value] of pairs){
    const term=document.createElement('dt'),definition=document.createElement('dd'),meter=document.createElement('meter'),number=document.createElement('span');
    term.textContent=label;meter.setAttribute('aria-label',label);meter.max=max;meter.value=value??0;
    number.textContent=fmt(value);definition.append(meter,number);list.append(term,definition);
   }
   view.append(list);
  }
  function grid(size,describe){
   const cells=document.createElement('ol');cells.className='cell-map cells-'+size;
   cells.setAttribute('aria-label',tr('Peta sel simulasi','Simulation cell map'));
   for(let n=1;n<=size*size;n++){
    const item=document.createElement('li'),num=document.createElement('b'),caption=document.createElement('small'),state=describe(n);
    item.dataset.state=state[0];num.textContent=n;caption.textContent=state[1];item.append(num,caption);cells.append(item);
   }
   view.append(cells);
  }
  function render(){
   for(const el of inputs){const v=document.querySelector('output[for="'+el.id+'"]');if(v)v.textContent=el.value;}
   view.replaceChildren();lab.dataset.stepNumber=String(step);run.disabled=false;
   if(inputs.some(x=>!x.checkValidity())){out.textContent=tr('Masukkan angka dalam batas yang ditampilkan.','Enter a number within the displayed limits.');run.disabled=true;return;}
   const sim=JagoLab;let lines=[];
   if(kind==='expert'){const r=sim.expert(num('temp'),str('occupied')==='yes');lines=[r+' · '+({R0:tr('Pertahankan keadaan','Keep the current setting'),R1:tr('Kipas menyala','Turn the fan on'),R2:tr('Kipas mati','Turn the fan off')})[r],tr('Masukan','Input')+' · '+num('temp')+' °C'];}
   else if(kind==='fuzzy'){const r=sim.fuzzy(num('temp'));bars([['μ20',r.a],['μ30',r.b]]);lines=['μ20 = '+fmt(r.a),'μ30 = '+fmt(r.b),tr('Kecepatan','Speed')+' = '+fmt(r.speed)+(r.speed===null?'':'%')];}
   else if(kind==='search'){const r=sim.search(str('method'),str('map'),step);
    const walls=str('map')==='center'?[5]:str('map')==='blocked'?[2,4]:[];
    grid(3,n=>walls.includes(n)?['wall',tr('Dinding','Wall')]:r.path?.includes(n)?['path',tr('Jalur','Path')]:r.visited.includes(n)?['visited',tr('Dikunjungi','Visited')]:n===1?['start',tr('Awal','Start')]:n===9?['goal',tr('Tujuan','Goal')]:['open','·']);lines=[tr('Dikunjungi','Visited')+' · '+(r.visited.join(' → ')||'—'),r.path?tr('Jalur','Path')+' · '+r.path.join(' → '):r.done?tr('Tidak ada jalur.','No path.'):tr('Lanjutkan satu langkah.','Advance one step.')];run.disabled=r.done;}
   else if(kind==='genetic'){const r=sim.genetic(num('seed'),num('mutation'),step);lines=[tr('Generasi','Generation')+' '+step,'101101 · '+tr('target','target'),r.pop.join('   '),tr('Fitness terbaik','Best fitness')+' = '+r.best+' / 6'];run.disabled=step>=100;}
   else if(kind==='rl'){const r=sim.rl(num('seed'),num('explore'),step);grid(2,n=>n===r.state?['visited',tr('Agen','Agent')]:n===4?['goal',tr('Tujuan','Goal')]:['open','·']);lines=[tr('Langkah','Step')+' '+step+' · '+tr('sel','cell')+' '+r.state+' · '+tr('episode selesai','completed episodes')+' '+r.episodes];if(r.last){const x=r.last;lines.push(x.from+' → '+x.to+' · r = '+x.reward,'Q = '+fmt(x.old)+' + 0.5 × ('+x.reward+' + 0.9 × '+fmt(x.future)+' − '+fmt(x.old)+') = '+fmt(x.updated));}run.disabled=step>=200;}
   else if(kind==='statistics'){const r=sim.sample(num('p')/100,num('n'),num('seed'));lines=[tr('Sukses','Successes')+' = '+r.ones+' / '+num('n'),tr('Rerata sampel','Sample mean')+' = '+fmt(r.mean),tr('Varians sampel (÷ n)','Sample variance (÷ n)')+' = '+fmt(r.variance),'E[X] = '+fmt(r.population),'Var[X] = '+fmt(r.popVariance)];}
   else if(kind==='classifier'){const r=sim.classify(num('threshold'));lines=['TP = '+r.tp+'  FP = '+r.fp,'FN = '+r.fn+'  TN = '+r.tn,tr('Akurasi','Accuracy')+' = '+fmt(r.accuracy),'Precision = '+fmt(r.precision),'Recall = '+fmt(r.recall)];}
   else if(kind==='neuron'){const r=sim.neuron(...['x1','x2','w1','w2','bias'].map(num));lines=['z = '+fmt(r.z),'sigmoid(z) = '+fmt(r.sigmoid),'ReLU(z) = '+fmt(r.relu)];}
   else if(kind==='nlp'){const t=sim.tokenize(str('text'),str('mode'));lines=[tr('Jumlah token','Token count')+' = '+t.length,t.join('  ·  ')];}
   else if(kind==='attention'){const r=sim.attention(num('a'),num('b'),num('c'));bars(r.w.map((v,i)=>[tr('Bobot ','Weight ')+['A','B','C'][i],v]));lines=[tr('Bobot perhatian A/B/C','Attention weights A/B/C')+' = '+r.w.map(fmt).join(' / '),tr('Kandidat 1/2/3','Candidates 1/2/3')+' = '+r.p.map(fmt).join(' / '),tr('Vektor nilai tetap','Fixed value vectors')+': (0.8,0.1,0.1) · (0.1,0.8,0.1) · (0.1,0.1,0.8)'];}
   else if(kind==='rag'){const r=sim.rag(str('text'));lines=r.length?[tr('Bukti yang ditemukan','Retrieved evidence')+' · '+r.map(x=>x.row[0]+' ('+x.score+')').join(', '),tr('Menurut','According to')+' ['+r[0].row[0]+'] — '+r[0].row[id?1:2]]:[tr('Tidak ada bukti yang cocok. Coba fuzzy, BFS, atau audit.','No matching evidence. Try fuzzy, BFS or audit.')];}
   else if(kind==='media'){lines=[tr('Storyboard · satu adegan','Storyboard · single scene'),...['subject','motion','audio'].map((k,i)=>[tr('Tetap','Keep'),tr('Gerak','Motion'),tr('Suara','Sound')][i]+' · '+(str(k).trim()||tr('Belum diisi','Missing')))];}
   else if(kind==='audit'){const flags=sim.audit(str('text'));lines=flags.map((v,i)=>[tr('Tugas','Task'),tr('Konteks','Context'),tr('Keluaran','Output'),tr('Bukti','Evidence')][i]+' · '+(v?tr('terisi','present'):tr('belum diisi','missing')));}
   out.textContent=lines.join('\n');
  }
  run.addEventListener('click',()=>{step++;render();});$('#restart').addEventListener('click',()=>{step=0;for(const e of inputs){if(e.tagName==='SELECT')e.selectedIndex=0;else e.value=e.defaultValue;}render();});
  lab.addEventListener('jp-restore-step',e=>{if(!['search','rl','genetic'].includes(kind))return;step=Math.max(0,Math.min(kind==='rl'?200:100,Number.isFinite(e.detail)?Math.trunc(e.detail):0));render();});
  lab.addEventListener('input',()=>{step=0;render();});render();
 }
 const mode=$('#composer-mode');
 if(mode){
  function update(){
   const groups=all('[data-composer]');groups.forEach(n=>n.hidden=n.dataset.composer!==mode.value);
   const fields=[...groups.find(n=>!n.hidden).querySelectorAll('[data-builder-field]')];const missing=fields.filter(t=>!t.value.trim());
   $('#builder-result').textContent=fields.map(t=>t.dataset.builderField+': '+t.value.trim()).join('\n');
   $('#builder-state').textContent=missing.length?tr('Bidang yang perlu diisi: ','Fields remaining: ')+missing.length:tr('Brief siap disalin.','The brief is ready to copy.');
   $('[data-copy="builder-result"]').disabled=!!missing.length;
  }
  mode.addEventListener('change',update);all('[data-builder-field]').forEach(el=>el.addEventListener('input',update));update();
 }
 if($('#cap-report')){
  const checks=all('[data-step]');checks.forEach(n=>n.checked=get('step.'+n.dataset.step)==='1');
  function update(){const text=checks.map(n=>'- ['+(n.checked?'x':' ')+'] '+n.parentElement.textContent.trim());$('#cap-report').textContent='# '+($('#project-title').value.trim()||tr('Jurnal proyek','Project journal'))+'\n\n'+text.join('\n')+'\n\n## '+tr('Bukti','Evidence')+'\n\n'+$('#project-note').value;}
  checks.forEach(n=>n.addEventListener('change',()=>{put('step.'+n.dataset.step,n.checked?'1':null);update();}));$('#project-title').addEventListener('input',update);$('#project-note').addEventListener('input',update);update();
  $('#export-md').addEventListener('click',()=>{const blob=new Blob([$('#cap-report').textContent+'\n'],{type:'text/markdown;charset=utf-8'}),href=URL.createObjectURL(blob),a=document.createElement('a');a.href=href;a.download=id?'jurnal-proyek.md':'project-journal.md';a.click();setTimeout(()=>URL.revokeObjectURL(href),1000);});
 }
})();
