import { expect, test } from '@playwright/test';

test('optional names can be re-rolled, copied, and restored', async ({
    page,
    context,
    browserName
}) => {
    test.skip(browserName !== 'chromium', 'Native clipboard permission test uses Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
        Math.random = () => 0.01;
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Scry', exact: true }).click();

    const card = page.locator('.card').first();
    const name = card.getByRole('heading', { level: 2 });
    const nickname = card.locator('[data-field="nickname"]');
    const title = card.locator('[data-field="title"]');
    const nameText = await name.locator('[data-field]').allTextContents();
    expect(nameText.join(' ')).toMatch(/“[^”]+” \S+, the /);
    expect(nameText.join(' ')).toEqual(await name.getAttribute('aria-label'));
    await page.evaluate(() => {
        Math.random = () => 0.05;
    });

    const originalNickname = await nickname.innerText();
    const originalTitle = await title.innerText();
    await expect(name).toHaveAccessibleName(/“[^”]+”.+, the /);

    await card.getByRole('button', { name: 'Re-roll nickname' }).click();
    await expect(nickname).not.toHaveText(originalNickname);
    await expect(title).toHaveText(originalTitle);

    const updatedNickname = await nickname.innerText();
    await card.getByRole('button', { name: 'Re-roll title' }).click();
    await expect(title).not.toHaveText(originalTitle);
    await expect(nickname).toHaveText(updatedNickname);

    const updatedName = await name.getAttribute('aria-label');
    expect(updatedName).toBeTruthy();
    await card.getByRole('button', { name: 'Copy NPC' }).click();
    await expect(card.getByRole('status')).toContainText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(updatedName!);

    await page.reload();
    await expect(name).toHaveAccessibleName(updatedName!);
    await card.getByRole('button', { name: 'Delete NPC' }).click();
    await page.getByRole('button', { name: /^Revivify / }).click();
    await expect(name).toHaveAccessibleName(updatedName!);
    await expect(
        card.getByRole('button', { name: `Delete NPC. ${updatedName} restored.` })
    ).toBeFocused();
});

test('adds missing names and moves focus when name controls switch', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 650 });
    await page.addInitScript(() => {
        Math.random = () => 0.5;
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'Scry', exact: true }).click();

    const card = page.locator('.card').first();
    const name = card.getByRole('heading', { level: 2 });
    const addNickname = card.getByRole('button', { name: 'Add nickname' });
    const addTitle = card.getByRole('button', { name: 'Add title' });

    await expect(addNickname).toHaveAttribute('title', 'Add nickname by rolling a new one');
    await expect(addTitle).toHaveAttribute('title', 'Add title by rolling a new one');
    await addNickname.focus();
    await addNickname.press('Enter');
    const nickname = card.getByRole('button', { name: 'Re-roll nickname' });
    await expect(nickname).toBeFocused();
    await expect(nickname).toHaveAttribute('title', /small chance to remove it/);
    await addTitle.click();

    await page.evaluate(() => {
        Math.random = () => 0;
    });
    await nickname.focus();
    await nickname.press('Enter');
    await expect(addNickname).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: 'Nickname removed.' })).toHaveCount(1);

    for (const label of ['first name', 'surname']) {
        await card.getByRole('button', { name: `Re-roll ${label}`, exact: true }).click();
        await expect(card.getByRole('button', { name: `Add ${label}`, exact: true })).toBeVisible();
    }

    await expect(name).toHaveAccessibleName(/^The /);
    await card.getByRole('button', { name: 'Re-roll title' }).click();
    await expect(name).toHaveAccessibleName(/^The /);
    await page.reload();
    await expect(name).toHaveAccessibleName(/^The /);

    await card.getByRole('button', { name: 'Add first name' }).click();
    await expect(name).toHaveAccessibleName(/^\S+, the /);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320);
});
