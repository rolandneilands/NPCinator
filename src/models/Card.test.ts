import { describe, it, expect } from 'vitest';

import { cardFootnotes, cardReferences, cardToText } from './Card';

import type { Card } from './Card';

const character: Card = {
    id: 1,
    charType: 'Villain',
    firstName: 'Aumorf',
    lastName: 'Pascal',
    genderPres: 'A masculine',
    race: {
        text: 'Gold Dragonborn',
        references: [{ text: 'PHB p.32' }]
    },
    charClass: {
        text: 'Druid',
        references: [{ text: 'PHB p.65' }]
    },
    background: {
        text: 'a ringleader'
    },
    goal: {
        text: 'seeking immortality'
    },
    challenge: {
        text: 'fear the number 8'
    },
    patron: {
        text: 'Charmalaine'
    }
};

describe('NPC clipboard formatting', () => {
    it('formats the complete NPC as plain text', () => {
        expect(cardToText(character)).toBe(
            'Aumorf Pascal — Villain\n\n' +
                'A masculine Gold Dragonborn [1] and Druid. [2]\n\n' +
                'They were a ringleader. ' +
                'They are seeking immortality. ' +
                'They fear the number 8. ' +
                'They follow Charmalaine.\n\n' +
                'References: [1] PHB p.32, [2] PHB p.65'
        );
    });

    it('formats cards with either, both, or neither primary name', () => {
        const title = 'the Quiet';

        expect(cardToText({ ...character, firstName: '', lastName: '', title })).toMatch(
            /^The Quiet —/
        );
        expect(
            cardToText({ ...character, firstName: '', lastName: '', nickname: 'Cinder', title })
        ).toMatch(/^“Cinder”, the Quiet —/);
        expect(cardToText({ ...character, firstName: '', title })).toMatch(/^Pascal, the Quiet —/);
        expect(cardToText({ ...character, lastName: '', title })).toMatch(/^Aumorf, the Quiet —/);
    });

    it('includes a nickname and title in the copied heading', () => {
        const named = { ...character, nickname: 'Cinder', title: 'the Quiet' };

        expect(cardToText(named)).toMatch(/^Aumorf “Cinder” Pascal, the Quiet — Villain/);
    });

    it('includes the current attribute values', () => {
        const updated = {
            ...character,
            goal: {
                text: 'seeking redemption'
            }
        };

        expect(cardToText(updated)).toContain('They are seeking redemption.');

        expect(cardToText(updated)).not.toContain('seeking immortality');
    });

    it('does not duplicate punctuation', () => {
        const updated = {
            ...character,
            goal: {
                text: 'seeking immortality.'
            }
        };

        expect(cardToText(updated)).not.toContain('..');
    });

    it('omits an empty references section', () => {
        const updated = {
            ...character,
            race: { text: 'Gold Dragonborn' },
            charClass: { text: 'Druid' }
        };

        expect(cardToText(updated)).not.toContain('References:');
    });

    it('excludes interface controls', () => {
        const output = cardToText(character);

        expect(output).not.toContain('↻');
        expect(output).not.toContain('Copy NPC');
        expect(output).not.toContain('Delete NPC');
    });
});

describe('NPC footnotes', () => {
    it('shares citation numbers, adds missing commas and preserves alternatives and ranges', () => {
        const card = {
            ...character,
            race: {
                ...character.race,
                references: [
                    { text: ' PHB p.32 FTD p.11 or SRD p.5-6 ' },
                    { book: 'MM', pages: 'p.22' }
                ]
            },
            background: {
                ...character.background,
                references: [{ text: 'MM p.22' }, { text: 'PHB p.42,-44' }]
            },
            goal: { ...character.goal, references: [{ text: ' ' }] }
        };

        expect(cardFootnotes(card)).toEqual({
            references: ['PHB p.32, FTD p.11 or SRD p.5-6', 'MM p.22', 'PHB p.65', 'PHB p.42-44'],
            numbersByField: { race: [1, 2], charClass: [3], background: [2, 4] }
        });
        expect(cardReferences(card)).toBe(
            'PHB p.32, FTD p.11 or SRD p.5-6, MM p.22, PHB p.65, PHB p.42-44'
        );
        expect(cardToText(card)).toContain('They were a ringleader. [2, 4]');
        expect(cardToText(card)).toContain('They are seeking immortality. They');
    });
});
