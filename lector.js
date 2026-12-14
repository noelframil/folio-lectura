(async()=>{
  const fragmento=location.hash.slice(1);
  const equipo=fragmento.startsWith('equipo.');
  const key=equipo?fragmento.slice(7):fragmento;
  history.replaceState(null,'',location.pathname);
  const status=document.getElementById('status');
  if(!/^[a-f0-9]{64}$/.test(key)){
    status.textContent='Abre el enlace privado completo para consultar el informe.';
    return;
  }
  async function open(name,hex){
    const res=await fetch('https://raw.githubusercontent.com/noelframil/folio-lectura/main/'+name+'?v='+Date.now(),
      {cache:'no-store',signal:AbortSignal.timeout?.(name==='latest.bin'?25000:60000)});
    if(!res.ok)throw Error();
    const b=new Uint8Array(await res.arrayBuffer());
    const k=await crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['decrypt']);
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:new TextEncoder().encode(name)},k,b.slice(12));
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }
  try{
    const r=await open(equipo?'equipo.bin':'base.bin',key);
    const weekKey=r.weekKey;
    delete r.weekKey;
    let last=null,busy=false,pending=false;
    const paused=()=>document.hidden||document.querySelector('#ficha[aria-hidden="false"]');
    function notify(){
      if(!pending||paused())return;
      pending=false;
      document.dispatchEvent(new Event('informe:semana'));
    }
    async function refresh(){
      if(busy||(last!==null&&paused()))return;
      if(last!==null&&Date.now()-last<(r.error?60000:300000))return notify();
      busy=true;
      const previous=r.week?.corte;
      try{
        const next=await open('latest.bin',weekKey);
        if((previous&&!next)||(next!==null && (next.empresa!=='201'||next.version!==1||!next.cuentas||
          !/^\d{4}-\d{2}-\d{2}$/.test(next.corte)||new Date(next.corte).toISOString().slice(0,10)!==next.corte||
          next.corte<(previous||r.initial.corte))))throw Error();
        r.week=next;
        r.error=false;
      }catch{r.error=true}
      finally{last=Date.now();busy=false}
      // Si se abrió una ficha mientras llegaba la respuesta, repintar al cerrarla.
      pending=!!window.report;
      notify();
    }
    await refresh();
    setInterval(refresh,60000);
    document.addEventListener('visibilitychange',refresh);
    document.addEventListener('informe:cierre',refresh);
    document.title=r.title;
    const css=document.createElement('style');css.textContent=r.css;document.head.append(css);
    document.body.removeAttribute('style');document.body.className=r.classes;document.body.innerHTML=r.html;
    window.report=r;
    const script=document.createElement('script');
    script.src=URL.createObjectURL(new Blob([r.script],{type:'text/javascript'}));
    document.body.append(script);
  }catch{status.textContent='No se pudo abrir el informe. Comprueba el enlace privado y la conexión.'}
})();
