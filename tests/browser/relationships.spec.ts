import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import type { Card } from '../../src/models/Card';
import type { Collection } from '../../src/models/Collection';

const source: Card = {
    id: 0,
    charType: 'Character',
    firstName: 'Mira',
    lastName: 'Vale',
    genderPres: 'A feminine',
    race: { text: 'Human' },
    charClass: { text: 'Bard' },
    background: { text: 'a scribe' },
    challenge: { text: 'have an overdue debt' },
    goal: { text: 'looking for work' },
    patron: { text: 'Torm', alignment: 'LG' }
};

async function start(page: Page, card = source) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.addInitScript(
        initial => {
            if (!sessionStorage.getItem('npcinator.collection')) {
                sessionStorage.setItem('npcinator.collection', JSON.stringify(initial));
            }
        },
        { version: 1, charType: 'Character', cards: [card], deletedCard: null, nextId: 1 }
    );
    await page.goto('/');
}

async function snapshot(page: Page): Promise<Collection> {
    return page.evaluate(() => JSON.parse(sessionStorage.getItem('npcinator.collection')!));
}

test('linked NPCs reflect live names and restore exact cards and links', async ({
    page,
    context,
    browserName
}) => {
    test.skip(browserName !== 'chromium', 'Clipboard permission coverage uses Chromium');
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await start(page);

    const cards = page.locator('.card');
    const debtor = cards.first();
    const creditor = cards.nth(1);
    await debtor.getByRole('button', { name: 'Scry their creditor?' }).click();
    await expect(cards).toHaveCount(2);
    await expect(creditor.getByRole('heading')).toBeFocused();

    await creditor.getByRole('link', { name: 'Mira Vale' }).click();
    await expect(debtor.getByRole('heading')).toBeFocused();
    const oldName = await creditor.getByRole('heading').getAttribute('aria-label');
    await page.evaluate(() => {
        Math.random = () => 0.5;
    });
    const surname = creditor.getByRole('button', { name: 'Re-roll surname', exact: true });
    if (await surname.isVisible()) await surname.click();
    else await creditor.getByRole('button', { name: 'Add surname', exact: true }).click();
    const newName = await creditor.getByRole('heading').getAttribute('aria-label');
    expect(newName).not.toBe(oldName);
    await expect(debtor.getByRole('link', { name: newName! })).toBeVisible();
    await debtor.getByRole('button', { name: 'Copy NPC' }).click();
    await expect(debtor.getByRole('status')).toContainText('Copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
        `Owes an overdue debt to ${newName}.`
    );

    const original = await snapshot(page);
    await creditor.getByRole('button', { name: 'Re-spin linked debtor' }).click();
    await expect(cards).toHaveCount(2);
    await expect(debtor.getByRole('heading')).toBeFocused();
    const swapped = await snapshot(page);
    expect(swapped.cards[0].id).not.toBe(original.cards[0].id);
    expect(swapped.cards[1]).toEqual(original.cards[1]);
    expect(swapped.deletedCard).toEqual(original.cards[0]);

    await page.reload();
    await page.getByRole('button', { name: /^Revivify / }).click();
    expect((await snapshot(page)).cards).toEqual(original.cards);
    expect((await snapshot(page)).links).toEqual(original.links);
    await page.getByRole('button', { name: /^Revivify / }).click();
    expect((await snapshot(page)).cards).toEqual(swapped.cards);
    expect((await snapshot(page)).links).toEqual(swapped.links);

    await creditor.getByRole('button', { name: 'Delete NPC', exact: true }).click();
    await expect(cards).toHaveCount(1);
    expect((await snapshot(page)).links).toBeUndefined();
    await page.getByRole('button', { name: /^Revivify / }).click();
    expect((await snapshot(page)).cards).toEqual(swapped.cards);
    expect((await snapshot(page)).links).toEqual(swapped.links);

    await creditor.getByRole('button', { name: 'Unlink NPCs' }).click();
    await expect(cards).toHaveCount(2);
    await expect(creditor.getByRole('heading')).toBeFocused();
    expect((await snapshot(page)).links).toBeUndefined();
});

test('party accusations stay on one card', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'believe they know who killed their father and demand a duel' },
        relationshipTarget: 'party'
    });
    const card = page.locator('.card');
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Believes one of you killed their father and demands a duel.');
    await expect(card.getByRole('button', { name: /^Scry / })).toHaveCount(0);
});

test('a patron acts through a generated follower with the same patron', async ({ page }) => {
    await start(page, { ...source, relationshipTarget: 'patron' });
    await page.locator('.card').getByRole('button', { name: 'Scry Torm’s agent?' }).click();
    const cards = page.locator('.card');
    await expect(cards).toHaveCount(2);
    await expect(cards.first()).toContainText('Owes Torm a debt.');
    expect((await snapshot(page)).cards[1].patron).toEqual(source.patron);
});

test('the durable collection restores a pending linked swap after the tab closes', async ({
    page,
    context
}) => {
    await start(page);
    const debtor = page.locator('.card').first();
    await debtor.getByRole('button', { name: 'Scry their creditor?' }).click();
    const original = await snapshot(page);
    await debtor.getByRole('button', { name: 'Re-spin linked creditor' }).click();

    await page.close();
    const reopened = await context.newPage();
    await reopened.goto('/');
    await reopened.getByRole('button', { name: /^Revivify / }).click();
    const restored = await snapshot(reopened);
    expect(restored.cards).toEqual(original.cards);
    expect(restored.links).toEqual(original.links);
});

test('an unrevealed spy shows a direct prompt to scry their spymaster', async ({ page }) => {
    await start(page, { ...source, challenge: { text: 'are really a spy' } });
    const card = page.locator('.card');
    const prompt = card.getByRole('button', { name: 'Scry their spymaster?', exact: true });
    await expect(prompt).toHaveText('Scry their spymaster?');
    await prompt.click();
    await expect(page.locator('.card')).toHaveCount(2);
    await expect(
        page.locator('.card').first().getByRole('button', { name: 'Re-spin linked spymaster' })
    ).toBeVisible();
});
