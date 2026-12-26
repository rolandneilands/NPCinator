import races from './data/race.json';
import classes from './data/class.json';
import challenges from './data/challenge.json';
import type { DataEntry, SourceReference } from './models/DataEntry';

export const srdUrl = 'https://media.dndbeyond.com/compendium-images/srd/5.1/SRD_CC_v5.1.pdf';

export const sourcebooks = [
    { id: 'srd', name: 'Free 2014 rules (SRD 5.1)' },
    { id: 'phb', name: "Player's Handbook" },
    { id: 'dmg', name: "Dungeon Master's Guide" },
    { id: 'mm', name: 'Monster Manual' },
    { id: 'vgm', name: "Volo's Guide to Monsters" },
    { id: 'mtf', name: "Mordenkainen's Tome of Foes" },
    { id: 'tcoe', name: "Tasha's Cauldron of Everything" },
    { id: 'xge', name: "Xanathar's Guide to Everything" },
    { id: 'ftd', name: "Fizban's Treasury of Dragons" },
    { id: 'bpgotg', name: 'Bigby Presents: Glory of the Giants' }
] as const;

export type SourcebookId = (typeof sourcebooks)[number]['id'];
export const freeSourcebookIds = ['srd'] as const;

export type SourcebookSelection = SourcebookId[] | null;

const storageKey = 'npcinator.sourcebooks';
const allRules = {
    races: races.Race as DataEntry[],
    classes: classes.Class as DataEntry[],
    challenges: challenges.Challenge as DataEntry[]
};
export type RulesOptions = typeof allRules;

function matchesReference(reference: SourceReference, books: ReadonlySet<string>): boolean {
    if (reference.book) return books.has(reference.book.trim().toLowerCase());

    // A base rule and an expansion are both required unless the citation offers alternatives.
    return (reference.text ?? '').split(/\bor\b/i).some(citation => {
        const codes = Array.from(citation.matchAll(/\b([a-z]+)\s+(?:p\.\s*)?\d/gi), match =>
            match[1].toLowerCase()
        );
        return codes.length > 0 && codes.every(code => books.has(code));
    });
}

export function rulesOptions(selected: SourcebookSelection): RulesOptions {
    if (selected === null) return allRules;

    const books = new Set<string>(selected);
    const matches = ({ references = [] }: DataEntry) =>
        references.length > 0 && references.every(reference => matchesReference(reference, books));

    return {
        races: allRules.races.filter(matches),
        classes: allRules.classes.filter(matches),
        challenges: allRules.challenges.filter(entry => !entry.requiresSourcebook || matches(entry))
    };
}

export function readSourcebooks(): SourcebookSelection {
    try {
        const saved = localStorage.getItem(storageKey);
        if (saved === null) return [...freeSourcebookIds];
        const value: unknown = JSON.parse(saved);
        if (!Array.isArray(value)) return null;

        const selected = sourcebooks.map(book => book.id).filter(id => value.includes(id));
        const choices = rulesOptions(selected);
        return choices.races.length && choices.classes.length ? selected : [...freeSourcebookIds];
    } catch {
        return [...freeSourcebookIds];
    }
}

export function saveSourcebooks(selected: SourcebookSelection): void {
    try {
        localStorage.setItem(storageKey, JSON.stringify(selected));
    } catch {
        // The filter remains available for this session.
    }
}
