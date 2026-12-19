import { test, expect } from '@playwright/test';

for (const width of [320, 768, 1366]) {
  test('selected projects and filters fit at ' + width + 'px', async ({page}) => {
    await page.setViewportSize({ width, height: 850 });
    await page.goto('/work.html');
    const projects = page.locator('.projects article:visible');
    await expect(projects).toHaveCount(6);
    for (const [name, count] of [['Local AI', 1], ['Business', 3], ['Creative', 2], ['Teaching', 1], ['All', 6]]) {
      const button = page.getByRole('button', { name, exact: true });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(projects).toHaveCount(count);
      await expect(page.locator('.filters [aria-pressed="true"]')).toHaveCount(1);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    }
    await page.getByRole('button', {name: 'Teaching', exact: true}).click();
    await page.goto('/work.html#booking-check');
    await expect(page.locator('#booking-check')).toBeVisible();
    await expect(projects).toHaveCount(6);
    await page.evaluate(() => Promise.all([...document.images].map(img => {
      img.loading = 'eager';
      return img.decode();
    })));
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test('selected work leads directly to contact without extra sections', async ({page}) => {
  await page.goto('/work.html');
  await expect(page.locator('#archive, #inventory, #screens, #capabilities, #client-name, #seed-name, .seed-note')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(/Behind the work|Client work|In development/i);
  await expect(page.locator('#projects + .contact a')).toHaveAttribute('href', 'work-with-me.html');
  await expect(page.locator('.site-tabs').getByRole('link', {name: 'The Seed'})).toHaveAttribute('href', 'https://scout.understudy.consulting/#build-log');
});

test('film waits for a click, offers captions and pauses on Escape', async ({page}) => {
  const streams = [];
  page.on('request', req => { if (req.url().endsWith('scene-kit.mp4')) streams.push(req.url()); });
  await page.goto('/work.html');
  expect(streams).toHaveLength(0);
  const trigger = page.locator('.portrait');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  const video = page.locator('#film video');
  await expect(video.locator('track[kind="captions"]')).toHaveAttribute('srclang', 'en');
  if (await video.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"'))) {
    await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(0);
    await expect.poll(() => video.evaluate(v => v.textTracks[0].cues?.length)).toBe(14);
  }
  await page.keyboard.press('Escape');
  await expect(video).toHaveJSProperty('paused', true);
  await expect(trigger).toBeFocused();
});

test('the sample booking check proposes a time, requires approval and resets', async ({page}) => {
  await page.setViewportSize({ width: 320, height: 830 });
  await page.goto('/work.html');
  await page.getByRole('link', {name:'Try the booking check', exact:true}).click();
  await expect(page.locator('#answer')).toHaveText('30 minutes short.');
  await page.getByRole('button', {name:'Try 2:45 PM instead'}).click();
  await expect(page.locator('#save')).toBeHidden();
  await page.getByRole('button', {name:'Approve 2:45 PM for the draft'}).click();
  await expect(page.locator('#brief')).toContainText('2:45 PM in Decatur');
  const exportFile = page.waitForEvent('download');
  await page.locator('#save').click();
  expect((await exportFile).suggestedFilename()).toBe('Atlanta-solo-handoff.txt');
  await page.locator('#team').click();
  await expect(page.locator('#save')).toBeHidden();
  await expect(page.locator('#action')).toHaveText('Try 4:30 PM instead');
  await page.locator('#end').fill('23:59');
  await expect(page.locator('#action')).toBeHidden();
  await page.locator('#reset').click();
  await expect(page.locator('#end')).toHaveValue('15:30');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.getByRole('link', {name:/All projects/}).click();
  await expect(page).toHaveURL(/work\.html#booking-check$/);
});

test.describe('basic portfolio', () => {
  test.use({ javaScriptEnabled: false });
  test('project links and contact work without scripting', async ({page}) => {
    await page.goto('/work.html');
    await expect(page.locator('.filters')).toBeHidden();
    await expect(page.locator('.projects article:visible')).toHaveCount(6);
    await expect(page.locator('.portrait')).toHaveAttribute('href', 'index.html#watch');
    await expect(page.locator('#booking-check .arrow')).toHaveAttribute('href', 'booking-check.html');
    await expect(page.locator('.contact .btn')).toHaveAttribute('href', 'work-with-me.html');
  });
});
