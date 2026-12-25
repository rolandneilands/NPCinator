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
    await creditor.getByRole('button', { name: 'Re-spin debtor' }).click();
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

    await creditor.getByRole('button', { name: 'Unlink debtor' }).click();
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
    await debtor.getByRole('button', { name: 'Re-spin creditor' }).click();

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
        page.locator('.card').first().getByRole('button', { name: 'Re-spin spymaster' })
    ).toBeVisible();
});

test('replacing a kidnapper transfers both links and Revivify restores them', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await start(page, {
        ...source,
        challenge: { text: 'are searching for their kidnapped child' }
    });
    const parent = page.getByRole('article', { name: 'Mira Vale' });
    const cards = page.locator('.card');
    const findCard = (id: number) => cards.filter({ has: page.locator(`#npc-${id}-name`) });

    await expect(cards).toHaveCount(1);
    await parent.getByRole('button', { name: 'Scry the missing child?' }).click();
    await expect(cards).toHaveCount(2);
    await parent.getByRole('button', { name: 'Scry the kidnapper?' }).click();
    await expect(cards).toHaveCount(3);

    const original = await snapshot(page);
    const childId = original.links!.find(link => link.edge === 'captive')!.counterpartId;
    const kidnapperId = original.links!.find(link => !link.edge)!.counterpartId;
    expect(original.links).toHaveLength(3);
    expect(original.links!.every(link => link.incidentId === original.links![0].incidentId)).toBe(
        true
    );
    const child = findCard(childId);
    await expect(child.locator('.card-relationship a')).toHaveCount(2);
    await expect(findCard(kidnapperId)).toContainText('Is holding');
    const swap = child.getByRole('button', { name: 'Re-spin kidnapper', exact: true });
    await expect(swap).toHaveAttribute('title', 'Re-spin kidnapper');
    await swap.click();
    await expect(cards).toHaveCount(3);
    const swapped = await snapshot(page);
    const replacementId = swapped.links!.find(link => !link.edge)!.counterpartId;
    expect(replacementId).not.toBe(kidnapperId);
    expect(
        swapped.links!.filter(link => [link.sourceId, link.counterpartId].includes(replacementId))
    ).toHaveLength(2);
    expect(swapped.deletedCard).toEqual(original.cards.find(card => card.id === kidnapperId));

    await page.reload();
    await page.getByRole('button', { name: /^Revivify / }).click();
    expect((await snapshot(page)).cards).toEqual(original.cards);
    expect((await snapshot(page)).links).toEqual(original.links);

    await findCard(kidnapperId)
        .getByRole('button', { name: /^Delete NPC/ })
        .click();
    await expect(cards).toHaveCount(2);
    await expect(parent.getByRole('button', { name: 'Scry the kidnapper?' })).toHaveCount(0);
    expect((await snapshot(page)).links).toHaveLength(1);
    await page.getByRole('button', { name: /^Revivify / }).click();
    expect((await snapshot(page)).cards).toEqual(original.cards);
    expect((await snapshot(page)).links).toHaveLength(3);
    expect((await snapshot(page)).links).toEqual(expect.arrayContaining(original.links!));

    await child.getByRole('button', { name: 'Unlink kidnapper', exact: true }).click();
    await expect(cards).toHaveCount(3);
    await expect(child.locator('.card-relationship a')).toHaveCount(1);
    await expect(parent.locator('.card-relationship a')).toHaveCount(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});

test('a replacement negotiator can still reveal the hostage', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'negotiating a hostage release' }
    });
    const cards = page.locator('.card');
    await cards.first().getByRole('button', { name: 'Scry who’s holding the hostage?' }).click();
    await cards.nth(1).getByRole('button', { name: 'Re-spin negotiator', exact: true }).click();
    await expect(cards).toHaveCount(2);
    await cards.first().getByRole('button', { name: 'Scry the hostage?' }).click();
    await expect(cards).toHaveCount(3);
    const collection = await snapshot(page);
    expect(collection.links).toHaveLength(3);
    expect(collection.links!.find(link => link.edge === 'custody')).toBeDefined();
});

const sharedScenes = [
    {
        goal: 'conducting a prisoner exchange',
        prompts: ['Scry a prisoner?', 'Scry the other prisoner?'],
        hookId: 'prisoner-exchange'
    },
    {
        goal: 'carrying an important message',
        prompts: ['Scry who the message is for?', 'Scry who sent the message?'],
        hookId: 'important-message'
    },
    {
        goal: "sabotaging the rival for their lover's affection",
        prompts: ['Scry their romantic rival?', 'Scry the beloved?'],
        hookId: 'love-rival'
    },
    {
        goal: 'chasing a failed assassin',
        prompts: ['Scry their assassin?', 'Scry the intended target?'],
        hookId: 'failed-assassin'
    },
    {
        goal: 'planning to double-cross their boss',
        prompts: ['Scry their boss?', 'Scry the accomplice?'],
        hookId: 'double-cross'
    },
    {
        goal: 'creating a diversion while their partners make the real move',
        prompts: ['Scry their accomplice?', 'Scry the lookout?'],
        hookId: 'diversion-partners'
    }
];

for (const { goal, prompts, hookId } of sharedScenes) {
    test(`${hookId} reveals independent roles with reciprocal links`, async ({ page }) => {
        await start(page, { ...source, challenge: { text: 'are tired' }, goal: { text: goal } });
        const cards = page.locator('.card');
        const anchor = page.getByRole('article', { name: 'Mira Vale' });
        // Reveal the secondary role first to verify that the order doesn't matter.
        await anchor.getByRole('button', { name: prompts[1], exact: true }).click();
        await expect(cards).toHaveCount(2);
        await anchor.getByRole('button', { name: prompts[0], exact: true }).click();
        await expect(cards).toHaveCount(3);
        const collection = await snapshot(page);
        expect(collection.links).toHaveLength(3);
        expect(collection.links!.every(link => link.hookId === hookId)).toBe(true);
        expect(new Set(collection.links!.map(link => link.incidentId)).size).toBe(1);
        for (const card of await cards.all()) {
            await expect(card.locator('.card-relationship a')).toHaveCount(2);
        }
    });
}

test('two witnesses and a suspect share a case without settling guilt', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'questioning potential witnesses about a crime' }
    });
    const investigator = page.getByRole('article', { name: 'Mira Vale' });
    const cards = page.locator('.card');
    for (const prompt of ['Scry another witness?', 'Scry a witness?', 'Scry the suspect?']) {
        await investigator.getByRole('button', { name: prompt, exact: true }).click();
    }
    await expect(cards).toHaveCount(4);
    const original = await snapshot(page);
    expect(original.links).toHaveLength(5);
    expect(new Set(original.links!.map(link => link.incidentId)).size).toBe(1);
    const suspectId = original.links!.find(link => link.edge === 'secondary')!.counterpartId;
    const suspect = cards.filter({ has: page.locator(`#npc-${suspectId}-name`) });
    await expect(suspect.locator('.card-relationship a')).toHaveCount(3);
    await expect(suspect).toContainText('who is unsure of the identification');
    await investigator.getByRole('button', { name: 'Re-spin suspect', exact: true }).click();
    const changed = await snapshot(page);
    const newSuspect = changed.links!.find(link => link.edge === 'secondary')!.counterpartId;
    expect(newSuspect).not.toBe(suspectId);
    expect(
        changed.links!.filter(link => [link.sourceId, link.counterpartId].includes(newSuspect))
    ).toHaveLength(3);
    await page.reload();
    await page.getByRole('button', { name: /^Revivify / }).click();
    expect((await snapshot(page)).links).toEqual(original.links);
    expect((await snapshot(page)).cards).toEqual(original.cards);
});

test('a second captive in a kidnapped family links to the same kidnapper', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'rescuing their kidnapped family' }
    });
    const parent = page.getByRole('article', { name: 'Mira Vale' });
    for (const prompt of [
        'Scry another family member?',
        'Scry a family member?',
        'Scry the kidnapper?'
    ]) {
        await parent.getByRole('button', { name: prompt, exact: true }).click();
    }
    const collection = await snapshot(page);
    const kidnapper = collection.links!.find(link => !link.edge)!.counterpartId;
    const otherCaptive = collection.links!.find(link => link.edge === 'third-connection');
    expect(otherCaptive?.counterpartId).toBe(kidnapper);
    expect(
        collection.links!.filter(link => [link.sourceId, link.counterpartId].includes(kidnapper))
    ).toHaveLength(3);
});

test('a late lover appears as deceased on the reciprocal card', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'raising their dead lover' }
    });
    await page.getByRole('button', { name: 'Scry their late lover?', exact: true }).click();
    const cards = page.locator('.card');
    await expect(cards).toHaveCount(2);
    await expect(cards.nth(1)).toContainText('Is deceased.');
    await expect(cards.nth(1).locator('.card-relationship a')).toHaveText('Mira Vale');
    await expect(cards.first()).toContainText('back from the dead');
});

test('looking for a suspect at the scene gives a neutral prompt', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'looking for any suspect at a scene' }
    });
    await page.getByRole('button', { name: 'Scry a suspect?', exact: true }).click();
    await expect(page.locator('.card').nth(1)).toContainText('someone to question');
});

test('plague victims can be revealed independently', async ({ page }) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'carting plague victims' }
    });
    const sourceCard = page.getByRole('article', { name: 'Mira Vale' });
    await sourceCard.getByRole('button', { name: 'Scry another plague victim?' }).click();
    await expect(page.locator('.card')).toHaveCount(2);
    await sourceCard.getByRole('button', { name: 'Scry a plague victim?' }).click();
    await expect(page.locator('.card')).toHaveCount(3);
    const collection = await snapshot(page);
    expect(collection.links).toHaveLength(2);
    expect(new Set(collection.links!.map(link => link.incidentId)).size).toBe(1);
});

test('a child can keep the parent’s surname when re-spun from the kidnapper’s card', async ({
    page
}) => {
    await start(page, {
        ...source,
        challenge: { text: 'are searching for their kidnapped child' }
    });
    await page.evaluate(() => {
        Math.random = () => 0.5;
    });
    const parent = page.getByRole('article', { name: 'Mira Vale' });
    await parent.getByRole('button', { name: 'Scry the kidnapper?' }).click();
    await parent.getByRole('button', { name: 'Scry the missing child?' }).click();

    const original = await snapshot(page);
    const captorId = original.links!.find(link => !link.edge)!.counterpartId;
    const childId = original.links!.find(link => link.edge === 'captive')!.counterpartId;
    expect(original.cards.find(card => card.id === childId)?.lastName).toBe('Vale');
    const captor = page.locator('.card').filter({ has: page.locator(`#npc-${captorId}-name`) });
    await captor.getByRole('button', { name: 'Re-spin missing child', exact: true }).click();
    const swapped = await snapshot(page);
    const replacementId = swapped.links!.find(link => link.edge === 'captive')!.counterpartId;
    expect(replacementId).not.toBe(childId);
    expect(swapped.cards.find(card => card.id === replacementId)?.lastName).toBe('Vale');
});

test('Background, Goal, and Challenge can each reveal their own NPC on the same card', async ({
    page
}) => {
    await start(page, {
        ...source,
        background: { text: 'a royal spouse' },
        goal: { text: 'trying to feed disinformation to a spy' },
        relationshipTarget: 'npc'
    });
    const parent = page.getByRole('article', { name: 'Mira Vale' });
    const cards = page.locator('.card');
    const creditor = parent.getByRole('button', { name: 'Scry their creditor?', exact: true });
    const spy = parent.getByRole('button', { name: 'Scry the spy?', exact: true });
    const spouse = parent.getByRole('button', { name: 'Scry their spouse?', exact: true });
    await expect(creditor).toBeVisible();
    await expect(spy).toBeVisible();
    await expect(spouse).toBeVisible();
    await spy.click();
    await expect(creditor).toBeVisible();
    await creditor.click();
    await spouse.click();
    await expect(cards).toHaveCount(4);
    const linked = await snapshot(page);
    expect(linked.links?.map(link => link.hookId)).toEqual([
        'spy-disinformation',
        'overdue-debt',
        'royal-spouse'
    ]);

    await page.reload();
    await expect(parent.locator('.card-relationship a')).toHaveCount(3);
    await parent.getByRole('button', { name: 'Re-roll goal', exact: true }).click();
    expect((await snapshot(page)).links?.map(link => link.hookId)).toEqual([
        'overdue-debt',
        'royal-spouse'
    ]);
    await expect(cards).toHaveCount(4);
});

test('were-creatures can be revealed independently as members of the same pack', async ({
    page
}) => {
    await start(page, {
        ...source,
        challenge: { text: 'are tired' },
        goal: { text: 'biting themselves a pack of were-creatures' }
    });
    const founder = page.getByRole('article', { name: 'Mira Vale' });
    await founder.getByRole('button', { name: 'Scry another pack member?', exact: true }).click();
    await expect(page.locator('.card')).toHaveCount(2);
    await founder.getByRole('button', { name: 'Scry a pack member?', exact: true }).click();
    await expect(page.locator('.card')).toHaveCount(3);
    const scene = await snapshot(page);
    expect(scene.links).toHaveLength(3);
    expect(scene.links!.filter(link => link.edge === 'connection')).toHaveLength(1);
    expect(new Set(scene.links!.map(link => link.incidentId)).size).toBe(1);
});
