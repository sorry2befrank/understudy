import { test, expect } from '@playwright/test';

for (const path of ['/', '/scenes/']) {
  test(`Scene Kit ad on ${path} waits for a tap and has English captions`, async ({page}) => {
    const requests = [];
    page.on('request', req => {
      if (req.url().endsWith('/media/scene-kit.mp4')) requests.push(req.url());
    });
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto(path);
    if (path === '/') {
      await page.getByRole('link', { name: 'Watch the Scene Kit ad' }).click();
      await expect(page.locator('#scene-kit a.btn')).toHaveAttribute('href', '/scenes/');
    }
    const video = page.locator('#watch video');
    await expect(video).toHaveAttribute('playsinline', '');
    await expect(video).toHaveAttribute('preload', 'none');
    await expect(video.locator('source')).toHaveAttribute('src', '/media/scene-kit.mp4');
    await expect(video.locator('track[kind="captions"][srclang="en"]')).toHaveAttribute('src', '/media/scene-kit.vtt');
    await expect(page.getByRole('button', { name: 'Play the Scene Kit ad, 35 seconds' })).toBeVisible();
    expect(requests).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
    // Some CI browsers ship without licensed H.264 codecs.
    if (await video.evaluate(v => v.canPlayType('video/mp4; codecs="avc1.64001f, mp4a.40.2"'))) {
      await page.locator('.film-cover').click();
      await expect(video).toHaveJSProperty('controls', true);
      await expect.poll(() => video.evaluate(v => v.currentTime)).toBeGreaterThan(0);
      await expect.poll(() => video.evaluate(v => v.textTracks[0].cues?.length)).toBe(14);
      expect(await video.evaluate(v => Math.round(v.duration))).toBe(35);
    }
  });
}
