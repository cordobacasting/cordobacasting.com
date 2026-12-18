/* Meta Pixel de Córdoba Casting. No se carga ni se registra actividad sin aceptación. */
(() => {
  const PIXEL='541509725150960', CONSENT='cc_marketing_consent_v1', ATTR='cc_utm_v1';
  const read=(storage,key)=>{try{return window[storage].getItem(key)}catch{return null}};
  const write=(storage,key,value)=>{try{window[storage].setItem(key,value)}catch{}};
  const remove=(storage,key)=>{try{window[storage].removeItem(key)}catch{}};
  let accepted=read('localStorage',CONSENT)==='accepted', initialized=false;
  const course=document.body.dataset.course||'';
  const courseName=document.body.dataset.courseName||'';
  const banner=document.querySelector('#cc-consent');
  const knownKeys=['utm_source','utm_medium','utm_campaign','utm_content'];
  const safe=value=>value&&/^[\p{L}\p{N}_. -]{1,100}$/u.test(value)?value:null;
  function capture() {
    if(!accepted)return;
    const params=new URLSearchParams(location.search);
    const fresh={};
    knownKeys.forEach(k=>{const value=safe(params.get(k));if(value)fresh[k]=value;});
    if(Object.keys(fresh).length)write('sessionStorage',ATTR,JSON.stringify(fresh));
  }
  function reference() {
    if(!accepted)return '';
    try{
      const data=JSON.parse(read('sessionStorage',ATTR)||'{}');
      return ['utm_campaign','utm_source','utm_medium','utm_content'].map(k=>safe(data[k])).filter(Boolean).join(' / ');
    }catch{return ''}
  }
  function withReference(text) {
    const clean=(text||'').replace(/\nReferencia de campaña: [^\n]*$/,'');
    const ref=reference();return clean+(ref?'\nReferencia de campaña: '+ref:'');
  }
  function track(event,data={},custom=false) {
    if(!accepted||!initialized||typeof window.fbq!=='function')return false;
    window.fbq(custom?'trackCustom':'track',event,data);
    return true;
  }
  function start() {
    if(!accepted||initialized)return;
    // Base oficial del Meta Pixel; no se crea una baliza noscript que eluda el consentimiento.
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('consent','grant');
    window.fbq('init',PIXEL);initialized=true;
    track('PageView');
    if(course)track('ViewContent',{content_ids:[course],content_name:courseName,content_type:'product'});
  }
  function choose(value) {
    const next=value==='accepted';
    if(!next&&initialized&&window.fbq)window.fbq('consent','revoke');
    accepted=next;write('localStorage',CONSENT,value);
    if(accepted){capture();start();}
    else{
      remove('sessionStorage',ATTR);
      // Elimina cookies propias del Pixel accesibles desde este dominio.
      ['_fbp','_fbc'].forEach(k=>{
        document.cookie=k+'=; Max-Age=0; path=/; SameSite=Lax';
        if(location.hostname.includes('.'))document.cookie=k+'=; Max-Age=0; path=/; domain=.'+location.hostname.replace(/^www\./,'')+'; SameSite=Lax';
      });
    }
    banner.hidden=true;
    // Retirar el script que ya se había cargado al revocar.
    if(!next&&initialized)location.reload();
  }
  const seenQuotes=new Set();
  function quote(q){
    if(!q||seenQuotes.has(q.signature))return;
    const {signature,...payload}=q;
    if(track('QuoteGenerated',payload,true))seenQuotes.add(signature);
  }
  window.CCMarketing={withReference,quote};
  if(banner){
    banner.querySelector('[data-consent="accepted"]').addEventListener('click',()=>choose('accepted'));
    banner.querySelector('[data-consent="rejected"]').addEventListener('click',()=>choose('rejected'));
    document.querySelectorAll('[data-consent-settings]').forEach(el=>el.addEventListener('click',()=>{banner.hidden=false;banner.querySelector('button').focus();}));
    banner.hidden=!!read('localStorage',CONSENT);
  }
  if(accepted){capture();start();}
  document.addEventListener('click',e=>{
    const a=e.target.closest('a[href]');
    if(!a)return;
    let url;try{url=new URL(a.href,location.href)}catch{return;}
    if(url.hostname==='wa.me'||url.hostname==='api.whatsapp.com'||url.hostname==='web.whatsapp.com'){
      const q=a.id==='send'?window.CCQuote?.get():null;
      if(q)quote(q);
      // No se incluyen nombres, teléfonos ni mensajes del visitante en los datos del evento.
      const payload=q?{content_ids:q.content_ids,content_name:q.content_name,value:q.value,currency:q.currency}:course?{content_ids:[course],content_name:courseName}:{};
      track('Contact',payload);
      const msg=url.searchParams.get('text');
      if(msg||reference()){url.searchParams.set('text',withReference(msg||'Hola Córdoba Casting! Quiero información.'));a.href=url.toString();}
    }else if(url.hostname==='cordobacasting-sesiones.netlify.app'){
      track('PhotoSessionClick',{content_name:'Sesiones fotográficas'},true);
    }
  },true);
  const wait=document.querySelector('#wait');
  if(wait)wait.addEventListener('submit',e=>{
    e.preventDefault();
    const f=new FormData(wait);
    const courseChoice=String(f.get('curso')||'');
    track('MarchInterest',{content_name:courseChoice},true);
    track('Contact',{content_name:courseChoice,contact_source:'lista_marzo'});
    const text=withReference('Hola! Quiero recibir novedades de marzo 2027. Nombre: '+f.get('nombre')+'; WhatsApp: '+f.get('telefono')+'; Curso: '+courseChoice);
    location.href='https://wa.me/5493515908721?text='+encodeURIComponent(text);
  });
})();
