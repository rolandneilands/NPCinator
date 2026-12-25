import { undoLinks } from '../models/LinkRecovery';
import { getHook, includesCard, linkKey, validIncidentEdge } from '../relationshipHooks';
import type { NpcLink } from '../relationshipHooks';
import type { NpcUndo } from '../models/LinkRecovery';
import { nameFields } from '../models/Card';
import type { Card } from '../models/Card';
import type { Collection, StoredCollection } from '../models/Collection';

import { emptyCollection } from '../models/Collection';
import { characterTypes } from '../characterGenerator';

export const COLLECTION_KEY = 'npcinator.collection';

export type CollectionReadResult = {
    collection: Collection;
    status: 'empty' | 'restored' | 'invalid' | 'unavailable';
};

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
    return typeof value === 'string';
}

function isOptionalString(value: unknown): boolean {
    return value === undefined || isString(value);
}

function isStringArray(value: unknown): boolean {
    return Array.isArray(value) && value.every(isString);
}

function isId(value: unknown): value is number {
    return (
        typeof value === 'number' &&
        Number.isSafeInteger(value) &&
        value >= 0 &&
        value < Number.MAX_SAFE_INTEGER
    );
}

function isCharacterType(value: unknown): boolean {
    return characterTypes.some(type => type === value);
}

function isReference(value: unknown): boolean {
    return (
        isRecord(value) &&
        isOptionalString(value.text) &&
        isOptionalString(value.book) &&
        isOptionalString(value.pages) &&
        isOptionalString(value.type)
    );
}

function isRelationship(value: unknown): boolean {
    return (
        isRecord(value) &&
        isOptionalString(value.connector) &&
        isStringArray(value.targets) &&
        isOptionalString(value.originalTargets)
    );
}

function isDataEntry(value: unknown): boolean {
    return (
        isRecord(value) &&
        isString(value.text) &&
        (value.tags === undefined || isStringArray(value.tags)) &&
        (value.references === undefined ||
            (Array.isArray(value.references) && value.references.every(isReference))) &&
        (value.relationship === undefined || isRelationship(value.relationship))
    );
}

function isPatron(value: unknown): boolean {
    return (
        isRecord(value) &&
        isDataEntry(value) &&
        isOptionalString(value.type) &&
        isOptionalString(value.alignment) &&
        isOptionalString(value.pantheon) &&
        isOptionalString(value.category)
    );
}

function isNpcLink(value: unknown): value is NpcLink {
    if (!isRecord(value) || typeof value.hookId !== 'string') return false;
    const hook = getHook(value.hookId);
    return (
        Boolean(hook) &&
        isId(value.sourceId) &&
        isId(value.counterpartId) &&
        value.sourceId !== value.counterpartId &&
        (value.incidentId === undefined ||
            (isId(value.incidentId) && Boolean(hook?.captivity || hook?.scene))) &&
        validIncidentEdge(value.hookId, value.edge) &&
        (value.edge === undefined || value.incidentId !== undefined) &&
        (value.patron === undefined || (Boolean(hook?.patron) && isPatron(value.patron)))
    );
}

function isNpcUndo(value: unknown): value is NpcUndo {
    return (
        isRecord(value) &&
        isId(value.index) &&
        (value.beforeId === undefined || isId(value.beforeId)) &&
        (value.afterId === undefined || isId(value.afterId)) &&
        (value.link === undefined || isNpcLink(value.link)) &&
        (value.links === undefined ||
            (Array.isArray(value.links) && value.links.every(isNpcLink))) &&
        (value.replacedId === undefined || isId(value.replacedId))
    );
}

function isRelationshipTarget(value: unknown): boolean {
    return value === 'npc' || value === 'party' || value === 'patron';
}

function isCard(value: unknown): value is Card {
    return (
        isRecord(value) &&
        isId(value.id) &&
        isCharacterType(value.charType) &&
        isString(value.firstName) &&
        isString(value.lastName) &&
        isOptionalString(value.nickname) &&
        isOptionalString(value.title) &&
        (value.relationshipTarget === undefined ||
            isRelationshipTarget(value.relationshipTarget)) &&
        (value.relationshipTargets === undefined ||
            (isRecord(value.relationshipTargets) &&
                Object.entries(value.relationshipTargets).every(
                    ([hookId, target]) => Boolean(getHook(hookId)) && isRelationshipTarget(target)
                ))) &&
        nameFields.some(field => String(value[field] ?? '').trim()) &&
        isString(value.genderPres) &&
        isDataEntry(value.race) &&
        isDataEntry(value.charClass) &&
        isDataEntry(value.background) &&
        isDataEntry(value.challenge) &&
        isDataEntry(value.goal) &&
        isPatron(value.patron)
    );
}

export function decodeCollection(raw: string): Collection | null {
    try {
        const value: unknown = JSON.parse(raw);

        if (
            !isRecord(value) ||
            value.version !== 1 ||
            !isCharacterType(value.charType) ||
            !isString(value.charType) ||
            !Array.isArray(value.cards) ||
            !value.cards.every(isCard) ||
            !isId(value.nextId) ||
            (value.deletedCard !== null && !isCard(value.deletedCard)) ||
            (value.links !== undefined &&
                (!Array.isArray(value.links) || !value.links.every(isNpcLink))) ||
            (value.npcUndo !== undefined && (!value.deletedCard || !isNpcUndo(value.npcUndo)))
        ) {
            return null;
        }
        const cards = value.cards;
        const deletedCard = value.deletedCard;
        const nextId = value.nextId;

        const ids = cards.map(card => card.id);

        if (deletedCard) {
            ids.push(deletedCard.id);
        }

        if (new Set(ids).size !== ids.length) {
            return null;
        }

        if (ids.some(id => id >= nextId)) {
            return null;
        }

        const links = value.links as NpcLink[] | undefined;
        const undo = value.npcUndo as NpcUndo | undefined;
        const keys = links?.map(linkKey) ?? [];
        const endpoints = links?.flatMap(link => [link.sourceId, link.counterpartId]) ?? [];
        const activeIds = new Set(cards.map(card => card.id));
        if (
            new Set(keys).size !== keys.length ||
            endpoints.some(id => !activeIds.has(id)) ||
            undoLinks(undo).some(link => !deletedCard || !includesCard(link, deletedCard.id))
        ) {
            return null;
        }

        return {
            charType: value.charType,
            cards,
            deletedCard,
            nextId,
            ...(links?.length ? { links } : {}),
            ...(undo ? { npcUndo: undo } : {})
        };
    } catch {
        return null;
    }
}

export function encodeCollection(collection: Collection): string {
    const stored: StoredCollection = {
        ...collection,
        version: 1
    };

    return JSON.stringify(stored);
}

export function readCollection(storage: Storage): CollectionReadResult {
    try {
        const raw = storage.getItem(COLLECTION_KEY);

        if (raw === null) {
            return {
                collection: emptyCollection(),
                status: 'empty'
            };
        }

        const collection = decodeCollection(raw);

        if (!collection) {
            return {
                collection: emptyCollection(),
                status: 'invalid'
            };
        }

        return {
            collection,
            status: 'restored'
        };
    } catch {
        return {
            collection: emptyCollection(),
            status: 'unavailable'
        };
    }
}

export function writeCollection(storage: Storage, collection: Collection): boolean {
    try {
        storage.setItem(COLLECTION_KEY, encodeCollection(collection));

        return true;
    } catch {
        return false;
    }
}

export function readSessionCollection(): CollectionReadResult {
    try {
        return readCollection(window.sessionStorage);
    } catch {
        return {
            collection: emptyCollection(),
            status: 'unavailable'
        };
    }
}

export function writeSessionCollection(collection: Collection): boolean {
    try {
        return writeCollection(window.sessionStorage, collection);
    } catch {
        return false;
    }
}
