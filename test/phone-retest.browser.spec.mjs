import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:8799';
test.use({viewport:{width:360,height:800},serviceWorkers:'block'});
test.beforeEach(async({page})=>{
 await page.route('**/*',r=>r.request().url().startsWith(base+'/')&&r.request().method()==='GET'?r.continue():r.abort());
});
test('Zeus keeps local note after script failure, retries in place without claiming a reply',async({page})=>{
 await page.goto(base+'/coliseum/');
 await page.locator('#chatTab').click();
 const note=page.locator('#chatMessage');
 await note.fill('Synthetic radio draft');
 await page.route('**/bubbles-embed.js*',r=>r.abort(),{times:1});
 const ask=page.locator('#zeusAskBuilder');
 await ask.click();
 await expect(ask).toHaveText('Retry Zeus builder');
 await expect(note).toHaveValue('Synthetic radio draft');
 await ask.click();
 await expect(page.locator('.quantaphi-bubbles-embed-launcher')).toHaveAttribute('aria-expanded','true');
 await expect(note).toHaveValue('Synthetic radio draft');
});
test('Avatar requires focus and copies only the selected project into Complete Me',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.copied=s}}));
 await page.goto(base+'/avatarai/');
 await page.locator('.avatar-project summary').click();
 const copy=page.getByRole('button',{name:'Copy project brief'});
 await expect(copy).toBeDisabled();
 const goal='Restore the historical radio index';
 await page.locator('.avatar-ai-focus').fill(goal);
 await copy.click();
 const brief=await page.locator('.avatar-project-brief').inputValue();
 expect(brief).toContain(goal);
 expect(brief).toContain('Complete Me AI');
 expect(await page.evaluate(()=>window.copied)).toBe(brief);
 await expect(page.locator('.avatar-ai-focus')).toHaveValue(goal);
});
test('Story Writer reload retains edited passage',async({page})=>{
 await page.goto(base+'/apps/launch.html?app=story-writer');
 const passage=page.frameLocator('iframe').locator('#phiStoryWriter #sw-text');
 await passage.fill('Test passage');
 await passage.fill('Second draft');
 await page.reload();
 await expect(passage).toHaveValue('Second draft');
});
test('Image Generator mounts the real studio without submitting generation',async({page})=>{
 await page.goto(base+'/apps/launch.html?app=image-generator');
 const prompt=page.frameLocator('iframe').locator('#phiImageBuilder #pi-prompt');
 await prompt.fill('Synthetic blue square');
 const studio=page.frameLocator('iframe');
 const file=studio.locator('[data-pi-file="source"]');
 await file.setInputFiles({name:'invalid.txt',mimeType:'text/plain',buffer:Buffer.from('invalid')});
 await expect(studio.locator('.pi-composer .pi-notice')).toContainText('Choose PNG');
 const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=','base64');
 await file.setInputFiles({name:'pixel.png',mimeType:'image/png',buffer:pixel});
 await expect.poll(()=>studio.locator('.pi-upload-image').evaluate(img=>img.naturalWidth)).toBe(1);
 await expect(prompt).toHaveValue('Synthetic blue square');
});
test('saved age visible, six channels shared across cards, refresh preserves scroll and one player',async({page})=>{
 await page.goto(base+'/test/fixtures/zeus-discovery.html');
 let release;
 const gate=new Promise(resolve=>release=resolve);
 const calls=[];
 await page.route('**/api/creator-uploads?*',async r=>{
  const channelId=new URL(r.request().url()).searchParams.get('channel');
  calls.push(channelId);
  await gate;
  if(channelId!=='UC6ySmwN_K8fGGD2EKLQdEGA')return r.fulfill({status:503});
  await r.fulfill({json:{channelId,ok:true,source:'YouTube public uploads RSS',videos:[],stale:true,checkedAt:new Date(Date.now()-7200000).toISOString()}});
 });
 await page.evaluate(async()=>{
  const {mountMixedCreatorCard}=await import('/youtube-creator-mixed-card.mjs');
  document.body.replaceChildren();
  for(let i=0;i<2;i++)mountMixedCreatorCard(document.body,{youtubeMixedFeed:true});
 });
 const card=page.locator('.youtube-creator-mixed-card').first();
 await card.getByRole('button',{name:'Play in card'}).first().click();
 const player=await card.locator('iframe').elementHandle();
 const y=await page.evaluate(()=>scrollY);
 release();
 await expect(card.getByRole('status').first()).toContainText('Saved uploads · oldest check 2 h ago');
 await expect(card.getByRole('status').first()).toBeVisible();
 expect(calls).toHaveLength(6);
 expect(new Set(calls).size).toBe(6);
 expect(await player.evaluate(f=>f.isConnected)).toBe(true);
 await expect(page.locator('iframe')).toHaveCount(1);
 expect(await page.evaluate(()=>scrollY)).toBe(y);
});
test('social reader preserves player, draft and scroll across connected, unsupported, signed-out and offline states',async({page,context})=>{
 await page.goto(base+'/test/fixtures/zeus-discovery.html');
 await page.evaluate(async()=>{
  const {mountReader}=await import('/social-card-reader.mjs');
  document.body.innerHTML='<div style="height:900px"></div><textarea>draft</textarea><video></video>';
  window.player=document.querySelector('video');
  window.item={supported:true,connected:true,text:'<b>plain text</b>'};
  mountReader(document.body,'X',()=>window.item);
  mountReader(document.body,'Facebook',()=>({supported:false}));
  scrollTo(0,1000);
 });
 const y=await page.evaluate(()=>scrollY);
 const buttons=page.getByRole('button',{name:/Read here|Check reading availability/});
 async function check(index,text){
  await buttons.nth(index).click();
  await expect(page.getByRole('dialog')).toContainText(text);
  await page.getByRole('button',{name:'Close'}).click();
  await expect(page.locator('textarea')).toHaveValue('draft');
  expect(await page.evaluate(()=>player===document.querySelector('video')&&player.isConnected)).toBe(true);
  expect(await page.evaluate(()=>scrollY)).toBe(y);
 }
 await check(0,'<b>plain text</b>');
 await check(1,'unavailable');
 await page.evaluate(()=>window.item.connected=false);
 await check(0,'Sign in');
 await context.setOffline(true);
 await check(0,'Offline');
});
test('followed creator remains mounted across Public, For You and Following',async({page})=>{
 await page.route('**/api/creator-uploads?*',r=>r.fulfill({status:503}));
 await page.goto(base+'/?card=youtube-creator-mix',{waitUntil:'domcontentloaded'});
 const stage=page.locator('#oracleCardStage');
 const play=stage.getByRole('button',{name:'Play in card'}).first();
 await expect(play).toBeVisible({timeout:8000});
 const follow=stage.getByRole('button',{name:'+ Follow',exact:true});
 await follow.click();
 await expect(stage.getByRole('button',{name:'✓ Following',exact:true})).toBeVisible();
 await play.click();
 const frame=await stage.locator('.qcx-player iframe').elementHandle();
 const y=(await frame.boundingBox()).y;
 for(const tab of ['for-you','following','public']){
  await page.locator('[data-oracle-feed="'+tab+'"]').evaluate(b=>b.click());
  await expect(stage.locator('.qcx-player iframe')).toHaveCount(1);
  expect(await frame.evaluate(f=>f.isConnected)).toBe(true);
  await expect.poll(async()=>Math.abs((await frame.boundingBox()).y-y)).toBeLessThan(2);
 }
});
