import {test, expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test.beforeEach(async ({page}) => {
  await page.goto('/');
  await expect(page.getByText('Loading dashboard data…')).toHaveCount(0, {timeout:30000});
});

test('five pages show reconciled data and dispatch limitations', async ({page}) => {
  await expect(page.locator('.bi-kpi').filter({hasText:'Total Revenue'})).toContainText('$444.1M');
  await expect(page.locator('.bi-kpi').filter({hasText:'Total Orders'})).toContainText('16,000');
  await expect(page.locator('.bi-kpi').filter({hasText:'Late Dispatch Rate'})).toContainText('30.1%');
  await page.getByRole('button',{name:'Sales & Products'}).click();
  await expect(page.getByRole('heading',{name:'Category Performance Breakdown'})).toBeVisible();
  await page.getByRole('button',{name:'Fulfillment & Logistics'}).click();
  await expect(page.locator('.bi-kpi').filter({hasText:'Transit Time'})).toContainText('N/A');
  await page.getByRole('button',{name:'Customer Insights'}).click();
  await page.getByRole('button',{name:'Cohort',exact:true}).click();
  await expect(page.getByText('First order', {exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Data Model & Details'}).click();
  await expect(page.getByText('1,020 selected orders', {exact:false})).toBeVisible();
});

test('combined filters reconcile to independent SQLite totals and reset', async ({page}) => {
  await page.getByLabel('Year',{exact:true}).selectOption('2023');
  await page.getByLabel('Country',{exact:true}).selectOption('USA');
  await page.getByLabel('Category',{exact:true}).selectOption('Beverages');
  await page.getByLabel('Carrier',{exact:true}).selectOption('United Package');
  await expect(page.locator('.bi-kpi').filter({hasText:'Total Revenue'})).toContainText('$91.7K');
  await expect(page.locator('.bi-kpi').filter({hasText:'Total Orders'})).toContainText('20');
  await page.getByRole('button',{name:'Data Model & Details'}).click();
  await expect(page.locator('.bi-kpi').filter({hasText:'Fact Table Rows'})).toContainText('150');
  await expect(page.getByText(/of 150 lines/)).toBeVisible({timeout:30000});
  await page.getByRole('button',{name:'Reset filters'}).click();
  await expect(page.locator('.bi-kpi').filter({hasText:'Fact Table Rows'})).toContainText('616,000');
});

test('line search and CSV export preserve detailed rows', async ({page}) => {
  await page.getByRole('button',{name:'Data Model & Details'}).click();
  await expect(page.getByText(/of 616,000 lines/)).toBeVisible({timeout:30000});
  await page.getByLabel('Search order details').fill('10001');
  await expect(page.getByText(/of 39 lines/)).toBeVisible();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export CSV'}).click();
  const file=await download;
  const csv=await readFile(await file.path(),'utf8');
  expect(csv.split('\n')).toHaveLength(40);
  expect(csv).toContain('Order ID,Date,Customer,Country,Product');
});
