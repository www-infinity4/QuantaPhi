import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:8799';test.use({viewport:{width:360,height:800}});
async function prepare(page){
 await page.clock.setFixedTime(new Date('2026-10-29T01:00:00Z'));
 await page.route('**/*',route=>{const u=new URL(route.request().url());
  if(u.origin===base)return route.continue();
  if(u.hostname==='www.kyoutv.com')return route.fulfill({contentType:'text/html',body:'<p>Publisher fixture, no verified game playback</p>'});
  return route.abort();
 });
}
test('Burger King search immediately returns its working Quick Card and original-site link, even offline',async({page})=>{
 await prepare(page);await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.getByRole('searchbox',{name:'Search anything',exact:true}).fill('burger king');await page.locator('#go').click();
 const card=page.locator('#quickCardSearchResults [data-quick-card-match="burger-king"]');await expect(card).toBeVisible();
 await expect(card.getByRole('link',{name:'Visit Burger King ↗',exact:true})).toHaveAttribute('href','https://www.bk.com/');
 await expect(card.getByRole('button',{name:'↗ Share',exact:true})).toBeVisible();
 await expect(card.getByRole('button',{name:'+ Collect',exact:true})).toBeVisible();
 await expect(card.getByRole('button',{name:'+1 Build',exact:true})).toBeVisible();
 await card.getByRole('button',{name:'◫ Preview',exact:true}).click();
 const preview=page.getByRole('dialog',{name:'Quick Card live preview'});await expect(preview).toBeVisible();
 const view=preview.frameLocator('iframe');await expect(view.getByRole('heading',{name:'Burger King',exact:true})).toBeVisible();
 await expect(view.getByRole('link',{name:'Visit original Burger King ↗',exact:true})).toHaveAttribute('href','https://www.bk.com/');
});
test('a new search replaces stale card matches and preserves ordinary research',async({page})=>{
 await prepare(page);await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 const q=page.getByRole('searchbox',{name:'Search anything',exact:true});
 await q.fill('burgerking');await q.press('Enter');await expect(page.locator('[data-quick-card-match="burger-king"]')).toBeVisible();
 await q.fill('google');await q.press('Enter');await expect(page.locator('[data-quick-card-match="google"]')).toBeVisible();await expect(page.locator('[data-quick-card-match="burger-king"]')).toHaveCount(0);
 await q.fill('unrelated-zzq-topic');await q.press('Enter');await expect(page.locator('#quickCardSearchResults')).toBeHidden();await expect(page.locator('#webSearchResults')).toBeVisible();
});
test('a search permalink restores the matching card without relying on a paid lookup',async({page})=>{
 await prepare(page);let jobs=0;await page.route('**/v1/cards/website',route=>{jobs++;return route.abort()});
 await page.goto(base+'/?q=Burger%20King',{waitUntil:'domcontentloaded'});
 await expect(page.locator('[data-quick-card-match="burger-king"]')).toBeVisible();expect(jobs).toBe(0);
});

test('Microsoft AI Bubbles Quick Card keeps its official fork and existing specialist at Android width',async({page})=>{
 await prepare(page);
 await page.setViewportSize({width:320,height:760});
 await page.goto(base+'/source-quick-card.html?card=microsoft-ai-builder',{waitUntil:'domcontentloaded'});
 const detail=page.locator('#sourceQuickCardDetail');
 await expect(detail.getByRole('heading',{name:'Microsoft AI · Bubbles Builder',exact:true})).toBeVisible();
 await expect(detail.getByRole('link',{name:'Visit original Microsoft AI · Bubbles Builder ↗'})).toHaveAttribute('href','https://github.com/microsoft/AI');
 await expect(detail.getByRole('link',{name:'Your Microsoft AI fork'})).toHaveAttribute('href','https://github.com/www-infinity4/AI3');
 await expect(detail.getByText(/An independent Bubbles specialist opens at the bottom right/)).toBeVisible();
 await expect(page.locator('script[data-bubble-id="source-microsoft-ai-builder"]')).toHaveCount(1);
});

test('Android autocomplete fills on tap and leaves search submission under the visitor’s control', async ({page}) => {
 await prepare(page);
 await page.goto(base+'/', {waitUntil:'domcontentloaded'});
 const input=page.getByRole('searchbox',{name:'Search anything',exact:true});
 const panel=page.getByRole('region',{name:'Source-backed Quick Card suggestions'});
 await input.fill('burger king');
 const suggestion=panel.getByRole('button',{name:'Fill search with Burger King',exact:true});
 await expect(suggestion).toBeVisible();
 await expect(panel.getByRole('link',{name:'Original source'}).first()).toHaveAttribute('href','https://www.bk.com/');
 expect((await suggestion.boundingBox()).height).toBeGreaterThanOrEqual(44);
 await suggestion.focus();
 await page.keyboard.press('Escape');
 await expect(panel).toBeHidden();
 await expect(input).toBeFocused();
 await input.fill('burger kin');
 await suggestion.click();
 await expect(input).toHaveValue('Burger King');
 await expect(panel).toBeHidden();
 await expect(page.locator('[data-quick-card-match="burger-king"]')).toHaveCount(0);
 await page.locator('#go').click();
 await expect(page.locator('[data-quick-card-match="burger-king"]')).toBeVisible();
});

test('new source cards request location and Spotify only on explicit actions',async({page})=>{
 await prepare(page);
 await page.addInitScript(()=>{
  window.geoRequests=0;
  Object.defineProperty(navigator,'geolocation',{value:{getCurrentPosition(ok){window.geoRequests++;ok({coords:{latitude:41.25,longitude:-93.44}})}}});
 });
 await page.goto(base+'/source-quick-card.html?card=google-maps');
 expect(await page.evaluate(()=>window.geoRequests)).toBe(0);
 await expect(page.locator('.iqc-map-preview iframe')).toHaveCount(0);
 await page.getByRole('button',{name:'Show my location on a map'}).click();
 expect(await page.evaluate(()=>window.geoRequests)).toBe(1);
 await expect(page.locator('.iqc-map-preview iframe')).toHaveAttribute('src',/^https:\/\/www\.openstreetmap\.org\/export\/embed\.html/);
 await expect(page.getByRole('link',{name:'Open this location in Google Maps ↗'})).toHaveAttribute('href',/https:\/\/www\.google\.com\/maps\/search\/\?api=1/);
 await page.goto(base+'/source-quick-card.html?card=spotify');
 await expect(page.locator('.iqc-spotify-player iframe')).toHaveCount(0);
 await page.getByLabel('Spotify content link').fill('https://open.spotify.com/playlist/37i9dQZF1DXcBWIGoYBM5M');
 await page.getByRole('button',{name:'Load Spotify player'}).click();
 await expect(page.locator('.iqc-spotify-player iframe')).toHaveAttribute('src','https://open.spotify.com/embed/playlist/37i9dQZF1DXcBWIGoYBM5M');
 await expect(page.getByText(/Loading the player connects to Spotify/)).toBeVisible();
});

test('local editor cancels or fails without exposing a partial download',async({page})=>{
 await prepare(page);
 await page.addInitScript(()=>{
  const capture=HTMLCanvasElement.prototype.captureStream;
  HTMLCanvasElement.prototype.captureStream=function(...args){const stream=capture.apply(this,args);window.lastExportStream=stream;return stream};
 });

 await page.goto(base+'/source-quick-card.html?card=capcut');
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=20;canvas.height=20;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const files=new DataTransfer();files.items.add(new File([blob],'synthetic.png',{type:'image/png'}));
  const input=document.querySelector('input[type=file]');input.files=files.files;input.dispatchEvent(new Event('change'));
 });
 const exportButton=page.getByRole('button',{name:'Export short video'});
 await expect(exportButton).toBeEnabled();
 await exportButton.click();
 await page.getByRole('button',{name:'Cancel export'}).click();
 await expect(page.getByText('Export cancelled. No video was saved.')).toBeVisible();
 await expect(exportButton).toBeEnabled();
 await expect(page.getByRole('link',{name:'Save edited video'})).toHaveCount(0);
 expect(await page.evaluate(()=>window.lastExportStream.getTracks().every(track=>track.readyState==='ended'))).toBe(true);
 await page.evaluate(()=>{
  window.MediaRecorder=class {
   static isTypeSupported(){return true}
   constructor(){this.state='inactive'}
   start(){this.state='recording';setTimeout(()=>{this.ondataavailable({data:new Blob(['partial'])});this.onerror()},0)}
   stop(){this.state='inactive';setTimeout(()=>this.onstop(),0)}
  };
 });
 await exportButton.click();
 await expect(page.getByText('Video recording failed on this device.')).toBeVisible();
 await expect(exportButton).toBeEnabled();
 await expect(page.getByRole('link',{name:'Save edited video'})).toHaveCount(0);
 expect(await page.evaluate(()=>window.lastExportStream.getTracks().every(track=>track.readyState==='ended'))).toBe(true);
});

test('local editor exports a silent image clip without uploading it',async({page})=>{
 await prepare(page);
 const writes=[];page.on('request',request=>{if(['POST','PUT','PATCH'].includes(request.method()))writes.push(request.url())});
 await page.goto(base+'/source-quick-card.html?card=capcut');
 await page.evaluate(async()=>{
  const canvas=document.createElement('canvas');canvas.width=20;canvas.height=20;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const files=new DataTransfer();files.items.add(new File([blob],'synthetic.png',{type:'image/png'}));
  const input=document.querySelector('input[type=file]');input.files=files.files;input.dispatchEvent(new Event('change'));
 });
 await page.getByLabel('Clip duration in seconds').selectOption('3');
 const exportButton=page.getByRole('button',{name:'Export short video'});
 await expect(exportButton).toBeEnabled();await exportButton.click();
 const save=page.getByRole('link',{name:'Save edited video'});
 await expect(save).toHaveAttribute('href',/^blob:/,{timeout:10000});
 await expect(page.getByText(/Export is silent and was not uploaded/)).toBeVisible();
 expect(writes).toEqual([]);
 await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
 await expect(save).toHaveCount(0);
 await expect(exportButton).toBeDisabled();
 await expect(page.getByText('Select your own image or video to begin. Videos export without audio.')).toBeVisible();
});

test('local Spotify playback pauses on card switch and resets on repeated page hides',async({page})=>{
 await prepare(page);
 await page.addInitScript(()=>{
  HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
  HTMLMediaElement.prototype.pause=function(){window.pauseCalls=(window.pauseCalls||0)+1};
 });

 await page.goto(base+'/source-quick-card.html?card=spotify');
 const choose=async()=>page.evaluate(()=>{
  const files=new DataTransfer();files.items.add(new File(['synthetic'],'synthetic.mp3',{type:'audio/mpeg'}));
  const input=document.querySelector('input[type=file]');input.files=files.files;input.dispatchEvent(new Event('change'));
 });
 await choose();
 await expect(page.locator('audio')).toHaveAttribute('src',/^blob:/);
 const before=await page.evaluate(()=>window.pauseCalls||0);
 await page.evaluate(()=>document.dispatchEvent(new CustomEvent('oracle:card-deactivated',{detail:{id:'source-spotify'}})));
 expect(await page.evaluate(()=>window.pauseCalls)).toBeGreaterThan(before);
 for(let i=0;i<2;i++){
  await page.evaluate(()=>window.dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true})));
  await expect(page.locator('audio')).not.toHaveAttribute('src',/./);
  await expect(page.getByText('No local tracks selected.')).toBeVisible();
  await choose();
  await expect(page.locator('audio')).toHaveAttribute('src',/^blob:/);
 }
});

test('closing the expanded shelf stops local playback and cancels editing',async({page})=>{
 await prepare(page);
 await page.addInitScript(()=>{
  HTMLMediaElement.prototype.play=function(){return Promise.resolve()};
  HTMLMediaElement.prototype.pause=function(){window.pauseCalls=(window.pauseCalls||0)+1};
 });
 await page.goto(base+'/',{waitUntil:'domcontentloaded'});
 await page.locator('#oracleCardScroll').click();
 await page.evaluate(async()=>{
  const music=new DataTransfer();music.items.add(new File(['synthetic'],'synthetic.mp3',{type:'audio/mpeg'}));
  const musicInput=document.querySelector('[data-source-id=spotify] input[type=file]');
  musicInput.files=music.files;musicInput.dispatchEvent(new Event('change'));
  const canvas=document.createElement('canvas');canvas.width=20;canvas.height=20;
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  const image=new DataTransfer();image.items.add(new File([blob],'synthetic.png',{type:'image/png'}));
  const imageInput=document.querySelector('[data-source-id=capcut] input[type=file]');
  imageInput.files=image.files;imageInput.dispatchEvent(new Event('change'));
 });
 const editor=page.locator('[data-source-id=capcut]');
 const exportButton=editor.getByRole('button',{name:'Export short video'});
 await expect(exportButton).toBeEnabled();
 await exportButton.evaluate(button=>button.click());
 await expect(editor.getByRole('button',{name:'Cancel export'})).toBeEnabled();
 const before=await page.evaluate(()=>window.pauseCalls||0);
 await page.locator('#oracleCardScroll').click();
 await expect.poll(()=>page.evaluate(()=>window.pauseCalls||0)).toBeGreaterThan(before);
 await expect(editor.getByText('Export cancelled. No video was saved.')).toHaveCount(1);
 await expect(editor.getByRole('link',{name:'Save edited video'})).toHaveCount(0);
 await page.locator('#oracleCardScroll').click();
 await expect(exportButton).toBeEnabled();
 await exportButton.evaluate(button=>button.click());
 await expect(editor.getByRole('button',{name:'Cancel export'})).toBeEnabled();
 await page.locator('#oracleCardChooser').evaluate(chooser=>{
  chooser.value='source-capcut';chooser.dispatchEvent(new Event('change'));
 });
 await expect(page.locator('#oracleCardStage [data-source-id=capcut]')).toHaveCount(1);
 await expect(editor.getByRole('button',{name:'Cancel export'})).toBeEnabled();
 await expect(editor.getByText('Export cancelled. No video was saved.')).toHaveCount(0);
 await editor.getByRole('button',{name:'Cancel export'}).click();
});
