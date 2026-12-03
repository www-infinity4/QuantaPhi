import {test,expect} from '@playwright/test';
import {readFileSync} from 'node:fs';

const base='http://127.0.0.1:8799';
test.use({viewport:{width:360,height:800}});

test('500 creator cards export one unverified PayPal merchant template with zero financial actions',async({page})=>{
 const externalPosts=[];
 page.on('request',r=>{if(r.method()==='POST')externalPosts.push(r.url())});
 await page.goto(base+'/creator-paypal-studio.html',{waitUntil:'domcontentloaded'});
 await expect(page.getByRole('heading',{name:'Creator PayPal Studio'})).toBeVisible();
 await expect(page.getByText('PayPal not connected.')).toBeVisible();
 const signupHeight=await page.locator('a.link-action').evaluate(link=>link.getBoundingClientRect().height);
 expect(signupHeight).toBeGreaterThanOrEqual(44);
 await expect(page.locator('#creatorPayPalExport')).toBeDisabled();
 await page.locator('#creatorPayPalSlug').fill('fred');
 await page.locator('#creatorPayPalPrice').fill('1.00');
 const cardIds=Array.from({length:500},(_,i)=>'fred-card-'+String(i+1).padStart(4,'0'));
 await page.locator('#creatorPayPalCardIds').fill(cardIds.join('\n'));
 await page.locator('#creatorPayPalPreview').click();
 await expect(page.locator('#creatorPayPalStatus')).toContainText('500 card pricing drafts prepared locally');
 await expect(page.locator('#creatorPayPalExport')).toBeEnabled();
 const [download]=await Promise.all([
  page.waitForEvent('download'),
  page.locator('#creatorPayPalExport').click()
 ]);
 const file=JSON.parse(readFileSync(await download.path(),'utf8'));
 expect(file.cards).toHaveLength(500);
 expect(file.cards[0].creatorSlug).toBe('fred');
 expect(file.cards.at(-1).cardId).toBe('fred-card-0500');
 expect(file.merchantConnection).toEqual({provider:'paypal',status:'not_connected',linked:false});
 expect(file.cards.every(x=>x.canCharge===false)).toBe(true);
 expect(file.cards.every(x=>x.priceCents===100)).toBe(true);
 expect(file.canStartCheckout).toBe(false);
 expect(externalPosts).toEqual([]);
 const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
 expect(overflow).toBeLessThanOrEqual(4);
});
test('changing a draft invalidates export, and card form does not auto-create PayPal orders',async({page})=>{
 await page.goto(base+'/creator-paypal-studio.html',{waitUntil:'domcontentloaded'});
 await page.locator('#creatorPayPalSlug').fill('fred');
 await page.locator('#creatorPayPalCardIds').fill('fred-a\nfred-b');
 await page.locator('#creatorPayPalPrice').fill('2.00');
 await page.locator('#creatorPayPalPreview').click();
 await expect(page.locator('#creatorPayPalExport')).toBeEnabled();
 await page.locator('#creatorPayPalPrice').fill('3.00');
 await expect(page.locator('#creatorPayPalExport')).toBeDisabled();
 await page.locator('#creatorPayPalPreview').click();
 await expect(page.locator('#creatorPayPalOutput')).toContainText('300');
 await page.locator('#creatorPayPalCardIds').fill('fred-a\nfred-a');
 await page.locator('#creatorPayPalPreview').click();
 await expect(page.locator('#creatorPayPalStatus')).toContainText('duplicate_card_id');
 await expect(page.locator('#creatorPayPalExport')).toBeDisabled();
});

test('Bubbles card workspace exports the local draft without granting other cards downloads',async({page})=>{
 await page.goto(base+'/creator-paypal-studio.html',{waitUntil:'domcontentloaded'});
 const result=await page.evaluate(async()=>{
  const {CardWorkspace,cards}=await import('/bubbles-card-workspace.mjs');
  const container=document.createElement('section');
  document.body.append(container);
  const workspace=new CardWorkspace(container);
  window.testWorkspace=workspace;
  return workspace.open(cards.find(card=>card.id==='creator-paypal-studio'),false);
 });
 expect(result.message).toContain('is open in chat');
 const frame=page.frameLocator('iframe[title="Creator PayPal Studio"]');
 await frame.locator('#creatorPayPalSlug').fill('fred');
 await frame.locator('#creatorPayPalCardIds').fill('fred-a');
 await frame.locator('#creatorPayPalPrice').fill('1.00');
 await frame.locator('#creatorPayPalPreview').click();
 const [download]=await Promise.all([
  page.waitForEvent('download',{timeout:3000}),
  frame.locator('#creatorPayPalExport').click()
 ]);
 const draft=JSON.parse(readFileSync(await download.path(),'utf8'));
 expect(draft.cards[0].cardId).toBe('fred-a');
 expect(draft.canStartCheckout).toBe(false);
 await page.evaluate(async()=>{
  const {cards}=await import('/bubbles-card-workspace.mjs');
  await window.testWorkspace.open(cards.find(card=>card.id==='creator-paypal-studio'),false,'page');
 });
 const webpage=page.frameLocator('iframe[title="Creator PayPal Studio"]:not([hidden])');
 await webpage.locator('#creatorPayPalSlug').fill('fred');
 await webpage.locator('#creatorPayPalCardIds').fill('fred-b');
 await webpage.locator('#creatorPayPalPrice').fill('1.00');
 await webpage.locator('#creatorPayPalPreview').click();
 const [pageDownload]=await Promise.all([
  page.waitForEvent('download',{timeout:3000}),
  webpage.locator('#creatorPayPalExport').click()
 ]);
 expect(JSON.parse(readFileSync(await pageDownload.path(),'utf8')).cards[0].cardId).toBe('fred-b');
 await page.evaluate(async()=>{
  const {cards}=await import('/bubbles-card-workspace.mjs');
  await window.testWorkspace.open(cards.find(card=>card.id==='disability-housing'),false);
 });
 await expect(page.locator('iframe[title="Home Access · Disability Housing"]')).not.toHaveAttribute('sandbox',/allow-downloads/);
});
