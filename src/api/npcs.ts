import { timingSafeEqual } from 'node:crypto';
import {
    characterEntries,
    characterTypes,
    generateCharacter,
    rerollCharacter
} from '../characterGenerator';
import { cardDisplayName, cardFootnotes, cardToText, nameFields } from '../models/Card';
import type { Card } from '../models/Card';
import type { DataEntry } from '../models/DataEntry';
import { freeSourcebookIds, rulesOptions, sourcebooks, srdUrl } from '../sourcebooks';
import type { RulesOptions, SourcebookId, SourcebookSelection } from '../sourcebooks';

const textFields = [...nameFields, 'genderPres'] as const;
const allEntries = characterEntries(rulesOptions(null));
type EntryField = keyof typeof allEntries;
const entryFields = Object.keys(allEntries) as EntryField[];
const fields = [...textFields, ...entryFields];
type Field = (typeof fields)[number];

const presets = {
    free: { label: 'Free 2014 rules', books: freeSourcebookIds },
    core: { label: '2014 Core + Free', books: [...freeSourcebookIds, 'phb', 'dmg', 'mm'] },
    all: { label: 'All sources', books: null }
} satisfies Record<string, { label: string; books: readonly SourcebookId[] | null }>;

const headers = { 'Cache-Control': 'no-store' };

class InvalidInput extends Error {}

function problem(status: number, message: string, extraHeaders?: Record<string, string>) {
    return Response.json({ error: message }, { status, headers: { ...headers, ...extraHeaders } });
}

function object(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) {
        throw new InvalidInput('Expected a JSON object.');
    }
    return value as Record<string, unknown>;
}

function characterType(value: unknown = 'Character') {
    const type = characterTypes.find(option => option === value);
    if (!type) throw new InvalidInput('Unknown character type.');
    return type;
}

function sourceSelection(value: unknown = 'free'): SourcebookSelection {
    for (const [key, preset] of Object.entries(presets)) {
        if (key === value) return preset.books ? [...preset.books] : null;
    }
    if (!Array.isArray(value)) throw new InvalidInput('Use a source preset or a list of book IDs.');
    const selected = sourcebooks.filter(book => value.includes(book.id)).map(book => book.id);
    if (value.some(id => !selected.some(book => book === id))) {
        throw new InvalidInput('Unknown sourcebook ID.');
    }
    return selected;
}

function readFields(value: unknown, complete: boolean): Partial<Record<Field, string>> {
    const values = object(value);
    const result: Partial<Record<Field, string>> = {};
    for (const key of Object.keys(values)) {
        const field = fields.find(option => option === key);
        if (!field) throw new InvalidInput('Unknown NPC field.');
        const text = values[field];
        if (
            typeof text !== 'string' ||
            text.length > 500 ||
            (!text.trim() && !nameFields.some(name => name === field))
        ) {
            throw new InvalidInput(`Invalid value for ${field}.`);
        }
        result[field] = text.trim();
    }
    if (complete && fields.some(field => result[field] === undefined)) {
        throw new InvalidInput('Supply all fields from the current NPC.');
    }
    return result;
}

function findEntry(entries: DataEntry[], text: string) {
    const key = text.toLowerCase();
    return entries.find(entry => entry.text.toLowerCase() === key);
}

function resolveEntry(
    field: EntryField,
    text: string,
    choices?: ReturnType<typeof characterEntries>
): DataEntry {
    const available = findEntry((choices ?? allEntries)[field], text);
    if (available) return { ...available, text };
    if (choices && findEntry(allEntries[field], text)) {
        throw new InvalidInput(
            `The preset for "${field}" is outside the selected sourcebooks. ` +
                'Set "sources" to "all" or choose a preset or book IDs that include the entry’s sources, then retry. ' +
                'GET /api/v1/options lists the presets and book IDs.'
        );
    }
    return { text };
}

function cardFields(values: Partial<Record<Field, string>>, rules?: RulesOptions) {
    const entries: Partial<Record<EntryField, DataEntry>> = {};
    const text: Partial<Record<(typeof textFields)[number], string>> = {};
    const choices = rules && characterEntries(rules);
    for (const field of entryFields) {
        const value = values[field];
        if (value !== undefined) entries[field] = resolveEntry(field, value, choices);
    }
    for (const field of textFields) {
        const value = values[field];
        if (value !== undefined) text[field] = value;
    }
    return { ...entries, ...text };
}

function snapshot(value: unknown): Card {
    const npc = object(value);
    const current = readFields(npc.fields, true);
    const resolved = cardFields(current);
    // readFields requires every field and cardFields resolves every supplied value.
    const card = { ...resolved, id: 0, charType: characterType(npc.type) } as Card;
    if (!cardDisplayName(card)) throw new InvalidInput('An NPC needs at least one name part.');
    return card;
}

function result(card: Card, sources: SourcebookSelection) {
    if (!cardDisplayName(card)) throw new InvalidInput('An NPC needs at least one name part.');
    return {
        npc: {
            type: card.charType,
            fields: Object.fromEntries([
                ...textFields.map(field => [field, card[field] ?? '']),
                ...entryFields.map(field => [field, card[field].text])
            ])
        },
        sources: sources ?? 'all',
        fieldInfo: Object.fromEntries(
            entryFields
                .filter(field => !findEntry(allEntries[field], card[field].text))
                .map(field => [
                    field,
                    {
                        code: 'custom_text',
                        message: 'Custom text has no catalog reference or tags.'
                    }
                ])
        ),
        ...cardFootnotes(card),
        copyText: cardToText(card)
    };
}

function authorised(request: Request, keys: string[]) {
    const bearer = request.headers.get('Authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    if (!bearer) return false;
    const received = Buffer.from(bearer);
    return keys.some(key => {
        const expected = Buffer.from(key);
        return expected.length === received.length && timingSafeEqual(expected, received);
    });
}

export async function handleNpcApi(request: Request, credentials: (string | undefined)[]) {
    const path = new URL(request.url).pathname;
    const readOptions = path === '/api/v1/options';
    const reroll = path === '/api/v1/npcs/reroll';
    if (!readOptions && !reroll && path !== '/api/v1/npcs') return problem(404, 'Unknown route.');

    const method = readOptions ? 'GET' : 'POST';
    if (request.method !== method) return problem(405, 'Method not allowed.', { Allow: method });
    const keys = credentials.filter((key): key is string => Boolean(key));
    if (!keys.length) return problem(503, 'NPC API credentials are not configured.');
    if (!authorised(request, keys))
        return problem(401, 'A valid bearer token is required.', {
            'WWW-Authenticate': 'Bearer'
        });

    if (readOptions)
        return Response.json(
            {
                characterTypes,
                sourcebooks,
                presets,
                defaultPreset: 'free',
                rerollFields: fields,
                srdUrl
            },
            { headers }
        );

    if (
        request.headers.get('Content-Type')?.split(';')[0].trim().toLowerCase() !==
        'application/json'
    ) {
        return problem(415, 'Use application/json.');
    }
    try {
        const text = await request.text();
        if (Buffer.byteLength(text) > 16384) return problem(413, 'Request body is too large.');
        const payload = object(JSON.parse(text));
        const sources = sourceSelection(payload.sources);
        const rules = rulesOptions(sources);
        if (!rules.races.length || !rules.classes.length) {
            throw new InvalidInput('Choose sourcebooks with at least one ancestry and class.');
        }
        if (reroll) {
            const field = fields.find(option => option === payload.field);
            if (!field) throw new InvalidInput('Unknown respin field.');
            const before = snapshot(payload.npc);
            const after = rerollCharacter(before, field, Math.random, rules);
            return Response.json(result(after, sources), { headers });
        }

        const preset = cardFields(readFields(payload.preset ?? {}, false), rules);
        const card = generateCharacter(0, characterType(payload.type), Math.random, rules, preset);
        return Response.json(result(card, sources), { headers });
    } catch (error) {
        if (error instanceof SyntaxError) return problem(400, 'Invalid JSON.');
        if (error instanceof InvalidInput) return problem(400, error.message);
        throw error;
    }
}
