import type { Card } from './models/Card';
import type { DataEntry } from './models/DataEntry';
import nicknames from './data/nicknames.json';
import titles from './data/titles.json';
import { weightedPick } from './weightedPick';

type NameDetail = 'nickname' | 'title';

const nameDetails = { nickname: nicknames.Nicknames, title: titles.Titles };
const classThemes = [
    [/\b(?:fighter|barbarian|champion|knight|veteran)\b/i, ['military', 'courageous']],
    [/\b(?:cleric|paladin|priest|acolyte)\b/i, ['religious', 'duty']],
    [/\b(?:druid|ranger|scout)\b/i, ['wilderness', 'exploration']],
    [/\b(?:rogue|thief|assassin|spy)\b/i, ['criminal', 'deceptive']],
    [/\b(?:wizard|sorcerer|warlock|mage|artificer)\b/i, ['arcane', 'knowledge']],
    [/\bbard\b/i, ['eccentric', 'knowledge']],
    [/\bmonk\b/i, ['duty', 'survival']]
] as const;

export function rollNameDetail(card: Card, field: NameDetail, random: () => number): string {
    const backgroundTags = new Set(card.background.tags ?? []);
    const classTags = new Set<string>(
        classThemes
            .filter(([pattern]) => pattern.test(card.charClass.text))
            .flatMap(([, tags]) => tags)
    );
    const usedNames = new Set(
        [card.firstName, card.lastName, card.nickname, card.title]
            .filter((name): name is string => Boolean(name))
            .map(name => name.toLowerCase())
    );
    const entries = nameDetails[field].filter(entry => !usedNames.has(entry.text.toLowerCase()));

    function contextWeight(entry: DataEntry) {
        // Several matching tags in the same source count once.
        const tags = entry.tags ?? [];
        const backgroundBonus = tags.some(tag => backgroundTags.has(tag)) ? 3 : 1;
        const classBonus = tags.some(tag => classTags.has(tag)) ? 2 : 1;
        return backgroundBonus * classBonus;
    }

    return weightedPick(entries, card.charType, random, contextWeight).text;
}
