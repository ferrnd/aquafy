import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  '',
  '/species',
  '/species?water=FRESH&country=BR&sort=-length',
  '/species?q=zzzzzz',
  '/species/paracheirodon-innesi',
  '/species/carcharodon-carcharias',
  // A species with little data and no photo must still read well.
  '/species/abactochromis-labrosus',
  // A whale, a prehistoric animal and a jellyfish leave out what does not apply to them.
  '/species/balaenoptera-musculus',
  '/species/otodus-megalodon',
  '/species/cyanea-capillata',
  '/species?extinct=true',
  '/legends',
  '/legends/kraken',
  '/habitats',
  '/habitats/reefs',
  '/families',
  '/families/cichlidae',
  '/aquarium',
  '/compare',
  '/conservation',
  '/glossary',
  '/quiz',
  '/favorites',
  '/statistics',
  '/about',
];
const LANGUAGES = { en: 'en', 'pt-BR': 'pt-BR' } as const;

for (const [locale, lang] of Object.entries(LANGUAGES)) {
  for (const path of PAGES) {
    test(`/${locale}${path}`, async ({ page }) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      page.on('console', (message) => {
        // Photo hosts can fail on their own. Everything else is ours.
        if (message.type() === 'error' && !message.text().includes('Failed to load resource')) problems.push(message.text());
      });
      const response = await page.goto(`/${locale}${path}`);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', lang);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel=alternate][hreflang]')).toHaveCount(3);
      expect(await page.title()).toContain('Aquafy');

      const width = await page.evaluate(() => ({ page: document.documentElement.scrollWidth, window: window.innerWidth }));
      expect(width.page, 'the page scrolls sideways').toBeLessThanOrEqual(width.window);

      for (const theme of ['light', 'dark']) {
        // Without motion, so that no color is read in the middle of a transition.
        await page.emulateMedia({ colorScheme: theme as 'light', reducedMotion: 'reduce' });
        await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
        const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
        expect(violations.map(({ id, nodes }) => `${theme} ${id}: ${nodes.map((node) => node.target.join(' ')).slice(0, 3).join(' | ')}`)).toEqual([]);
      }
      expect(problems).toEqual([]);
    });
  }
}
