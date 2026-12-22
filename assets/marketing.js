/* Medición opcional de Córdoba Casting: Meta Pixel y GA4, solo tras consentimiento explícito. */
(() => {
  const PIXEL='541509725150960', GA='G-0DH9XQ9TX7', CONSENT='cc_measurement_consent_v2', LEGACY='cc_marketing_consent_v1', ATTR='cc_utm_v1';
  const read=(storage,key)=>{try{return window[storage].getItem(key)}catch{return null}};
  const write=(storage,key,value)=>{try{window[storage].setItem(key,value)}catch{}};
  const remove=(storage,key)=>{try{window[storage].removeItem(key)}catch{}};
  const preference=()=>read('localStorage',CONSENT)||(read('localStorage',LEGACY)==='rejected'?'rejected':null);
  let accepted=preference()==='accepted', initialized=false,gaInitialized=false;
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
  const gaEvent=(event,data={})=>{
    if(!accepted||!gaInitialized||typeof window.gtag!=='function')return false;
    window.gtag('event',event,data);return true;
  };
  function startGA(){
    if(!accepted||gaInitialized)return;
    window['ga-disable-'+GA]=false;
    window.dataLayer=window.dataLayer||[];
    window.gtag=function(){window.dataLayer.push(Array.from(arguments));};
    window.gtag('consent','default',{analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
    window.gtag('consent','update',{analytics_storage:'granted'});
    window.gtag('js',new Date());
    const page=new URL(location.href);
    const clean=new URL(page.origin+page.pathname);
    knownKeys.forEach(k=>{const val=safe(page.searchParams.get(k));if(val)clean.searchParams.set(k,val);});
    window.gtag('config',GA,{page_location:clean.href,allow_google_signals:false,allow_ad_personalization_signals:false});
    const tag=document.createElement('script');
    tag.async=true;tag.src='https://www.googletagmanager.com/gtag/js?id='+GA;
    document.getElementsByTagName('script')[0].parentNode.insertBefore(tag,document.getElementsByTagName('script')[0]);
    gaInitialized=true;
  }
  function track(event,data={},custom=false) {
    if(!accepted||!initialized||typeof window.fbq!=='function')return false;
    window.fbq(custom?'trackCustom':'track',event,data);
    const gaNames={ViewContent:'course_view',QuoteGenerated:'quote_generated',Contact:'whatsapp_click',MarchInterest:'march_interest',PhotoSessionClick:'photo_session_click'};
    const gaName=gaNames[event];
    if(gaName){
      const p={};
      if(Array.isArray(data.content_ids))p.course_ids=data.content_ids.join(',');
      if(data.content_name)p.course_name=data.content_name;
      if(Number.isFinite(data.value)){p.value=data.value;p.currency='ARS';}
      if(data.num_items)p.num_courses=data.num_items;
      if(data.contact_source)p.contact_source=data.contact_source;
      gaEvent(gaName,p);
    }
    return true;
  }
  function start() {
    if(!accepted||initialized)return;
    // Base oficial del Meta Pixel; no se crea una baliza noscript que eluda el consentimiento.
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('consent','grant');
    window.fbq('init',PIXEL);initialized=true;
    startGA();
    track('PageView');
    if(course)track('ViewContent',{content_ids:[course],content_name:courseName,content_type:'product'});
  }
  function choose(value) {
    const next=value==='accepted';
    if(!next&&initialized&&window.fbq)window.fbq('consent','revoke');
    if(!next&&gaInitialized){
      window['ga-disable-'+GA]=true;
      window.gtag('consent','update',{analytics_storage:'denied'});
    }
    accepted=next;write('localStorage',CONSENT,value);
    if(accepted){capture();start();}
    else{
      remove('sessionStorage',ATTR);
      // Elimina cookies propias del Pixel accesibles desde este dominio.
      ['_fbp','_fbc',...document.cookie.split(';').map(x=>x.split('=')[0].trim()).filter(k=>/^_ga(?:_|$)/.test(k))].forEach(k=>{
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
  function contact(source,q) {
    if(q)quote(q);
    const payload=q?{content_ids:q.content_ids,content_name:q.content_name,value:q.value,currency:q.currency,contact_source:source}:{contact_source:source};
    track('Contact',payload);
  }
  function lead(q) {
    if(q)quote(q);
    const payload=q?{content_ids:q.content_ids,content_name:q.content_name,value:q.value,currency:q.currency}:{};
    track('Lead',payload);
    gaEvent('generate_lead',q?{value:q.value,currency:q.currency,course_ids:q.content_ids.join(',')}:{}); 
  }
  window.CCMarketing={withReference,quote,contact,lead,reference};
  if(banner){
    banner.querySelector('[data-consent="accepted"]').addEventListener('click',()=>choose('accepted'));
    banner.querySelector('[data-consent="rejected"]').addEventListener('click',()=>choose('rejected'));
    document.querySelectorAll('[data-consent-settings]').forEach(el=>el.addEventListener('click',()=>{banner.hidden=false;banner.querySelector('button').focus();}));
    banner.hidden=!!preference();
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
    }else if(url.hostname==='www.instagram.com'&&url.pathname==='/cordoba.casting/') {
      gaEvent('instagram_click');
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
