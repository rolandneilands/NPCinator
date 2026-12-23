import { describe, expect, it } from 'vitest';
import { generateCharacter, rerollCharacter } from './characterGenerator';
import { rulesOptions } from './sourcebooks';

describe('Owned-sourcebook filtering', () => {
    it('admits exact SRD variants and stat blocks without owning their printed alternatives', () => {
        const { races, classes } = rulesOptions(['srd']);
        const ancestries = races.map(entry => entry.text);
        const roles = classes.map(entry => entry.text);

        expect(ancestries).toEqual(
            expect.arrayContaining([
                'Hill Dwarf',
                'Lightfoot Halfling',
                'Hobgoblin',
                'Gold Dragonborn'
            ])
        );
        expect(roles).toEqual(
            expect.arrayContaining([
                'College of Lore Bard',
                'Fiend Warlock (Pact of the Chain)',
                'Bandit Captain'
            ])
        );
        for (const name of ['Mountain Dwarf', 'Glasya Tiefling', 'Emerald Dragonborn', 'Aasimar']) {
            expect(ancestries).not.toContain(name);
        }
        for (const name of [
            'Path of the Giant Barbarian',
            'Oath of Conquest Paladin',
            'Great Old One Warlock (Pact of the Chain)'
        ]) {
            expect(roles).not.toContain(name);
        }
        expect(
            classes.find(entry => entry.text === 'Bandit Captain')?.references?.[0]
        ).toMatchObject({
            text: 'MM p.344 or SRD p.397',
            type: 'statblock'
        });
        expect(rulesOptions(['mm']).classes.map(entry => entry.text)).toContain('Bandit Captain');
    });

    it('excludes expansion variants when only the core rules are selected', () => {
        const { races, classes } = rulesOptions(['phb', 'dmg']);

        expect(races.map(entry => entry.text)).toContain('Tiefling');
        expect(races.map(entry => entry.text)).not.toContain('Glasya Tiefling');
        expect(races.map(entry => entry.text)).not.toContain('Emerald Dragonborn');
        expect(classes.map(entry => entry.text)).toContain('Paladin');
        expect(classes.map(entry => entry.text)).not.toContain('Oath of Conquest Paladin');
        expect(classes.map(entry => entry.text)).not.toContain('Path of the Giant Barbarian');
    });

    it('admits expansion variants when both cited books are selected', () => {
        const { races, classes } = rulesOptions(['phb', 'mtf', 'xge', 'ftd', 'bpgotg']);

        expect(races.map(entry => entry.text)).toEqual(
            expect.arrayContaining(['Asmodeus Tiefling', 'Glasya Tiefling', 'Emerald Dragonborn'])
        );
        expect(classes.map(entry => entry.text)).toEqual(
            expect.arrayContaining(['Oath of Conquest Paladin', 'Path of the Giant Barbarian'])
        );
        expect(rulesOptions(['mtf']).races.map(entry => entry.text)).not.toContain(
            'Glasya Tiefling'
        );
        expect(rulesOptions(['xge']).classes.map(entry => entry.text)).not.toContain(
            'Oath of Conquest Paladin'
        );
    });

    it('keeps explicit alternative citations eligible with either book', () => {
        expect(rulesOptions(['dmg']).races.map(entry => entry.text)).toContain('Eladrin');
        expect(rulesOptions(['mtf']).races.map(entry => entry.text)).toContain('Eladrin');
        expect(rulesOptions(['mm']).races.map(entry => entry.text)).toEqual(
            expect.arrayContaining(['Drow', 'Duergar', 'Kenku'])
        );
    });

    it('uses the restricted pools for generation and for re-rolling older cards', () => {
        const restricted = rulesOptions(['phb', 'dmg']);
        const unrestricted = rulesOptions(null);
        const card = generateCharacter(1, 'Character', () => 0.5, restricted);
        const legacyCard = {
            ...card,
            race: unrestricted.races.find(entry => entry.text === 'Glasya Tiefling')!,
            charClass: unrestricted.classes.find(
                entry => entry.text === 'Oath of Conquest Paladin'
            )!
        };

        expect(restricted.races).toContain(card.race);
        expect(restricted.classes).toContain(card.charClass);
        const ancestry = rerollCharacter(legacyCard, 'race', () => 0.5, restricted);
        expect(restricted.races).toContain(ancestry.race);
        expect(ancestry).toEqual({ ...legacyCard, race: ancestry.race });
        const characterClass = rerollCharacter(legacyCard, 'charClass', () => 0.5, restricted);
        expect(restricted.classes).toContain(characterClass.charClass);
        expect(characterClass).toEqual({ ...legacyCard, charClass: characterClass.charClass });
    });
});
