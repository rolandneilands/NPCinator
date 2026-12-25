import '../mainstyle.css';
import '../styles/header.css';

import { useState, useEffect, useRef } from 'react';

import type { FormEvent } from 'react';
import { applyAvailableUpdate } from '../pwaUpdates';
import { usePWAUpdates } from '../hooks/usePWAUpdates';

import CharCard from './Card';
import type { RelationshipView } from './Card';
import BrandInitials from './BrandInitials';
import SourcebookFilter from './SourcebookFilter';
import { readSourcebooks, rulesOptions, saveSourcebooks } from '../sourcebooks';
import { useScryMotion } from '../hooks/useScryMotion';
import { cardDisplayName, nameFieldLabels } from '../models/Card';
import type { Card, RerollField } from '../models/Card';
import { recordDiagnostic } from '../services/diagnostics';
import { useCollectionSession } from '../hooks/useCollectionSession';
import CollectionRecoveryNotice from './CollectionRecoveryNotice';
import { characterTypes, generateCharacter, rerollCharacter } from '../characterGenerator';

import ScryIcon from './ScryIcon';
import {
    addIncidentRole,
    directRole,
    extraRole,
    getHook,
    hooksForCard,
    incidentSlots,
    linkKey,
    includesCard,
    linkedCharacterType,
    linkedFamilySurname,
    linkPresentation,
    linkSide,
    presetPatronFor,
    proposedLink,
    rollRelationshipTarget,
    targetForHook,
    updateRelationshipTargets
} from '../relationshipHooks';
import type { IncidentRole, NpcLink } from '../relationshipHooks';
import { restoreNpc, transferLinks, undoLinks, undoPosition } from '../models/LinkRecovery';

import AppLogo from '../media/AppLogo.png';

const encounterPrompts: Record<string, string> = {
    Character: 'Who is that I see yonder?',
    Villain: 'What manner of darkness approaches?',
    Lackey: 'Whose bidding does this one serve?',
    Hero: 'Who shall rise to meet the hour?',
    Sidekick: 'Who might accompany us on our travels?'
};

const rerollLabels: Record<RerollField, string> = {
    ...nameFieldLabels,
    genderPres: 'Gender',
    race: 'Ancestry',
    charClass: 'Class',
    background: 'Background',
    goal: 'Goal',
    challenge: 'Challenge',
    patron: 'Patron'
};

export default function Main() {
    const {
        charType,
        setCharType,
        charList,
        setCharList,
        deletedCard,
        setDeletedCard,
        links,
        setLinks,
        npcUndo,
        setNpcUndo,
        nextId,
        storageWarning,
        saveCollection,
        conflict,
        resolveConflict,
        recoveryNotice,
        dismissRecoveryNotice
    } = useCollectionSession();

    const pwa = usePWAUpdates();
    const { beStill, setBeStill, systemReduced, motionEnabled } = useScryMotion();

    const [selectedBooks, setSelectedBooks] = useState(readSourcebooks);
    const rules = rulesOptions(selectedBooks);

    const [revealingIds, setRevealingIds] = useState<number[]>([]);
    const [banishingCards, setBanishingCards] = useState<Card[]>([]);
    const [announcement, setAnnouncement] = useState('');
    const [restoredCardId, setRestoredCardId] = useState<number | null>(null);

    if (!motionEnabled && revealingIds.length > 0) {
        setRevealingIds([]);
    }

    if (!motionEnabled && banishingCards.length > 0) {
        setBanishingCards([]);
    }

    const banishing = banishingCards.length > 0;

    useEffect(() => {
        if (!banishing) return;

        const timeout = window.setTimeout(() => {
            setBanishingCards([]);
        }, 1500);

        return () => window.clearTimeout(timeout);
    }, [banishing]);
    const scryButtonRef = useRef<HTMLButtonElement>(null);

    const undoButtonRef = useRef<HTMLButtonElement>(null);

    const pendingFocus = useRef<'undo' | 'scry' | number | { heading: number } | null>(null);

    useEffect(() => {
        const target = pendingFocus.current;

        if (target === null) return;
        if (banishing) return;

        pendingFocus.current = null;

        if (target === 'undo') {
            undoButtonRef.current?.focus();
        } else if (target === 'scry') {
            scryButtonRef.current?.focus();
        } else if (typeof target === 'object') {
            document.getElementById(`npc-${target.heading}-name`)?.focus();
        } else {
            const button = document.getElementById(`npc-${target}-delete`);

            if (button) {
                button.focus();
            } else {
                scryButtonRef.current?.focus();
            }
        }
    }, [charList, deletedCard, links, banishing]);

    function generateNewChar(event: FormEvent) {
        event.preventDefault();

        if (conflict || banishing || pwa.applying) return;

        const card = rollRelationshipTarget(
            generateCharacter(nextId.current++, charType, undefined, rules)
        );

        if (motionEnabled) {
            setRevealingIds(previous => [...previous, card.id]);
        }

        setCharList(previous => [card, ...previous]);

        setAnnouncement(`${card.charType} generated: ${cardDisplayName(card)}.`);
        scryButtonRef.current?.focus({
            preventScroll: true
        });
    }

    function finishReveal(cardId: number) {
        setRevealingIds(previous => previous.filter(id => id !== cardId));
    }

    function rerollField(cardId: number, field: RerollField) {
        if (conflict) return;
        const current = charList.find(card => card.id === cardId);

        if (!current) return;

        finishReveal(cardId);

        let replacement = rerollCharacter(current, field, undefined, rules);
        if (field === 'goal' || field === 'challenge' || field === 'background') {
            const remaining = new Set(hooksForCard(replacement).map(offer => offer.id));
            const retired = new Set(
                hooksForCard(current)
                    .filter(offer => offer.hook.field === field && !remaining.has(offer.id))
                    .map(offer => offer.id)
            );
            replacement = updateRelationshipTargets(current, replacement);
            if (retired.size) {
                setLinks(previous =>
                    previous.filter(
                        link =>
                            link.sourceId !== cardId ||
                            directRole(link) === undefined ||
                            !retired.has(link.hookId)
                    )
                );
            }
        }

        if (
            selectedBooks &&
            (field === 'race' || field === 'charClass') &&
            replacement[field] === current[field]
        ) {
            setAnnouncement(
                `No other ${rerollLabels[field].toLowerCase()} matches your selected books.`
            );
            return;
        }

        setCharList(previous => previous.map(card => (card.id === cardId ? replacement : card)));

        const entry = replacement[field];

        const value = typeof entry === 'string' ? entry : entry?.text;

        const label = rerollLabels[field];
        const announcementLabel = label[0].toUpperCase() + label.slice(1);

        setAnnouncement(
            value
                ? `${announcementLabel} ${current[field] ? 're-rolled' : 'added'}: ${value}`
                : `${announcementLabel} removed. Now ${cardDisplayName(replacement)}.`
        );
    }

    function relationshipOffers(card: Card) {
        const offers = hooksForCard(card);
        for (const link of links) {
            if (
                link.sourceId !== card.id ||
                directRole(link) === undefined ||
                offers.some(offer => offer.id === link.hookId)
            )
                continue;
            const hook = getHook(link.hookId);
            if (hook) offers.push({ id: link.hookId, hook });
        }
        return offers;
    }

    function revealLinkedNpc(card: Card, hookId: string, role: IncidentRole) {
        if (conflict || banishing || pwa.applying) return;

        const offer = relationshipOffers(card).find(candidate => candidate.id === hookId);
        const target = targetForHook(card, hookId);
        if (!offer || target === 'party') return;

        const slots = incidentSlots(links, card.id, offer.id);
        if (slots.direct[role]) return;

        const known = charList.find(entry => entry.id === slots.participant(role));
        const id = known?.id ?? nextId.current++;
        const presetPatron =
            role === 'primary' && target === 'patron' && offer.hook.patron
                ? card.patron
                : undefined;
        const link = proposedLink(offer.id, role, card.id, id, presetPatron);

        const generated =
            known ??
            rollRelationshipTarget(
                generateCharacter(id, linkedCharacterType(link, false), undefined, rules)
            );

        if (!known) {
            if (link.patron) generated.patron = link.patron;
            generated.lastName = linkedFamilySurname(id, [link], charList) ?? generated.lastName;
        }
        setLinks(previous =>
            offer.hook.captivity || offer.hook.scene
                ? addIncidentRole(previous, role, link)
                : [...previous, link]
        );

        if (!known) {
            setCharList(previous =>
                previous.toSpliced(
                    previous.findIndex(entry => entry.id === card.id) + 1,
                    0,
                    generated
                )
            );
            if (motionEnabled) setRevealingIds(previous => [...previous, id]);
        } else {
            document.getElementById(`npc-${id}-name`)?.focus();
        }

        if (!known) pendingFocus.current = { heading: id };
        setAnnouncement(`${cardDisplayName(generated)} linked to ${cardDisplayName(card)}.`);
    }

    function respinLinkedNpc(link: NpcLink, fromId: number) {
        if (conflict || banishing || pwa.applying) return;
        const side = linkSide(link, fromId);
        const counterpart = charList.find(card => card.id === side.otherId);
        if (!counterpart) return;

        const id = nextId.current++;
        const rolled = generateCharacter(
            id,
            linkedCharacterType(link, !side.sourceSide),
            undefined,
            rules
        );
        const ownedHooks = new Set(
            links
                .filter(
                    candidate =>
                        candidate.sourceId === counterpart.id && directRole(candidate) !== undefined
                )
                .map(candidate => candidate.hookId)
        );
        const activePremises = hooksForCard(counterpart).filter(offer => ownedHooks.has(offer.id));
        for (const { hook } of activePremises) rolled[hook.field] = counterpart[hook.field];
        const generated = activePremises.length
            ? updateRelationshipTargets(counterpart, rolled)
            : rollRelationshipTarget(rolled);
        if (activePremises.some(offer => targetForHook(counterpart, offer.id) === 'patron')) {
            generated.patron = counterpart.patron;
        }
        const inheritedPatron = links
            .map(candidate => presetPatronFor(candidate, counterpart.id))
            .find(Boolean);
        if (inheritedPatron) generated.patron = inheritedPatron;
        generated.lastName =
            linkedFamilySurname(counterpart.id, links, charList) ?? generated.lastName;

        finishReveal(counterpart.id);
        setDeletedCard(counterpart);
        setNpcUndo({ ...undoPosition(charList, counterpart.id), replacedId: id });
        setLinks(previous => transferLinks(previous, counterpart.id, id));
        setCharList(previous =>
            previous.map(card => (card.id === counterpart.id ? generated : card))
        );
        if (motionEnabled) setRevealingIds(previous => [...previous, id]);
        pendingFocus.current = { heading: id };
        setAnnouncement(
            `${cardDisplayName(generated)} replaced ${cardDisplayName(counterpart)}. The previous NPC can be restored with Revivify.`
        );
    }

    function relationshipsFor(card: Card): RelationshipView[] {
        const attached = links.filter(link => includesCard(link, card.id));
        const views: RelationshipView[] = attached.flatMap(link => {
            const view = linkPresentation(link, card.id);
            const counterpart = charList.find(entry => entry.id === view.otherId);
            if (!counterpart) return [];
            return [
                {
                    ...view,
                    key: linkKey(link),
                    counterpart,
                    action: {
                        label: `Re-spin ${view.role}`,
                        run: () => respinLinkedNpc(link, card.id)
                    },
                    unlink: () => {
                        if (conflict || banishing || pwa.applying) return;
                        pendingFocus.current = { heading: card.id };
                        setLinks(previous => previous.filter(candidate => candidate !== link));
                        setAnnouncement('NPCs unlinked. Both cards remain.');
                    }
                }
            ];
        });

        const offers = relationshipOffers(card);
        for (const { id: hookId, hook } of offers) {
            const target = targetForHook(card, hookId);
            if (target === 'party' && hook.party) {
                views.push({ key: `${hookId}:party`, before: hook.party });
                continue;
            }

            const slots = incidentSlots(links, card.id, hookId);
            const saved = undoLinks(npcUndo);
            function offerRole(role: IncidentRole, label: string) {
                if (
                    slots.direct[role] ||
                    saved.some(
                        link =>
                            link.sourceId === card.id &&
                            link.hookId === hookId &&
                            directRole(link) === role
                    )
                )
                    return;
                const known = slots.participant(role) !== undefined;
                views.push({
                    key: `${hookId}:${role}`,
                    before: offers.length > 1 ? `${rerollLabels[hook.field]} · ` : '',
                    action: {
                        label: known ? label.replace(/^Scry /, 'Link ') : label,
                        run: () => revealLinkedNpc(card, hookId, role),
                        showLabel: true
                    }
                });
            }

            const label =
                target === 'patron' && hook.patron
                    ? `Scry ${card.patron.text}’s agent?`
                    : (hook.prompt ?? `Scry their ${hook.roles[1]}?`);
            offerRole('primary', label);
            for (const role of ['secondary', 'third'] as const) {
                const extra = extraRole(hookId, role);
                if (extra) offerRole(role, extra.prompt ?? `Scry the ${extra.role}?`);
            }
        }

        return views;
    }

    function deleteCharacter(cardId: number) {
        if (conflict) return;
        const card = charList.find(entry => entry.id === cardId);
        if (!card) return;

        finishReveal(cardId);

        pendingFocus.current = 'undo';
        setRestoredCardId(null);

        const removedLinks = links.filter(link => includesCard(link, cardId));
        setLinks(previous => previous.filter(link => !includesCard(link, cardId)));
        setNpcUndo(undoPosition(charList, cardId, removedLinks));
        setDeletedCard(card);
        setCharList(previous => previous.filter(entry => entry.id !== cardId));

        setAnnouncement(`${cardDisplayName(card)} deleted. Undo available.`);
    }

    function undoDelete() {
        if (conflict || !deletedCard) return;

        const result = restoreNpc(charList, links, deletedCard, npcUndo);
        if (result.deletedCard) finishReveal(result.deletedCard.id);
        pendingFocus.current = deletedCard.id;
        setRestoredCardId(deletedCard.id);
        setAnnouncement('');
        setCharList(result.cards);
        setLinks(result.links);
        setDeletedCard(result.deletedCard);
        setNpcUndo(result.undo);
    }

    function dismissUndo() {
        if (conflict) return;
        pendingFocus.current = 'scry';

        setDeletedCard(null);
        setNpcUndo(undefined);

        setAnnouncement('Undo dismissed.');
    }
    function banishAll() {
        if (conflict || banishing || pwa.applying || charList.length < 2) {
            return;
        }

        const count = charList.length;
        const recoveryPending = deletedCard !== null;

        const confirmation =
            `Banish all ${count} NPCs` +
            (recoveryPending ? ', plus the NPC awaiting Revivify' : '') +
            '? This cannot be undone.';

        if (!window.confirm(confirmation)) return;

        if (saveCollection() === 'conflict') return;

        pendingFocus.current = 'scry';

        scryButtonRef.current?.focus({
            preventScroll: true
        });

        setRevealingIds([]);

        if (motionEnabled) {
            setBanishingCards(charList);
        }

        setCharList([]);
        setDeletedCard(null);
        setLinks([]);
        setNpcUndo(undefined);
        dismissRecoveryNotice();

        setAnnouncement('All NPCs banished.');

        recordDiagnostic('collection-banished', {
            cards: count,
            recoveryPending,
            nextId: nextId.current
        });
    }

    function finishBanish(cardId: number) {
        setBanishingCards(previous => previous.filter(card => card.id !== cardId));
    }

    function requestUpdate() {
        if (!pwa.online || pwa.applying || conflict || banishing) return;

        const result = saveCollection();

        if (result === 'conflict') return;

        if (
            result === 'unsaved' &&
            !window.confirm(
                'Session saving is unavailable. ' +
                    'Updating may clear your current characters. ' +
                    'Continue?'
            )
        ) {
            return;
        }

        void applyAvailableUpdate();
    }

    return (
        <main className="main">
            <header className="encounter-header">
                <div className="brand-plaque">
                    <div className="brand-identity">
                        <img
                            src={AppLogo}
                            alt="Theatrical comedy and drama mask"
                            className="brand-logo"
                        />

                        <div className="brand-wordmark">
                            <h1 className="brand-title" aria-label="NPCinator">
                                <BrandInitials />
                                <span className="brand-suffix">inator</span>
                            </h1>

                            <p className="brand-tagline">Strangers in Fiction</p>
                        </div>
                    </div>
                </div>
                <form className="encounter-form" onSubmit={generateNewChar}>
                    <div className="encounter-controls">
                        <div className="encounter-intro">
                            <p className="encounter-prompt" aria-live="polite">
                                {encounterPrompts[charType] ?? encounterPrompts.Character}
                            </p>

                            {charList.length >= 2 && (
                                <button
                                    type="button"
                                    className="banish-button"
                                    onClick={banishAll}
                                    disabled={Boolean(conflict) || banishing || pwa.applying}
                                    title="Clear the entire NPC collection"
                                >
                                    Banish All
                                </button>
                            )}
                            <SourcebookFilter
                                selected={selectedBooks}
                                onApply={books => {
                                    setSelectedBooks(books);
                                    saveSourcebooks(books);
                                }}
                            />
                        </div>

                        <select
                            id="charlist"
                            className="encounter-select"
                            aria-label="Character type"
                            value={charType}
                            disabled={Boolean(conflict) || banishing || pwa.applying}
                            onPointerDown={event => {
                                event.currentTarget.focus({
                                    preventScroll: true
                                });
                            }}
                            onChange={event => setCharType(event.target.value)}
                        >
                            {characterTypes.map(type => (
                                <option key={type} value={type}>
                                    {type}
                                </option>
                            ))}
                        </select>
                        <button
                            type="submit"
                            className="scry-button"
                            ref={scryButtonRef}
                            disabled={Boolean(conflict) || banishing || pwa.applying}
                            autoFocus
                        >
                            {' '}
                            <ScryIcon />
                            <span>Scry</span>
                        </button>

                        {deletedCard && (
                            <div className="undo-notification">
                                <button
                                    type="button"
                                    className="undo-button"
                                    ref={undoButtonRef}
                                    onClick={undoDelete}
                                    disabled={Boolean(conflict)}

                                    aria-label={`Revivify ${deletedCard.firstName || cardDisplayName(deletedCard)} — ${npcUndo?.replacedId === undefined ? 'undo deletion of' : 'undo linked NPC swap for'} ${cardDisplayName(deletedCard)}`}
                                    title={
                                        npcUndo?.replacedId === undefined
                                            ? `Undo deletion of ${cardDisplayName(deletedCard)}`
                                            : `Restore ${cardDisplayName(deletedCard)} and swap out the current NPC`
                                    }
                                >
                                    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                                        <path d="M9 14 4 9l5-5" />
                                        <path d="M4 9h10a6 6 0 0 1 0 12h-3" />
                                    </svg>
                                    <span>Revivify</span>
                                </button>

                                <span className="undo-name">
                                    {deletedCard.firstName || cardDisplayName(deletedCard)}
                                </span>

                                <button
                                    type="button"
                                    className="undo-dismiss"
                                    aria-label={`Dismiss recovery of ${cardDisplayName(deletedCard)}`}
                                    onClick={dismissUndo}
                                    disabled={Boolean(conflict)}
                                >
                                    ×
                                </button>
                            </div>
                        )}
                        <label
                            className="motion-preference"
                            title={
                                systemReduced
                                    ? 'Reduced motion is enabled on your device'
                                    : 'Disable the scrying reveal animation'
                            }
                        >
                            <input
                                type="checkbox"
                                checked={beStill || systemReduced}
                                disabled={systemReduced}
                                onChange={event => setBeStill(event.target.checked)}
                                aria-label="Be still! Disable reveal animation"
                            />
                            <span>Be still!</span>
                        </label>
                    </div>
                </form>

                {pwa.available && (
                    <div className="update-notification">
                        <button
                            type="button"
                            className="update-button"
                            onClick={requestUpdate}
                            disabled={!pwa.online || pwa.applying || Boolean(conflict) || banishing}
                            title="Install the latest version of NPCinator"
                        >
                            {pwa.applying ? 'Updating…' : 'Update available'}
                        </button>

                        <p role="status">
                            {pwa.applying
                                ? pwa.message
                                : !pwa.online
                                  ? 'Reconnect to install the update.'
                                  : pwa.error ||
                                    'Install the update when you are ready. Copy important characters before updating.'}{' '}
                        </p>
                    </div>
                )}
            </header>

            <CollectionRecoveryNotice
                notice={recoveryNotice}
                conflict={conflict}
                currentCount={charList.length}
                currentRevivify={deletedCard !== null}
                currentFirstName={
                    charList[0] && (charList[0].firstName || cardDisplayName(charList[0]))
                }
                currentRevivifyName={
                    deletedCard ? deletedCard.firstName || cardDisplayName(deletedCard) : undefined
                }
                onDismiss={dismissRecoveryNotice}
                onResolve={choice => {
                    setRevealingIds([]);
                    resolveConflict(choice);
                }}
            />

            {storageWarning && (
                <p className="storage-warning" role="status">
                    {storageWarning}
                </p>
            )}
            <div className="visually-hidden" role="status" aria-atomic="true" id="npc-announcement">
                {announcement}
            </div>

            <div id="CardList" className="cardlist">
                {charList.map(card => (
                    <CharCard
                        key={card.id}
                        char={card}
                        relationships={relationshipsFor(card)}
                        justRestored={restoredCardId === card.id}
                        onDeleteBlur={() => setRestoredCardId(null)}
                        mutationsDisabled={Boolean(conflict)}

                        reveal={motionEnabled && revealingIds.includes(card.id)}
                        onRevealComplete={() => finishReveal(card.id)}
                        onReroll={field => rerollField(card.id, field)}
                        onDelete={() => deleteCharacter(card.id)}
                    />
                ))}
                {banishingCards.map(card => (
                    <CharCard
                        key={card.id}
                        char={card}
                        mutationsDisabled
                        banishing
                        onRevealComplete={() => finishBanish(card.id)}
                        onReroll={() => {}}
                        onDelete={() => {}}
                    />
                ))}
            </div>
        </main>
    );
}
