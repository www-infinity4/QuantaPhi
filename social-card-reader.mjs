// Read only text supplied by the card's authorized provider. Keep the original DOM mounted.
export function mountReader(root,provider,read){
 const button=document.createElement('button'),dialog=document.createElement('dialog');
 button.type='button';
 button.className=provider==='X'?'xt-button':'qcx-button';
 button.textContent=provider==='Facebook'?'Check reading availability':'Read here';
 button.style.minHeight='44px';
 const title=document.createElement('h3'),body=document.createElement('p'),close=document.createElement('button');
 title.textContent=provider;
 dialog.setAttribute('aria-label',provider+' reader');
 dialog.style.cssText='max-width:min(90vw,34rem);box-sizing:border-box;max-height:80dvh;overflow:auto;overflow-wrap:anywhere';
 body.style.whiteSpace='pre-wrap';
 close.type='button';close.textContent='Close';close.style.minHeight='44px';
 dialog.append(title,body,close);
 root.append(button,dialog);
 button.addEventListener('click',()=>{
  const item=read();
  body.textContent=!navigator.onLine?'Offline. Reconnect and try again.':
   !item?.supported?'In-card reading is unavailable for this source.':
   !item.connected?'Sign in to '+provider+' to read this post.':
   item.text||'No readable text is available.';
  dialog.showModal();
 });
 close.onclick=()=>dialog.close();
 dialog.onclose=()=>{body.textContent='';button.focus({preventScroll:true})};
}
