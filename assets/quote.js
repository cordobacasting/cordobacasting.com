/* Precios vigentes: Verano 2027. El total mensual es la suma de dos cuotas. */
(() => {
  const courses = [
    {id:'estilos-de-actuacion',name:'Seminario de estilos de actuación',monthly:65000,full:110000},
    {id:'actuacion-online',name:'Actuación frente a cámara online intensivo',monthly:45000,full:80000},
    {id:'improvisacion',name:'Taller de improvisación',monthly:45000,full:75000},
    {id:'monologos',name:'Taller de monólogos',monthly:0,full:60000},
    {id:'taller-de-escenas',name:'Taller intensivo de escenas',monthly:55000,full:95000}
  ];
  const money = n => '$' + new Intl.NumberFormat('es-AR',{maximumFractionDigits:0}).format(n);
  const state = courses.map(c => ({...c,on:false,mode:'full'}));
  // Only cart choices and payment modes, not names, phone numbers or tracking data.
  try {
    const saved=JSON.parse(window.sessionStorage?.getItem('cc_verano2027_plan')||'[]');
    if(Array.isArray(saved))state.forEach(c=>{const row=saved.find(r=>r.id===c.id);if(row){c.on=row.on===true;c.mode=row.mode==='monthly'&&c.monthly?'monthly':'full';}});
  } catch {}
  const choices = document.querySelector('#choices'), summary = document.querySelector('#summary'), send = document.querySelector('#send');
  if (!choices || !summary || !send) return;
  const copy = document.querySelector('#copy-quote'), status = document.querySelector('#copy-status');
  let message='', current=null, quoteTimer;
  choices.innerHTML = state.map((c,i)=>`<div class="choice"><input type="checkbox" id="c${i}" data-index="${i}"><label for="c${i}"><strong>${c.name}</strong><br><small class="muted">${c.monthly?`Pago completo: <del>${money(c.monthly*2)}</del> <strong>${money(c.full)}</strong> · Ahorrás ${money(c.monthly*2-c.full)}`:`${money(c.full)} · pago único`}</small></label>${c.monthly?`<select aria-label="Modalidad de pago de ${c.name}" data-mode="${i}"><option value="full">Pago completo · ${money(c.full)}</option><option value="monthly">2 cuotas de ${money(c.monthly)}</option></select>`:''}</div>`).join('');
  // Keep the checkboxes and dropdowns aligned with the restored plan.
  state.forEach((c,i)=>{
    const box=document.getElementById('c'+i);if(box)box.checked=c.on;
    const mode=choices.querySelector?.('select[data-mode="'+i+'"]');if(mode)mode.value=c.mode;
  });
  function update(userInitiated=false) {
    clearTimeout(quoteTimer);
    try{window.sessionStorage?.setItem('cc_verano2027_plan',JSON.stringify(state.map(c=>({id:c.id,on:c.on,mode:c.mode}))));}catch{}
    const chosen=state.filter(c=>c.on);
    const discount=[0,0,.10,.15,.20][Math.min(chosen.length,4)];
    let firstBase=0, secondBase=0, listBase=0;
    chosen.forEach(c=>{
      listBase+=c.monthly?c.monthly*2:c.full;
      if(c.mode==='monthly'&&c.monthly){firstBase+=c.monthly;secondBase+=c.monthly;}
      else firstBase+=c.full;
    });
    const subtotal=firstBase+secondBase, first=Math.round(firstBase*(1-discount)), second=Math.round(secondBase*(1-discount)), total=first+second;
    const upfrontSaving=listBase-subtotal, multiSaving=subtotal-total;
    const row=(label,value)=>`<div class="line"><span>${label}</span><strong>${value}</strong></div>`;
    const generic='Hola Córdoba Casting! Quiero información sobre los cursos de verano.';
    if(!chosen.length){
      summary.innerHTML='<p>Seleccioná uno o más cursos para calcular tu inversión.</p>';
      current=null;message=generic;copy.disabled=true;
    }else{
      summary.innerHTML=(upfrontSaving?row('Valor sin pago anticipado',money(listBase))+row('Ahorro por pago completo','−'+money(upfrontSaving)):'')
        +row('Subtotal',money(subtotal))+row('Descuento por combinar ('+Math.round(discount*100)+'%)','−'+money(multiSaving))
        +`<p class="muted" style="margin:20px 0 0">Total de la formación</p><div class="total">${money(total)}</div>`
        +(upfrontSaving+multiSaving>0?`<p class="saving">Ahorrás ${money(upfrontSaving+multiSaving)} en total.</p>`:'')
        +row(second?'Primer pago':'Pago único',money(first))+(second?row('Segundo pago',money(second)):'');
      message=['Hola Córdoba Casting! Quiero consultar por estos cursos de verano:',...chosen.map(c=>'• '+c.name+' — '+(c.mode==='monthly'&&c.monthly?'2 cuotas de '+money(c.monthly):'pago completo '+money(c.full))),'Descuento por combinar: '+Math.round(discount*100)+'%','Total: '+money(total), (second?'Primer pago: ':'Pago único: ')+money(first),...(second?['Segundo pago: '+money(second)]:[])].join('\n');
      current={content_ids:chosen.map(c=>c.id),content_type:'product',content_name:chosen.map(c=>c.name).join(' + '),value:total,currency:'ARS',num_items:chosen.length,signature:chosen.map(c=>c.id+':'+c.mode).join('|')};
      copy.disabled=false;
    }
    window.CCQuote={get:()=>current, getMessage:()=>message, getSelections:()=>state.filter(c=>c.on).map(c=>({id:c.id,name:c.name,mode:c.mode,monthly:c.monthly,full:c.full})), selected:i=>!!state[i]?.on};
    if(typeof CustomEvent==='function'&&document.dispatchEvent)document.dispatchEvent(new CustomEvent('cc:quote-change'));
    send.href='https://wa.me/5493515908721?text='+encodeURIComponent(message);
    if(status)status.textContent='';
    // Una selección válida y estabilizada cuenta como cotización; copiar o enviar evita doble registro.
    if(userInitiated&&current)quoteTimer=setTimeout(()=>window.CCMarketing?.quote(current),750);
  }
  choices.addEventListener('change',e=>{
    if(e.target.matches('input[data-index]'))state[Number(e.target.dataset.index)].on=e.target.checked;
    if(e.target.matches('select[data-mode]')){
      const i=Number(e.target.dataset.mode);
      state[i].mode=e.target.value;
      state[i].on=true;document.getElementById('c'+i).checked=true;
    }
    update(true);
  });
  window.CCSelectCourse=(i,on=true)=>{if(!state[i])return;state[i].on=on;document.getElementById('c'+i).checked=on;update(true);};
  window.add=i=>{window.CCSelectCourse(i,true);location.hash='cotizador';};
  copy.addEventListener('click',async()=>{
    if(!current)return;
    const text=window.CCMarketing?.withReference(message)||message;
    try{await navigator.clipboard.writeText(text);}
    catch{
      const field=document.createElement('textarea');field.value=text;field.style.position='fixed';field.style.opacity='0';document.body.append(field);field.select();
      const ok=document.execCommand('copy');field.remove();if(!ok){status.textContent='No se pudo copiar. Podés enviar la cotización por WhatsApp.';return;}
    }
    status.textContent='Cotización copiada.';
    window.CCMarketing?.quote(current);
  });
  const pre=new URLSearchParams(location.search).get('curso'), idx=state.findIndex(c=>c.id===pre);
  if(idx>=0){state[idx].on=true;document.getElementById('c'+idx).checked=true;}
  update();
})();
