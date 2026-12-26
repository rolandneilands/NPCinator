import { describe, expect, it } from 'vitest';
import handler, { config } from '../../netlify/functions/npcs';
import { handleNpcApi } from './npcs';

const tokens = ['test-aspalex', 'test-factotome'];
const route = '/api/v1/npcs';

function request(path: string, data?: object, token = tokens[0]) {
    return new Request('https://example.test' + path, {
        method: data === undefined ? 'GET' : 'POST',
        headers: {
            Authorization: 'Bearer ' + token,
            'Content-Type': 'application/json'
        },
        body: data === undefined ? undefined : JSON.stringify(data)
    });
}

function call(path: string, data?: object, token?: string) {
    return handleNpcApi(request(path, data, token), tokens);
}

describe('NPC generation API', () => {
    it('routes all three operations and refuses requests when credentials are absent or invalid', async () => {
        expect(config.path).toEqual(['/api/v1/options', route, route + '/reroll']);
        expect(typeof handler).toBe('function');
        expect((await handleNpcApi(request(route, {}), [])).status).toBe(503);
        expect((await call(route, {}, 'wrong-key')).status).toBe(401);
        expect((await call(route)).headers.get('Allow')).toBe('POST');
        expect((await call('/api/v2/npcs')).status).toBe(404);
    });

    it('lists the supported types, books and respin fields for either caller', async () => {
        const response = await call('/api/v1/options', undefined, tokens[1]);
        expect(response.status).toBe(200);
        expect(response.headers.get('Cache-Control')).toBe('no-store');
        expect(await response.json()).toMatchObject({
            characterTypes: ['Character', 'Villain', 'Lackey', 'Hero', 'Sidekick'],
            defaultPreset: 'free',
            rerollFields: expect.arrayContaining(['race', 'charClass', 'goal', 'patron']),
            presets: { core: { books: ['srd', 'phb', 'dmg', 'mm'] } }
        });
    });

    it.each(['Character', 'Villain', 'Lackey', 'Hero', 'Sidekick'])(
        'generates a %s using free rules by default',
        async type => {
            const response = await call(route, { type });
            expect(response.status).toBe(200);
            const generated = await response.json();
            expect(generated.npc.type).toBe(type);
            expect(generated.sources).toEqual(['srd']);
            expect(generated.fieldInfo).toEqual({});
            for (const key of ['race', 'charClass']) {
                const refs = generated.numbersByField[key].map(
                    (index: number) => generated.references[index - 1]
                );
                expect(refs.every((ref: string) => /\bSRD\b/i.test(ref))).toBe(true);
            }
        }
    );

    it('keeps supplied fields and returns canonical references and copy text', async () => {
        const response = await call(route, {
            type: 'Hero',
            sources: ['srd', 'phb'],
            preset: { firstName: 'Mara', race: 'Hill Dwarf', goal: 'guarding the salt road' }
        });
        expect(response.status).toBe(200);
        const generated = await response.json();
        expect(generated.npc.fields).toMatchObject({
            firstName: 'Mara',
            race: 'Hill Dwarf',
            goal: 'guarding the salt road'
        });
        expect(generated.copyText).toContain('guarding the salt road');
        expect(generated.numbersByField.race).toHaveLength(1);
        expect(generated.numbersByField.goal).toBeUndefined();
        expect(generated.fieldInfo).toEqual({
            goal: { code: 'custom_text', message: expect.any(String) }
        });
    });

    it('respinning an ancestry keeps every other field, including manual overwrites', async () => {
        const first = await (
            await call(route, {
                preset: { firstName: 'Mara', race: 'Hill Dwarf' }
            })
        ).json();
        first.npc.fields.firstName = 'Fen';
        first.npc.fields.goal = 'guarding the salt road';

        const response = await call(route + '/reroll', {
            npc: first.npc,
            field: 'race',
            sources: first.sources
        });
        expect(response.status).toBe(200);
        const next = await response.json();
        expect(next.npc.fields.race).not.toBe('Hill Dwarf');
        expect(next.npc.fields).toEqual({ ...first.npc.fields, race: next.npc.fields.race });
        expect(next.copyText).toContain('Fen');
        expect(next.copyText).toContain('guarding the salt road');
        expect(next.fieldInfo).toEqual({
            goal: { code: 'custom_text', message: expect.any(String) }
        });

        const respunGoal = await (
            await call(route + '/reroll', {
                npc: next.npc,
                field: 'goal',
                sources: next.sources
            })
        ).json();
        expect(respunGoal.fieldInfo).toEqual({});
    });

    it('revalidates references for overwritten fields and retains unrelated fields across filters', async () => {
        const first = await (
            await call(route, {
                sources: 'all',
                preset: { race: 'Mountain Dwarf', charClass: 'Oath of Conquest Paladin' }
            })
        ).json();
        first.npc.fields.race = 'Stonekin';
        const next = await (
            await call(route + '/reroll', {
                npc: first.npc,
                field: 'goal',
                sources: 'free'
            })
        ).json();

        expect(next.npc.fields.race).toBe('Stonekin');
        expect(next.numbersByField.race).toBeUndefined();
        expect(next.npc.fields.charClass).toBe('Oath of Conquest Paladin');
        expect(next.numbersByField.charClass).toBeDefined();
        expect(next.fieldInfo).toEqual({
            race: { code: 'custom_text', message: expect.any(String) }
        });
    });

    it.each([
        { type: 'Boss' },
        { sources: ['wrong-book'] },
        { sources: ['dmg'] },
        { preset: { race: [] } },
        { preset: { firstName: '', lastName: '', nickname: '', title: '' } },
        { preset: { secretNotes: 'unrecognised field' } }
    ])('rejects invalid generation options %j', async data => {
        expect((await call(route, data)).status).toBe(400);
    });

    it('tells callers how to enable the sourcebook for a known filtered preset', async () => {
        const preset = { charClass: 'Oath of Conquest Paladin' };
        const blocked = await call(route, { preset, sources: 'free' });
        expect(blocked.status).toBe(400);
        const { error } = await blocked.json();
        expect(error).toContain('charClass');
        expect(error).toContain('Set "sources" to "all"');
        expect(error).toContain('GET /api/v1/options');

        const allowed = await call(route, { preset, sources: ['srd', 'phb', 'xge'] });
        expect(allowed.status).toBe(200);
        expect(await allowed.json()).toMatchObject({
            npc: { fields: preset },
            fieldInfo: {},
            numbersByField: { charClass: expect.any(Array) }
        });
    });

    it('rejects invalid respin fields, incomplete cards, and malformed or oversized bodies', async () => {
        expect((await call(route + '/reroll', { field: 'id', npc: {} })).status).toBe(400);
        expect((await call(route + '/reroll', { field: 'goal', npc: { fields: {} } })).status).toBe(
            400
        );
        for (const [body, status] of [
            ['{', 400],
            [' '.repeat(16385), 413]
        ] as const) {
            const invalid = new Request('https://example.test' + route, {
                method: 'POST',
                body,
                headers: {
                    Authorization: 'Bearer ' + tokens[0],
                    'Content-Type': 'application/json'
                }
            });
            expect((await handleNpcApi(invalid, tokens)).status).toBe(status);
        }
    });
});
