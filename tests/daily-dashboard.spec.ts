import {test, expect} from '@playwright/test';
import daily from '../public/daily-orders.json';

test('daily synthetic orders reconcile with filters and pending shipment metrics', async ({page})=>{
  await page.route('https://raw.githubusercontent.com/**/daily-orders.json',route=>route.abort());
  await page.goto('/');
  const batch=daily.batches[daily.batches.length-1];
  const order=batch.orders[0];
  await expect(page.getByRole('heading',{name:'Executive Summary',exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Data Model & Details'}).click();
  await expect(page.getByRole('heading',{name:'New Simulated Orders'})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Measure & KPI Dictionary'})).toBeVisible();
  await expect(page.locator('.bi-dictionary tbody tr')).toHaveCount(23);
  await expect(page.getByText('bundled snapshot (live source unavailable)',{exact:false})).toBeVisible();
  await page.getByLabel('Year').selectOption(batch.date.slice(0,4));
  await page.getByLabel('Dispatch').selectOption('Pending');
  await expect(page.locator('.bi-kpi').filter({hasText:'Fact Table Rows'})).toContainText(`${batch.orders.length} distinct orders`);
  await expect(page.getByRole('cell',{name:`#${order[0]}`,exact:true}).first()).toBeVisible();
  await page.getByLabel('Search order details').fill(String(order[0]));
  await expect(page.locator('.bi-detail-table')).toContainText('Pending');
  await page.getByRole('button',{name:'Fulfillment & Logistics'}).click();
  await expect(page.locator('.bi-kpi').filter({hasText:'Shipped Orders'})).toContainText('0');
  await expect(page.locator('.bi-kpi').filter({hasText:'Late Dispatch Rate'})).toContainText('—');
});
