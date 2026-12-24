import {test, expect} from '@playwright/test';
import {readFile} from 'node:fs/promises';

test.beforeEach(async ({page}) => {
  await page.goto('/');
  await expect(page.getByText('Loading dashboard data…')).toHaveCount(0, {timeout:30000});
});

test('five pages show reconciled data and dispatch limitations', async ({page}) => {
  await expect(page.locator('.bi-kpi').filter({hasText:'Total Revenue'})).toContainText('$455.3M');
  await expect(page.locator('.bi-kpi').filter({hasText:'Total Orders'})).toContainText('16,400');
  await expect(page.locator('.bi-kpi').filter({hasText:'Late Dispatch Rate'})).toContainText('26.3%');
  await page.getByRole('button',{name:'Sales & Products'}).click();
  await expect(page.getByRole('heading',{name:'Category Performance Breakdown'})).toBeVisible();
  await page.getByRole('button',{name:'Fulfillment & Logistics'}).click();
  await expect(page.locator('.bi-kpi').filter({hasText:'Transit Time'})).toContainText('4.5 days');
  await expect(page.getByRole('heading',{name:'Order Processing Breakdown'})).toBeVisible();
  await expect(page.getByText('Delivery dates are simulated.',{exact:false})).toBeVisible();
  const countryChart=page.locator('section').filter({has:page.getByRole('heading',{name:'Late Dispatch by Country'})});
  const countryTicks=countryChart.locator('.recharts-yAxis .recharts-cartesian-axis-tick');
  await expect(countryTicks).toHaveCount(3);
  await expect(countryTicks.nth(0)).toContainText('0.0%');
  await expect(countryTicks.nth(1)).toContainText('22.5%');
  await expect(countryTicks.nth(2)).toContainText('25.0%');
  await page.getByRole('button',{name:'Customer Insights'}).click();
  await page.getByRole('button',{name:'Cohort',exact:true}).click();
  await expect(page.getByText('First order', {exact:true})).toBeVisible();
  await page.getByRole('button',{name:'Data Model & Details'}).click();
  await expect(page.getByText('0 selected orders', {exact:false})).toBeVisible();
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
  await expect(page.locator('.bi-kpi').filter({hasText:'Fact Table Rows'})).toContainText('631,400');
});

test('line search and CSV export preserve detailed rows', async ({page}) => {
  await page.getByRole('button',{name:'Data Model & Details'}).click();
  await expect(page.getByText(/of 631,400 lines/)).toBeVisible({timeout:30000});
  await page.getByLabel('Search order details').fill('10001');
  await expect(page.getByText(/of 39 lines/)).toBeVisible();
  const download=page.waitForEvent('download');
  await page.getByRole('button',{name:'Export CSV'}).click();
  const file=await download;
  const csv=await readFile(await file.path(),'utf8');
  expect(csv.split('\n')).toHaveLength(40);
  expect(csv).toContain('Order ID,Date,Customer,Country,Product');
});

test('requested chart scales, quarterly trend and map controls adapt to filters', async ({page}) => {
  const trend=page.locator('section').filter({has:page.getByRole('heading',{name:'Revenue & Order Trend'})});
  await expect(trend).toContainText('Revenue axis starts at $34M');
  await expect(trend.locator('.recharts-yAxis').first()).toContainText('$34.0M');
  const trendTicks=trend.locator('.recharts-yAxis').first().locator('.recharts-cartesian-axis-tick');
  await expect(trendTicks).toHaveCount(3);
  await expect(trendTicks.nth(1)).toContainText('$36.0M');
  await expect(trendTicks.nth(2)).toContainText('$38.0M');
  const carrier=page.locator('section').filter({has:page.getByRole('heading',{name:'Dispatch by Carrier'})});
  await expect(carrier.locator('.recharts-xAxis')).toContainText('Federal Shipping');
  await expect(carrier.locator('.recharts-bar')).toHaveCount(2);
  await expect(carrier.locator('.recharts-bar-rectangle')).toHaveCount(6);
  const top=page.locator('section').filter({has:page.getByRole('heading',{name:'Top Categories by Revenue'})});
  await expect(top.locator('.recharts-label-list text')).toHaveCount(7);
  const map=page.locator('section').filter({has:page.getByRole('heading',{name:'Geographic Sales Distribution'})});
  await expect(map.getByLabel('Map zoom')).toHaveText('170%');
  await map.getByLabel('Zoom in map').click();
  await expect(map.getByLabel('Map zoom')).toHaveText('200%');
  await map.getByRole('button',{name:'Reset view'}).click();
  await expect(map.getByLabel('Map zoom')).toHaveText('170%');
  await page.getByLabel('Country',{exact:true}).selectOption('USA');
  await expect(trend).toContainText('Revenue axis starts at $0');
  await page.getByRole('button',{name:'Sales & Products'}).click();
  await expect(page.getByRole('heading',{name:'Margin',exact:true})).toBeVisible();
  await expect(page.getByText('Actual product costs are not present', {exact:false})).toBeVisible();
  await expect(page.getByText('Order quarter')).toBeVisible();
  await expect(page.getByLabel('Map zoom')).toHaveText('170%');
  await page.getByRole('button',{name:'Reset filters'}).click();
  const category=page.locator('section').filter({has:page.getByRole('heading',{name:'Category Performance Breakdown'})});
  await expect(category).toContainText('Axis starts at $20M');
  await expect(category.locator('.recharts-label-list text')).toHaveCount(8);
  await expect(category.locator('.recharts-xAxis .recharts-cartesian-axis-tick').first()).toContainText('$20.0M');
  const markets=page.locator('section').filter({has:page.getByRole('heading',{name:'Geographic Sales · Top Markets'})});
  await expect(markets.locator('.recharts-xAxis .recharts-cartesian-axis-tick').first()).toContainText('$20.0M');
  await expect(page.locator('.bi-series-key')).toContainText('Beverages');
  await page.getByLabel('Year',{exact:true}).selectOption('2023');
  const quarterly=page.locator('section').filter({has:page.getByRole('heading',{name:'Revenue Trend by Category'})});
  for(const quarter of ['2023 Q1','2023 Q2','2023 Q3','2023 Q4']) await expect(quarterly.locator('.recharts-xAxis')).toContainText(quarter);
  await expect(page.getByText('Product Insights')).toHaveCount(0);
});
