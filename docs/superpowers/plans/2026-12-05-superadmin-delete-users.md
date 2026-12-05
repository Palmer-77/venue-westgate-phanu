# Super Admin user deletion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [x]`) syntax for tracking.

**Goal:** Let Super Admins permanently delete eligible CMS users without removing or corrupting historical records.

**Architecture:** Add a server-guarded delete service and API route that protects the active Super Admin account and refuses deletion if finance or resident review records reference the user. Add a Super Admin-only CMS delete action with a styled confirmation dialog and clear conflict feedback.

**Tech Stack:** React, TypeScript, Hono, Cloudflare D1.

**Spec:** `docs/superpowers/specs/2026-12-05-superadmin-delete-users-design.md`

## Global Constraints

- Only Super Admin may delete a CMS account.
- Do not delete the current account or the last active Super Admin.
- Do not cascade, null, or rewrite historical account references.
- If `finance_snapshots.imported_by`, `finance_documents.uploaded_by`, or `house_members.reviewed_by` references the target, refuse deletion and direct the admin to deactivate the account instead.
- No existing user is deleted while implementing this feature.
- No tests are added or run unless requested.

## Review Focus

- The API rejects non-Super Admin requests even if the UI is bypassed.
- The current account and last active Super Admin cannot be deleted.
- Each historical foreign key blocks deletion and preserves its row unchanged.
- The confirmation dialog clearly identifies the account and the irreversible action.
- A blocked delete leaves the list and account status unchanged and shows a useful message.

---

### Task 1: Implement guarded account deletion API

**Files:**
- Modify: `apps/worker/src/services/users.service.ts`
- Modify: `apps/worker/src/index.ts`

**Interfaces:**
- Add `deleteUser(env: Env, id: string, actorId: string, actorRole: string): Promise<void>`.
- Add `DELETE /users/:id`, returning `{ ok: true }` on success and `403` or `409` for authorization/integrity guards.

- [x] Require `actorRole === "super_admin"` and reject deletion of the current user.
- [x] Confirm the target exists; reject deleting an active Super Admin when only one active Super Admin remains.
- [x] Check finance snapshot imports, uploaded PDFs, and resident review records before deleting; return a conflict directing the caller to deactivate a referenced account.
- [x] Delete only after all guards pass; leave historical rows untouched.

### Task 2: Add confirmed deletion to the CMS user list

**Files:**
- Modify: `apps/web/src/pages/cms/CmsModulesPages.tsx`

**Interfaces:**
- Use `DELETE /users/:id` from the Super Admin-only users page.

- [x] Add a Super Admin-only delete action for each account; disable it for the current account.
- [x] Show a styled confirmation dialog with the account's name and username before calling the API.
- [x] On success close the dialog, refresh the list, and show success feedback.
- [x] On a blocked deletion keep the account visible and show the API's explanatory message in the dialog.

### Task 3: Verify

**Files:**
- Review: `apps/worker/src/services/users.service.ts`
- Review: `apps/worker/src/index.ts`
- Review: `apps/web/src/pages/cms/CmsModulesPages.tsx`

- [x] Check the final diff against the approved design and confirm every guard exists server-side.
- [x] Run `pnpm typecheck` and `pnpm build`; do not add or run tests unless requested.

## Self-review

- All references identified in the migrations are checked before deletion; no migration is needed.
- The UI does not decide whether deletion is allowed; the service remains authoritative.
- Scope is limited to account deletion and does not alter the existing edit, password, or deactivate behavior.
