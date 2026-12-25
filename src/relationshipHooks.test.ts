import { describe, expect, it } from 'vitest';
import { generateCharacter } from './characterGenerator';
import backgroundData from './data/background.json';
import challengeData from './data/challenge.json';
import goalData from './data/goal.json';
import {
    getHook,
    hookForCard,
    linkedCharacterType,
    linkedFamilySurname,
    linkPresentation,
    rollRelationshipTarget,
    targetForHook,
    updateRelationshipTargets
} from './relationshipHooks';

const base = generateCharacter(0, 'Character', () => 0.5);

describe('curated relationship targets', () => {
    it('rolls party, NPC and patron outcomes only where the hook supports them', () => {
        const debtor = { ...base, challenge: { text: 'have an overdue debt' } };
        expect(rollRelationshipTarget(debtor, () => 0).relationshipTarget).toBe('party');
        expect(rollRelationshipTarget(debtor, () => 0.6).relationshipTarget).toBe('npc');
        expect(rollRelationshipTarget(debtor, () => 0.9).relationshipTarget).toBe('patron');

        const parent = { ...base, challenge: { text: 'are searching for their kidnapped child' } };
        expect(rollRelationshipTarget(parent, () => 0).relationshipTarget).toBe('npc');
        expect(rollRelationshipTarget(parent, () => 0.9).relationshipTarget).toBe('npc');
    });

    it('weights role and patron alignment and uses the matching role on a reverse swap', () => {
        const link = { hookId: 'kidnapped-child', sourceId: 0, counterpartId: 1 };
        expect(linkedCharacterType(link, false, () => 0.7)).toBe('Villain');
        expect(linkedCharacterType(link, true, () => 0.2)).toBe('Character');

        const follower = { ...link, hookId: 'overdue-debt' };
        const good = { ...follower, patron: { text: 'Torm', alignment: 'LG' } };
        const evil = { ...follower, patron: { text: 'Bane', alignment: 'LE' } };
        expect(linkedCharacterType(good, false, () => 0.5)).toBe('Sidekick');
        expect(linkedCharacterType(evil, false, () => 0.5)).toBe('Lackey');
    });

    it('keeps generic traits independent of relationship rolls', () => {
        const card = {
            ...base,
            goal: { text: 'looking for work' },
            challenge: { text: 'are tired' }
        };
        expect(hookForCard(card)).toBeUndefined();
        expect(rollRelationshipTarget(card)).toEqual(card);
    });
});

describe('expanded relationship hooks', () => {
    it.each([
        ['secret-affair', 'lover'],
        ['love-rival', 'romantic rival'],
        ['watcher-at-a-distance', 'watcher'],
        ['shadow-watcher', 'hidden watcher'],
        ['magical-watcher', 'spellcaster'],
        ['burglar-pursuit', 'burglar'],
        ['kidnapped-heir', 'kidnapper'],
        ['kidnapped-spouse', 'kidnapper'],
        ['kidnapped-betrothed', 'kidnapper'],
        ['kidnapped-family', 'kidnapper'],
        ['kidnap-rescue', 'kidnapper'],
        ['hostage-negotiation', 'captor'],
        ['crime-witness', 'witness'],
        ['failed-assassin', 'assassin'],
        ['double-cross', 'boss'],
        ['aloof-beloved', 'beloved'],
        ['gambling-debt', 'creditor'],
        ['lost-gambling', 'winning gambler'],
        ['cursed', 'caster'],
        ['curse-cure', 'curse-weaver'],
        ['suspected-poisoner', 'suspected poisoner'],
        ['diversion-partners', 'accomplice'],
        ['errand-employer', 'employer'],
        ['cure-for-loved-one', 'loved one'],
        ['blamed-victim', 'victim'],
        ['plague-burials', 'plague victim'],
        ['plague-transport', 'plague victim'],
        ['hidden-victims', 'victim'],
        ['late-lover', 'late lover'],
        ['late-child', 'late child'],
        ['suspect-search', 'suspect'],
        ['framed-outsider', 'scapegoat'],
        ['alibi-search', 'alibi witness'],
        ['alibi-check', 'person with an alibi'],
        ['foul-play', 'person of interest'],
        ['murder-pursuit', 'suspected killer'],
        ['recent-robbery', 'robber'],
        ['stalker-sender', 'person who sent it'],
        ['hunter-and-quarry', 'hunter'],
        ['tip-off', 'informant'],
        ['business-partner', 'business partner'],
        ['marriage-match', 'prospective spouse'],
        ['royal-spouse', 'spouse'],
        ['royal-betrothed', 'royal betrothed'],
        ['interrupted-affair', 'angry spouse'],
        ['threat-delivery', 'recipient'],
        ['stalker-rival', 'rival'],
        ['obedient-servant', 'master'],
        ['over-the-merchant', 'merchant'],
        ['spy-disinformation', 'spy'],
        ['campfire-captive', 'captive'],
        ['scalped-enemy', 'enemy'],
        ['arranged-marriage-escape', 'intended spouse'],
        ['arranged-marriage-meeting', 'intended spouse'],
        ['covert-revenge', 'agent'],
        ['rampaging-against-tyrants', 'tyrant'],
        ['rebellion-leaders', 'rebel leader'],
        ['were-creature-pack', 'pack member'],
        ['were-creature-scratch', 'were-creature'],
        ['prisoner-exchange', 'prisoner'],
        ['acts-through-others', 'intermediary'],
        ['resisting-mind-control', 'controller'],
        ['under-mind-control', 'controller'],
        ['important-message', 'recipient'],
        ['unrequited-love', 'uninterested beloved']
    ])('links the existing %s entry and renders both sides', (hookId, role) => {
        const hook = getHook(hookId)!;
        const rows = {
            goal: goalData.Goal,
            challenge: challengeData.Challenge,
            background: backgroundData.Background
        }[hook.field];
        for (const text of [hook.entry, ...(hook.aliases ?? [])]) {
            const entry = rows.find(row => row.text === text);
            expect(entry).toBeDefined();
            const card = {
                ...base,
                challenge: { text: 'are tired' },
                goal: { text: 'looking for work' },
                [hook.field]: entry!
            };
            expect(hookForCard(card)?.id).toBe(hookId);
        }

        const link = { hookId, sourceId: 0, counterpartId: 1 };
        expect(linkPresentation(link, 0)).toMatchObject({ role, otherId: 1 });
        expect(linkPresentation(link, 1)).toMatchObject({ otherId: 0 });
        expect(hook.lines.every(line => line.includes('{other}'))).toBe(true);
    });
});

describe('parent and child surnames', () => {
    it('shares a relative’s surname on 90% of rolls in either direction', () => {
        const parent = { ...base, lastName: 'Vale' };
        const child = { ...base, id: 1, lastName: 'Vale' };
        const parentChild = {
            hookId: 'kidnapped-child',
            sourceId: 0,
            counterpartId: 1,
            edge: 'captive'
        } as const;
        expect(linkedFamilySurname(1, [parentChild], [parent], () => 0.899)).toBe('Vale');
        expect(linkedFamilySurname(0, [parentChild], [child], () => 0)).toBe('Vale');
        expect(linkedFamilySurname(1, [parentChild], [parent], () => 0.9)).toBeUndefined();
        expect(
            linkedFamilySurname(1, [parentChild], [{ ...parent, lastName: '' }], () => 0)
        ).toBeUndefined();
    });

    it('uses the parent link for a captive alongside an unrelated captor link', () => {
        const parent = { ...base, lastName: 'Vale' };
        const captor = { ...base, id: 2, lastName: 'Thorne' };
        const custody = {
            hookId: 'kidnapped-child',
            sourceId: 2,
            counterpartId: 1,
            edge: 'custody'
        } as const;
        const parentChild = {
            hookId: 'kidnapped-child',
            sourceId: 0,
            counterpartId: 1,
            edge: 'captive'
        } as const;
        expect(linkedFamilySurname(1, [custody, parentChild], [parent, captor], () => 0)).toBe(
            'Vale'
        );
        expect(
            linkedFamilySurname(2, [custody, parentChild], [parent, captor], () => 0)
        ).toBeUndefined();
        const lateChild = { hookId: 'late-child', sourceId: 0, counterpartId: 1 };
        expect(linkedFamilySurname(1, [lateChild], [parent], () => 0)).toBe('Vale');
    });
});

it('keeps each relationship target tied to its own hook when another field changes', () => {
    const card = {
        ...base,
        challenge: { text: 'have an overdue debt' },
        goal: { text: 'trying to feed disinformation to a spy' },
        background: { text: 'a royal spouse' }
    };
    const rolled = rollRelationshipTarget(card, () => 0);
    expect(targetForHook(rolled, 'overdue-debt')).toBe('party');
    expect(targetForHook(rolled, 'spy-disinformation')).toBe('npc');
    expect(targetForHook(rolled, 'royal-spouse')).toBe('npc');
    const updated = updateRelationshipTargets(
        rolled,
        {
            ...rolled,
            challenge: { text: 'are tired' }
        },
        () => 0.99
    );
    expect(targetForHook(updated, 'overdue-debt')).toBeUndefined();
    expect(targetForHook(updated, 'spy-disinformation')).toBe('npc');
    expect(targetForHook(updated, 'royal-spouse')).toBe('npc');
});
