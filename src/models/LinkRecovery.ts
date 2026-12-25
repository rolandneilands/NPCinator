import type { Card } from './Card';
import type { NpcLink } from '../relationshipHooks';
import { includesCard, linkSide } from '../relationshipHooks';

export interface NpcUndo {
    index: number;
    beforeId?: number;
    afterId?: number;
    link?: NpcLink;
    links?: NpcLink[];
    replacedId?: number;
}

export function undoLinks(undo?: NpcUndo): NpcLink[] {
    return undo?.links ?? (undo?.link ? [undo.link] : []);
}

export function undoPosition(cards: Card[], id: number, links: NpcLink[] = []): NpcUndo {
    const index = cards.findIndex(card => card.id === id);
    return {
        index,
        beforeId: cards[index - 1]?.id,
        afterId: cards[index + 1]?.id,
        ...(links.length ? { links } : {})
    };
}

export function replaceEndpoint(link: NpcLink, oldId: number, newId: number): NpcLink {
    return link.sourceId === oldId
        ? { ...link, sourceId: newId }
        : { ...link, counterpartId: newId };
}

export function transferLinks(links: NpcLink[], oldId: number, newId: number): NpcLink[] {
    return links.map(link =>
        includesCard(link, oldId) ? replaceEndpoint(link, oldId, newId) : link
    );
}

function restorePosition(cards: Card[], restored: Card, undo?: NpcUndo): Card[] {
    if (!undo) {
        const position = cards.findIndex(card => card.id < restored.id);
        return cards.toSpliced(position < 0 ? cards.length : position, 0, restored);
    }

    const before = cards.findIndex(card => card.id === undo.beforeId);
    const after = cards.findIndex(card => card.id === undo.afterId);
    const position = after >= 0 ? after : before >= 0 ? before + 1 : undo.index;
    return cards.toSpliced(position, 0, restored);
}

export function restoreNpc(cards: Card[], links: NpcLink[], restored: Card, undo?: NpcUndo) {
    const swapped = cards.find(card => card.id === undo?.replacedId);
    if (swapped) {
        return {
            cards: cards.map(card => (card.id === swapped.id ? restored : card)),
            links: transferLinks(links, swapped.id, restored.id),
            deletedCard: swapped,
            undo: { ...undoPosition(cards, swapped.id), replacedId: restored.id }
        };
    }

    const active = new Set(cards.map(card => card.id));
    const reconnect = undoLinks(undo).filter(link =>
        active.has(linkSide(link, restored.id).otherId)
    );
    return {
        cards: restorePosition(cards, restored, undo),
        links: [...links, ...reconnect],
        deletedCard: null,
        undo: undefined
    };
}
