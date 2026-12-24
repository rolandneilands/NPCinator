import type { Card } from './Card';
import type { NpcUndo } from './LinkRecovery';
import type { NpcLink } from '../relationshipHooks';

export interface Collection {
    charType: string;
    cards: Card[];
    deletedCard: Card | null;
    nextId: number;
    links?: NpcLink[];
    npcUndo?: NpcUndo;
}

export interface StoredCollection extends Collection {
    version: 1;
}

export function emptyCollection(): Collection {
    return {
        charType: 'Character',
        cards: [],
        deletedCard: null,
        nextId: 0
    };
}
