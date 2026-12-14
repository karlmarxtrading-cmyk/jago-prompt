'use strict';
(() => {
  const {tr:t, get, put, copy, announce} = window.Jago;
  const one = (s, root=document) => root.querySelector(s);
  const many = (s, root=document) => Array.from(root.querySelectorAll(s));
  const lang = document.documentElement.lang;
  const locale = lang==='id' ? 'id-ID' : 'en-US';
  const current = one('[data-chapter]')?.dataset.chapter;
  const chapter = n => 'MC'+String(n).padStart(2,'0');
  const completed = n => get('done.'+chapter(n))==='1';
  const messages = {
    temporary: t('Penyimpanan mati atau tidak tersedia. Perubahan hanya berlaku selama halaman ini terbuka.','Storage is off or unavailable. Changes last only while this page stays open.'),
    invalid: t('Gunakan bilangan bulat dalam batas yang tertera.','Use a whole number within the stated range.')
  };

  function checkStorage() {
    try {
      if (localStorage.getItem('jp.store')==='off') throw Error();
      put('vc.probe','1');
      const ok=localStorage.getItem('jp.vc.probe')==='1';
      put('vc.probe',null);
      if (!ok) throw Error();
    } catch {
      one('[data-storage]').textContent=messages.temporary;
    }
  }
  function remember(k,v) {
    put('vc.'+k,v);
    try {
      if (v!==localStorage.getItem('jp.vc.'+k)) throw Error();
    } catch { one('[data-storage]').textContent=messages.temporary; }
  }
  function progress() {
    let done=0, first=0;
    for(let i=1;i<=20;i++){
      const mark=one('[data-mark="'+chapter(i)+'"]');
      const yes=completed(i);
      if(mark)mark.textContent=yes?t('Selesai','Done'):'';
      if(yes)done++;else if(!first)first=i;
    }
    one('.mc-progress progress').value=done;
    one('[data-total]').textContent=done+' / 20 '+t('bab selesai','chapters complete');
    const resume=one('[data-resume]');
    if(!resume)return;
    const last=Number(get('vc.last'));
    const next=Number.isInteger(last)&&last>0&&last<=20&&!completed(last)?last:first||1;
    resume.href=one('[data-mark="'+chapter(next)+'"]').closest('a').href;
    resume.textContent=done===20?t('Pelajari kembali','Review course')+' →':
      (done||last?t('Lanjutkan bab ','Resume chapter '):t('Mulai bab ','Start chapter '))+next+' →';
  }

  function openTarget() {
    const el=document.getElementById(location.hash.slice(1));
    if(!el || !el.closest('.mc'))return;
    const filter=one('#mc-filter');
    if(filter && el.closest('[hidden]')){
      filter.value='';filter.dispatchEvent(new Event('input'));
    }
    for(let parent=el;parent;parent=parent.parentElement){
      if(parent.tagName==='DETAILS')parent.open=true;
    }
    requestAnimationFrame(()=>{
      el.scrollIntoView({block:'start',behavior:'instant'});
      if(el.tagName==='DETAILS')one('summary',el).focus({preventScroll:true});
    });
  }
  function decision() {
    const field=one('#mc-pass');
    if(!field)return;
    function show(){
      const count=Number(field.value), missing=45-count;
      const ratio=(100*count/45).toLocaleString(locale,{maximumFractionDigits:2});
      const verdict=missing?'HOLD':'GO';
      one('[data-decision]').textContent=verdict;
      one('[data-rate]').textContent=count+' / 45  ·  '+ratio+'%';
      one('[data-reason]').textContent=verdict+' · '+(missing?
        t(missing+' gerbang wajib belum lulus.',missing+' required '+(missing===1?'gate remains':'gates remain')+' open.'):
        t('Lulus pradeployment dalam simulasi. Live belum diuji.','Simulated pre-deployment only. Live remains untested.'));
      field.setAttribute('aria-valuetext',count+' / 45 · '+verdict);
    }
    field.addEventListener('input',show);
    one('[data-restart]').addEventListener('click',()=>{field.value='40';show();field.focus();});
    show();
  }

  function quiz() {
    const panel=one('[data-correct]');
    if(!panel)return;
    const explanation=one('.mc-tip');
    many('[data-answer]').forEach(button=>button.addEventListener('click',()=>{
      const correct=button.dataset.answer===panel.dataset.correct;
      many('[data-answer]').forEach(b=>b.setAttribute('aria-pressed',String(button===b)));
      one('[data-feedback]').textContent=correct?t('Tepat. Periksa alasan di bawah.','Correct. Check the reason below.'):
        t('Belum tepat. Baca alasannya lalu coba lagi.','Try again after reading the explanation.');
      explanation.open=true;
    }));
    const checks=many('[data-check]');
    const count=()=>{
      if(checks.length) one('[data-recall]').textContent=checks.filter(x=>x.checked).length+' / 20 '+t('dikuasai','reviewed');
    };
    checks.forEach(c=>{
      c.checked=get('vc.'+c.dataset.check)==='1';
      c.addEventListener('change',()=>{remember(c.dataset.check,c.checked?'1':null);count();});
    });
    count();
  }

  function filterItems() {
    const input=one('#mc-filter');
    if(!input)return;
    const norm=s=>s.toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'');
    const items=many('[data-filterable]').map(el=>{
      const fields=el.tagName==='DETAILS'?many('summary,p',el):[el];
      return {el,text:norm(fields.map(x=>x.textContent).join(' '))};
    });
    const groups=many('.mc-section').filter(el=>one('[data-filterable]',el));
    const show=()=>{
      const terms=norm(input.value.trim()).split(/\s+/);
      let found=0;
      for(const {el,text} of items){
        el.hidden=!terms.every(term=>text.includes(term));
        if(!el.hidden)found++;
      }
      for(const section of groups){
        section.hidden=!one('[data-filterable]:not([hidden])',section);
        if(terms[0]&&!section.hidden)section.open=true;
      }
      one('[data-count]').textContent=found?found+' / '+items.length+' '+t('ditemukan','found'):
        t('Tidak ada hasil. Hapus pencarian atau ganti kata.','No results. Clear your search or try another term.');
    };
    input.addEventListener('input',show);
    one('[data-clear-mc]').addEventListener('click',()=>{input.value='';show();input.focus();});
    // A chapter outline link must also reveal sections hidden by a filter.
    document.addEventListener('click',e=>{
      if(e.target.closest('.mc-local a') && input.value){input.value='';show();}
    });
    show();
  }

  function register() {
    const gates=many('[data-gate]');
    if(!gates.length)return;
    const proof=id=>one('[data-proof="'+id+'"]');
    const count=()=>{
      const reviewed=gates.filter(s=>s.value!=='NOT TESTED').length;
      one('[data-gate-count]').textContent=reviewed+' / 50 '+t('ditandai','marked');
    };
    for(const gate of gates){
      const id=gate.dataset.gate,note=proof(id),saved=get('vc.'+id);
      if([...gate.options].some(o=>o.value===saved))gate.value=saved;
      note.value=(get('vc.note.'+id)||'').slice(0,500);
      gate.addEventListener('change',()=>{remember(id,gate.value);count();});
      note.addEventListener('input',()=>remember('note.'+id,note.value||null));
    }
    count();
    one('[data-export-gates]').addEventListener('click',()=>{
      const quote=v=>'"'+(/^\s*[=+@-]/.test(v)?"'":'')+v.replaceAll('"','""')+'"';
      const lines=['gate_id,gate_name,exercise_status,evidence_or_limit,scope'];
      for(const g of gates){
        const id=g.dataset.gate, el=g.closest('details'), note=proof(id);
        if(['PASS','N/A'].includes(g.value)&&!note.value.trim()){
          const filter=one('#mc-filter');filter.value='';filter.dispatchEvent(new Event('input'));
          el.closest('.mc-section').open=true;el.open=true;note.focus();
          announce(t('Lengkapi bukti PASS atau alasan N/A untuk ','Supply evidence for PASS or the reason for N/A at ')+id);
          return;
        }
        lines.push([id,one('summary span',el).textContent,g.value,note.value,'PRACTICE'].map(quote).join(','));
      }
      window.jpDownload('Jago-Prompt-G01-G50-'+lang+'.csv','\ufeff'+lines.join('\r\n')+'\r\n');
    });
  }

  function activities() {
    const cost=one('#mc-users');
    if(cost){
      function price(){
        one('#mc-price').textContent=cost.value!==''&&cost.validity.valid?
          'Rp'+(300000+3000*cost.valueAsNumber).toLocaleString(locale):messages.invalid;
      }
      cost.addEventListener('input',price);price();
    }
    const role=one('#mc-role'), listing=one('#mc-list');
    if(role){
      function update(){
        const show=listing.checked,allow=role.value==='premium';
        one('[data-policy]').textContent=t('Judul di katalog publik','Title in public catalogue')+' · '+
          (show?t('tampil','visible'):t('tersembunyi','hidden'))+'. '+t('Isi Premium','Premium questions')+
          ' · '+(allow?t('diizinkan','allowed'):t('ditolak','denied'))+'.';
      }
      [role,listing].forEach(el=>el.addEventListener('change',update));update();
    }
    const scores=many('[data-score]');
    if(scores.length){
      function total(){
        const valid=scores.every(s=>s.validity.valid&&s.value!=='');
        one('[data-score-total]').textContent=valid?scores.reduce((a,b)=>a+b.valueAsNumber,0)+' / 100':messages.invalid;
      }
      scores.forEach(el=>{
        const k='score.'+el.dataset.score;
        el.value=get('vc.'+k)||'0';
        el.addEventListener('input',()=>{if(el.validity.valid)remember(k,el.value);total();});
      });total();
    }
  }
  function catalogue() {
    const group=one('#mc-group'), query=one('#mc-math');
    if (!group) return;
    const banks=many('[data-bank]'), steps=many('[data-step]'), size=3;
    let at=0;
    function update(delta=0){
      const q=query.value.trim().toLowerCase();
      const filtered=banks.filter(x=>(!group.value||group.value===x.dataset.bank)&&
        one('span',x).textContent.toLowerCase().includes(q));
      const total=filtered.reduce((sum,x)=>sum+Number(x.dataset.size),0);
      const pages=Math.max(1,Math.ceil(filtered.length/size));
      at=delta?Math.max(0,Math.min(pages-1,at+delta)):0;
      const page=filtered.slice(at*size,at*size+size);
      for(const item of banks)item.hidden=!page.includes(item);
      steps[0].disabled=at===0;
      steps[1].disabled=at+1>=pages;
      one('#mc-tally').textContent=filtered.length?
        filtered.length+t(' bank · ',' banks · ')+total+t(' soal · Halaman ',' questions · Page ')+(at+1)+' / '+pages:
        t('Tidak ada bank yang cocok. Atur ulang filter.','No banks match. Reset the filters.');
    }
    group.addEventListener('change',()=>update());
    query.addEventListener('input',()=>update());
    steps.forEach(s=>s.addEventListener('click',()=>update(Number(s.dataset.step))));
    one('#mc-all').addEventListener('click',()=>{group.value='';query.value='';update();query.focus();});
    update();
  }
  catalogue();
  checkStorage();
  if(current)remember('last',current.slice(2));
  document.addEventListener('jp-preferences',progress);
  window.addEventListener('pageshow',progress);
  window.addEventListener('storage',progress);
  window.addEventListener('hashchange',openTarget);
  document.addEventListener('click',e=>{
    const button=e.target.closest('.mc-code button');
    if(!button)return;
    const raw=one('pre code',button.closest('.mc-code')).textContent;
    if(button.dataset.file)window.jpDownload(button.dataset.file,raw);else copy(raw);
  });
  progress();decision();quiz();filterItems();register();activities();openTarget();
})();
