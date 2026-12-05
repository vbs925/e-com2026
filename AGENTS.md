# VOLTIQ (`e-com2026`) — Project Development Rules

This repository uses the **Software Project Blueprint** in `docs/project-blueprint/` as the source of truth for planning, architecture, data modeling, APIs, testing, and delivery.

## 1. Blueprint-Driven Development

Before implementing or modifying any feature, read [docs/project-blueprint/00-master-blueprint.md](docs/project-blueprint/00-master-blueprint.md) and the owning detailed document:

| Work area | Authoritative blueprint document |
|---|---|
| Scope, goals, roles, constraints | `docs/project-blueprint/01-project-overview-and-scope.md` |
| Requirements, business rules (`BR`), validation (`VAL`), acceptance criteria (`AC`) | `docs/project-blueprint/02-requirements-and-acceptance-criteria.md` |
| User journeys & edge/failure handling (`FLOW`, `UC`) | `docs/project-blueprint/03-business-flows-and-use-cases.md` |
| Entities, schema, constraints, indexes, transactions (`ENT`) | `docs/project-blueprint/04-data-dictionary-and-database-design.md` |
| Components, integrations, security, ADRs, **folder & design structure** (`CMP`, `INT`, `ADR`) | `docs/project-blueprint/05-application-architecture.md` |
| REST API endpoints, error envelope, schemas (`API`) | `docs/project-blueprint/06-api-specification.md` |
| Test strategy & cases (`TC`) | `docs/project-blueprint/07-test-strategy-and-cases.md` |
| Milestones, stories, tasks & release gates (`MS`, `EPIC`, `US`, `TASK`) | `docs/project-blueprint/08-development-and-delivery-plan.md` |
| Risks, assumptions (`ASM`), and open questions (`OQ`) | `docs/project-blueprint/09-risks-decisions-and-open-questions.md` |
| Traceability matrix & gaps (`GAP`) | `docs/project-blueprint/10-traceability-matrix.md` |
| Readiness checklist & verdict | `docs/project-blueprint/11-completeness-checklist.md` |

## 2. Hard Rules During Implementation

1. **Respect blocking open questions (`OQ`):** Check `docs/project-blueprint/09-risks-decisions-and-open-questions.md` before starting backend, auth, payment, or hosting tasks. Do not silently invent answers for blocking `OQ`s—confirm them with the user and update the blueprint first.
2. **Follow the folder & naming structure (`CON-002`):** Follow `docs/project-blueprint/05-application-architecture.md` §11 (`docs/FOLDER-STRUCTURE.md`): runtime split (`frontend/`, `server/`, `shared/`), kebab-case filenames, shallow root, colocated `*.spec.ts` unit tests beside source modules, and `.env.example` for secret names (never commit real secrets).
3. **Follow the VOLTIQ design system (`CON-003`):** Follow `docs/project-blueprint/05-application-architecture.md` §12 for Swiss-Industrial Editorial CSS tokens (`#F3EFE6` alabaster, `#FCFBF8` surface, `#141413` carbon ink & borders, `#D9381E` signal vermilion, `#1F5C3E` forest olive), `Space Grotesk` / `DM Sans` / `IBM Plex Mono` typography, responsive breakpoints (`640/768/1024/1280px`), and WCAG 2.1 AA accessibility (`NFR-007`).
4. **Preserve monetary & inventory invariants:** Store and compute all money in integer USD cents (`CON-004`, `BR-001`, `ADR-004`), enforce stock limits (`BR-002`, `BR-003`), and never handle raw card PAN/CVV (`CON-005`, `ADR-003`).
5. **Deliver by milestone & verify against tests:** Follow `MS-001` → `MS-004` in `08-development-and-delivery-plan.md`. Every feature change must pass `tsc --noEmit`, `npm run lint`, `npm run build`, and the relevant test cases (`TC-001`–`TC-020`).

## 3. Keeping the Blueprint Synchronized

Whenever requirements, entities, APIs, architecture decisions, assumptions, or open questions change during development:

1. Update the single owning blueprint document (write once, link everywhere using `PREFIX-NNN` IDs — see `docs/software-project-blueprint/SKILL.md`).
2. Update `10-traceability-matrix.md`, `11-completeness-checklist.md`, and `00-master-blueprint.md` counts/verdict if affected.
3. Run the blueprint validator and fix all `ERROR` findings:

```bash
python -I docs/software-project-blueprint/scripts/validate_blueprint.py docs/project-blueprint
```
