# Lessons ledger

Append-only. Every instruction the human asks to be noted, every correction to how work is done, and every
non-obvious SAP or framework behaviour becomes an entry here, in the same turn. Never renumber or delete: supersede
an entry with a new one and add `Superseded by L-nnn` to the old one. A lesson that applies to the template is also
written into the template's `CLAUDE.md` or `docs/` in the same turn.

## Entry format

```markdown
### L-nnn · <one-line title>

- **Date:** YYYY-MM-DD
- **Source:** human instruction | build finding | review finding
- **Raised during:** `records/worklog/<YYYY-MM>/<stem>.md`
- **Instruction (verbatim):** "..."   (human instructions only)
- **Lesson:** what to do differently, stated as a rule
- **Applies to:** this application | template
```

## Entries

Numbering starts at L-001.
