import races from './data/race.json';
import classes from './data/class.json';
import type { DataEntry, SourceReference } from './models/DataEntry';

export const sourcebooks = [
    { id: 'phb', name: "Player's Handbook" },
    { id: 'dmg', name: "Dungeon Master's Guide" },
    { id: 'mm', name: 'Monster Manual' },
    { id: 'vgm', name: "Volo's Guide to Monsters" },
    { id: 'mtf', name: "Mordenkainen's Tome of Foes" },
    { id: 'tcoe', name: "Tasha's Cauldron of Everything" }
] as const;

export type SourcebookId = (typeof sourcebooks)[number]['id'];
export type SourcebookSelection = SourcebookId[] | null;

const storageKey = 'npcinator.sourcebooks';
const allRules = { races: races.Race as DataEntry[], classes: classes.Class as DataEntry[] };
export type RulesOptions = typeof allRules;

function bookCode(reference: SourceReference): string | undefined {
    return (reference.book ?? reference.text?.trim().split(/\s+/, 1)[0])?.trim().toLowerCase();
}

export function rulesOptions(selected: SourcebookSelection): RulesOptions {
    if (selected === null) return allRules;

    const books = new Set<string>(selected);
    const matches = (entry: DataEntry) =>
        entry.references?.some(reference => books.has(bookCode(reference) ?? ''));

    return {
        races: allRules.races.filter(matches),
        classes: allRules.classes.filter(matches)
    };
}

export function readSourcebooks(): SourcebookSelection {
    try {
        const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
        if (!Array.isArray(value)) return null;

        const selected = sourcebooks.map(book => book.id).filter(id => value.includes(id));
        const choices = rulesOptions(selected);
        return choices.races.length && choices.classes.length ? selected : null;
    } catch {
        return null;
    }
}

export function saveSourcebooks(selected: SourcebookSelection): void {
    try {
        if (selected === null) localStorage.removeItem(storageKey);
        else localStorage.setItem(storageKey, JSON.stringify(selected));
    } catch {
        // The filter remains available for this session.
    }
}
