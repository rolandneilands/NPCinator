import { nameFields } from './models/Card';
import type { Card, NameField, RerollField } from './models/Card';

import type { DataEntry, PatronEntry } from './models/DataEntry';

import dataSurname from './data/surnames.json';
import dataBackground from './data/background.json';
import dataGoal from './data/goal.json';
import dataSyllables from './data/syllables.json';
import dataPatron from './data/patron.json';
import { pickPatron } from './patronSelection';
import { rollNameDetail } from './nameDetails';
import { weightedPick, entryWeight } from './weightedPick';
import { rulesOptions } from './sourcebooks';
import type { RulesOptions } from './sourcebooks';

type ConsonantPosition = 'initial' | 'internal' | 'final';

type WeightedFragment = readonly [string, number];

const vowels: WeightedFragment[] = Object.entries(dataSyllables.Vowels);

const fragmentCounts: WeightedFragment[] = Object.entries(dataSyllables['Fragment-count']);

function consonantsFor(position: ConsonantPosition): WeightedFragment[] {
    return Object.entries(dataSyllables.Consonants)
        .map(([fragment, weights]): WeightedFragment => [fragment, weights[position]])
        .filter(([, weight]) => weight > 0);
}

const initialConsonants = consonantsFor('initial');
const internalConsonants = consonantsFor('internal');
const finalConsonants = consonantsFor('final');

const surnames = dataSurname['Surnames'];

const allRules = rulesOptions(null);
const backgrounds = dataBackground['Background'] as DataEntry[];
const goals = dataGoal['Goal'] as DataEntry[];
const patrons = dataPatron['Patron'] as PatronEntry[];

const genders = ['A masculine', 'A feminine', 'An androgynous'];

export function characterEntries(rules: RulesOptions) {
    return {
        race: rules.races,
        charClass: rules.classes,
        challenge: rules.challenges,
        background: backgrounds,
        goal: goals,
        patron: patrons
    };
}

export const characterTypes = ['Character', 'Villain', 'Lackey', 'Hero', 'Sidekick'] as const;

function randomEntry<T>(entries: readonly T[], random: () => number = Math.random): T {
    if (!entries.length) {
        throw new Error('No entries available');
    }

    return entries[Math.floor(random() * entries.length)];
}

function differentValue<T>(entries: readonly T[], current: T, random: () => number): T {
    const alternatives = entries.filter(entry => entry !== current);

    return alternatives.length ? randomEntry(alternatives, random) : current;
}

function differentEntry<T extends DataEntry>(
    entries: readonly T[],
    current: T,
    random: () => number
): T {
    const alternatives = entries.filter(entry => entry.text !== current.text);

    return alternatives.length ? randomEntry(alternatives, random) : current;
}

function differentWeightedEntry<T extends DataEntry>(
    entries: readonly T[],
    current: T,
    charType: string,
    random: () => number
): T {
    const alternatives = entries.filter(
        entry => entry.text !== current.text && entryWeight(entry, charType) > 0
    );

    return alternatives.length ? weightedPick(alternatives, charType, random) : current;
}

function weightedFragment(entries: readonly WeightedFragment[], random: () => number): string {
    const total = entries.reduce((sum, [, weight]) => sum + weight, 0);

    if (!Number.isFinite(total) || total <= 0) {
        throw new Error('No weighted fragments available');
    }

    let selection = random() * total;

    for (const [fragment, weight] of entries) {
        selection -= weight;

        if (selection < 0) {
            return fragment;
        }
    }

    return entries[entries.length - 1][0];
}

function titleCaseWord(word: string): string {
    if (!word) return word;

    return word[0].toUpperCase() + word.slice(1).toLowerCase();
}

export function genFirstName(random: () => number = Math.random): string {
    let firstName = '';
    let vowelNext = random() >= 0.5;

    const fragmentCount = Number(weightedFragment(fragmentCounts, random));

    for (let i = 0; i < fragmentCount; i++) {
        if (vowelNext) {
            firstName += weightedFragment(vowels, random);
        } else if (i === 0) {
            firstName += weightedFragment(initialConsonants, random);
        } else if (i === fragmentCount - 1) {
            firstName += weightedFragment(finalConsonants, random);
        } else {
            firstName += weightedFragment(internalConsonants, random);
        }

        vowelNext = !vowelNext;
    }

    return titleCaseWord(firstName);
}

function differentFirstName(current: string, random: () => number): string {
    for (let attempt = 0; attempt < 20; attempt++) {
        const candidate = genFirstName(random);

        if (candidate && candidate !== current) {
            return candidate;
        }
    }

    return current;
}

type PresetFields = Partial<
    Omit<Card, 'id' | 'charType' | 'relationshipTarget' | 'relationshipTargets'>
>;

export function generateCharacter(
    id: number,
    charType: string,
    random: () => number = Math.random,
    rules: RulesOptions = allRules,
    preset: PresetFields = {}
): Card {
    const charClass = preset.charClass ?? randomEntry(rules.classes, random);

    const card: Card = {
        id,
        charType,
        firstName: preset.firstName ?? genFirstName(random),
        lastName: preset.lastName ?? randomEntry(surnames, random),
        genderPres: preset.genderPres ?? randomEntry(genders, random),
        race: preset.race ?? randomEntry(rules.races, random),
        charClass,
        background: preset.background ?? weightedPick(backgrounds, charType, random),
        challenge: preset.challenge ?? weightedPick(rules.challenges, charType, random),
        goal: preset.goal ?? weightedPick(goals, charType, random),
        patron: preset.patron ?? pickPatron(patrons, charType, charClass.text, undefined, random)
    };

    const hasNickname = random() < 0.2;
    const hasTitle = random() < 0.1;
    const omitFirstName = random() < 0.01;
    const omitSurname = random() < 0.01;

    if (preset.nickname !== undefined) card.nickname = preset.nickname;
    if (preset.title !== undefined) card.title = preset.title;
    if (preset.nickname === undefined && hasNickname)
        card.nickname = rollNameDetail(card, 'nickname', random);
    if (preset.title === undefined && hasTitle) card.title = rollNameDetail(card, 'title', random);

    if (
        preset.firstName === undefined &&
        omitFirstName &&
        (card.lastName || card.nickname || card.title)
    )
        card.firstName = '';
    if (
        preset.lastName === undefined &&
        omitSurname &&
        (card.firstName || card.nickname || card.title)
    )
        card.lastName = '';

    return card;
}

function rerollName(card: Card, field: NameField, random: () => number): Card {
    const primary = field === 'firstName' || field === 'lastName';
    const canClear =
        card[field] && nameFields.some(other => other !== field && card[other]?.trim());

    if (canClear && random() < (primary ? 0.01 : 0.05)) {
        return { ...card, [field]: primary ? '' : undefined };
    }

    switch (field) {
        case 'firstName':
            return { ...card, firstName: differentFirstName(card.firstName, random) };
        case 'lastName':
            return { ...card, lastName: differentValue(surnames, card.lastName, random) };
        case 'nickname':
        case 'title':
            return { ...card, [field]: rollNameDetail(card, field, random) };
    }
}

export function rerollCharacter(
    card: Card,
    field: RerollField,
    random: () => number = Math.random,
    rules: RulesOptions = allRules
): Card {
    switch (field) {
        case 'firstName':
        case 'lastName':
        case 'nickname':
        case 'title':
            return rerollName(card, field, random);

        case 'genderPres':
            return {
                ...card,
                genderPres: differentValue(genders, card.genderPres, random)
            };

        case 'race':
            return {
                ...card,
                race: differentEntry(rules.races, card.race, random)
            };

        case 'charClass':
            return {
                ...card,
                charClass: differentEntry(rules.classes, card.charClass, random)
            };

        case 'background':
            return {
                ...card,
                background: differentWeightedEntry(
                    backgrounds,
                    card.background,
                    card.charType,
                    random
                )
            };

        case 'goal':
            return {
                ...card,
                goal: differentWeightedEntry(goals, card.goal, card.charType, random)
            };

        case 'challenge':
            return {
                ...card,
                challenge: differentWeightedEntry(
                    rules.challenges,
                    card.challenge,
                    card.charType,
                    random
                )
            };

        case 'patron':
            return {
                ...card,
                patron: pickPatron(
                    patrons,
                    card.charType,
                    card.charClass.text,
                    card.patron.text,
                    random
                )
            };
    }
}
