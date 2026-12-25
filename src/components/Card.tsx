import '../mainstyle.css';

import { Fragment, useState, useEffect, useLayoutEffect, useRef } from 'react';
import { patronPrefix } from '../patronSelection';
import ScryReveal from './ScryReveal';
import ScryIcon from './ScryIcon';
import type { Card, NameField, RerollField } from '../models/Card';

import {
    cardDisplayName,
    cardFootnotes,
    cardNameParts,
    cardToText,
    nameFieldLabels,
    nameFields
} from '../models/Card';
import { srdUrl } from '../sourcebooks';

export interface RelationshipView {
    key: string;
    before: string;
    after?: string;
    role?: string;
    counterpart?: Card;
    action?: { label: string; run: () => void; showLabel?: boolean };
    unlink?: () => void;
}

interface CardProps {
    char: Card;
    relationships?: RelationshipView[];
    onReroll: (field: RerollField) => void;
    onDelete: () => void;
    justRestored?: boolean;
    onDeleteBlur?: () => void;
    mutationsDisabled?: boolean;
    reveal?: boolean;
    banishing?: boolean;
    onRevealComplete?: () => void;
}

interface FieldProps {
    field: RerollField;
    label: string;
    value: string;
    punctuation?: string;
    notes?: number[];
    onReroll: (field: RerollField) => void;
    disabled?: boolean;
}

function RerollableField({
    field,
    label,
    value,
    punctuation = '',
    notes,
    onReroll,
    disabled = false
}: FieldProps) {
    const words = value.trim().split(/\s+/);
    const lastWord = words.pop() ?? '';
    const prefix = words.join(' ');

    const ending = /[.!?]$/.test(lastWord) ? '' : punctuation;

    return (
        <span className="rerollable-field">
            <span data-field={field}>
                {prefix && `${prefix} `}
                <span className="field-ending">
                    {lastWord}
                    {ending}
                </span>
            </span>
            {notes && <sup className="reference-marker">{notes.join(',')}</sup>}
            <button
                type="button"
                className="reroll-button"
                aria-label={`Re-roll ${label}`}
                title={`Re-roll ${label}`}
                onClick={() => onReroll(field)}
                disabled={disabled}
            />
        </span>
    );
}

export default function CharCard({
    char,
    relationships = [],
    onReroll,
    onDelete,
    justRestored = false,
    onDeleteBlur,
    mutationsDisabled = false,
    reveal = false,
    banishing = false,
    onRevealComplete
}: CardProps) {
    const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle');

    useEffect(() => {
        if (copyStatus === 'idle') return;

        const timeout = window.setTimeout(() => setCopyStatus('idle'), 2500);

        return () => window.clearTimeout(timeout);
    }, [copyStatus]);

    const relationshipText = relationships
        .map(relationship => {
            if (relationship.counterpart) {
                return `${relationship.before}${cardDisplayName(relationship.counterpart)}${relationship.after ?? ''}`;
            }
            return relationship.action ? '' : relationship.before;
        })
        .filter(Boolean)
        .join('\n');

    async function copyCharacter() {
        try {
            await navigator.clipboard.writeText(cardToText(char, relationshipText));

            setCopyStatus('copied');
        } catch {
            setCopyStatus('error');
        }
    }

    const nameRow = useRef<HTMLDivElement>(null);
    const nameToFocus = useRef<NameField | null>(null);

    useLayoutEffect(() => {
        if (!nameToFocus.current) return;

        nameRow.current
            ?.querySelector<HTMLButtonElement>(`[data-name-roll="${nameToFocus.current}"]`)
            ?.focus();
        nameToFocus.current = null;
    }, [char]);

    const nameParts = cardNameParts(char);
    const missingNames = nameFields.filter(field => !char[field]?.trim());

    function nameButton(field: NameField, adding = false) {
        const label = nameFieldLabels[field];
        const action = adding ? `Add ${label}` : `Re-roll ${label}`;
        const help = adding
            ? `Add ${label} by rolling a new one`
            : nameParts.length === 1
              ? `Re-roll ${label}`
              : `Re-roll ${label} (small chance to remove it)`;

        return (
            <button
                key={field}
                type="button"
                className={adding ? 'reroll-button add-name-button' : 'reroll-button'}
                data-name-roll={field}
                aria-label={action}
                title={help}
                onClick={event => {
                    if (document.activeElement === event.currentTarget) nameToFocus.current = field;
                    onReroll(field);
                }}
                disabled={mutationsDisabled}
            />
        );
    }

    const { references, numbersByField } = cardFootnotes(char);

    function field(key: RerollField, label: string, value: string, punctuation = '') {
        return (
            <RerollableField
                field={key}
                label={label}
                value={value}
                punctuation={punctuation}
                notes={numbersByField[key]}
                onReroll={onReroll}
                disabled={mutationsDisabled}
            />
        );
    }

    return (
        <article
            className={`card${banishing ? ' card-banishing' : ''}`}
            aria-labelledby={`npc-${char.id}-name`}
            aria-hidden={banishing || undefined}
        >
            <header className="cardHeader">
                <div className="card-name-row" ref={nameRow}>
                    <h2
                        className="cardName"
                        id={`npc-${char.id}-name`}
                        aria-label={cardDisplayName(char)}
                        tabIndex={-1}
                    >
                        {nameParts.map(({ field, text }, index) => {
                            const lastSpace = text.lastIndexOf(' ');
                            return (
                                <Fragment key={field}>
                                    {index > 0 && ' '}
                                    <span className="rerollable-field">
                                        <span data-field={field}>
                                            {text.slice(0, lastSpace + 1)}
                                            <span className="field-ending">
                                                {text.slice(lastSpace + 1)}
                                            </span>
                                        </span>
                                        {nameButton(field)}
                                    </span>
                                </Fragment>
                            );
                        })}
                    </h2>
                    {missingNames.length > 0 && (
                        <div className="add-name-controls" role="group" aria-label="Add name parts">
                            {missingNames.map(field => nameButton(field, true))}
                        </div>
                    )}
                </div>

                <div className="cardToolbar">
                    <span className="cardType">{char.charType}</span>

                    <div className="cardActions">
                        <button
                            type="button"

                            className={`card-action${copyStatus === 'copied' ? ' copy-success' : ''}`}
                            aria-label="Copy NPC"
                            title={copyStatus === 'copied' ? 'NPC copied' : 'Copy NPC'}
                            onClick={copyCharacter}
                            disabled={banishing}
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                {copyStatus === 'copied' ? (
                                    <path d="M5 12L10 17L19 7" />
                                ) : (
                                    <>
                                        <rect x="8" y="8" width="12" height="12" rx="2" />
                                        <path d="M16 8V4H4V16H8" />
                                    </>
                                )}
                            </svg>
                        </button>

                        <button
                            type="button"
                            className="card-action delete-action"
                            id={`npc-${char.id}-delete`}
                            aria-label={
                                justRestored
                                    ? `Delete NPC. ${cardDisplayName(char)} restored.`
                                    : 'Delete NPC'
                            }
                            title="Delete NPC"
                            onClick={onDelete}
                            onBlur={justRestored ? onDeleteBlur : undefined}

                            disabled={mutationsDisabled}
                        >
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M3 6H21M9 6V3H15V6" />
                                <path d="M5 6L6 21H18L19 6" />
                                <path d="M10 10V17M14 10V17" />
                            </svg>
                        </button>
                    </div>
                </div>

                <div className="copy-feedback" role="status">
                    {copyStatus === 'copied' && '✓ Copied'}
                    {copyStatus === 'error' && 'Copy failed. Select and copy the text manually.'}
                </div>
            </header>

            <p className="cardIdentity">
                {field('genderPres', 'gender', char.genderPres)}{' '}
                {field('race', 'ancestry', char.race.text)}
                {' and '}
                {field('charClass', 'class', char.charClass.text, '.')}
            </p>

            <p className="cardNarrative">
                {'They were '}
                {field('background', 'background', char.background.text, '.')}
                {' They are '}
                {field('goal', 'goal', char.goal.text, '.')}
                {' They '}
                {field('challenge', 'challenge', char.challenge.text, '.')}{' '}
                {patronPrefix(char.patron, char.charClass.text)}
                {field('patron', 'patron', char.patron.text, '.')}
            </p>

            {relationships.map(relationship => {
                const counterpart = relationship.counterpart;
                const counterpartName = counterpart && cardDisplayName(counterpart);
                return (
                    <p className="card-relationship" key={relationship.key}>
                        {relationship.before}
                        {counterpart && (
                            <a
                                href={`#npc-${counterpart.id}-name`}
                                title={`View ${relationship.role}: ${counterpartName}`}
                                onClick={event => {
                                    event.preventDefault();
                                    document.getElementById(`npc-${counterpart.id}-name`)?.focus();
                                }}
                            >
                                {counterpartName}
                            </a>
                        )}
                        {relationship.after}
                        {relationship.action && (
                            <button
                                type="button"
                                className={
                                    relationship.action.showLabel
                                        ? 'card-action relationship-scry'
                                        : 'card-action'
                                }
                                aria-label={relationship.action.label}
                                title={relationship.action.label}
                                onClick={relationship.action.run}
                                disabled={mutationsDisabled}
                            >
                                {relationship.action.showLabel && (
                                    <span>{relationship.action.label}</span>
                                )}
                                <ScryIcon />
                            </button>
                        )}
                        {relationship.unlink && (
                            <button
                                type="button"
                                className="card-action"
                                aria-label={`Unlink ${relationship.role}`}
                                title={`Unlink ${relationship.role}`}
                                onClick={relationship.unlink}
                                disabled={mutationsDisabled}
                            >
                                <svg viewBox="0 0 24 24" aria-hidden="true">
                                    <path d="m10 8 2-2a4 4 0 0 1 6 6l-2 2m-2 2-2 2a4 4 0 0 1-6-6l2-2M5 4l15 16" />
                                </svg>
                            </button>
                        )}
                    </p>
                );
            })}

            {references.length > 0 && (
                <p className="cardReferences">
                    References:{' '}
                    {references.map((reference, index) => (
                        <Fragment key={reference}>
                            {index > 0 && ', '}
                            <sup className="reference-marker">{index + 1}</sup>{' '}
                            {reference.split(/(SRD p\.\d+(?:-\d+)?)/g).map((part, partIndex) => {
                                const page = /^SRD p\.(\d+)/.exec(part)?.[1];

                                return page ? (
                                    <a
                                        key={partIndex}
                                        href={`${srdUrl}#page=${page}`}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {part}
                                    </a>
                                ) : (
                                    part
                                );
                            })}
                        </Fragment>
                    ))}
                </p>
            )}
            {(reveal || banishing) && onRevealComplete && (
                <ScryReveal
                    key={banishing ? 'banish' : 'reveal'}
                    reverse={banishing}
                    onComplete={onRevealComplete}
                />
            )}
        </article>
    );
}
