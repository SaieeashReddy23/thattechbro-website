import { test, expect, type Page } from '@playwright/test';

const panel = (page: Page) => page.locator('#ttb-helper').locator('section.panel');
const launcher = (page: Page) => page.locator('#ttb-helper').locator('button.launch');

test.describe('chat box on the demo clinic page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/demo.html');
    await expect(launcher(page)).toBeVisible();
  });

  test('opens, answers a quick question, and shows typing first', async ({ page }) => {
    await page.getByRole('button', { name: 'Ask the clinic a question' }).click();
    await expect(panel(page)).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Your message' })).toBeFocused();
    await page.getByRole('button', { name: 'Are you open on Sunday?' }).click();
    await expect(panel(page).locator('.msg.me')).toHaveText('Are you open on Sunday?');
    await expect(panel(page).locator('.typing')).toBeVisible();
    await expect(panel(page).locator('.msg.bot').last()).toContainText('Sunday from 10 am');
    await expect(panel(page).locator('.typing')).toHaveCount(0);
    await expect(panel(page).locator('.card')).toHaveCount(0);
  });

  test('typed question with Enter, then the contact form on a booking request', async ({ page }) => {
    await launcher(page).click();
    const box = page.getByRole('textbox', { name: 'Your message' });
    await box.fill('Can I book a cleaning for tomorrow?');
    await box.press('Enter');
    const card = panel(page).locator('.card');
    await expect(card).toBeVisible();
    // Empty and bad numbers are refused.
    await card.getByRole('button', { name: 'Send my details' }).click();
    await expect(card.getByRole('alert')).toHaveText('Please add your name.');
    await card.getByLabel('Your name').fill('Ravi');
    await card.getByLabel('Phone or WhatsApp number').fill('12345');
    await card.getByRole('button', { name: 'Send my details' }).click();
    await expect(card.getByRole('alert')).toHaveText('Please add a valid phone number.');
    await card.getByLabel('Phone or WhatsApp number').fill('98765 43210');
    await card.getByRole('button', { name: 'Send my details' }).click();
    await expect(card).toHaveCount(0);
    await expect(panel(page).locator('.msg.bot').last()).toContainText('Thanks, Ravi');
  });

  test('keeps the conversation across a page reload, and Escape closes it', async ({ page }) => {
    await launcher(page).click();
    await page.getByRole('button', { name: 'Are you open on Sunday?' }).click();
    await expect(panel(page).locator('.msg.bot')).toHaveCount(2);
    await page.reload();
    await expect(launcher(page)).toBeAttached();
    if (page.viewportSize()!.width > 480) {
      await expect(panel(page)).toBeVisible(); // reopens by itself on wide screens
    } else {
      await expect(panel(page)).toBeHidden(); // stays closed on phones, where it would cover the page
      await launcher(page).click();
    }
    await expect(panel(page).locator('.msg.me')).toHaveText('Are you open on Sunday?');
    await panel(page).locator('textarea').focus();
    await page.keyboard.press('Escape');
    await expect(panel(page)).toBeHidden();
    await expect(launcher(page)).toBeFocused();
  });

  test('fits the screen without sideways scrolling', async ({ page }) => {
    await launcher(page).click();
    const box = await panel(page).boundingBox();
    const vw = page.viewportSize()!.width;
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(vw + 1);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
});

test('a real business sends the lead to Web3Forms with the chat attached', async ({ page, baseURL }) => {
  // A stand-in client website and helper on public-looking addresses. Chrome will not let a
  // public page call a local server, so the helper's traffic is passed to it by the test.
  await page.route('http://site.test/', (r) => r.fulfill({
    contentType: 'text/html',
    body: `<!DOCTYPE html><html><body><h1>Client site</h1><script src="http://helper.test/widget.js" data-business="thattechbro"></script></body></html>`,
  }));
  await page.route('http://helper.test/**', async (r) => {
    const response = await r.fetch({ url: r.request().url().replace('http://helper.test', baseURL!) });
    await r.fulfill({ response });
  });
  let sent: Record<string, string> | null = null;
  await page.route('https://api.web3forms.com/submit', async (r) => {
    const body = r.request().postDataBuffer()!.toString();
    sent = Object.fromEntries([...body.matchAll(/name="([^"]+)"\r\n\r\n([\s\S]*?)\r\n--/g)].map((m) => [m[1], m[2]]));
    await r.fulfill({ json: { success: true } });
  });
  await page.goto('http://site.test/');
  await launcher(page).click();
  await page.getByRole('button', { name: 'How much does it cost?' }).click();
  const card = panel(page).locator('.card');
  await expect(card).toBeVisible();
  const wa = card.getByRole('link', { name: 'Message on WhatsApp' });
  await expect(wa).toHaveAttribute('href', /^https:\/\/wa\.me\/919629624617\?text=/);
  await card.getByLabel('Your name').fill('Lakshmi');
  await card.getByLabel('Phone or WhatsApp number').fill('+91 90000 00000');
  await card.getByRole('button', { name: 'Send my details' }).click();
  await expect(panel(page).locator('.msg.bot').last()).toContainText('Thanks, Lakshmi');
  expect(sent).not.toBeNull();
  expect(sent!.Name).toBe('Lakshmi');
  expect(sent!.Phone).toBe('+91 90000 00000');
  expect(sent!.Question).toBe('How much does it cost?');
  expect(sent!.Chat).toContain('Customer: How much does it cost?');
});

test.describe('server rules', () => {
  const chat = (origin: string, body: unknown) => ({
    headers: { Origin: origin, 'Content-Type': 'application/json' },
    data: body,
  });
  const hi = { business: 'thattechbro', messages: [{ role: 'user', content: 'hi' }] };

  test('refuses websites that are not on the list', async ({ request }) => {
    const r = await request.post('/api/chat', chat('https://someone-else.example', hi));
    expect(r.status()).toBe(403);
    const c = await request.get('/api/config?b=thattechbro', { headers: { Origin: 'https://someone-else.example' } });
    expect(c.status()).toBe(403);
  });

  test('refuses unknown businesses and malformed requests', async ({ request }) => {
    expect((await request.post('/api/chat', chat('http://site.test', { ...hi, business: 'nope' }))).status()).toBe(404);
    expect((await request.post('/api/chat', chat('http://site.test', { business: 'thattechbro', messages: [] }))).status()).toBe(400);
    expect((await request.post('/api/chat', chat('http://site.test', { business: 'thattechbro', messages: [{ role: 'assistant', content: 'hello' }] }))).status()).toBe(400);
    expect((await request.post('/api/chat', chat('http://site.test', { business: 'thattechbro', messages: [{ role: 'user', content: 'x'.repeat(5000) }] }))).status()).toBe(400);
  });

  test('answers allowed websites, with CORS for that website only', async ({ request }) => {
    const r = await request.post('/api/chat', chat('http://site.test', hi));
    expect(r.status()).toBe(200);
    expect(r.headers()['access-control-allow-origin']).toBe('http://site.test');
    const body = await r.json();
    expect(typeof body.reply).toBe('string');
    expect(typeof body.offer_contact).toBe('boolean');
  });

  test('slows down someone sending too many messages', async ({ request }) => {
    const statuses: number[] = [];
    for (let i = 0; i < 14; i++) {
      const r = await request.post('/api/chat', { ...chat('http://site.test', hi), headers: { ...chat('http://site.test', hi).headers, 'CF-Connecting-IP': '203.0.113.9' } });
      statuses.push(r.status());
    }
    expect(statuses).toContain(429);
  });
});
