import type { DataEntry, PatronEntry } from './DataEntry';
import type { RelationshipTarget } from '../relationshipHooks';
import { patronPrefix } from '../patronSelection';

export interface Card {
    id: number;
    charType: string;
    firstName: string;
    lastName: string;
    nickname?: string;
    title?: string;
    relationshipTarget?: RelationshipTarget;
    relationshipTargets?: Record<string, RelationshipTarget>;
    genderPres: string;
    race: DataEntry;
    charClass: DataEntry;
    background: DataEntry;
    challenge: DataEntry;
    goal: DataEntry;
    patron: PatronEntry;
}

export const nameFields = ['firstName', 'nickname', 'lastName', 'title'] as const;
export type NameField = (typeof nameFields)[number];

export const nameFieldLabels: Record<NameField, string> = {
    firstName: 'first name',
    nickname: 'nickname',
    lastName: 'surname',
    title: 'title'
};

export type RerollField =
    | NameField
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

export function cardNameParts(card: Pick<Card, NameField>) {
    const parts = nameFields.flatMap(field => {
        const value = card[field]?.trim().replace(/\s+/g, ' ');
        if (!value) return [];
        return [{ field, text: field === 'nickname' ? `“${value}”` : value }];
    });
    const title = parts.at(-1);
    const beforeTitle = parts.at(-2);

    if (title?.field === 'title') {
        if (beforeTitle) beforeTitle.text += ',';
        else title.text = title.text[0].toUpperCase() + title.text.slice(1);
    }

    return parts;
}

export function cardDisplayName(card: Card): string {
    return cardNameParts(card)
        .map(part => part.text)
        .join(' ');
}

export function cardToText(card: Card, relationship?: string): string {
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
        relationship,
        notes.length ? `References: ${notes.join(', ')}` : ''
    ]
        .filter(Boolean)
        .join('\n\n');
}
