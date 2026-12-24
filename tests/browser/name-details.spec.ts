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
