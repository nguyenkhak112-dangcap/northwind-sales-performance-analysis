// Capture the five actual dashboard pages for the repository README.
// Start the app first, then run: node scripts/capture_screenshots.cjs
process.env.PLAYWRIGHT_BROWSERS_PATH ||= '0';
const {chromium} = require('@playwright/test');
const fs = require('node:fs/promises');
const path = require('node:path');

const pages = [
  ['Executive Summary', 'Revenue & Order Trend', 'executive-summary.png'],
  ['Sales & Products', 'Category Performance Breakdown', 'sales-products.png'],
  ['Fulfillment & Logistics', 'Carrier Dispatch Comparison', 'fulfillment-logistics.png'],
  ['Customer Insights', 'Customer Value Segmentation', 'customer-insights.png'],
  ['Data Model & Details', 'Measure & KPI Dictionary', 'data-model-details.png'],
];

async function main() {
  const output = path.join(process.cwd(), 'docs', 'screenshots');
  await fs.mkdir(output, {recursive:true});
  const browser = await chromium.launch({headless:true});
  try {
    const page = await browser.newPage({viewport:{width:1680,height:1050},deviceScaleFactor:1});
    await page.goto(process.env.DASHBOARD_URL || 'http://127.0.0.1:3000/', {waitUntil:'domcontentloaded'});
    // The Next.js development indicator is not part of the dashboard.
    await page.addStyleTag({content:'nextjs-portal { display: none !important; }'});
    for (const [name, heading, filename] of pages) {
      // Reset before measuring so each page is captured independently.
      await page.setViewportSize({width:1680,height:1050});
      await page.locator('.bi-sidebar nav').getByRole('button',{name,exact:true}).click();
      await page.getByRole('heading',{name:heading,exact:true}).waitFor({state:'visible',timeout:30000});
      if (name === 'Data Model & Details') await page.locator('.bi-detail-table tbody tr').first().waitFor({timeout:30000});
      // Recharts animates after rendering; wait for the finished chart before capture.
      await page.waitForTimeout(2200);
      // The dashboard shell fills the viewport even when its content is shorter.
      // Resize the viewport to the content bottom so the sidebar footer remains
      // visible without leaving a large empty region beneath the charts.
      const height = await page.locator('.bi-content').evaluate(el=>Math.ceil(el.getBoundingClientRect().bottom + window.scrollY + 2));
      await page.setViewportSize({width:1680,height:Math.max(500,height)});
      await page.waitForTimeout(1600);
      await page.screenshot({path:path.join(output,filename),fullPage:true,animations:'disabled'});
      console.log(`Captured ${name}: ${filename} (${height}px high)`);
    }
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1});
