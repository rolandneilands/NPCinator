import type { Card } from './models/Card';
import type { PatronEntry } from './models/DataEntry';
import { alignmentGroup } from './patronSelection';

type Target = 'npc' | 'party' | 'patron';
export type RelationshipTarget = Target;
type Profile = 'ordinary' | 'hostile' | 'villain' | 'follower';

interface Hook {
    field: 'goal' | 'challenge';
    entry: string;
    roles: [string, string];
    lines: [string, string];
    profile: Profile;
    prompt?: string;
    party?: string;
    patron?: [string, string];
}

const hooks: Record<string, Hook> = {
    'overdue-debt': {
        field: 'challenge',
        entry: 'have an overdue debt',
        roles: ['debtor', 'creditor'],
        profile: 'ordinary',
        lines: ['Owes an overdue debt to {other}.', 'Is owed an overdue debt by {other}.'],
        party: 'Owes you a favour and asks for one more day to repay it.',
        patron: [
            'Owes {patron} a debt. {other} has come to collect.',
            'Collects a debt from {other} on behalf of {patron}.'
        ]
    },
    'large-debt': {
        field: 'challenge',
        entry: 'are in a large amount of debt',
        roles: ['debtor', 'creditor'],
        profile: 'ordinary',
        lines: ['Owes a substantial debt to {other}.', 'Holds a substantial debt against {other}.'],
        patron: [
            'Owes {patron} a substantial debt. {other} carries the terms.',
            'Carries the terms of {other}’s debt to {patron}.'
        ]
    },
    spy: {
        field: 'challenge',
        entry: 'are really a spy',
        roles: ['spy', 'spymaster'],
        profile: 'ordinary',
        lines: ['Secretly reports to {other}.', 'Receives covert reports from {other}.'],
        patron: [
            'Spies for {patron}, passing reports through {other}.',
            'Handles {other}’s covert reports for {patron}.'
        ]
    },
    banished: {
        field: 'challenge',
        entry: 'were banished from their home',
        roles: ['exile', 'enforcer'],
        profile: 'hostile',
        lines: ['Was driven from home by {other}.', 'Drove {other} from their home.'],
        patron: [
            'Was driven from home by {other}, acting for {patron}.',
            'Drove {other} into exile on behalf of {patron}.'
        ]
    },
    cursed: {
        field: 'challenge',
        entry: 'are cursed',
        roles: ['cursed NPC', 'caster'],
        profile: 'hostile',
        lines: ['Bears a curse laid by {other}.', 'Laid a curse upon {other}.'],
        patron: [
            'Bears a curse laid by {other} in the name of {patron}.',
            'Laid a curse upon {other} in the name of {patron}.'
        ]
    },
    followed: {
        field: 'challenge',
        entry: 'are being followed',
        roles: ['subject', 'pursuer'],
        profile: 'ordinary',
        lines: ['Has noticed {other} following them.', 'Is following {other} discreetly.'],
        party: 'Mistakes one of you for the person who has been following them.'
    },
    'secret-affair': {
        field: 'challenge',
        entry: 'are having an affair',
        roles: ['lover', 'lover'],
        profile: 'ordinary',
        prompt: 'Scry their secret lover?',
        lines: [
            'Is carrying on a secret affair with {other}.',
            'Is secretly seeing {other} and wants the affair kept quiet.'
        ]
    },
    'love-rival': {
        field: 'goal',
        entry: "sabotaging the rival for their lover's affection",
        roles: ['schemer', 'romantic rival'],
        profile: 'ordinary',
        lines: [
            'Is trying to sabotage {other}, a rival for their lover’s affection.',
            'Is competing with {other} for the same person’s affection.'
        ]
    },
    'watcher-at-a-distance': {
        field: 'challenge',
        entry: 'are being watched discreetly from a distance',
        roles: ['subject', 'watcher'],
        profile: 'ordinary',
        prompt: 'Scry who’s watching them?',
        lines: [
            'Is being observed discreetly by {other}.',
            'Is keeping {other} under discreet observation.'
        ],
        party: 'Thinks someone in your party has been keeping an eye on them.'
    },
    'shadow-watcher': {
        field: 'challenge',
        entry: 'are being watched from the shadows',
        roles: ['subject', 'hidden watcher'],
        profile: 'hostile',
        prompt: 'Scry who’s in the shadows?',
        lines: [
            'Is being watched from the shadows by {other}.',
            'Is watching {other} from the shadows.'
        ]
    },
    'magical-watcher': {
        field: 'challenge',
        entry: 'are being scryed on',
        roles: ['subject', 'spellcaster'],
        profile: 'hostile',
        prompt: 'Scry who’s been spying on them?',
        lines: [
            'Is being watched through magic by {other}.',
            'Has been secretly scrying on {other}.'
        ],
        patron: [
            'Is being watched through magic by {other}, an agent of {patron}.',
            'Has been scrying on {other} on behalf of {patron}.'
        ]
    },
    'burglar-pursuit': {
        field: 'goal',
        entry: 'trying to apprehend a burglar',
        roles: ['pursuer', 'burglar'],
        profile: 'hostile',
        lines: [
            'Is trying to apprehend {other} for a burglary.',
            'Is keeping a low profile while {other} investigates a burglary.'
        ],
        party: 'Believes one of you was the burglar and wants to hear your side of the story.'
    },
    'kidnapped-heir': {
        field: 'challenge',
        entry: 'are a kidnapped heir',
        roles: ['heir', 'kidnapper'],
        profile: 'villain',
        lines: [
            'Is an heir being held by {other}.',
            'Is holding {other}, the heir, to press a claim of their own.'
        ]
    },
    'kidnapped-spouse': {
        field: 'goal',
        entry: 'rescuing their kidnapped spouse',
        roles: ['rescuer', 'kidnapper'],
        profile: 'villain',
        lines: [
            'Is trying to rescue their spouse from {other}.',
            'Is holding {other}’s spouse and waiting for an answer to their demands.'
        ]
    },
    'kidnap-rescue': {
        field: 'goal',
        entry: 'trying to rescue a kidnappee',
        roles: ['rescuer', 'kidnapper'],
        profile: 'villain',
        lines: [
            'Is trying to rescue a captive held by {other}.',
            'Is holding a captive and knows {other} is looking for them.'
        ]
    },
    'kidnapped-child': {
        field: 'challenge',
        entry: 'are searching for their kidnapped child',
        roles: ['parent', 'kidnapper'],
        profile: 'villain',
        lines: ['Is searching for the child taken by {other}.', 'Has taken {other}’s child.']
    },
    'false-treason': {
        field: 'goal',
        entry: 'seeking to clear their name against treasonous fabrications',
        roles: ['accused NPC', 'fabricator'],
        profile: 'hostile',
        lines: [
            'Seeks to clear their name after {other} fabricated a charge of treason.',
            'Fabricated a charge of treason against {other}.'
        ]
    },
    'father-duel': {
        field: 'challenge',
        entry: 'believe they know who killed their father and demand a duel',
        roles: ['challenger', 'suspect'],
        profile: 'ordinary',
        lines: [
            'Believes {other} killed their father and demands a duel.',
            'Has been accused of murder by {other}.'
        ],
        party: 'Believes one of you killed their father and demands a duel.'
    },
    'missing-seal': {
        field: 'challenge',
        entry: 'claim to know who stole the abbey’s seal',
        roles: ['accuser', 'suspect'],
        profile: 'ordinary',
        lines: [
            'Claims {other} stole the abbey’s seal and can describe its hiding place.',
            'Has been accused of stealing the abbey’s seal by {other}.'
        ],
        party: 'Claims one of you stole the abbey’s seal and can describe its hiding place.'
    },
    'ferry-fire': {
        field: 'challenge',
        entry: 'are certain they recognised someone at the ferry fire',
        roles: ['witness', 'suspect'],
        profile: 'ordinary',
        lines: [
            'Insists they saw {other} leaving the ferry just before the fire.',
            'Was named by {other} as a suspect in the ferry fire.'
        ],
        party: 'Insists they saw one of you leaving the ferry just before the fire.'
    },
    'nobles-escort': {
        field: 'goal',
        entry: 'hiring mercenaries to escort a local noble',
        roles: ['recruiter', 'noble'],
        profile: 'ordinary',
        lines: [
            'Is hiring a mercenary escort for {other}.',
            'Has asked {other} to hire an escort for a journey.'
        ],
        party: 'Offers to hire you to escort a local noble.'
    },
    'pinned-doll': {
        field: 'challenge',
        entry: 'feel every pin pushed into a doll made in their likeness',
        roles: ['cursed NPC', 'curse-weaver'],
        profile: 'hostile',
        prompt: 'Scry whoever is pinning the doll?',
        lines: [
            'Feels every pin that {other} pushes into a doll made in their likeness.',
            'Torments {other} with a doll made in their likeness.'
        ]
    },
    'bridge-toll': {
        field: 'goal',
        entry: 'collecting the bridge toll',
        roles: ['toll collector', 'local grandee'],
        profile: 'ordinary',
        prompt: 'Scry who gets the toll?',
        lines: [
            'Collects the bridge toll on behalf of {other}.',
            'Receives the bridge toll from {other}.'
        ]
    },
    'ransom-delivery': {
        field: 'goal',
        entry: 'delivering a ransom',
        roles: ['courier', 'ransom broker'],
        profile: 'ordinary',
        lines: ['Is carrying a ransom to {other}.', 'Is expecting {other} to arrive with a ransom.']
    },
    'false-ledger': {
        field: 'goal',
        entry: 'planting evidence in a missing payroll ledger',
        roles: ['forger', 'scapegoat'],
        profile: 'ordinary',
        lines: [
            'Is planting evidence to blame {other} for the missing payroll.',
            'Is being framed for the missing payroll by {other}.'
        ],
        party: 'Is planting evidence to blame one of you for the missing payroll.'
    }
};

export interface NpcLink {
    hookId: string;
    sourceId: number;
    counterpartId: number;
    patron?: PatronEntry;
}

export function getHook(hookId: string): Hook | undefined {
    return Object.hasOwn(hooks, hookId) ? hooks[hookId] : undefined;
}

export function hookForCard(card: Card) {
    for (const field of ['challenge', 'goal'] as const) {
        const match = Object.entries(hooks).find(
            ([, hook]) => hook.field === field && hook.entry === card[field].text
        );
        if (match) return { id: match[0], hook: match[1] };
    }
    return undefined;
}

export function rollRelationshipTarget(card: Card, random = Math.random): Card {
    const offer = hookForCard(card);
    if (!offer) {
        const { relationshipTarget: _target, ...unlinked } = card;
        return unlinked;
    }

    const roll = random();
    const relationshipTarget =
        offer.hook.party && roll < 0.2
            ? 'party'
            : offer.hook.patron && roll >= 0.75
              ? 'patron'
              : 'npc';
    return { ...card, relationshipTarget };
}

const profiles: Record<Profile, ReadonlyArray<readonly [string, number]>> = {
    ordinary: [
        ['Character', 7],
        ['Hero', 1],
        ['Sidekick', 1],
        ['Lackey', 1]
    ],
    hostile: [
        ['Villain', 5],
        ['Lackey', 3],
        ['Character', 2]
    ],
    villain: [['Villain', 1]],
    follower: [
        ['Lackey', 5],
        ['Sidekick', 4],
        ['Character', 1]
    ]
};

export function linkedCharacterType(link: NpcLink, sourceSide: boolean, random = Math.random) {
    const patronSide = !sourceSide && link.patron;
    const profile = sourceSide ? 'ordinary' : patronSide ? 'follower' : hooks[link.hookId].profile;
    const options = profiles[profile].map(([type, weight]) => {
        const alignment = patronSide ? alignmentGroup(patronSide) : 'unknown';
        const favouredFollower =
            (alignment === 'good' && type === 'Sidekick') ||
            (alignment === 'evil' && type === 'Lackey');
        return { type, weight: favouredFollower ? weight * 2 : weight };
    });
    let roll = random() * options.reduce((sum, option) => sum + option.weight, 0);
    return options.find(({ weight }) => (roll -= weight) < 0)?.type ?? options.at(-1)!.type;
}

export function includesCard(link: NpcLink, id: number): boolean {
    return link.sourceId === id || link.counterpartId === id;
}

export function linkSide(link: NpcLink, id: number) {
    const sourceSide = link.sourceId === id;
    return { sourceSide, otherId: sourceSide ? link.counterpartId : link.sourceId };
}

export function linkPresentation(link: NpcLink, id: number) {
    const { sourceSide, otherId } = linkSide(link, id);
    const hook = hooks[link.hookId];
    const index = sourceSide ? 0 : 1;
    const line = (link.patron && hook.patron ? hook.patron : hook.lines)[index];
    const [before, after] = line.replace('{patron}', link.patron?.text ?? '').split('{other}');
    return {
        otherId,
        before,
        after,
        role: link.patron && sourceSide ? 'agent' : hook.roles[1 - index]
    };
}
