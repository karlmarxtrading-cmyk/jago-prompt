'use strict';
for(const root of document.querySelectorAll('[data-demo]')){
 const id=root.dataset.demo,old=root.dataset.version==='a',t=(i,e)=>document.documentElement.lang==='id'?i:e
 const make=(tag,text='',parent=root,cl='')=>{const el=document.createElement(tag);el.className=cl;el.textContent=text;parent.append(el);return el}
 const div=(cl='',p=root)=>make('div','',p,cl)
 const button=(text,action,p=root)=>{const b=make('button',text,p,'btn btn-ghost');b.type='button';b.onclick=action;return b}
 const field=(title,val='',type='text',p=root)=>{let l=make('label',title,p),x=make(type==='area'?'textarea':'input','',l);if(type!=='area')x.type=type;x.value=val;x.maxLength=3000;return x}
 const select=(title,list,fn,p=root)=>{let l=make('label',title,p),s=make('select','',l);list.forEach((x,i)=>{let o=make('option',x,s);o.value=i});s.onchange=fn;return s}
 const note=make('p','',root,'d-note');note.setAttribute('role','status')
 const say=x=>{note.textContent=x};const invalid=t('Periksa masukan.','Check your input.')
 let key='jp.'+id+(old?'.draft':'')
 function get(fallback,ok){try{let s=localStorage.getItem('jp.store')==='off'?null:JSON.parse(localStorage.getItem(key));return ok(s)?s:fallback}catch{say(t('Mode sementara','Session mode'));return fallback}}
 function save(x){try{if(localStorage.getItem('jp.store')==='off')throw Error();localStorage.setItem(key,JSON.stringify(x))}catch{say(t('Mode sementara','Session mode'))}}
 function download(value,ext='md'){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([value],{type:'text/plain;charset=utf-8'}));a.download=id+'.'+ext;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 function copy(x){if(window.Jago)return Jago.copy(x);if(!navigator.clipboard)return say(t('Pilih teks dari pratinjau.','Select preview text.'));navigator.clipboard.writeText(x).then(()=>say(t('Disalin','Copied'))).catch(()=>say(t('Salin teks dari pratinjau','Copy from preview')))}
 const line=(label,amount,p)=>{let row=div('d-row',p);make('span',label,row);make('strong',amount,row);return row}
 const names=[t('Teko','Kettle'),t('Cangkir','Cup'),t('Kopi','Coffee'),t('Teh','Tea')],cost=[250,50,80,35]
 switch(id){
// VC01
 case 'VC01':{
  let hero=div('d-hero'),title=make('h2',t('Ruang Seduh','Brewing Room'),hero),bar=div('d-row',hero)
  let menu=button(t('Menu kelas','Class menu'),()=>{panel.hidden=!panel.hidden;menu.setAttribute('aria-expanded',String(!panel.hidden))},bar)
  let panel=div('',hero);panel.hidden=true;menu.setAttribute('aria-expanded','false')
  make('p',t('Sabtu · 09.00 · Kelas pengantar','Saturday · 09:00 · Introductory class'),panel)
  const cta=button(t('Lihat silabus','See syllabus'),()=>{if(old){say(t('Kelas kopi','Coffee class'));return}sy.hidden=false;sy.focus()},bar)
  let sy=make('p',t('01 · Pilih biji   02 · Ukur air   03 · Catat rasa','01 · Choose beans   02 · Measure water   03 · Log flavours'),hero);sy.tabIndex=-1;sy.hidden=true
  hero.onkeydown=e=>{if(e.key==='Escape'){panel.hidden=true;menu.setAttribute('aria-expanded','false');menu.focus()}}
  break}
// VC02
 case 'VC02':{
  const questions=[[t('Ada bukti?','Evidence available?'),['URL + §','???'],0],[t('Izin baca. Hapus?','Read permission. Delete?'),[t('Ya','Yes'),t('Tidak','No')],1],['3 × 7',['21','24'],0],[t('Data kosong?','Missing data?'),['0',t('Tak diketahui','Unknown')],1]]
  let box=div(),score=0,i=0
  function run(){
   box.replaceChildren();say(t('Skor ','Score ')+score+' / 4')
   if(i===4)return
   const [q,opts,correct]=questions[i];make('h3',q,box)
   opts.forEach((a,n)=>button(a,()=>{if(n===correct)score++;i++;run()},box))
  }
  function start(){i=0;score=0;for(let j=3;j>0;j--){let n=Math.floor(Math.random()*(j+1));[questions[j],questions[n]]=[questions[n],questions[j]]}run()}
  if(!old)button(t('Ulangi','Restart'),start);start();break}
// VC03
 case 'VC03':{
  let i=old?0:get(0,x=>Number.isInteger(x)&&x>=0&&x<3),flip=false
  const cards=[['RAG',t('Ambil bukti sebelum menjawab','Retrieve evidence before answering')],['PRD',t('Dokumen kebutuhan produk','Product requirements document')],['QC',t('Pemeriksaan mutu','Quality control')]]
  const face=make('h3');function show(){face.textContent=cards[i][+flip];say((i+1)+' / 3')}
  button(t('Balik','Flip'),()=>{flip=!flip;show()});button(t('Lanjut','Next'),()=>{i=(i+1)%3;flip=false;if(!old)save(i);show()});show();break}
// VC04
 case 'VC04':{
  const name=field(t('Target belajar','Study goal')),due=field(t('Tenggat','Due'),'','date')
  function validTask(row){
   if(!Array.isArray(row)||row.length!==2)return false
   const [label,date]=row
   if(typeof label!=='string'||!label.trim()||label.length>name.maxLength||typeof date!=='string'||!date)return false
   // Some WebKit builds use a text fallback for date inputs. Validate Gregorian dates on read and save.
   if(!/^\d{4,}-\d\d-\d\d$/.test(date))return false
   const [year,month,day]=date.split('-').map(Number)
   if(!Number.isSafeInteger(year)||year<1||month<1||month>12)return false
   const leap=year%4===0&&(year%100!==0||year%400===0)
   return day>=1&&day<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1]
  }
  let items=get([],x=>Array.isArray(x)&&x.every(validTask)),index=-1
  button(t('Simpan tugas','Save task'),()=>{if(!validTask([name.value,due.value])||!due.validity.valid)return say(invalid)
   items[index<0?items.length:index]=[name.value.trim(),due.value];name.value=due.value='';index=-1;render(true)})
  const box=div()
  function render(changed=false){if(changed&&!old)save(items);box.replaceChildren();say(t('Tugas ','Tasks ')+items.length);items.forEach(([n,d],j)=>{
   let row=line(n,d,box);if(!old)button(t('Ubah','Edit'),()=>{name.value=n;due.value=d;index=j;name.focus()},row)
   button(t('Hapus','Delete'),()=>{items.splice(j,1);index=-1;render(true)},row)
  })}render();break}
// VC05
 case 'VC05':{
  const list=[['Sora',1,t('Identitas visual untuk kedai teh.','Visual identity for a tea room.')],['Arus',2,t('Situs peta sungai dengan tiga lapisan.','River map website with three layers.')],['Loka',1,t('Kemasan kertas untuk kebun lokal.','Paper packaging for a local farm.')]]
  const s=select(t('Bidang','Discipline'),[t('Semua','All'),t('Desain','Design'),'Web'],()=>{history.replaceState(null,'',location.pathname+location.search);view()})
  let box=div();function view(){box.replaceChildren();say('');let entry=list.find(x=>location.hash==='#work-'+x[0])
   if(entry&&!old){make('h3',entry[0],box);make('p',entry[2],box);make('a',t('Kembali','Back'),box).href='#works';return}
   for(let [n,k] of list)if(!+s.value||k===+s.value)make('a',n,box,'btn btn-ghost').href=old?'#works':'#work-'+n
  }window.addEventListener('hashchange',view);view();break}
// VC06
 case 'VC06':{
  const q=field(t('Cari produk','Find a product')),s=select(t('Jenis','Type'),[t('Semua','All'),t('Peralatan','Equipment'),t('Minuman','Drinks')],view),sort=select(t('Harga','Price'),['↑','↓'],view),box=div()
  function view(){box.replaceChildren();let a=names.map((n,i)=>[n,cost[i],i<2?1:2]).filter(([n,c,k])=>(!+s.value||k===+s.value)&&n.toLowerCase().includes(q.value.trim().toLowerCase()));if(!old)a.sort((a,b)=>(a[1]-b[1])*(+sort.value?-1:1));a.forEach(([n,c])=>line(n,'Rp '+c+'.000',box));say(a.length?a.length+' / 4':t('Tidak ditemukan','No results'))}q.oninput=view;view();break}
// VC07
 case 'VC07':{
  let cart=[1,1,0,0],bar=div('d-row');make('p',t('Simulasi tanpa pembayaran','Simulation without payment'))
  names.forEach((n,i)=>button('+ '+n,()=>{if(cart[i]<99)cart[i]++;draw()},bar))
  let box=div();function draw(){box.replaceChildren();let total=0
   cart.forEach((v,i)=>{if(!v)return;total+=cost[i]*(old?1:v);let r=line(names[i]+' × '+v,'Rp '+cost[i]*v+'.000',box);button('− '+names[i],()=>{cart[i]--;draw()},r);button(t('Hapus ','Remove ')+names[i],()=>{cart[i]=0;draw()},r)})
   say('Total Rp '+(total*1000))
  }draw();break}
// VC08
 case 'VC08':{
  let a=field(t('Batas','Limit'),'100'),b=field(t('Biaya tetap','Fixed cost'),'30'),c=field(t('Biaya tambahan','Extra cost'),'15')
  function count(){let raw=[a,b,c].map(x=>x.value.trim());if(raw.some(x=>!/^\d{1,9}([,.]\d{1,2})?$/.test(x)))return say(invalid)
   let [x,y,z]=raw.map(v=>old?parseInt(v,10)*100:Math.round(Number(v.replace(',','.'))*100))
   say('Total '+((y+z)/100).toFixed(2)+t(' · Sisa ',' · Remaining ')+((x-y-z)/100).toFixed(2))}
  ;[a,b,c].forEach(x=>x.oninput=count);count();break}
// VC09
 case 'VC09':{
  const s=select(t('Pekan','Week'),[t('Semua','All'),'01','02'],view),box=make('table')
  box.setAttribute('aria-label',t('Unit per pekan','Units per week'))
  function view(){box.replaceChildren();let total=0
   let hdr=make('tr','',box);[t('Pekan · Item','Week · Item'),t('Unit','Units'),t('Dari 40','Out of 40')].forEach(h=>make('th',h,hdr).scope='col')
   for(const [w,n,v] of [[1,names[0],18],[1,names[1],32],[2,names[0],26],[2,names[1],14]]){
    if(+s.value&&+s.value!==w&&!old)continue
    if(+s.value&&+s.value!==w){total+=v;continue}
    let row=make('tr','',box);make('td','0'+w+' · '+n,row);make('td',v,row);let m=make('meter','',make('td','',row));m.max=40;m.value=v;m.setAttribute('aria-label',n);total+=v
   }say(t('Unit terjual ','Units sold ')+total)
  }view();break}
// VC10
 case 'VC10':{
  let input=field('Markdown','# Kopi\n**Arabika**','area'),box=div('d-preview')
  function view(){box.replaceChildren();for(let l of input.value.split('\n')){
   let m=l.match(/^(#{1,3}) (.*)/);let p=make(m?'h'+(m[1].length+2):'p','',box)
   ;(m?m[2]:l).split(/(\*\*.+?\*\*)/).forEach((x,i)=>make(i%2&&!old?'strong':'span',i%2&&!old?x.slice(2,-2):x,p))
  }say(input.value.trim()?'':invalid)}
  input.oninput=view;button(t('Unduh','Download'),()=>input.value.trim()?download(input.value):say(invalid));view();break}
// VC11
 case 'VC11':{
  let a=field(t('Subjek','Subject')),b=field(t('Pertahankan','Preserve')),s=select(t('Bingkai','Framing'),['1:1','3:2','9:16'],view),out=make('pre')
  function view(){out.textContent=a.value.trim()&&b.value.trim()&&a.value.trim()!==b.value.trim()?a.value.trim()+' · '+s.selectedOptions[0].textContent+' · '+t('Pertahankan ','Preserve ')+b.value.trim():'';say(out.textContent?'':t('Isi dua bidang berbeda.','Use two distinct fields.'))}
  a.oninput=b.oninput=view;button(t('Salin','Copy'),()=>out.textContent&&copy(out.textContent));button(t('Unduh','Download'),()=>out.textContent&&download(out.textContent));view();break}
// VC12
 case 'VC12':{
  let n=field(t('Nama bidikan','Shot name')),d=field(t('Detik','Seconds'),'3','number'),list=[[t('Pembuka','Opening'),2],[t('Detail','Detail'),4]]
  button(t('Tambah','Add'),()=>{if(!n.value.trim()||!Number.isInteger(+d.value)||+d.value<1||+d.value>60)return say(invalid);list.push([n.value,+d.value]);n.value='';view()})
  let box=div();function view(){box.replaceChildren();let sum=0;list.forEach(([a,b],i)=>{let row=line((i+1)+' · '+a,b+' s',box);sum+=b
   if(i)button('↑ '+a,()=>{[list[i],list[i-1]]=[list[i-1],list[i]];view()},row)
   button('× '+a,()=>{list.splice(i,1);view()},row)
  });say('Total '+sum+' s')}
  button(t('Unduh','Download'),()=>list.length?download(JSON.stringify(list),'json'):say(invalid));view();break}
// VC13
 case 'VC13':{
  let name=field(t('Label bidang','Field label')),req=field(t('Wajib','Required'),'','checkbox');req.checked=true
  let items=[];button(t('Tambah','Add'),()=>{let title=name.value.trim();if(!title||items.some(x=>x.title===title))return say(invalid);let x=field(title+(req.checked?' *':''),'','text',box);x.title=title;x.required=req.checked;items.push(x);name.value='';say('');x.focus()})
  let box=div('d-preview');button(t('Periksa','Validate'),()=>{for(let x of items){let bad=x.required&&!x.value.trim();x.setAttribute('aria-invalid',String(!!bad));if(bad){x.focus();return say(t('Wajib diisi · ','Required · ')+x.title)}}say(items.length?'OK':invalid)});break}
// VC14
 case 'VC14':{
  make('h3',t('Simulasi · tanpa reservasi nyata','Simulation · no real reservations'));let slots=new Set(['09:00'])
  for(const hour of ['09:00','10:00','11:00'])button(hour,()=>{if(slots.has(hour))return say(t('Waktu terisi ','Slot taken ')+hour);slots.add(hour);say(t('Dipilih ','Selected ')+hour)})
  button(t('Atur ulang','Reset'),()=>{slots=new Set(['09:00']);say('09:00')});break}
// VC15
 case 'VC15':{
  const state=[t('Antrean','Queue'),t('Proses','Doing'),t('Selesai','Done')],cards=['PRD','UI','QA']
  let a=get([0,1,0],v=>Array.isArray(v)&&v.length===3&&v.every(n=>[0,1,2].includes(n))),past=[]
  let box=div(),undo=button(t('Urungkan','Undo'),()=>{if(past.length){a=past.pop();render()}})
  function render(){box.replaceChildren();cards.forEach((c,i)=>{let row=line(c,state[a[i]],box)
   for(let d of [-1,1])button((d>0?'→ ':'← ')+c,()=>{past.push([...a]);a[i]+=d;render();box.querySelectorAll('div')[i].querySelector('button:not(:disabled)').focus()},row).disabled=!state[a[i]+d]})
   undo.disabled=!past.length;save(a);say(state[2]+' · '+a.filter(n=>n===2).length+'/3')
  }render();break}
// VC16
 case 'VC16':{
  let idx=[['RAG',1,'AI data'],['AI',1,'RAG'],['CSS',2,'web'],['HTML',2,'web data']],q=field(t('Cari','Search')),s=select(t('Kategori','Category'),[t('Semua','All'),'AI','Web'],render),box=div()
  function render(){box.replaceChildren();let x=q.value.trim().toUpperCase(),hits=idx.filter(([a,n,b])=>(!+s.value||n===+s.value)&&(a+' '+b).toUpperCase().includes(x)).sort((a,b)=>Number(b[0]===x)-Number(a[0]===x))
   hits.forEach(([a,n,b])=>line(a,b,box));say(hits.length?hits.length+' / 4':t('Tidak ditemukan','No results'))}q.oninput=render;render();break}
// VC17
 case 'VC17':{
  let v=get(0,v=>Number.isInteger(v)&&v>=0&&v<=80)
  const p=field(t('Halaman terakhir dari 80','Last page out of 80'),v,'number'),m=make('progress');m.max=80;m.setAttribute('aria-label',t('Progres','Progress'));m.value=v
  function update(){let i=+p.value;if(!p.value||!Number.isInteger(i)||i<0||i>80)return say(invalid);m.value=i;say(i*1.25+'%');save(i)}
  p.oninput=update;button(t('Atur ulang','Reset'),()=>{p.value=0;update()});update();break}
// VC18
 case 'VC18':{
  const a=field(t('Penerima','Recipient')),b=field(t('Keputusan rapat','Meeting decision'),'','area'),c=field(t('Penanggung jawab','Owner')),out=make('pre')
  function render(){out.textContent=[a,b,c].every(x=>x.value.trim())?t('Untuk ','To ')+a.value+'\n\n'+b.value+'\n\n'+t('Tindak lanjut oleh ','Follow up by ')+c.value:'';say(out.textContent?'':invalid)}
  a.oninput=b.oninput=c.oninput=render;button(t('Unduh','Download'),()=>out.textContent?download(out.textContent,'txt'):say(invalid));break}
// VC19
 case 'VC19':{
  const panel=div('d-preview');let d=make('dialog','',panel);d.setAttribute('aria-label',t('Contoh dialog','Sample dialog'))
  make('p',t('Tutup dengan Escape.','Close with Escape.'),d);button(t('Tutup','Close'),()=>d.close(),d)
  let open=button(t('Dialog','Dialog'),()=>d.showModal(),panel);d.onclose=()=>open.focus()
  button(t('Ubah kontras','Toggle contrast'),()=>panel.classList.toggle('invert'),panel)
  const m=matchMedia('(prefers-reduced-motion: reduce)');say(m.matches?t('Gerak terbatas','Reduced motion'):t('Gerak standar','Standard motion'));break}
// VC20
 case 'VC20':{
  make('p',t('Tempel larik hasil uji. Setiap entri harus memiliki id unik dan status PASS, FAIL, BLOCKED atau NOT_RUN. Keputusan hanya untuk data ini.','Paste a test array. Each row needs a unique id and status PASS, FAIL, BLOCKED or NOT_RUN. Decision covers only these data.'))
  let a=field('JSON','[]','area')
  button(t('Periksa','Check'),()=>{try{let rows=JSON.parse(a.value);if(!Array.isArray(rows)||!rows.length||!rows.every(x=>x&&typeof x.id==='string'&&x.id.trim()&&['PASS','FAIL','BLOCKED','NOT_RUN'].includes(x.status))||new Set(rows.map(x=>x.id.trim())).size!==rows.length)throw Error()
   let failed=rows.filter(x=>x.status!=='PASS');say((failed.length?'HOLD':'GO')+' · '+(rows.length-failed.length)+' / '+rows.length+' '+failed.map(x=>x.id).join(', '))}catch{say('HOLD · '+invalid)}});break}
 }
}
