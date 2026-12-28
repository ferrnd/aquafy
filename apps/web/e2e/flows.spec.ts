import { expect, test, type Page } from '@playwright/test';

async function pick(page: Page, label: string, text: string, option: RegExp) {
  const box = page.getByRole('combobox', { name: label });
  await box.fill(text);
  await page.getByRole('option', { name: option }).first().click();
}

test('the root address opens the language of the browser', async ({ browser }) => {
  for (const [locale, path] of [['pt-BR', '/pt-BR'], ['en-US', '/en']] as const) {
    const context = await browser.newContext({ locale });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await context.close();
  }
});

test('search finds a species by a Portuguese name and changing the language keeps it', async ({ page }) => {
  await page.goto('/pt-BR');
  const box = page.getByRole('banner').getByRole('combobox');
  await box.fill('tetra neon');
  await expect(page.getByRole('option').first()).toBeVisible();
  await box.press('ArrowDown');
  await box.press('Enter');
  await expect(page).toHaveURL(/\/pt-BR\/fish\/paracheirodon-innesi$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Tetra neon');
  await page.getByRole('banner').getByRole('link', { name: 'English' }).click();
  await expect(page).toHaveURL(/\/en\/fish\/paracheirodon-innesi$/);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/neon tetra/i);
});

test('a search typed before the page finishes loading still gets suggestions', async ({ page }) => {
  await page.route('**/_next/static/**/*.js', async (route) => {
    await new Promise((done) => setTimeout(done, 1000));
    await route.continue();
  });
  await page.goto('/en', { waitUntil: 'commit' });
  await page.getByRole('banner').getByRole('combobox').fill('arapaima');
  await expect(page.getByRole('option').first()).toBeVisible({ timeout: 10_000 });
});

test('filters combine, stay in the address and can be removed', async ({ page }) => {
  await page.goto('/en/fish');
  const count = async () => Number((await page.getByText(/^[\d,]+ species$/).first().innerText()).replace(/\D/g, ''));
  const all = await count();
  await page.getByLabel('Country', { exact: true }).selectOption('BR');
  await expect(page).toHaveURL(/country=BR/);
  await page.getByLabel('Threatened species only').check();
  await expect(page).toHaveURL(/threatened=true/);
  await expect(page.getByText(`${all.toLocaleString('en')} species`)).toHaveCount(0);
  const some = await count();
  expect(some).toBeGreaterThan(0);
  expect(some).toBeLessThan(all);
  await page.getByRole('link', { name: 'Clear filters' }).first().click();
  await expect(page).toHaveURL(/\/en\/fish$/);
});

test('tall cutouts stay inside their card', async ({ page }) => {
  await page.goto('/en/fish?q=hippocampus&withCutout=true');
  for (const card of await page.getByRole('article').all()) {
    const picture = card.getByRole('img').first();
    await picture.scrollIntoViewIfNeeded();
    const [image, frame] = await Promise.all([picture.boundingBox(), picture.locator('xpath=../..').boundingBox()]);
    expect(image!.y).toBeGreaterThanOrEqual(frame!.y);
    expect(image!.y + image!.height).toBeLessThanOrEqual(frame!.y + frame!.height);
  }
});

test('pages of results do not repeat species', async ({ page }) => {
  const titles = () => page.locator('main li h2, main li h3').allInnerTexts();
  await page.goto('/en/fish?sort=scientificName');
  const first = await titles();
  await page.getByRole('navigation', { name: 'Pages' }).getByRole('link', { name: 'Next' }).click();
  await expect(page).toHaveURL(/page=2/);
  await expect.poll(async () => (await titles())[0]).not.toBe(first[0]);
  expect((await titles()).filter((title) => first.includes(title))).toEqual([]);
});

test('the photo viewer opens, moves with the keyboard and shows the credit', async ({ page }) => {
  await page.goto('/en/fish/carcharodon-carcharias');
  await page.getByRole('button', { name: /^Open photo 1 of/ }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText(/^1 of \d+$/)).toBeVisible();
  await expect(dialog.getByRole('link', { name: /See the original/ })).toHaveAttribute('href', /^https:/);
  await page.keyboard.press('ArrowRight');
  await expect(dialog.getByText(/^2 of \d+$/)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(page.getByRole('button', { name: /^Open photo 2 of/ })).toBeFocused();
});

test('species can be compared side by side', async ({ page }) => {
  await page.goto('/en/compare');
  await pick(page, 'Add a species', 'whale shark', /Rhincodon typus/);
  await expect(page.getByText('Choose at least two species')).toBeVisible();
  await pick(page, 'Add a species', 'tiger shark', /Galeocerdo cuvier/);
  const table = page.getByRole('table', { name: 'Comparison of species' });
  await expect(table.getByRole('columnheader')).toHaveCount(3);
  await expect(table.getByRole('row', { name: /Maximum length/ })).toContainText('m');
  await page.getByRole('button', { name: 'Remove Tiger shark' }).click();
  await expect(table).toBeHidden();
});

test('the aquarium check refuses freshwater with marine species', async ({ page }) => {
  await page.goto('/en/aquarium');
  await pick(page, 'Add from two to eight species', 'neon tetra', /Paracheirodon innesi/);
  await expect(page.getByRole('button', { name: /^Remove Neon tetra/ })).toBeVisible();
  await pick(page, 'Add from two to eight species', 'amphiprion ocellaris', /Amphiprion ocellaris/);
  await expect(page.getByRole('status').getByText('Do not keep them together')).toBeVisible();
});

test('favorites survive a reload and can be removed', async ({ page }) => {
  await page.goto('/en/fish/paracheirodon-innesi');
  await page.getByRole('button', { name: /to favorites$/ }).first().click();
  await page.goto('/en/favorites');
  await expect(page.getByRole('link', { name: 'Neon tetra' })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Remove all' }).click();
  await expect(page.getByText('You have not saved any species yet')).toBeVisible();
});

test('a quiz round ends with a score', async ({ page }) => {
  await page.goto('/en/quiz');
  await page.getByText('Medium', { exact: true }).click();
  await page.getByRole('button', { name: 'Start' }).click();
  for (let number = 1; number <= 10; number += 1) {
    await expect(page.getByText(`Question ${number} of 10`)).toBeVisible();
    await page.locator('main li button').first().click();
    await expect(page.getByRole('status').getByText(/^(Right!|Not quite)/)).toBeVisible();
    await page.getByRole('button', { name: number < 10 ? 'Next question' : 'See the result' }).click();
  }
  await expect(page.getByRole('heading', { name: /^You got \d+ of 10$/ })).toBeVisible();
});

test('a random fish opens a species page', async ({ page }) => {
  await page.goto('/en/random');
  await expect(page).toHaveURL(/\/en\/fish\/[a-z-]+$/);
});

test('unknown addresses answer 404 in the right language', async ({ page, request }) => {
  for (const path of ['/favicon.ico', '/sitemap.xml', '/login.php/fish', '/login.php/favorites']) {
    expect((await request.get(path)).status(), path).toBe(404);
  }
  for (const path of ['/pt-BR/nope', '/pt-BR/fish/not-a-fish', '/pt-BR/habitats/moon', '/pt-BR/families/nothing']) {
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Esta página nadou para longe');
  }
});

test('search engines get sitemaps, structured data and a canonical address', async ({ page, request }) => {
  expect(await (await request.get('/robots.txt')).text()).toContain('/sitemap/1.xml');
  expect(await (await request.get('/sitemap/1.xml')).text()).toContain('hreflang="pt-BR"');
  await page.goto('/en/fish/paracheirodon-innesi');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href', /\/en\/fish\/paracheirodon-innesi$/);
  const data = JSON.parse(await page.locator('script[type="application/ld+json"]').first().innerText());
  expect(JSON.stringify(data)).toContain('Paracheirodon innesi');
});

test('the chosen theme stays after a reload and a change of language', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/en/about');
  const root = page.locator('html');
  const toggle = page.getByRole('button', { name: 'Dark mode' });
  await expect(root).toHaveAttribute('data-theme', 'light');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.getByRole('banner').getByRole('link', { name: 'Português' }).click();
  await expect(root).toHaveAttribute('lang', 'pt-BR');
  await expect(root).toHaveAttribute('data-theme', 'dark');
});

test('a fish is drawn at its common length next to a person', async ({ page }) => {
  await page.goto('/en/fish/arapaima-gigas');
  const scene = page.locator('#body figure').first();
  await scene.scrollIntoViewIfNeeded();
  const person = (await scene.locator('svg').boundingBox())!;
  const fish = (await scene.locator('img').boundingBox())!;
  // 2 m of arapaima, not the record of 4.5 m, against 1.75 m of person.
  expect(fish.width / person.height).toBeCloseTo(200 / 175, 1);
  await expect(page.locator('#body')).toContainText('Largest on record: 4.5 m');
});
