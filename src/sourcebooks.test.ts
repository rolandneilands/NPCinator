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

describe('Challenge sourcebooks', () => {
    it('requires the right source for named mechanics and leaves story hooks eligible', () => {
        const free = rulesOptions(['srd']).challenges;
        const full = rulesOptions(null).challenges;
        const grung = full.filter(entry => entry.text.includes('Grung poison'));

        expect(grung).toHaveLength(6);
        expect(rulesOptions(['vgm']).challenges).toEqual(expect.arrayContaining(grung));
        expect(free.some(entry => entry.text.includes('Grung poison'))).toBe(false);
        expect(free.map(entry => entry.text)).toEqual(
            expect.arrayContaining([
                'are a recently escaped Grung slave',
                'are infected with Cackle Fever',
                'are cursed by Demon Armor',
                'have been poisoned with Midnight Tears'
            ])
        );
        expect(
            free.every(
                entry =>
                    !entry.requiresSourcebook ||
                    entry.references?.some(reference => reference.text?.includes('SRD p.'))
            )
        ).toBe(true);
        expect(rulesOptions(['dmg']).challenges.map(entry => entry.text)).toContain(
            'have been poisoned with Midnight Tears'
        );
        expect(rulesOptions(['mm']).challenges.map(entry => entry.text)).toContain(
            'are infected with Blue Slaad chaos phage'
        );
        expect(rulesOptions(['mtf']).challenges.map(entry => entry.text)).toContain(
            'are a simulacrum extruded by a nearby elder oblex'
        );
    });

    it('uses the selected challenge pool on Scry and when re-rolling a previously saved card', () => {
        const free = rulesOptions(['srd']);
        const challenge = free.challenges.find(
            entry => entry.text === 'are infected with Cackle Fever'
        )!;
        const full = rulesOptions(null);
        const grung = full.challenges.find(entry => entry.text.includes('blue Grung poison'))!;

        const card = generateCharacter(1, 'Character', () => 0.5, {
            ...free,
            challenges: [challenge]
        });
        expect(card.challenge).toEqual(challenge);

        const existing = { ...card, challenge: grung };
        const rerolled = rerollCharacter(existing, 'challenge', () => 0.5, free);

        expect(free.challenges).toContain(rerolled.challenge);
        expect(rerolled.challenge).not.toEqual(grung);
        expect(existing.challenge).toEqual(grung);
        expect(rerolled).toEqual({ ...existing, challenge: rerolled.challenge });
    });
});
