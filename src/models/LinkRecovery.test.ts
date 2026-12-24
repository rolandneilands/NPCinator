import { expect, it } from 'vitest';
import { generateCharacter } from '../characterGenerator';
import { decodeCollection, encodeCollection } from '../services/collectionStorage';
import { restoreNpc } from './LinkRecovery';
import type { Collection } from './Collection';

it('restores a pending single-link deletion from the previous release', () => {
    const survivor = generateCharacter(0, 'Character', () => 0.5);
    const deletedCard = generateCharacter(1, 'Character', () => 0.6);
    const link = { hookId: 'overdue-debt', sourceId: 0, counterpartId: 1 };
    const old: Collection = {
        cards: [survivor],
        deletedCard,
        charType: 'Character',
        nextId: 2,
        npcUndo: { index: 1, beforeId: 0, link }
    };

    const restored = decodeCollection(encodeCollection(old))!;
    const result = restoreNpc(restored.cards, [], deletedCard, restored.npcUndo);
    expect(result.links).toEqual([link]);
    expect(result.cards).toEqual([survivor, deletedCard]);
});
