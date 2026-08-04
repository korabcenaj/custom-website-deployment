import { test, expect } from '@playwright/test';

/**
 * Content & credibility checks against the deployed static output.
 * Verifies that:
 *  - case-study pages render their public repository link,
 *  - fictional AETHEL Cloud content carries the required notice,
 *  - the open-source page only links to repositories.
 */
test.describe('Portfolio content & credibility', () => {
  test('case study page shows a valid public repository link', async ({ page }) => {
    await page.goto('/projects/oci-k3s-dr/');

    await expect(page.locator('h1')).toContainText(/Disaster Recovery/);
    const repoLink = page.getByRole('link', { name: /View public repository/i });
    await expect(repoLink).toBeVisible();
    const href = await repoLink.getAttribute('href');
    expect(href).toMatch(/^https:\/\/github\.com\/korabcenaj\//);
  });

  test('AETHEL blog post carries the fictional notice', async ({ page }) => {
    await page.goto('/engineering/blog/cilium-ebpf-wireguard-mesh/');

    await expect(page.locator('h1')).toBeVisible();
    // The article must disclose that AETHEL Cloud is fictional.
    await expect(page.locator('blockquote').first()).toContainText(/fictional enterprise platform/);
    await expect(page.getByText(/illustrative/).first()).toBeVisible();
  });

  test('open-source page links only to repositories', async ({ page }) => {
    await page.goto('/engineering/open-source/');

    const links = page.locator('a[href*="github.com"]');
    const count = await links.count();
    expect(count).toBeGreaterThanOrEqual(2);
    for (let i = 0; i < count; i++) {
      const href = await links.nth(i).getAttribute('href');
      expect(href).toMatch(/^https:\/\/github\.com\//);
    }
  });

  test('engineering hub shows the AETHEL notice', async ({ page }) => {
    await page.goto('/engineering/');

    await expect(page.getByRole('note', { name: /About AETHEL Cloud/i })).toBeVisible();
  });
});
