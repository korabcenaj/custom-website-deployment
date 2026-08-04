import { test, expect } from '@playwright/test';

test.describe('Portfolio Navigation', () => {
  test('should navigate from homepage to projects catalogue', async ({ page }) => {
    await page.goto('/');
    
    // Check title
    await expect(page).toHaveTitle(/Korab Cenaj/);
    
    // Click the "View Selected Work" or "Explore project records" link
    const exploreLink = page.getByRole('link', { name: /Explore.*project records/ });
    await expect(exploreLink).toBeVisible();
    
    await exploreLink.click();
    
    // Wait for navigation
    await expect(page).toHaveURL(/.*\/projects\/?/);
    await expect(page.locator('h1')).toHaveText(/Start with the strongest work/);
  });
});
