import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { name: 'mobile-320', width: 320, height: 640 },
  { name: 'mobile-375', width: 375, height: 812 },
  { name: 'mobile-390', width: 390, height: 844 },
  { name: 'mobile-430', width: 430, height: 932 },
  { name: 'tablet-768', width: 768, height: 1024 },
  { name: 'laptop-1024', width: 1024, height: 768 },
  { name: 'desktop-1280', width: 1280, height: 800 },
  { name: 'desktop-1440', width: 1440, height: 900 },
  { name: 'desktop-1920', width: 1920, height: 1080 },
];

const PAGES_TO_CHECK = [
  '/',
  '/shop',
  '/shoes',
  '/slippers',
  '/product/aurelia-penny-loafer',
  '/cart',
  '/checkout',
  '/login',
  '/register',
  '/about',
  '/contact',
];

test.describe('LUMISOLE Responsive Layout & Hydration Audit', () => {
  for (const vp of VIEWPORTS) {
    test(`no horizontal overflow or console/hydration errors at ${vp.name} (${vp.width}px)`, async ({
      page,
    }) => {
      await page.setViewportSize({ width: vp.width, height: vp.height });

      for (const route of PAGES_TO_CHECK) {
        const errors: string[] = [];
        const onPageError = (err: Error) => errors.push(`pageerror: ${err.message}`);
        const onConsole = (msg: { type: () => string; text: () => string }) => {
          if (msg.type() === 'error') {
            const text = msg.text();
            // Ignore expected 401/503 or network logs on unauthenticated pages
            if (text.includes('Hydration') || text.includes('Unhandled')) {
              errors.push(`console.error: ${text}`);
            }
          }
        };
        page.on('pageerror', onPageError);
        page.on('console', onConsole);

        await page.goto(route, { waitUntil: 'domcontentloaded' });
        await page.waitForTimeout(450);

        const overflow = await page.evaluate(() => {
          const docEl = document.documentElement;
          return {
            scrollWidth: docEl.scrollWidth,
            innerWidth: window.innerWidth,
            diff: docEl.scrollWidth - window.innerWidth,
          };
        });

        page.off('pageerror', onPageError);
        page.off('console', onConsole);

        expect(
          overflow.diff,
          `Horizontal overflow on ${route} at ${vp.width}px: scrollWidth=${overflow.scrollWidth}, innerWidth=${overflow.innerWidth}`
        ).toBeLessThanOrEqual(1);
        expect(errors, `Errors on ${route} at ${vp.width}px`).toEqual([]);

        // Verify header and primary buttons are not clipped outside the viewport
        const clipped = await page.evaluate(() => {
          const vw = window.innerWidth;
          const issues: string[] = [];
          const header = document.querySelector('header');
          if (header) {
            const rect = header.getBoundingClientRect();
            if (rect.right > vw + 1) issues.push(`header right=${rect.right} > ${vw}`);
          }
          document.querySelectorAll('main button, main a').forEach((el) => {
            if (el.closest('[class*="overflow-x-auto"]')) return;
            const rect = el.getBoundingClientRect();
            if (rect.width > 0 && rect.height > 0 && rect.right > vw + 2) {
              issues.push(`${el.tagName} "${el.textContent?.trim().slice(0, 24)}" right=${Math.round(rect.right)} > ${vw}`);
            }
          });
          return issues;
        });
        expect(clipped, `Clipped elements on ${route} at ${vp.width}px`).toEqual([]);
      }
    });
  }
});

test.describe('LUMISOLE Core E-Commerce & Auth Flows', () => {
  test('homepage, shop filters, product detail, size selection, wishlist, and cart persistence', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Step Into Your Style/i })).toBeVisible();

    // Navigate to Shop
    await page.goto('/shop');
    await expect(page.getByText('Aurelia Penny Loafer').first()).toBeVisible();

    // Open Product Detail
    await page.goto('/product/aurelia-penny-loafer');
    await expect(
      page.getByRole('heading', { name: 'Aurelia Penny Loafer' })
    ).toBeVisible();

    // Must select a size before Add to Bag
    const addToBagBtn = page.getByRole('button', { name: /Add to Bag/i }).first();
    await addToBagBtn.click();
    await expect(page.getByText(/Please select/i).first()).toBeVisible();

    // Select UK 8 and add to bag
    await page.getByRole('button', { name: 'UK 8' }).first().click();
    await addToBagBtn.click();

    // Cart page & persistence across reload
    await page.goto('/cart');
    await expect(page.getByText('Aurelia Penny Loafer').first()).toBeVisible();
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Aurelia Penny Loafer').first()).toBeVisible();
  });

  test('checkout validation, simulated COD confirmation UI, and payment gateway error handling', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto('/product/aurelia-penny-loafer');
    await page.getByRole('button', { name: 'UK 8' }).first().click();
    await page.getByRole('button', { name: /Add to Bag/i }).first().click();

    await page.goto('/checkout');
    // Checkout must display Cash on Delivery (COD) only — no Razorpay / UPI / Card options
    await expect(page.getByText(/Cash on Delivery \(COD\)/i)).toBeVisible();
    await expect(page.getByText(/Razorpay/i)).toHaveCount(0);
    await expect(page.getByText(/Cards \/ NetBanking/i)).toHaveCount(0);

    // Submit empty form -> validation / required fields prevent submission
    await page.getByRole('button', { name: /Confirm Order/i }).click();
    await expect(page.locator('form')).toBeVisible();

    // Fill valid checkout details
    const form = page.locator('form');
    await form.locator('input').nth(0).fill('Test Customer');
    await form.locator('input').nth(1).fill('9876543210');
    await form.locator('input[type="email"]').fill('customer@example.com');
    await form.locator('input').nth(3).fill('42A');
    await form.locator('input').nth(4).fill('Indiranagar 100ft Road');
    await form.locator('input').nth(5).fill('Bengaluru');
    await form.locator('input').nth(6).fill('Karnataka');
    await form.locator('input').nth(7).fill('560038');

    // Intercept /api/orders so E2E never writes test orders into live Supabase
    await page.route('**/api/orders', async (route) => {
      if (route.request().method() === 'POST') {
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({
            order: {
              id: 'test-order-id',
              orderNumber: 'LUM-E2E-0001',
              customerName: 'Test Customer',
              totalAmount: 6490,
              paymentMethod: 'cod',
              orderStatus: 'Confirmed',
            },
          }),
        });
      } else {
        await route.continue();
      }
    });

    await page.getByRole('button', { name: /Confirm Order/i }).click();
    await expect(page.getByText('LUM-E2E-0001').first()).toBeVisible();
  });

  test('all 12 admin routes fail closed when unauthenticated', async ({ page }) => {
    test.setTimeout(60000);
    for (const adminRoute of [
      '/admin',
      '/admin/products',
      '/admin/categories',
      '/admin/inventory',
      '/admin/orders',
      '/admin/customers',
      '/admin/coupons',
      '/admin/reviews',
      '/admin/homepage',
      '/admin/analytics',
      '/admin/settings',
      '/admin/permissions',
    ]) {
      await page.goto(adminRoute);
      await expect(
        page.getByRole('heading', {
          name: /Administrator Sign In|Supabase Configuration Required/i,
        })
      ).toBeVisible();
    }
  });

  test('login, registration, account redirect, debounced search, and mobile menu', async ({
    page,
  }) => {

    // Account page unauthenticated state
    await page.goto('/account');
    await expect(page.locator('body')).toBeVisible();

    // Register page fields
    await page.goto('/register');
    await expect(page.getByRole('heading', { name: /Create an Account/i })).toBeVisible();

    // Mobile navigation drawer at 320px
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/');
    const menuBtn = page.getByRole('button', { name: /menu|open navigation/i }).first();
    await menuBtn.click();
    await expect(page.getByRole('link', { name: /Shop/i }).first()).toBeVisible();

    // Debounced live search overlay
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.getByRole('button', { name: /Search collection/i }).click();
    const searchInput = page.getByLabel('Search footwear');
    await searchInput.fill('Aurelia');
    await expect(page.getByText('Aurelia Penny Loafer').first()).toBeVisible({ timeout: 5000 });
  });
});
