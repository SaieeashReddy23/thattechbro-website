import { test, expect, type Page } from '@playwright/test';

const PAGES = ['/', '/projects/', '/projects/clinic-enquiry-helper/', '/blog/', '/blog/tech/', '/about/', '/contact/'];

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  return errors;
}

for (const path of PAGES) {
  test(`${path} loads cleanly and fits the screen`, async ({ page }, info) => {
    const errors = watchErrors(page);
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
    // Nothing wider than the viewport.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    // Scroll through so every reveal plays, then check nothing is left hidden.
    await page.evaluate(async () => {
      for (let y = 0; y < document.body.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); }
    });
    await page.waitForTimeout(1200);
    const hidden = await page.evaluate(() => [...document.querySelectorAll('main *')]
      .filter((el) => getComputedStyle(el).opacity === '0' && !el.closest('.logo-fallback, .logo3d canvas, .seg'))
      .map((el) => el.className || el.tagName));
    expect(hidden).toEqual([]);
    await page.evaluate(() => scrollTo(0, 0));
    await page.screenshot({ path: `test-results/screens/${info.project.name}${path.replace(/\//g, '_') || '_'}.png`, fullPage: true });
    expect(errors).toEqual([]);
  });
}

test('home hero entrance finishes with the headline in place', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).not.toHaveClass(/intro/, { timeout: 3000 });
  await page.waitForTimeout(1400);
  const offsets = await page.locator('.hero h1 .line > span').evaluateAll((els) => els.map((el) => getComputedStyle(el).transform));
  for (const t of offsets) expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(t);
  await expect(page.locator('.logo3d')).toHaveClass(/is-3d/, { timeout: 5000 });
});

test('chat demo types, then answers', async ({ page }) => {
  await page.goto('/');
  const chat = page.locator('.thread[data-panel="clinic"]');
  await chat.scrollIntoViewIfNeeded();
  await chat.getByRole('button', { name: '10:30 am' }).click();
  await expect(chat.locator('.bubble--typing')).toBeVisible();
  await expect(chat.getByText('The clinic confirms your slot')).toBeVisible({ timeout: 3000 });
  await expect(chat.locator('.bubble--typing')).toHaveCount(0);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('home shows everything without the entrance', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).not.toHaveClass(/intro/);
    await expect(page.locator('.hero .lead')).toHaveCSS('opacity', '1');
  });
});

test('contact form refuses an empty send', async ({ page }) => {
  await page.goto('/contact/');
  await page.getByRole('button', { name: /send/i }).click();
  await expect(page.getByText(/please fill in your name/i)).toBeVisible();
});
