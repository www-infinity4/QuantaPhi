import {test,expect} from '@playwright/test';

test('Avatar AI remains a real readable portable prompt Quick Card on 360px Android layout',async({page})=>{
 await page.setViewportSize({width:360,height:760});
 await page.goto('http://127.0.0.1:8799/source-quick-card.html?card=avatar-ai');
 const card=page.locator('.avatar-ai-suggestion');
 await expect(card).toBeVisible();
 await expect(card.getByRole('heading',{name:'Avatar AI'})).toBeVisible();
 await expect(card.locator('.avatar-ai-prompt')).toHaveValue(/Act as my Avatar AI continuity partner/);
 await expect(card.locator('.avatar-ai-open')).toHaveAttribute('href','https://chatgpt.com/');
 const buttons=card.locator('.avatar-ai-controls').locator('button,a');
 await expect(buttons).toHaveCount(2);
 for(const element of await buttons.all()){
  const size=await element.boundingBox();
  expect(size?.height||0).toBeGreaterThanOrEqual(44);
 }
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1);
 expect(overflow).toBe(false);
 await card.locator('.avatar-ai-focus').fill('My original computer carts');
 await expect(card.locator('.avatar-ai-prompt')).toHaveValue(/My optional focus: My original computer carts/);
 const dragged=await page.evaluate(()=>{
  const transfer=new DataTransfer();
  document.querySelector('.avatar-ai-drag').dispatchEvent(new DragEvent('dragstart',{bubbles:true,dataTransfer:transfer}));
  return transfer.getData('text/plain');
 });
 expect(dragged).toContain('My optional focus: My original computer carts');
 await card.getByRole('button',{name:'Copy Avatar AI prompt'}).click();
 await expect(card.locator('.avatar-ai-status')).toContainText(/Prompt copied|Select the highlighted/);
});


test('the owner-only Nuance card clears synthetic private results immediately on lock, even before headers disappear',async({page})=>{
 await page.setViewportSize({width:393,height:851});
 await page.goto('http://127.0.0.1:8799/',{waitUntil:'domcontentloaded'});
 const card=page.locator('#nuanceDiscoveryCard');
 await expect(card.getByRole('button',{name:'Read my authorized context'})).toBeVisible();
 await page.evaluate(()=>{
  window.QuantaBrainOwner={currentHeaders:()=>({Authorization:'Bearer synthetic-locked-session'})};
  const result=document.createElement('p');
  result.textContent='SYNTHETIC_PRIVATE_OWNER_SOURCE_EXCERPT';
  document.querySelector('#ndResults').append(result);
  window.dispatchEvent(new Event('bubbles:owner-locked'));
 });
 await expect(card.locator('#ndResults')).toBeEmpty();
 await expect(card.locator('#ndStatus')).toContainText('Private findings hidden');
});

test('the 393px Avatar handoff copies the actual prompt and opens its external ChatGPT destination',async({page,context})=>{
 await page.setViewportSize({width:393,height:851});
 await context.grantPermissions(['clipboard-read','clipboard-write'],{origin:'http://127.0.0.1:8799'});
 await context.route('https://chatgpt.com/**',route=>route.fulfill({status:200,contentType:'text/html',body:'<title>External handoff destination</title>'}));
 await page.goto('http://127.0.0.1:8799/source-quick-card.html?card=avatar-ai');
 const card=page.locator('.avatar-ai-suggestion');
 await expect(card).toBeVisible();
 await card.locator('.avatar-ai-focus').fill('Finish Cart 004 and preserve privacy');
 await card.getByRole('button',{name:'Copy Avatar AI prompt'}).click();
 await expect(card.locator('.avatar-ai-status')).toContainText('Prompt copied');
 const copied=await page.evaluate(()=>navigator.clipboard.readText());
 expect(copied).toContain('My optional focus: Finish Cart 004 and preserve privacy');
 expect(copied).not.toContain('SYNTHETIC_PRIVATE_OWNER_SOURCE_EXCERPT');
 const [opened]=await Promise.all([page.waitForEvent('popup'),card.locator('.avatar-ai-open').click()]);
 await opened.waitForLoadState('domcontentloaded');
 expect(opened.url()).toMatch(/^https:\/\/chatgpt\.com\//);
});

test('Avatar prepares an editable focus for manual Bubbles handoff at 360px', async ({page}) => {
  await page.setViewportSize({width: 360, height: 760});
  await page.goto('http://127.0.0.1:8799/source-quick-card.html?card=avatar-ai');
  const card = page.locator('.avatar-ai-suggestion');
  await card.locator('.avatar-project summary').click();
  const copy = card.getByRole('button', {name: 'Copy project brief'});
  await expect(copy).toBeDisabled();
  const focus = card.locator('.avatar-ai-focus');
  await focus.fill('Finish the radio');
  const brief = card.getByLabel('Complete Me project brief');
  await expect(brief).toHaveValue('Complete Me AI — Finish the radio');
  await expect(card.getByRole('link', {name: 'Open Bubbles'})).toHaveAttribute('href', '/bubbles.html');
  await copy.click();
  await expect(card.locator('.avatar-project [role=status]')).toHaveText(/Copied|Use Copy/);
  await focus.fill('');
  await expect(brief).toHaveValue('');
  await expect(copy).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
});
