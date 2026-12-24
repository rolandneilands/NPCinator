import type { Card } from './Card';
import type { NpcLink } from '../relationshipHooks';
import { includesCard, linkSide } from '../relationshipHooks';

export interface NpcUndo {
    index: number;
    beforeId?: number;
    afterId?: number;
    link?: NpcLink;
    replacedId?: number;
}

export function undoPosition(cards: Card[], id: number, link?: NpcLink): NpcUndo {
    const index = cards.findIndex(card => card.id === id);
    return {
        index,
        beforeId: cards[index - 1]?.id,
        afterId: cards[index + 1]?.id,
        link
    };
}

export function replaceEndpoint(link: NpcLink, oldId: number, newId: number): NpcLink {
    return link.sourceId === oldId
        ? { ...link, sourceId: newId }
        : { ...link, counterpartId: newId };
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
    const previousLink = undo?.link;
    const otherId = previousLink && linkSide(previousLink, restored.id).otherId;
    const otherExists = cards.some(card => card.id === otherId);
    const currentLink =
        otherId !== undefined ? links.find(link => includesCard(link, otherId)) : undefined;
    const swapped =
        currentLink && undo?.replacedId !== undefined && includesCard(currentLink, undo.replacedId)
            ? cards.find(card => card.id === undo.replacedId)
            : undefined;

    const nextCards = swapped
        ? cards.map(card => (card.id === swapped.id ? restored : card))
        : restorePosition(cards, restored, undo);
    const canReconnect = previousLink && otherExists && (swapped || undo?.replacedId === undefined);
    const nextLinks = canReconnect
        ? [...links.filter(link => link !== currentLink), previousLink]
        : links;

    return {
        cards: nextCards,
        links: nextLinks,
        deletedCard: swapped ?? null,
        undo: swapped
            ? { ...undoPosition(cards, swapped.id, currentLink), replacedId: restored.id }
            : undefined
    };
}
