import { describe, expect, it } from 'vitest';
import { generateCharacter } from './characterGenerator';
import { hookForCard, linkedCharacterType, rollRelationshipTarget } from './relationshipHooks';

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
