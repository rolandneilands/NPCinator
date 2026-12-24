import type { DataEntry, PatronEntry } from './DataEntry';
import { patronPrefix } from '../patronSelection';

export interface Card {
    id: number;
    charType: string;
    firstName: string;
    lastName: string;
    nickname?: string;
    title?: string;
    genderPres: string;
    race: DataEntry;
    charClass: DataEntry;
    background: DataEntry;
    challenge: DataEntry;
    goal: DataEntry;
    patron: PatronEntry;
}

export type RerollField =
    | 'firstName'
    | 'lastName'
    | 'nickname'
    | 'title'
    | 'genderPres'
    | 'race'
    | 'charClass'
    | 'background'
    | 'challenge'
    | 'goal'
    | 'patron';

const referencedFields = [
    'race',
    'charClass',
    'background',
    'goal',
    'challenge',
    'patron'
] as const;

export function cardFootnotes(card: Card) {
    const numbersByReference = new Map<string, number>();
    const numbersByField: Partial<Record<RerollField, number[]>> = {};

    for (const field of referencedFields) {
        const numbers = new Set<number>();

        for (const reference of card[field].references ?? []) {
            const text = (
                reference.text ?? [reference.book, reference.pages].filter(Boolean).join(' ')
            )
                .trim()
                .replace(/\s+/g, ' ')
                .replace(/(\d),\s*-(?=\d)/g, '$1-')
                .replace(/(\d)\s+(?=(?!or\b)\{?[a-z]+\s+p\.)/gi, '$1, ')
                .replace(/,\s*(?=\S)/g, ', ');
            if (!text) continue;

            const number = numbersByReference.get(text) ?? numbersByReference.size + 1;
            numbersByReference.set(text, number);
            numbers.add(number);
        }

        if (numbers.size) numbersByField[field] = [...numbers];
    }

    return { references: [...numbersByReference.keys()], numbersByField };
}

export function cardReferences(card: Card): string {
    return cardFootnotes(card).references.join(', ');
}

export function cardDisplayName(card: Card): string {
    const nickname = card.nickname?.trim();
    const title = card.title?.trim();
    const name = [card.firstName, nickname && `“${nickname}”`, card.lastName]
        .filter(Boolean)
        .join(' ')
        .trim()
        .replace(/\s+/g, ' ');

    return title ? `${name}, ${title.replace(/\s+/g, ' ')}` : name;
}

export function cardToText(card: Card): string {
    const clean = (value: string) => value.trim().replace(/\s+/g, ' ');

    const sentence = (value: string) => (/[.!?]$/.test(value) ? value : `${value}.`);

    const name = cardDisplayName(card);

    const { references, numbersByField } = cardFootnotes(card);
    const mark = (field: (typeof referencedFields)[number], text: string) => {
        const numbers = numbersByField[field];
        return numbers ? `${text} [${numbers.join(', ')}]` : text;
    };

    const identity =
        `${clean(card.genderPres)} ${mark('race', clean(card.race.text))} and ` +
        mark('charClass', sentence(clean(card.charClass.text)));

    const narrative = [
        mark('background', sentence(`They were ${clean(card.background.text)}`)),
        mark('goal', sentence(`They are ${clean(card.goal.text)}`)),
        mark('challenge', sentence(`They ${clean(card.challenge.text)}`)),
        mark(
            'patron',
            sentence(patronPrefix(card.patron, card.charClass.text) + clean(card.patron.text))
        )
    ].join(' ');

    const notes = references.map((reference, index) => `[${index + 1}] ${reference}`);

    return [
        `${name} — ${card.charType}`,
        identity,
        narrative,
        notes.length ? `References: ${notes.join(', ')}` : ''
    ]
        .filter(Boolean)
        .join('\n\n');
}
