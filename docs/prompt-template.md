# Prompt template

Copy this, fill in the brackets, and paste it to Claude. Delete any section that does not apply. A short, specific prompt beats a long vague one.

---

## 1. Goal

[One or two sentences: what should exist or work when this is done?]

Example: Build the BU Request Confirmation screen so a front-office user can see and confirm requests that SAP has already accepted.

## 2. Where it lives

- Area: [front-office / mid-office / back-office / reporting / shell / login]
- Screen or file: [for example `FrontEnd/src/fx/screens/front-office/bu-request-confirmation/`]
- Role that uses it: [who signs in and sees this]

## 3. Context

- What exists today: [current behaviour, or "placeholder screen"]
- Related docs: [`docs/fx-adding-a-screen.md`, `records/fx-structure-spec.md`]
- SAP service, if any: [service name and entity set, for example `ZFS_ST_BU_REQ_SRV` / `HEDGESet`]
- Read only or read and write: [say which]

## 4. What it should do

- [Field, column or action 1]
- [Field, column or action 2]
- [Rule or validation, in plain words]

## 5. Constraints

- Follow the existing pattern: screen in `fx/screens`, rules in `fx/hedge`, SAP calls in `fx/sap`, mock data in `fx/mock`, registered in `fx/registry.ts`.
- Do not change: [files or behaviour to leave alone]
- Never put passwords or SAP accounts in committed files. They belong in `.env.local`.
- [Anything else: dates, currency format, naming]

## 6. Done when

- [ ] The screen opens from the sidebar for the right role.
- [ ] Unit tests cover the rules. Run `npm test` (or the project's unit test command).
- [ ] An e2e test covers the main path.
- [ ] No existing tests break.
- [ ] A short note is added under `records/worklog/`.

## 7. How I want the answer

- Tell me the plan before large changes: [yes / no]
- Commit and push: [no, I will do it / yes]
- Keep the explanation short and plain.

---

## Quick version

For small tasks, this is enough:

```
Goal: [what]
Where: [file or screen]
Rule: [the one rule that matters]
Done when: [how I will check it]
```

## Tips

- Name the exact screen, file or error message. "The BU Request form" is better than "the form".
- Paste the full error text, not a summary.
- Say what you already tried.
- One task per prompt. Split big work into steps.
