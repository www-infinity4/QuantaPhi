import {test,expect} from '@playwright/test';
const base='http://127.0.0.1:8799';
test.use({viewport:{width:360,height:800}});
test('directory close removes loaded cards from the lane and resets acknowledgment',async({page})=>{
 const item={id:'ny-sample-1',name:'Example Dispensary',store:'Downtown',state:'NY',city:'Albany',
  address:'100 Main Street',source_url:'https://store.example.com/locations',source_name:'Official store listing',
  source_domain:'store.example.com',sponsored:false,license_status:'unverified'};
 await page.route('**/api/21-directory/coverage',route=>route.fulfill({json:{states:[{state:'NY',listed_records:1}],total_listed:1}}));
 await page.route('**/api/21-directory/stores?**',route=>route.fulfill({json:{items:[item],has_more:false}}));
 await page.goto(base+'/?card=cannabisDirectoryCard',{waitUntil:'domcontentloaded'});
 const lane=page.locator('#ioc-adult'),next=lane.getByRole('button',{name:'Next Optional 21+ Directory card'});
 await expect(lane.getByRole('button',{name:'I am 21+ · View carousel'})).toBeVisible({timeout:20000});
 await lane.getByRole('button',{name:'I am 21+ · View carousel'}).click();
 const directory=lane.locator('#cannabisDirectoryCard');
 await directory.getByRole('button',{name:'I am 21+ · View source directory'}).click();
 await expect(page.locator('[data-directory-store-id="ny-sample-1"]')).toHaveCount(1);
 await directory.getByRole('button',{name:'Hide 21+ directory'}).click();
 await expect(page.locator('[data-directory-store-id="ny-sample-1"]')).toBeHidden();
 for(let i=0;i<17;i++)await next.click();
 await expect(page.locator('[data-directory-store-id="ny-sample-1"]')).toBeHidden();
 await expect(directory.getByRole('button',{name:'I am 21+ · View source directory'})).toBeVisible();
 await directory.getByRole('button',{name:'I am 21+ · View source directory'}).click();
 await expect(page.locator('[data-directory-store-id="ny-sample-1"]')).not.toHaveAttribute('hidden','');
 await lane.getByRole('button',{name:'Hide 21+ carousel'}).click();
 await expect(page.locator('[data-directory-store-id="ny-sample-1"]')).toBeHidden();
 await lane.getByRole('button',{name:'I am 21+ · View carousel'}).click();
 await expect(directory.getByRole('button',{name:'I am 21+ · View source directory'})).toBeVisible();
});

for(const id of ['the-dab-alameda','the-dispensary-breckenridge']){
 test('existing '+id+' listing remains reachable only after the 21+ gate',async({page})=>{
  await page.goto(base+'/?card=dispensary-'+id,{waitUntil:'domcontentloaded'});
  const lane=page.locator('#ioc-adult');
  await expect(lane.getByRole('button',{name:'I am 21+ · View carousel'})).toBeVisible({timeout:20000});
  await expect(lane.locator('.ioc-stage')).toBeHidden();
  await lane.getByRole('button',{name:'I am 21+ · View carousel'}).click();
  await expect(lane.locator('.ioc-stage #dispensary-'+id)).toBeVisible();
 });
}

test('legacy dispensary feed link selects its original card without bypassing the gate',async({page})=>{
 await page.goto(base+'/?card=adult-store-the-dab-alameda',{waitUntil:'domcontentloaded'});
 const lane=page.locator('#ioc-adult');
 await expect(lane.getByRole('button',{name:'I am 21+ · View carousel'})).toBeVisible({timeout:20000});
 await expect(lane.locator('.ioc-stage')).toBeHidden();
 await lane.getByRole('button',{name:'I am 21+ · View carousel'}).click();
 await expect(lane.locator('.ioc-stage #dispensary-the-dab-alameda')).toBeVisible();
});

test('21+ lifestyle Quick Card gates publisher links and rotates multi-source kits inside one card',async({page})=>{
 await page.goto(base+'/?card=infinityAdultContentCard',{waitUntil:'domcontentloaded'});
 const lane=page.locator('#ioc-adult');
 await expect(lane.getByRole('button',{name:'I am 21+ · View carousel'})).toBeVisible({timeout:20000});
 await lane.getByRole('button',{name:'I am 21+ · View carousel'}).click();
 const card=lane.locator('.ioc-stage #infinityAdultContentCard');
 await expect(card).toBeVisible({timeout:20000});
 const publisher=card.locator('.rac-publisher');
 await expect(publisher).toBeHidden();
 await expect(card.locator('.rac-kit-link')).toHaveCount(0);
 await card.getByRole('button',{name:'I am 21+ · Browse original websites'}).click();
 await expect(publisher).toBeVisible();
 await expect(card.locator('.rac-kit-link')).toHaveCount(4);
 await expect(card.locator('.rac-publisher-name')).toHaveText("Victoria's Secret");
 await card.locator('.rac-kit-select').selectOption('amsterdam-after-dark');
 await expect(card.locator('.rac-publisher-name')).toHaveText('De Wallen · Amsterdam');
 await expect(card.locator('.rac-kit-link')).toHaveCount(4);
 await expect(card.locator('.rac-kit-link').first()).toHaveAttribute('href',/iamsterdam\.com/);
 await card.getByRole('button',{name:'Next kit ›'}).click();
 await expect(card.locator('.rac-kit-select')).toHaveValue('room-party');
 await expect(card.locator('.rac-publisher-name')).toHaveText('Philips Hue');
 await card.getByRole('button',{name:'Pause',exact:true}).click();
 await expect(card.getByRole('button',{name:'Resume',exact:true})).toBeVisible();
 await card.getByRole('button',{name:'Close 21+ websites'}).click();
 await expect(publisher).toBeHidden();
 await expect(card.locator('.rac-kit-link')).toHaveCount(0);
 await expect(card.getByRole('button',{name:'I am 21+ · Browse original websites'})).toBeVisible();
});

test('Android kit budget and source checklist work locally and vanish after the 21+ shelf closes',async({page})=>{
 await page.goto(base+'/?card=infinityAdultContentCard',{waitUntil:'domcontentloaded'});
 const lane=page.locator('#ioc-adult');
 await expect(lane.getByRole('button',{name:'I am 21+ · View carousel'})).toBeVisible({timeout:20000});
 await lane.getByRole('button',{name:'I am 21+ · View carousel'}).click();
 const card=lane.locator('.ioc-stage #infinityAdultContentCard');
 await expect(card).toBeVisible({timeout:20000});
 const plan=card.locator('.rac-plan');
 await expect(plan).toBeHidden();
 await card.getByRole('button',{name:'I am 21+ · Browse original websites'}).click();
 await card.locator('.rac-kit-select').selectOption('room-party');
 await card.getByRole('button',{name:'Build a kit research plan'}).click();
 await expect(plan).toBeVisible();
 await plan.locator('input[name="budget"]').fill('450.00');
 await plan.locator('input[name="region"]').fill('Colorado');
 await plan.getByRole('button',{name:'Prepare research checklist'}).click();
 const result=card.locator('.rac-plan-summary');
 await expect(result).toBeVisible();
 await expect(result).toContainText('Room and party setup · $450.00 ceiling');
 await expect(result.locator('.rac-plan-item')).toHaveCount(4);
 await expect(result).toContainText('No live prices or stock verified');
 await expect(result.getByRole('link',{name:'Visit original site'})).toHaveCount(4);
 // Regression: an emptied required input must not leave the older checklist actionable.
 await plan.locator('input[name="budget"]').fill('');
 await plan.getByRole('button',{name:'Prepare research checklist'}).click();
 await expect(result).toBeHidden();
 await expect(card.getByRole('button',{name:'Copy checklist'})).toBeHidden();
 await expect(card.locator('.rac-plan-status')).toContainText('nonnegative amount');
 await plan.locator('input[name="budget"]').fill('450.00');
 await plan.getByRole('button',{name:'Prepare research checklist'}).click();
 await expect(result).toBeVisible();
 await expect(card.locator('.rac-plan-power')).toHaveAttribute('href','/design-lab/index.html#cooperative-power-chain');
 await card.locator('.rac-kit-select').selectOption('amsterdam-after-dark');
 await expect(plan).toBeHidden();
 await card.getByRole('button',{name:'Build a kit research plan'}).click();
 await plan.locator('input[name="budget"]').fill('0');
 await plan.getByRole('button',{name:'Prepare research checklist'}).click();
 await expect(result).toBeHidden();
 await expect(card.locator('.rac-plan-status')).toContainText('greater than zero');
 await card.locator('.rac-kit-select').selectOption('cannabis-sources');
 await expect(card.getByRole('button',{name:'Build a kit research plan'})).toBeHidden();
 await expect(plan).toBeHidden();
 await card.getByRole('button',{name:'Close 21+ websites'}).click();
 await expect(plan).toBeHidden();
 await expect(card.locator('.rac-kit-link')).toHaveCount(0);
 await card.getByRole('button',{name:'I am 21+ · Browse original websites'}).click();
 await card.locator('.rac-kit-select').selectOption('room-party');
 await card.getByRole('button',{name:'Build a kit research plan'}).click();
 await expect(plan.locator('input[name="budget"]')).toHaveValue('300.00');
 await expect(plan.locator('input[name="region"]')).toHaveValue('');
});
