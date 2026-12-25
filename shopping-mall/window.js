// Keep the originating document and its players alive between shopping visits.
const panel = document.createElement('dialog');
panel.id = 'mallWindow';
panel.setAttribute('aria-label', 'QuantaPhi Shopping Mall');
panel.innerHTML = `<div><strong>QuantaPhi · Mall</strong>
 <button type="button" id="mallPause">Pause music</button>
 <button type="button" autofocus id="mallClose">Close</button></div>
 <iframe title="Shopping Mall" src="/shopping-mall/?embedded=1"></iframe>`;
const paused = new Set();
const music = panel.querySelector('#mallPause');
music.onclick = () => {
 const resume = paused.size > 0;
 if (!resume) {
  for (const audio of document.querySelectorAll('audio')) {
   if (!audio.paused) { audio.pause(); paused.add(audio); }
  }
  const radio = document.querySelector('iframe[src^="https://www.youtube.com/embed/"][src*="enablejsapi=1"]');
  if (radio) paused.add(radio);
 }
 for (const player of paused) {
  if (!player.isConnected) continue;
  if (player.tagName === 'IFRAME') {
   player.contentWindow.postMessage(JSON.stringify({event:'command',func:resume?'playVideo':'pauseVideo',args:[]}), 'https://www.youtube.com');
  } else if (resume) player.play().catch(()=>{});
 }
 if (resume) paused.clear();
 music.toggleAttribute("data-paused",paused.size>0);
 music.textContent = paused.size ? 'Resume music' : 'Pause music';
};
panel.querySelector('#mallClose').onclick = () => panel.close();
document.addEventListener('click', event => {
 const link = event.target.closest?.('a[href="/shopping-mall/"]');
 if (!link || event.defaultPrevented || event.button || event.ctrlKey || event.metaKey ||
     event.shiftKey || event.altKey || !panel.showModal) return;
 event.preventDefault();
 event.stopPropagation();
 if (!panel.isConnected) document.body.append(panel);
 panel.showModal();
}, true);
