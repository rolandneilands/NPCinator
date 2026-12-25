import type { Card } from './models/Card';
import type { PatronEntry } from './models/DataEntry';
import { alignmentGroup } from './patronSelection';

type Target = 'npc' | 'party' | 'patron';
export type RelationshipTarget = Target;
type Profile = 'ordinary' | 'hostile' | 'villain' | 'follower';
type RelationshipLines = [string, string];

interface ExtraRole {
    role: string;
    lines: RelationshipLines;
    prompt?: string;
    profile?: Profile;
}

function captive(role: string, lines: RelationshipLines): ExtraRole {
    return { role, lines };
}

interface Hook {
    field: 'goal' | 'challenge' | 'background';
    entry: string;
    aliases?: string[];
    roles: [string, string];
    lines: RelationshipLines;
    captivity?: ExtraRole;
    scene?: {
        secondary: ExtraRole;
        connection?: RelationshipLines;
        third?: ExtraRole;
        thirdConnection?: RelationshipLines;
        thirdConnectsTo?: 'primary' | 'secondary';
    };
    profile: Profile;
    familySurnameRole?: IncidentRole;
    prompt?: string;
    party?: string;
    patron?: RelationshipLines;
}

const hooks: Record<string, Hook> = {
    'prisoner-exchange': {
        field: 'goal',
        entry: 'conducting a prisoner exchange',
        roles: ['negotiator', 'prisoner'],
        profile: 'ordinary',
        prompt: 'Scry a prisoner?',
        scene: {
            secondary: {
                role: 'second prisoner',
                prompt: 'Scry the other prisoner?',
                lines: [
                    'Is arranging for {other} to be released as part of an exchange.',
                    'Is awaiting release in an exchange arranged by {other}.'
                ]
            },
            connection: [
                'Is due to be released in exchange for {other}.',
                'Is due to be released in exchange for {other}.'
            ]
        },
        lines: [
            'Is negotiating for the release of {other}.',
            'Is a prisoner whose release {other} is negotiating.'
        ]
    },
    'acts-through-others': {
        field: 'challenge',
        entry: 'will only act against enemies through others',
        roles: ['schemer', 'intermediary'],
        profile: 'follower',
        prompt: 'Scry who acts for them?',
        scene: {
            secondary: {
                role: 'enemy',
                prompt: 'Scry their enemy?',
                lines: [
                    'Acts against their enemy {other} only through intermediaries.',
                    'Has become a target of {other}, who acts through intermediaries.'
                ]
            },
            connection: [
                'Has been sent to act against {other}.',
                'Is being targeted by {other}, who is acting for someone else.'
            ]
        },
        lines: [
            'Relies on {other} to act against their enemies.',
            'Acts on behalf of {other} against their enemies.'
        ]
    },
    'resisting-mind-control': {
        field: 'challenge',
        entry: 'are fighting against mind-control',
        roles: ['resisting NPC', 'controller'],
        profile: 'hostile',
        prompt: 'Scry who’s trying to control them?',
        lines: [
            'Is fighting the influence of {other}.',
            'Is trying to control {other}, who is resisting.'
        ]
    },
    'under-mind-control': {
        field: 'challenge',
        entry: 'are completely under mind-control',
        roles: ['controlled NPC', 'controller'],
        profile: 'hostile',
        prompt: 'Scry who’s controlling them?',
        lines: [
            'Is under the mental control of {other}.',
            'Is exercising mental control over {other}.'
        ]
    },
    'important-message': {
        field: 'goal',
        entry: 'carrying an important message',
        roles: ['messenger', 'recipient'],
        profile: 'ordinary',
        prompt: 'Scry who the message is for?',
        scene: {
            secondary: {
                role: 'sender',
                prompt: 'Scry who sent the message?',
                lines: [
                    'Is carrying an important message sent by {other}.',
                    'Has entrusted an important message to {other}.'
                ]
            },
            connection: [
                'Is the intended recipient of a message from {other}.',
                'Sent an important message to {other}.'
            ]
        },
        lines: [
            'Is carrying an important message for {other}.',
            'Is the intended recipient of an important message carried by {other}.'
        ]
    },
    'unrequited-love': {
        field: 'challenge',
        entry: 'are in unrequited love',
        roles: ['admirer', 'uninterested beloved'],
        profile: 'ordinary',
        prompt: 'Scry who they love?',
        lines: [
            'Loves {other}, who does not return their feelings.',
            'Has the affection of {other} and does not feel the same way.'
        ]
    },
    'scalped-enemy': {
        field: 'goal',
        entry: 'scalping an enemy',
        roles: ['attacker', 'enemy'],
        profile: 'ordinary',
        prompt: 'Scry the enemy?',
        lines: ['Has attacked their enemy {other}.', 'Was attacked by their enemy {other}.']
    },
    'arranged-marriage-escape': {
        field: 'goal',
        entry: 'escaping an arranged marriage',
        roles: ['runaway', 'intended spouse'],
        profile: 'ordinary',
        prompt: 'Scry their intended spouse?',
        scene: {
            secondary: {
                role: 'matchmaker',
                lines: [
                    'Is fleeing a marriage arranged by {other}.',
                    'Arranged the match that {other} is trying to escape.'
                ]
            },
            connection: [
                'Was promised a marriage by {other}.',
                'Helped arrange a marriage for {other}.'
            ]
        },
        lines: [
            'Is trying to escape a marriage arranged with {other}.',
            'Had a marriage arranged with {other}, who has fled.'
        ]
    },
    'arranged-marriage-meeting': {
        field: 'goal',
        entry: 'entering an arranged marriage, sight unseen',
        roles: ['betrothed', 'intended spouse'],
        profile: 'ordinary',
        prompt: 'Scry their intended spouse?',
        scene: {
            secondary: {
                role: 'matchmaker',
                lines: [
                    'Has agreed to a match arranged by {other}.',
                    'Arranged a match for {other} without introducing the pair.'
                ]
            },
            connection: [
                'Was introduced to the idea of the match by {other}.',
                'Helped arrange a marriage for {other}.'
            ]
        },
        lines: [
            'Is betrothed to {other}, whom they have yet to meet.',
            'Is betrothed to {other} and has yet to meet them.'
        ]
    },
    'covert-revenge': {
        field: 'goal',
        entry: 'acting friendly while their agents take covert revenge',
        roles: ['schemer', 'agent'],
        profile: 'hostile',
        prompt: 'Scry an agent?',
        scene: {
            secondary: {
                role: 'target',
                lines: [
                    'Is keeping up friendly appearances with {other}.',
                    'Is unaware that {other} is plotting revenge against them.'
                ]
            },
            third: {
                role: 'second agent',
                profile: 'hostile',
                prompt: 'Scry another agent?',
                lines: [
                    'Has quietly enlisted {other} in their revenge.',
                    'Is helping {other} carry out a covert reprisal.'
                ]
            },
            connection: [
                'Is secretly acting against {other}.',
                'Is the target of a plot involving {other}.'
            ],
            thirdConnection: [
                'Is helping to secretly take revenge on {other}.',
                'Is in the sights of {other}.'
            ]
        },
        lines: [
            'Is relying on {other} to carry out a discreet reprisal.',
            'Is acting secretly on behalf of {other}.'
        ]
    },
    'rampaging-against-tyrants': {
        field: 'goal',
        entry: 'rampaging against the tyrants',
        roles: ['rebel', 'tyrant'],
        profile: 'villain',
        prompt: 'Scry a tyrant?',
        scene: {
            secondary: {
                role: 'second tyrant',
                profile: 'villain',
                prompt: 'Scry another tyrant?',
                lines: [
                    'Is also taking the fight to {other}.',
                    'Has drawn the fury of the rebel {other}.'
                ]
            }
        },
        lines: [
            'Is taking the fight to the tyrant {other}.',
            'Is facing an uprising led by {other}.'
        ]
    },
    'rebellion-leaders': {
        field: 'goal',
        entry: 'looking for the leaders of a rebellion',
        roles: ['seeker', 'rebel leader'],
        profile: 'ordinary',
        prompt: 'Scry a rebel leader?',
        scene: {
            secondary: {
                role: 'second rebel leader',
                prompt: 'Scry another rebel leader?',
                lines: [
                    'Is also searching for the rebel leader {other}.',
                    'Is one of the rebel leaders {other} is looking for.'
                ]
            },
            connection: [
                'Shares leadership of the rebellion with {other}.',
                'Helps lead the same rebellion as {other}.'
            ]
        },
        lines: [
            'Is looking for the rebel leader {other}.',
            'Is a rebel leader being sought by {other}.'
        ]
    },
    'were-creature-pack': {
        field: 'goal',
        entry: 'biting themselves a pack of were-creatures',
        roles: ['pack founder', 'pack member'],
        profile: 'ordinary',
        prompt: 'Scry a pack member?',
        scene: {
            secondary: {
                role: 'second pack member',
                prompt: 'Scry another pack member?',
                lines: [
                    'Has also drawn {other} into their were-creature pack.',
                    'Is becoming a were-creature and has been drawn into {other}’s pack.'
                ]
            },
            connection: [
                'Runs in the same pack as {other}.',
                'Belongs to the same pack as {other}.'
            ]
        },
        lines: [
            'Is building a pack of were-creatures and has brought {other} into it.',
            'Is becoming a were-creature and belongs to {other}’s pack.'
        ]
    },
    'were-creature-scratch': {
        field: 'challenge',
        entry: 'were recently scratched by a were creature',
        roles: ['scratched NPC', 'were-creature'],
        profile: 'ordinary',
        prompt: 'Scry the were-creature?',
        lines: [
            'Was recently scratched by the were-creature {other}.',
            'Scratched {other} in a recent encounter.'
        ]
    },
    'business-partner': {
        field: 'goal',
        entry: 'looking for their business partner',
        roles: ['business partner', 'business partner'],
        profile: 'ordinary',
        prompt: 'Scry their business partner?',
        lines: [
            'Is looking for their business partner {other}.',
            'Is in business with {other}, who is looking for them.'
        ]
    },
    'marriage-match': {
        field: 'goal',
        entry: 'marrying into money',
        aliases: ['marrying for a title', 'marrying for power'],
        roles: ['suitor', 'prospective spouse'],
        profile: 'ordinary',
        prompt: 'Scry who they plan to marry?',
        lines: ['Is planning to marry {other}.', 'Is considering a marriage with {other}.']
    },
    'royal-spouse': {
        field: 'background',
        entry: 'a royal spouse',
        roles: ['royal spouse', 'spouse'],
        profile: 'ordinary',
        lines: ['Married {other}, a member of the royal household.', 'Is married to {other}.']
    },
    'royal-betrothed': {
        field: 'background',
        entry: 'a royal betrothed',
        roles: ['betrothed', 'royal betrothed'],
        profile: 'ordinary',
        prompt: 'Scry who they’re betrothed to?',
        lines: ['Is betrothed to {other} of the royal household.', 'Is betrothed to {other}.']
    },
    'interrupted-affair': {
        field: 'challenge',
        entry: "were just ejected from a lover's chamber by the cuckolded spouse",
        roles: ['visitor', 'angry spouse'],
        profile: 'ordinary',
        prompt: 'Scry the spouse who caught them?',
        scene: {
            secondary: {
                role: 'lover',
                lines: [
                    'Was visiting their lover {other} when they were interrupted.',
                    'Was with {other} when their spouse arrived.'
                ]
            },
            connection: [
                'Interrupted their spouse {other} in a private meeting.',
                'Was found in a private meeting by their spouse {other}.'
            ]
        },
        lines: [
            'Was thrown out of their lover’s chamber by {other}.',
            'Threw {other} out of their spouse’s chamber.'
        ]
    },
    'threat-delivery': {
        field: 'goal',
        entry: 'delivering a threat',
        roles: ['messenger', 'recipient'],
        profile: 'ordinary',
        prompt: 'Scry who they’re threatening?',
        lines: [
            'Is carrying a threat meant for {other}.',
            'Is the intended recipient of a threat carried by {other}.'
        ]
    },
    'stalker-rival': {
        field: 'goal',
        entry: 'sending an invisible stalker to kill a rival',
        roles: ['schemer', 'rival'],
        profile: 'ordinary',
        prompt: 'Scry the rival?',
        lines: [
            'Sent an invisible stalker after their rival {other}.',
            'Has been targeted by their rival {other}.'
        ]
    },
    'obedient-servant': {
        field: 'challenge',
        entry: 'blindly follow the word of their master',
        roles: ['follower', 'master'],
        profile: 'ordinary',
        lines: [
            'Follows {other}’s orders without question.',
            'Gives orders that {other} follows without question.'
        ]
    },
    'over-the-merchant': {
        field: 'goal',
        entry: 'standing over a merchant',
        roles: ['figure standing over them', 'merchant'],
        profile: 'ordinary',
        prompt: 'Scry the merchant?',
        lines: [
            'Is standing over the merchant {other}.',
            'Is the merchant {other} is standing over.'
        ]
    },
    'spy-disinformation': {
        field: 'goal',
        entry: 'trying to feed disinformation to a spy',
        roles: ['source', 'spy'],
        profile: 'ordinary',
        prompt: 'Scry the spy?',
        lines: [
            'Is trying to pass false information to {other}.',
            'Has been approached by {other} with a tip of uncertain reliability.'
        ]
    },
    'campfire-captive': {
        field: 'goal',
        entry: 'about to cook someone over a campfire',
        roles: ['captor', 'captive'],
        profile: 'ordinary',
        prompt: 'Scry the captive?',
        lines: [
            'Is threatening to cook {other} over a campfire.',
            'Is being held by {other} and needs rescuing.'
        ]
    },
    'blamed-victim': {
        field: 'goal',
        entry: 'blaming a victim',
        roles: ['accuser', 'victim'],
        profile: 'ordinary',
        prompt: 'Scry who they’re blaming?',
        lines: [
            'Is blaming {other} for what happened to them.',
            'Was harmed and is now being blamed for it by {other}.'
        ]
    },
    'plague-burials': {
        field: 'goal',
        entry: 'burning plague victims',
        roles: ['funeral worker', 'plague victim'],
        profile: 'ordinary',
        prompt: 'Scry a plague victim?',
        scene: {
            secondary: {
                role: 'second plague victim',
                prompt: 'Scry another plague victim?',
                lines: [
                    'Is preparing the remains of {other} for funeral rites.',
                    'Died in the outbreak. {other} is preparing their funeral rites.'
                ]
            }
        },
        lines: [
            'Is preparing the remains of {other}, who died in the outbreak.',
            'Died in the outbreak. {other} is tending to their remains.'
        ]
    },
    'plague-transport': {
        field: 'goal',
        entry: 'carting plague victims',
        roles: ['cart driver', 'plague victim'],
        profile: 'ordinary',
        prompt: 'Scry a plague victim?',
        scene: {
            secondary: {
                role: 'second plague victim',
                prompt: 'Scry another plague victim?',
                lines: [
                    'Is transporting {other}, who was struck by the plague.',
                    'Was struck by the plague and is being transported by {other}.'
                ]
            }
        },
        lines: [
            'Is transporting {other}, who was struck by the plague.',
            'Was struck by the plague and is being transported by {other}.'
        ]
    },
    'hidden-victims': {
        field: 'goal',
        entry: 'quietly killing and disposing of victims without being detected',
        roles: ['killer', 'victim'],
        profile: 'ordinary',
        prompt: 'Scry a victim?',
        scene: {
            secondary: {
                role: 'second victim',
                prompt: 'Scry another victim?',
                lines: [
                    'Is concealing their involvement in {other}’s death.',
                    'Was another victim of {other} and is now deceased.'
                ]
            }
        },
        lines: [
            'Is concealing their involvement in {other}’s death.',
            'Is deceased. Their death is being covered up by {other}.'
        ]
    },
    'late-lover': {
        field: 'goal',
        entry: 'raising their dead lover',
        roles: ['mourner', 'late lover'],
        profile: 'ordinary',
        prompt: 'Scry their late lover?',
        lines: [
            'Is trying to bring {other}, their late lover, back from the dead.',
            'Is deceased. In life they were the lover of {other}, who hopes to bring them back.'
        ]
    },
    'late-child': {
        field: 'goal',
        entry: 'raising their dead child',
        roles: ['parent', 'late child'],
        familySurnameRole: 'primary',
        profile: 'ordinary',
        prompt: 'Scry their late child?',
        lines: [
            'Is trying to bring their late child, {other}, back from the dead.',
            'Is deceased. Their parent {other} is trying to bring them back.'
        ]
    },
    'suspect-search': {
        field: 'goal',
        entry: 'looking for suspects matching a description',
        aliases: ['looking for any suspect at a scene'],
        roles: ['investigator', 'suspect'],
        profile: 'ordinary',
        prompt: 'Scry a suspect?',
        lines: [
            'Wants to question {other} about the incident.',
            'Has drawn {other}’s attention as someone to question about the incident.'
        ],
        party: 'Thinks a description from the scene might fit one of you and asks for your account.'
    },
    'framed-outsider': {
        field: 'goal',
        entry: 'looking for any outsider to frame as a suspect',
        roles: ['schemer', 'scapegoat'],
        profile: 'ordinary',
        prompt: 'Scry who they plan to frame?',
        lines: [
            'Plans to pin the blame on the outsider {other}.',
            'Is being set up to take the blame by {other}.'
        ],
        party: 'Is looking for a way to pin the blame on one of you.'
    },
    'alibi-search': {
        field: 'goal',
        entry: 'looking for an alibi',
        roles: ['suspect', 'alibi witness'],
        profile: 'ordinary',
        prompt: 'Scry who might vouch for them?',
        lines: [
            'Hopes {other} can vouch for their whereabouts.',
            'May be able to account for where {other} was at the time.'
        ]
    },
    'alibi-check': {
        field: 'goal',
        entry: 'confirming an alibi',
        roles: ['investigator', 'person with an alibi'],
        profile: 'ordinary',
        prompt: 'Scry whose alibi they’re checking?',
        lines: [
            'Is checking whether {other}’s alibi holds up.',
            'Has given {other} an alibi to verify.'
        ]
    },
    'foul-play': {
        field: 'goal',
        entry: 'investigating evidence of foul play',
        roles: ['investigator', 'person of interest'],
        profile: 'ordinary',
        prompt: 'Scry who the evidence points to?',
        lines: [
            'Has found evidence that may connect {other} to a suspicious incident.',
            'May be connected to the incident that {other} is investigating.'
        ]
    },
    'murder-pursuit': {
        field: 'goal',
        entry: 'trying to apprehend a murderer',
        roles: ['pursuer', 'suspected killer'],
        profile: 'hostile',
        prompt: 'Scry the suspected killer?',
        scene: {
            secondary: {
                role: 'victim',
                lines: [
                    'Is seeking answers about the death of {other}.',
                    'Is deceased. {other} is investigating their death.'
                ]
            },
            connection: [
                'Is suspected of killing {other}.',
                'Is deceased. {other} is suspected of involvement in their death.'
            ]
        },
        lines: [
            'Is pursuing {other}, a suspect in a killing.',
            'Is being sought for questioning by {other}.'
        ]
    },
    'recent-robbery': {
        field: 'challenge',
        entry: 'have just been robbed',
        aliases: [
            "are just noticing they've been robbed",
            "don't realise they've just been robbed"
        ],
        roles: ['robbery victim', 'robber'],
        profile: 'hostile',
        prompt: 'Scry who robbed them?',
        lines: ['Was recently robbed by {other}.', 'Recently robbed {other}.']
    },
    'stalker-sender': {
        field: 'challenge',
        entry: 'have an invisible stalker hunting them',
        roles: ['quarry', 'person who sent it'],
        profile: 'hostile',
        prompt: 'Scry who sent the stalker?',
        lines: [
            'Is being hunted by an invisible stalker sent by {other}.',
            'Sent an invisible stalker to hunt {other}.'
        ]
    },
    'hunter-and-quarry': {
        field: 'challenge',
        entry: 'are being hunted',
        roles: ['quarry', 'hunter'],
        profile: 'hostile',
        prompt: 'Scry who’s hunting them?',
        lines: ['Is being hunted by {other}.', 'Is hunting {other}.']
    },
    'tip-off': {
        field: 'goal',
        entry: 'investigating a tip-off',
        roles: ['investigator', 'informant'],
        profile: 'ordinary',
        prompt: 'Scry who tipped them off?',
        lines: ['Is following up on a tip from {other}.', 'Passed a tip to {other}.']
    },
    'gambling-debt': {
        field: 'goal',
        entry: 'hocking everything to pay a gambling debt',
        roles: ['gambler', 'creditor'],
        profile: 'ordinary',
        prompt: 'Scry who holds the gambling debt?',
        lines: [
            'Is selling their possessions to repay a gambling debt to {other}.',
            'Is owed a gambling debt by {other}.'
        ],
        party: 'Claims they owe one of you for a lost wager and asks for more time.'
    },
    'lost-gambling': {
        field: 'challenge',
        entry: 'lost their shirt gambling',
        roles: ['gambler', 'winning gambler'],
        profile: 'ordinary',
        prompt: 'Scry who won the wager?',
        lines: [
            'Lost almost everything in a wager with {other}.',
            'Won a wager that left {other} nearly penniless.'
        ]
    },
    'curse-cure': {
        field: 'goal',
        entry: 'seeking to cure a curse',
        roles: ['curse-breaker', 'curse-weaver'],
        profile: 'hostile',
        prompt: 'Scry who laid the curse?',
        lines: [
            'Is looking for a way to undo a curse laid by {other}.',
            'Laid the curse that {other} is trying to break.'
        ]
    },
    'suspected-poisoner': {
        field: 'challenge',
        entry: 'have had their food systematically poisoned for weeks',
        roles: ['target', 'suspected poisoner'],
        profile: 'ordinary',
        prompt: 'Scry who they suspect?',
        lines: [
            'Suspects {other} of tampering with their meals.',
            'Is suspected by {other} of tampering with their meals.'
        ]
    },
    'diversion-partners': {
        field: 'goal',
        entry: 'creating a diversion while their partners make the real move',
        roles: ['diversion-maker', 'accomplice'],
        profile: 'ordinary',
        scene: {
            secondary: {
                role: 'lookout',
                lines: [
                    'Is relying on {other} to give the signal.',
                    'Is waiting to give {other} the signal.'
                ]
            },
            connection: [
                'Is waiting for the signal from {other} before making their move.',
                'Is keeping watch so {other} can make their move.'
            ]
        },
        lines: [
            'Is creating a diversion while {other} makes the real move.',
            'Is using the distraction created by {other} to make their move.'
        ]
    },
    'errand-employer': {
        field: 'goal',
        entry: 'on an errand for their master',
        roles: ['errand runner', 'employer'],
        profile: 'ordinary',
        prompt: 'Scry who sent them?',
        lines: ['Is running an errand for {other}.', 'Sent {other} on an errand.']
    },
    'cure-for-loved-one': {
        field: 'goal',
        entry: 'finding a cure for their loved one',
        roles: ['caregiver', 'loved one'],
        profile: 'ordinary',
        lines: ['Is trying to find a cure for {other}.', 'Is relying on {other} to find a cure.']
    },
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
        prompt: 'Scry who cursed them?',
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
        scene: {
            secondary: {
                role: 'beloved',
                lines: [
                    'Hopes to win the affection of {other}.',
                    'Has attracted the attention of {other}.'
                ]
            },
            connection: ['Is courting {other}.', 'Has also attracted the attention of {other}.']
        },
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
        prompt: 'Scry the kidnapper?',
        captivity: captive('missing spouse', [
            'Is trying to bring their spouse {other} home.',
            'Is the spouse {other} is trying to rescue.'
        ]),
        lines: [
            'Is trying to rescue their spouse from {other}.',
            'Is holding {other}’s spouse and waiting for an answer to their demands.'
        ]
    },
    'kidnapped-betrothed': {
        field: 'goal',
        entry: 'rescuing their kidnapped betrothed',
        roles: ['rescuer', 'kidnapper'],
        profile: 'villain',
        prompt: 'Scry the kidnapper?',
        captivity: captive('missing betrothed', [
            'Is trying to bring their betrothed {other} home.',
            'Is the person {other} is trying to rescue.'
        ]),
        lines: [
            'Is trying to free their betrothed from {other}.',
            'Is holding {other}’s betrothed captive.'
        ]
    },
    'kidnapped-family': {
        field: 'goal',
        entry: 'rescuing their kidnapped family',
        roles: ['rescuer', 'kidnapper'],
        profile: 'villain',
        prompt: 'Scry the kidnapper?',
        scene: {
            secondary: {
                role: 'family member',
                prompt: 'Scry a family member?',
                lines: [
                    'Is trying to rescue {other}, a member of their family.',
                    'Is hoping their relative {other} will get them out.'
                ]
            },
            third: {
                role: 'second family member',
                prompt: 'Scry another family member?',
                lines: [
                    'Is also looking for their missing relative {other}.',
                    'Is waiting for their relative {other} to find them.'
                ]
            },
            connection: ['Is holding {other} captive.', 'Is being held captive by {other}.'],
            thirdConnectsTo: 'primary',
            thirdConnection: [
                'Is being held captive by {other}.',
                'Is also holding {other} captive.'
            ]
        },
        lines: [
            'Is trying to free their family from {other}.',
            'Is holding members of {other}’s family captive.'
        ]
    },
    'kidnap-rescue': {
        field: 'goal',
        entry: 'trying to rescue a kidnappee',
        roles: ['rescuer', 'kidnapper'],
        profile: 'villain',
        prompt: 'Scry the kidnapper?',
        captivity: captive('captive', [
            'Is trying to rescue {other}.',
            'Is counting on {other} for rescue.'
        ]),
        lines: [
            'Is trying to rescue a captive held by {other}.',
            'Is holding a captive and knows {other} is looking for them.'
        ]
    },
    'kidnapped-child': {
        field: 'challenge',
        entry: 'are searching for their kidnapped child',
        roles: ['parent', 'kidnapper'],
        familySurnameRole: 'secondary',
        profile: 'villain',
        prompt: 'Scry the kidnapper?',
        captivity: captive('missing child', [
            'Is searching for their child, {other}.',
            'Is the child {other} is searching for.'
        ]),
        lines: ['Is searching for the child taken by {other}.', 'Has taken {other}’s child.']
    },
    'crime-witness': {
        field: 'goal',
        entry: 'questioning potential witnesses about a crime',
        roles: ['investigator', 'witness'],
        profile: 'ordinary',
        prompt: 'Scry a witness?',
        scene: {
            secondary: {
                role: 'suspect',
                lines: [
                    'Wants to hear what {other} knows about the crime.',
                    'Has been asked by {other} to account for their whereabouts.'
                ]
            },
            third: {
                role: 'second witness',
                prompt: 'Scry another witness?',
                lines: [
                    'Is comparing the first account with what {other} remembers.',
                    'Has given {other} a second account of the incident.'
                ]
            },
            connection: [
                'Thinks they saw {other} near the scene.',
                'Was placed near the scene by {other}.'
            ],
            thirdConnection: [
                'Is unsure whether the person they saw was {other}.',
                'May have been seen by {other}, who is unsure of the identification.'
            ]
        },
        lines: [
            'Is questioning {other} about what they might have seen.',
            'Has been asked by {other} to describe what they saw.'
        ]
    },
    'failed-assassin': {
        field: 'goal',
        entry: 'chasing a failed assassin',
        roles: ['pursuer', 'assassin'],
        profile: 'villain',
        scene: {
            secondary: {
                role: 'intended target',
                lines: [
                    'Is trying to protect {other} after a failed attack.',
                    'Is depending on {other} to catch the person who attacked them.'
                ]
            },
            connection: [
                'Made a failed attempt on {other}’s life.',
                'Survived an attempt by {other} on their life.'
            ]
        },
        lines: [
            'Is tracking {other} after a failed assassination.',
            'Fled after a failed assassination and is being pursued by {other}.'
        ]
    },
    'double-cross': {
        field: 'goal',
        entry: 'planning to double-cross their boss',
        roles: ['schemer', 'boss'],
        profile: 'ordinary',
        scene: {
            secondary: {
                role: 'accomplice',
                lines: [
                    'Has enlisted {other} in a double-cross.',
                    'Is helping {other} plan a double-cross.'
                ]
            },
            connection: [
                'Has placed some trust in {other}, who is part of a plot against them.',
                'Is helping to plot against {other}.'
            ]
        },
        lines: [
            'Is planning to double-cross {other}, their boss.',
            'Employs {other} and has begun to suspect treachery.'
        ],
        patron: [
            'Plans to betray {patron} by deceiving their agent {other}.',
            'Acts for {patron} and has begun to suspect that {other} is lying.'
        ]
    },
    'aloof-beloved': {
        field: 'goal',
        entry: 'trying to impress their aloof beloved',
        roles: ['suitor', 'beloved'],
        profile: 'ordinary',
        lines: [
            'Is trying to impress {other}.',
            'Has been receiving overtures from {other} and remains aloof.'
        ]
    },
    'hostage-negotiation': {
        field: 'goal',
        entry: 'negotiating a hostage release',
        roles: ['negotiator', 'captor'],
        profile: 'villain',
        prompt: 'Scry who’s holding the hostage?',
        captivity: captive('hostage', [
            'Is negotiating the release of {other}.',
            'Is depending on {other} to negotiate their release.'
        ]),
        lines: [
            'Is negotiating a hostage release with {other}.',
            'Is negotiating the terms of a hostage release with {other}.'
        ]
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

export type IncidentRole = 'primary' | 'secondary' | 'third';
type DirectEdge = 'captive' | 'secondary' | 'third';
type CrossEdge = 'custody' | 'connection' | 'third-connection';
type LinkEdge = DirectEdge | CrossEdge;

export interface NpcLink {
    hookId: string;
    sourceId: number;
    counterpartId: number;
    incidentId?: number;
    edge?: LinkEdge;
    patron?: PatronEntry;
}

export function getHook(hookId: string): Hook | undefined {
    return Object.hasOwn(hooks, hookId) ? hooks[hookId] : undefined;
}

const hookByTrait = new Map(
    Object.entries(hooks).flatMap(([id, hook]) =>
        [hook.entry, ...(hook.aliases ?? [])].map(
            text => [`${hook.field}:${text}`, { id, hook }] as const
        )
    )
);

export function hooksForCard(card: Card) {
    return (['challenge', 'goal', 'background'] as const).flatMap(field => {
        const offer = hookByTrait.get(`${field}:${card[field].text}`);
        return offer ? [offer] : [];
    });
}

export function hookForCard(card: Card) {
    return hooksForCard(card)[0];
}

export function targetForHook(card: Card, hookId: string): RelationshipTarget | undefined {
    return (
        card.relationshipTargets?.[hookId] ??
        (hookForCard(card)?.id === hookId ? card.relationshipTarget : undefined)
    );
}

function rollTarget(hook: Hook, random: () => number): RelationshipTarget {
    const roll = random();
    return hook.party && roll < 0.2 ? 'party' : hook.patron && roll >= 0.75 ? 'patron' : 'npc';
}

function assignTargets(card: Card, targets: Record<string, RelationshipTarget>): Card {
    const { relationshipTarget: _target, relationshipTargets: _targets, ...rest } = card;
    const first = hookForCard(card);
    if (!first) return rest;
    const relationshipTarget = targets[first.id];
    return Object.keys(targets).length > 1
        ? { ...rest, relationshipTarget, relationshipTargets: targets }
        : { ...rest, relationshipTarget };
}

export function rollRelationshipTarget(card: Card, random = Math.random): Card {
    return assignTargets(
        card,
        Object.fromEntries(hooksForCard(card).map(({ id, hook }) => [id, rollTarget(hook, random)]))
    );
}

export function updateRelationshipTargets(previous: Card, next: Card, random = Math.random): Card {
    const existing = hooksForCard(previous);
    const targets = new Map(existing.map(({ id }) => [id, targetForHook(previous, id) ?? 'npc']));
    return assignTargets(
        next,
        Object.fromEntries(
            hooksForCard(next).map(({ id, hook }) => [
                id,
                targets.get(id) ?? rollTarget(hook, random)
            ])
        )
    );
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

function crossRoles(hookId: string, edge?: LinkEdge): [IncidentRole, IncidentRole] | undefined {
    switch (edge) {
        case 'custody':
        case 'connection':
            return ['primary', 'secondary'];
        case 'third-connection':
            return ['third', hooks[hookId].scene?.thirdConnectsTo ?? 'secondary'];
        default:
            return undefined;
    }
}

export function directRole(link: Pick<NpcLink, 'hookId' | 'edge'>): IncidentRole | undefined {
    if (crossRoles(link.hookId, link.edge)) return undefined;
    if (link.edge === 'third') return 'third';
    return link.edge ? 'secondary' : 'primary';
}

export function extraRole(hookId: string, role: IncidentRole): ExtraRole | undefined {
    const hook = hooks[hookId];
    if (role === 'secondary') return hook.captivity ?? hook.scene?.secondary;
    return role === 'third' ? hook.scene?.third : undefined;
}

function directEdge(hookId: string, role: IncidentRole): DirectEdge | undefined {
    return role === 'third'
        ? 'third'
        : role === 'secondary'
          ? hooks[hookId].captivity
              ? 'captive'
              : 'secondary'
          : undefined;
}

function crossEdges(hook: Hook): CrossEdge[] {
    if (hook.captivity) return ['custody'];
    return [
        ...(hook.scene?.connection ? ['connection' as const] : []),
        ...(hook.scene?.thirdConnection ? ['third-connection' as const] : [])
    ];
}

export function validIncidentEdge(hookId: string, edge: unknown): boolean {
    const hook = getHook(hookId);
    if (!hook) return false;
    return (
        edge === undefined ||
        (edge === 'captive' && Boolean(hook.captivity)) ||
        (edge === 'secondary' && Boolean(hook.scene)) ||
        (edge === 'third' && Boolean(hook.scene?.third)) ||
        crossEdges(hook).some(candidate => candidate === edge)
    );
}

function roleOnSide(link: NpcLink, sourceSide: boolean): IncidentRole | undefined {
    const cross = crossRoles(link.hookId, link.edge);
    return cross ? cross[sourceSide ? 0 : 1] : sourceSide ? undefined : directRole(link);
}

export function presetPatronFor(link: NpcLink, cardId: number): PatronEntry | undefined {
    if (!includesCard(link, cardId)) return undefined;
    return roleOnSide(link, link.sourceId === cardId) === 'primary' ? link.patron : undefined;
}

export function linkedCharacterType(link: NpcLink, sourceSide: boolean, random = Math.random) {
    const role = roleOnSide(link, sourceSide);
    const patronSide = role === 'primary' && link.patron;
    const profile = patronSide
        ? 'follower'
        : role === 'primary'
          ? hooks[link.hookId].profile
          : role
            ? (extraRole(link.hookId, role)?.profile ?? 'ordinary')
            : 'ordinary';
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

export function linkedFamilySurname(
    cardId: number,
    links: readonly NpcLink[],
    cards: readonly Card[],
    random = Math.random
): string | undefined {
    for (const link of links) {
        const role = getHook(link.hookId)?.familySurnameRole;
        if (!role || !includesCard(link, cardId) || directRole(link) !== role) continue;

        const relative = cards.find(card => card.id === linkSide(link, cardId).otherId);
        if (relative?.lastName.trim()) {
            return random() < 0.9 ? relative.lastName : undefined;
        }
    }

    return undefined;
}

export function linkPresentation(link: NpcLink, id: number) {
    const { sourceSide, otherId } = linkSide(link, id);
    const hook = hooks[link.hookId];
    const index = sourceSide ? 0 : 1;
    const primaryRole = link.patron ? 'agent' : hook.roles[1];
    const cross = crossRoles(link.hookId, link.edge);
    const second = extraRole(link.hookId, 'secondary');
    const third = extraRole(link.hookId, 'third');
    const extra = link.edge === 'third' ? third : link.edge ? second : undefined;
    const roles = cross
        ? [
              cross[0] === 'third' ? third!.role : primaryRole,
              cross[1] === 'primary' ? primaryRole : second!.role
          ]
        : [hook.roles[0], extra?.role ?? primaryRole];
    const lines =
        link.edge === 'custody'
            ? ['Is holding {other} captive.', 'Is being held captive by {other}.']
            : link.edge === 'connection'
              ? hook.scene!.connection!
              : link.edge === 'third-connection'
                ? hook.scene!.thirdConnection!
                : (extra?.lines ?? (link.patron && hook.patron ? hook.patron : hook.lines));
    const [before, after] = lines[index]
        .replace('{patron}', link.patron?.text ?? '')
        .split('{other}');
    return { otherId, before, after, role: roles[1 - index] };
}

export function linkKey(link: NpcLink): string {
    return [link.hookId, link.incidentId, link.edge, link.sourceId, link.counterpartId].join(':');
}

export function incidentSlots(links: NpcLink[], sourceId: number, hookId: string) {
    const direct: Partial<Record<IncidentRole, NpcLink>> = {};
    for (const link of links) {
        const role = directRole(link);
        if (role && link.sourceId === sourceId && link.hookId === hookId) direct[role] = link;
    }

    const id =
        direct.primary?.incidentId ??
        direct.secondary?.incidentId ??
        direct.third?.incidentId ??
        direct.primary?.counterpartId;
    const bridges = links.filter(
        link =>
            id !== undefined &&
            link.incidentId === id &&
            link.hookId === hookId &&
            crossRoles(link.hookId, link.edge)
    );

    const participant = (role: IncidentRole) => {
        if (direct[role]) return direct[role].counterpartId;
        for (const link of bridges) {
            const [left, right] = crossRoles(link.hookId, link.edge)!;
            if (left === role) return link.sourceId;
            if (right === role) return link.counterpartId;
        }
        return undefined;
    };

    return { id, direct, bridges, participant };
}

export function addIncidentRole(links: NpcLink[], role: IncidentRole, direct: NpcLink) {
    const slots = incidentSlots(links, direct.sourceId, direct.hookId);
    const incidentId = slots.id ?? direct.counterpartId;
    const next = links.map(link =>
        link === slots.direct.primary && link.incidentId === undefined
            ? { ...link, incidentId }
            : link
    );
    next.push({ ...direct, incidentId, edge: directEdge(direct.hookId, role) });

    for (const edge of crossEdges(hooks[direct.hookId])) {
        const [left, right] = crossRoles(direct.hookId, edge)!;
        if ((left !== role && right !== role) || slots.bridges.some(link => link.edge === edge)) {
            continue;
        }
        const sourceId = left === role ? direct.counterpartId : slots.direct[left]?.counterpartId;
        const counterpartId =
            right === role ? direct.counterpartId : slots.direct[right]?.counterpartId;
        if (sourceId !== undefined && counterpartId !== undefined) {
            const patron =
                left === 'primary'
                    ? left === role
                        ? direct.patron
                        : slots.direct.primary?.patron
                    : undefined;
            next.push({
                hookId: direct.hookId,
                sourceId,
                counterpartId,
                incidentId,
                edge,
                ...(patron ? { patron } : {})
            });
        }
    }
    return next;
}

export function proposedLink(
    hookId: string,
    role: IncidentRole,
    sourceId: number,
    counterpartId: number,
    patron?: PatronEntry
): NpcLink {
    return { hookId, sourceId, counterpartId, edge: directEdge(hookId, role), patron };
}
