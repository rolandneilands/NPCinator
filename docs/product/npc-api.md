# NPCinator integration API v1

The generation API is served by the existing Netlify project. Every operation requires
`Authorization: Bearer <token>`. Set `NPCINATOR_FACTOTOME_TOKEN` and
`NPCINATOR_ASPALEX_TOKEN` as separate Netlify runtime environment variables scoped to
Functions. Configure only the matching token in each calling app's server runtime.
Use separate credentials for deploy previews and production. The function returns
503 until at least one credential is configured. Keep credentials out of browser code.

## Options

`GET /api/v1/options` returns `characterTypes`, `sourcebooks`, `presets`,
`defaultPreset`, `rerollFields` and `srdUrl`. The presets are `free`, `core`
(the three 2014 core books plus the SRD), and `all`. The default is `free`.

## Generate

Send `POST /api/v1/npcs` with `Content-Type: application/json`.

```json
{
    "type": "Hero",
    "sources": "free",
    "preset": {
        "firstName": "Mara",
        "race": "Hill Dwarf",
        "goal": "guarding the salt road"
    }
}
```

All three properties are optional. The default type is `Character`. Pass a preset
ID or an explicit list of book IDs such as `["srd", "phb"]` as `sources`. Filters
apply to ancestry, class and rules-dependent challenges, just as in the browser.

Each preset field is text. A matching catalog entry keeps its references. A
known entry outside the selected books returns HTTP 400. To retry, set
`sources` to `"all"` or pass a preset or book IDs that include the entry’s
sources. Use `GET /api/v1/options` to find the presets and book IDs. Custom
text is kept without catalog references or tags. Blank strings can omit name parts if at least one name part
remains. Names and titles, ancestry (`race`), class (`charClass`), background,
goal, challenge, gender presentation (`genderPres`) and patron can be preset.

## Respin

Send `POST /api/v1/npcs/reroll` with `Content-Type: application/json` and
`{ "npc": currentNpc, "field": "goal", "sources": currentSources }`. Replace
`currentNpc` and `currentSources` with the `npc` and `sources` values from the
last result. The NPC object has a `type` and a `fields` object. Send the current
fields, including any manual edits, and the sources you want to use for the new
roll. The source filter applies to the field being rolled. Other fields keep
their values, including results from previously selected books. If the generator
has no alternative for the requested field, its current value is returned.

Both POST operations return `npc`, `sources`, `copyText`, `fieldInfo`,
`references` and `numbersByField`. The reference values are the ordered citation strings and their
one-based footnote numbers by field. On respin the citations are rebuilt from
the submitted text and the new roll.

`fieldInfo` is an object keyed by NPC field. A catalog-backed field containing
unrecognised text returns a non-blocking `custom_text` code and a message.
For example, `fieldInfo.race.code` is `"custom_text"` for a homebrew ancestry.
Use it to label a field as custom. The text is kept, and standard generation
weights still apply to fields being rolled. Names and gender presentation
accept text directly and don't generate this notice. The object is empty when
all catalog-backed fields match entries.

The API stores no drafts or campaign records. Clients should send only the
generation fields and settings. Client mistakes return a JSON `error` string
with an HTTP error status.
