(async()=>{
  const key=location.hash.slice(1);
  history.replaceState(null,'',location.pathname);
  const status=document.getElementById('status');
  if(!/^[a-f0-9]{64}$/.test(key)){
    status.textContent='Abre el enlace privado completo para consultar el informe.';
    return;
  }
  async function open(name,hex){
    const res=await fetch('https://raw.githubusercontent.com/noelframil/folio-lectura/main/'+name+'?v='+Date.now(),{cache:'no-store'});
    if(!res.ok)throw Error();
    const b=new Uint8Array(await res.arrayBuffer());
    const k=await crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),x=>parseInt(x,16)),'AES-GCM',false,['decrypt']);
    const data=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12),additionalData:new TextEncoder().encode(name)},k,b.slice(12));
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  }
  try{
    const r=await open('base.bin',key);
    try{r.week=await open('latest.bin',r.weekKey)}catch{r.error=true}
    delete r.weekKey;
    document.title=r.title;
    const css=document.createElement('style');css.textContent=r.css;document.head.append(css);
    document.body.removeAttribute('style');document.body.className=r.classes;document.body.innerHTML=r.html;
    window.report=r;
    const script=document.createElement('script');
    script.src=URL.createObjectURL(new Blob([r.script],{type:'text/javascript'}));
    document.body.append(script);
  }catch{status.textContent='No se pudo abrir el informe. Comprueba el enlace privado y la conexión.'}
})();
