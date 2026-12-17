import { test, expect } from '@playwright/test';

const endpoint = 'https://three-mountaintops-engine.onrender.com/api/understudy/lead';
const meeting = 'https://cal.com/frank-epps-ujdwu4/15min';
const example = {
  name: 'Sample Organizer',
  email: 'host@example.org',
  organization: 'Example Arts Academy',
  goal: 'Teach students to build a practice planner for their own skills.',
};

test.use({ serviceWorkers: 'block' });

// Install the network boundary before navigation, including on the no-JS page.
// Only the fixture server can receive a real request. All lead traffic is mocked.
async function openInvite(page, baseURL, { failFirst = false } = {}) {
  const origin = new URL(baseURL).origin;
  const posts = [];
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin === origin && req.method() === 'GET') return route.continue();
    if (url.href !== endpoint) return route.abort();

    const headers = {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    };
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers });
    if (req.method() !== 'POST') return route.abort();
    posts.push({ type: req.headers()['content-type'], data: req.postDataJSON() });
    const failure = failFirst && posts.length === 1;
    return route.fulfill({
      headers,
      status: failure ? 503 : 200,
      json: failure ? { ok: false, error: 'Unavailable' } : { ok: true },
    });
  });

  await page.goto('/mentoring.html');
  return posts;
}

async function fillInvite(page) {
  const form = page.locator('#invite-form');
  await form.locator('#host-name').fill(example.name);
  await form.locator('#host-email').fill(example.email);
  await form.locator('#organization').fill(example.organization);
  await form.locator('#audience').selectOption({ value: 'High school' });
  await form.locator('#delivery').selectOption({ value: 'Online' });
  await form.locator('#session').selectOption({ value: 'Workshop' });
  await form.locator('#group-size').fill('24');
  await form.locator('#goal').fill(example.goal);
  await expect(form.locator('#website')).toHaveValue('');
  await expect(form.locator('#date')).toHaveJSProperty('required', false);
}

async function expectPlanningCall(page) {
  const links = page.locator('a[href]:visible');
  const destinations = await links.evaluateAll(nodes => nodes.map(node => {
    const url = new URL(node.href);
    return url.origin + url.pathname;
  }));
  expect(destinations).toContain(meeting);
}

for (const width of [360, 768, 1440]) {
  test('mentoring invitation fits at ' + width + 'px and links to the 15-minute video call', async ({ page, baseURL }) => {
    await page.setViewportSize({ width, height: 900 });
    const posts = await openInvite(page, baseURL);
    await expect(page.locator('#invite-form')).toBeVisible();
    await expect(page.locator('#send-invite')).toBeVisible();
    await expectPlanningCall(page);
    const overflow = await page.evaluate(() => {
      const viewport = document.documentElement.clientWidth;
      const elements = document.querySelectorAll('h1, h2, #invite-form, #invite-form :is(input:not(#website), select, textarea, button)');
      return {
        page: document.documentElement.scrollWidth > viewport + 1,
        controls: [...elements].filter(el => {
          const box = el.getBoundingClientRect();
          return box.width > 0 && (box.left < -1 || box.right > viewport + 1);
        }).map(el => el.id || el.tagName),
      };
    });
    expect(overflow).toEqual({ page: false, controls: [] });
    expect(posts).toHaveLength(0);
  });
}

test('an adult organizer can request a workshop without choosing a date', async ({ page, baseURL }) => {
  const posts = await openInvite(page, baseURL);
  await fillInvite(page);
  await page.locator('#send-invite').click();
  await expect(page.locator('#invite-status')).toContainText(/received/i);
  expect(posts).toHaveLength(1);
  expect(posts[0].type).toMatch(/^application\/json\b/i);
  const { data } = posts[0];
  expect(data).toMatchObject({ name: example.name, email: example.email, lane: 'mentoring-invite' });
  for (const detail of [example.organization, example.goal, 'High school', 'Online', 'Workshop', '24']) {
    expect(data.idea.toLowerCase()).toContain(detail.toLowerCase());
  }
  expect(data).not.toHaveProperty('website');
});

test('a failed request preserves all details and allows a deliberate retry', async ({ page, baseURL }) => {
  const posts = await openInvite(page, baseURL, { failFirst: true });
  await fillInvite(page);
  const date = new Date(Date.now() + 42 * 86400000).toISOString().slice(0, 10);
  await page.locator('#date').fill(date);
  const submit = page.locator('#send-invite');
  const status = page.locator('#invite-status');
  await submit.click();
  await expect.poll(() => posts.length).toBe(1);
  await expect(status).toContainText(/confirm/i);
  await expect(status).not.toContainText(/request received/i);
  await expect(submit).toBeEnabled();
  for (const [id, value] of Object.entries({
    'host-name': example.name, 'host-email': example.email, organization: example.organization,
    audience: 'High school', delivery: 'Online', session: 'Workshop', 'group-size': '24',
    date, goal: example.goal,
  })) {
    await expect(page.locator('#' + id)).toHaveValue(value);
  }
  await submit.click();
  await expect(status).toContainText(/received/i);
  expect(posts).toHaveLength(2);
  expect(posts[1].data.idea).toEqual(posts[0].data.idea);
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('hosts can reach Frank by email or use the planning calendar', async ({ page, baseURL }) => {
    const posts = await openInvite(page, baseURL);
    await expect(page.locator('a[href^="mailto:frank@marqueeweb.com"]:visible').first()).toBeVisible();
    await expectPlanningCall(page);
    expect(posts).toHaveLength(0);
  });
});
