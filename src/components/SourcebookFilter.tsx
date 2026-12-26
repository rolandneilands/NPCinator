import { useRef, useState } from 'react';
import { freeSourcebookIds, rulesOptions, sourcebooks } from '../sourcebooks';
import type { SourcebookId, SourcebookSelection } from '../sourcebooks';

const allBookIds = sourcebooks.map(book => book.id);

interface Props {
    selected: SourcebookSelection;
    onApply: (books: SourcebookSelection) => void;
}

export default function SourcebookFilter({ selected, onApply }: Props) {
    const [draft, setDraft] = useState<SourcebookSelection>(null);
    const toggle = useRef<HTMLButtonElement>(null);
    const active = selected !== null;
    const allSelected = draft?.length === allBookIds.length;
    const choices = rulesOptions(draft);
    const canApply = choices.races.length > 0 && choices.classes.length > 0;

    function close() {
        setDraft(null);
        toggle.current?.focus();
    }

    function toggleBook(id: SourcebookId) {
        setDraft(previous =>
            previous?.includes(id)
                ? previous.filter(book => book !== id)
                : [...(previous ?? []), id]
        );
    }

    return (
        <>
            <button
                type="button"
                className="sourcebook-toggle"
                ref={toggle}
                aria-label={active ? 'Sourcebook filter, active' : 'Sourcebook filter'}
                aria-expanded={draft !== null}
                aria-controls="sourcebook-filter"
                data-active={active}
                title={active ? 'Sourcebook filter active' : 'Filter by sourcebook'}
                onClick={() => (draft === null ? setDraft(selected ?? allBookIds) : close())}
            >
                <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M3 5h18l-7 8v5l-4 2v-7L3 5Z" />
                </svg>
            </button>
            <div
                id="sourcebook-filter"
                className="sourcebook-panel"
                hidden={draft === null}
                onKeyDown={event => {
                    if (event.key === 'Escape') {
                        event.preventDefault();
                        close();
                    }
                }}
            >
                {draft !== null && (
                    <>
                        <fieldset aria-describedby="sourcebook-help">
                            <legend>Sourcebooks I have</legend>
                            <p id="sourcebook-help">
                                Apply your selected books to ancestry, class, and rules-dependent
                                challenge rolls. Existing cards keep their values until you re-roll.
                            </p>
                            <div className="sourcebook-choices">
                                {sourcebooks.map(book => (
                                    <label key={book.id}>
                                        <input
                                            type="checkbox"
                                            checked={draft.includes(book.id)}
                                            onChange={() => toggleBook(book.id)}
                                        />
                                        {book.name}
                                    </label>
                                ))}
                            </div>
                        </fieldset>
                        <p role="status" hidden={canApply}>
                            Select books that together offer at least one ancestry and class.
                        </p>
                        <div className="sourcebook-actions">
                            <button type="button" onClick={() => setDraft([...freeSourcebookIds])}>
                                Free rules only
                            </button>
                            <button
                                type="button"
                                onClick={() => setDraft(allSelected ? [] : allBookIds)}
                            >
                                {allSelected ? 'Clear selection' : 'Select all'}
                            </button>
                            <button type="button" onClick={close}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                disabled={!canApply}
                                onClick={() => {
                                    onApply(allSelected ? null : draft);
                                    close();
                                }}
                            >
                                Apply
                            </button>
                        </div>
                    </>
                )}
            </div>
        </>
    );
}
