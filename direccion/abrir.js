(async()=>{
 const hex=location.hash.slice(1);
 history.replaceState(null,'',location.pathname+location.search);
 const aviso=document.querySelector('[role=status]');
 if(!/^[a-f0-9]{64}$/.test(hex)||window!==window.top){aviso.textContent='Abre el enlace privado completo de Dirección en una pestaña independiente.';return}
 try {
  const clave=await crypto.subtle.importKey('raw',Uint8Array.from(hex.match(/../g),p=>parseInt(p,16)),'AES-GCM',false,['decrypt']);
  const response=await fetch('interfaz.bin?c='+Date.now(),{cache:'no-store',credentials:'omit'});
  if(!response.ok)throw Error();
  const b=new Uint8Array(await response.arrayBuffer());
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:b.subarray(0,12),additionalData:new TextEncoder().encode('interfaz.bin')},clave,b.subarray(12));
  const pkg=await new Response(new Blob([plain]).stream().pipeThrough(new DecompressionStream('gzip'))).json();
  const u=URL.createObjectURL(new Blob([pkg.init],{type:'text/javascript'}));
  try {const {iniciar}=await import(u);await iniciar(pkg,clave)}
  finally {URL.revokeObjectURL(u)}
 } catch(e) {aviso.textContent='No se ha podido abrir la consulta. Comprueba el enlace y la conexión.';}
})();
