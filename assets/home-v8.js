(() => {
  const $ = (s, el=document)=>el.querySelector(s), $$=(s,el=document)=>Array.from(el.querySelectorAll(s));
  const tabs=$$('[data-course-tab]'), panels=$$('[data-panel]'), choices=$$('[data-add]');
  const names=['estilos-de-actuacion','actuacion-online','improvisacion','monologos','taller-de-escenas'];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const money=n=>'$'+new Intl.NumberFormat('es-AR',{maximumFractionDigits:0}).format(n);
  const pref=new URLSearchParams(location.search).get('curso');
  const pre=names.indexOf(pref);
  function selectTab(index,focus=false) {
    if(!tabs[index])return;
    tabs.forEach((t,i)=>{t.setAttribute('aria-selected',String(i===index));t.tabIndex=i===index?0:-1});
    panels.forEach((p,i)=>p.hidden=i!==index);
    if(focus)tabs[index].focus();
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',()=>selectTab(i));
    tab.addEventListener('keydown',e=>{
      let n;
      if(e.key==='ArrowRight'||e.key==='ArrowDown')n=(i+1)%tabs.length;
      if(e.key==='ArrowLeft'||e.key==='ArrowUp')n=(i-1+tabs.length)%tabs.length;
      if(e.key==='Home')n=0;
      if(e.key==='End')n=tabs.length-1;
      if(n!==undefined){e.preventDefault();selectTab(n,true);}
    });
  });
  selectTab(pre>=0?pre:0);
  function sync() {
    const current=window.CCQuote?.get();
    const selected=window.CCQuote?.getSelections()||[];
    const list=$('#mini-list');
    if(list) {
      list.replaceChildren();
      if(!selected.length){
        const li=document.createElement('li');li.textContent='Todavía no seleccionaste cursos.';list.append(li);
      } else selected.forEach(c=>{
        const li=document.createElement('li');li.textContent=c.name;list.append(li);
      });
    }
    if($('#mini-total'))$('#mini-total').textContent=current?money(current.value)+' total':'A partir de $45.000 por mes';
    if($('#mini-savings'))$('#mini-savings').textContent=current?selected.length+' '+(selected.length===1?'curso seleccionado':'cursos seleccionados')+' · Ver desglose de pagos':'10% OFF con 2 cursos · 15% con 3 · 20% con 4 o más';
    choices.forEach((b,i)=>{
      const on=window.CCQuote?.selected(i);b.setAttribute('aria-pressed',String(!!on));b.textContent=on?'Quitar de mi plan −':'Agregar a mi plan +';
      b.classList.toggle('outline',!!on);b.classList.toggle('primary',!on);
    });
  }
  document.addEventListener('cc:quote-change',sync);
  choices.forEach((b,i)=>b.addEventListener('click',()=>{
    if(!window.CCSelectCourse)return;
    const on=!window.CCQuote?.selected(i);window.CCSelectCourse(i,on);
    $('#selection-status').textContent=on?'Curso agregado a tu plan.':'Curso quitado de tu plan.';
  }));
  sync();
  // Mobile menu and video. No autoplay when reduced motion, data saver or mobile.
  const menu=$('.menu-toggle'),links=$('#nav-links');
  menu?.addEventListener('click',()=>{const open=links.classList.toggle('open');menu.setAttribute('aria-expanded',String(open))});
  $$('a',links).forEach(a=>a.addEventListener('click',()=>{links.classList.remove('open');menu.setAttribute('aria-expanded','false')}));
  const vid=$('#heroVideo'),pause=$('#pauseVideo');
  function videoState(){if(vid&&pause)pause.textContent=vid.paused?'Reproducir video':'Pausar video'}
  if(vid&&pause){
    vid.muted=true;
    vid.addEventListener('play',videoState);vid.addEventListener('pause',videoState);
    pause.addEventListener('click',()=>{if(vid.paused)vid.play().catch(()=>{});else vid.pause()});
    if(!reduced.matches&&!navigator.connection?.saveData&&matchMedia('(min-width: 850px)').matches)vid.play().catch(()=>{});
    reduced.addEventListener?.('change',e=>{if(e.matches)vid.pause()});
  }
  // Load the external YouTube player only when requested.
  $('#play-work')?.addEventListener('click',()=>{
    const player=$('#work-player');const iframe=document.createElement('iframe');
    iframe.src='https://www.youtube-nocookie.com/embed/u19NDeHViEs?start=13&autoplay=1&rel=0';
    iframe.title='Monólogo filmado en el taller de escenas de Córdoba Casting';
    iframe.allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.referrerPolicy='strict-origin-when-cross-origin';iframe.allowFullscreen=true;player.replaceChildren(iframe);iframe.focus();
  });
  const bar=$('#mobile-bar');
  if(bar&&'IntersectionObserver' in window){
    const visible=new Map();
    const observer=new IntersectionObserver(entries=>{
      entries.forEach(e=>visible.set(e.target.id||'hero',e.isIntersecting));
      bar.classList.toggle('is-hidden',Array.from(visible.values()).some(Boolean));
    },{threshold:.12});
    const hero=$('.hero'),form=$('#lead-form');
    if(hero)observer.observe(hero);if(form)observer.observe(form);
  }
  const form=$('#lead-form'),status=$('#lead-status'),submit=$('#lead-submit'),note=$('#lead-note');
  const endpoint=window.CCLeadConfig?.endpoint?.trim()||'';
  // A configured endpoint must accept JSON and return {ok:true} only after persistence.
  if(endpoint){
    submit.textContent='Enviar solicitud';
    note.textContent='Enviaremos tus datos al equipo de Córdoba Casting. La solicitud no reserva una vacante automáticamente.';
  }
  form?.addEventListener('submit',async(e)=>{
    e.preventDefault();
    const quote=window.CCQuote?.get();
    if(!quote){status.textContent='Elegí al menos un curso antes de enviar tu solicitud.';$('#choices')?.scrollIntoView({behavior:reduced.matches?'auto':'smooth',block:'center'});return;}
    const data=new FormData(form),name=String(data.get('name')||'').trim(),email=String(data.get('email')||'').trim(),phone=String(data.get('phone')||'').trim();
    if(name.length<3||!phone.match(/^[+()\d\s.-]{7,35}$/)||phone.replace(/\D/g,'').length<8){status.textContent='Revisá tu nombre y número de WhatsApp.';return;}
    const selections=window.CCQuote.getSelections().map(c=>({id:c.id,mode:c.mode}));
    const text=(window.CCQuote.getMessage()||'')+'\n\nDatos de contacto:\nNombre: '+name+'\nCorreo: '+email+'\nWhatsApp: '+phone;
    const message=window.CCMarketing?.withReference(text)||text;
    const url='https://wa.me/5493515908721?text='+encodeURIComponent(message);
    if(!endpoint){
      status.textContent='Abrimos WhatsApp. Confirmá el envío del mensaje para compartir tu solicitud.';
      window.CCMarketing?.contact('formulario_verano',quote);
      location.href=url;
      return;
    }
    submit.disabled=true;status.textContent='Enviando tu solicitud…';
    try{
      const res=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name,email,phone,courses:selections,agree:true,source:window.CCMarketing?.reference()||''})});
      const result=await res.json();
      if(!res.ok||result.ok!==true)throw new Error('No se pudo registrar');
      window.CCMarketing?.lead(quote);
      status.textContent='Recibimos tu solicitud. Te contactaremos para confirmar disponibilidad y coordinar el pago.';
      submit.textContent='Solicitud recibida';
      // Do not echo personal data in analytics or on the page.
      Array.from(form.elements).forEach(e=>e.disabled=true);
      form.reset();
    }catch{
      status.replaceChildren(document.createTextNode('No pudimos registrar la solicitud. '));
      const a=document.createElement('a');a.href=url;a.textContent='Podés enviarla por WhatsApp.';a.style.textDecoration='underline';status.append(a);submit.disabled=false;
    }
  });
})();
