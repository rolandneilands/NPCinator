import { expect, test } from '@playwright/test';

test('the free rules preset saves and provides SRD lookups for both character fields', async ({
    page
}) => {
    await page.goto('/');
    const filter = page.getByRole('button', { name: /^Sourcebook filter/ });
    await filter.click();
    const books = page.getByRole('group', { name: 'Sourcebooks I have' });
    const freeRules = books.getByRole('checkbox', { name: 'Free 2014 rules (SRD 5.1)' });
    await expect(books.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await expect(freeRules).toBeChecked();
    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    await page.reload();
    await expect(filter).toHaveAccessibleName('Sourcebook filter, active');
    await filter.click();
    await expect(books.getByRole('checkbox', { checked: true })).toHaveCount(1);
    await expect(freeRules).toBeChecked();
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();

    await page.getByRole('button', { name: 'Scry', exact: true }).click();
    const card = page.locator('.card').first();
    const references = card.getByRole('link', { name: /^SRD p\./ });
    await expect(card.locator('.cardIdentity sup')).toHaveText(['1', '2']);
    const markerSize = await card
        .locator('.cardIdentity sup')
        .first()
        .evaluate(marker => {
            return getComputedStyle(marker).fontSize;
        });
    await expect(card.locator('.cardReferences sup').first()).toHaveCSS('font-size', markerSize);
    await expect(card.locator('.cardReferences')).toContainText(/1 .*SRD p\.\d+(?:-\d+)?, 2 /);

    await expect(references.first()).toHaveAttribute('href', /SRD_CC_v5\.1\.pdf#page=\d+$/);
    await expect(references.nth(1)).toHaveAttribute('href', /SRD_CC_v5\.1\.pdf#page=\d+$/);
    await card.getByRole('button', { name: 'Re-roll ancestry' }).click();
    await card.getByRole('button', { name: 'Re-roll class' }).click();
    await expect(references.nth(1)).toBeVisible();
});

test('all sources remains selected after an explicit choice and reload', async ({ page }) => {
    await page.goto('/');
    const filter = page.getByRole('button', { name: /^Sourcebook filter/ });
    await filter.click();
    await page.getByRole('button', { name: 'Select all', exact: true }).click();
    await page.getByRole('button', { name: 'Apply', exact: true }).click();

    await page.reload();
    await expect(filter).toHaveAccessibleName('Sourcebook filter');
    await filter.click();
    const books = page.getByRole('group', { name: 'Sourcebooks I have' });
    await expect(books.getByRole('checkbox', { checked: false })).toHaveCount(0);
});
