# Super Admin user editing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let Super Admins edit CMS account details while preventing other roles from creating/promoting or seeing Super Admin accounts.

**Architecture:** Extend the existing `/users` API and `users.service.ts` for unique username updates and role protections. Add a focused edit form to `CmsUsersPage` and filter the list server-side based on the authenticated role.

**Tech Stack:** React, TypeScript, Hono, Zod, Cloudflare D1, TanStack Query.

**Spec:** `docs/superpowers/specs/2026-12-05-superadmin-edit-users-design.md`

## Global Constraints

- Only Super Admin can create or promote an account to `super_admin`.
- Non-Super Admin user lists must omit Super Admin accounts.
- Preserve the safeguard that prevents a Super Admin from disabling their own account.
- Apply current account status and role from D1 on CMS requests so deactivation or demotion takes effect immediately.
- Keep password reset separate from profile editing and Super Admin-only.
- Remove demo credentials from the CMS login screen and README; keep local seed accounts unchanged.
- No tests are added or run unless requested.

## Review Focus

- Duplicate usernames must be rejected without changing the existing account.
- Other roles must not receive Super Admin account details from the list API.
- Non-Super Admin create and update requests must remain forbidden.
- A Super Admin must not be able to deactivate their own account.
- Failed saves and password resets must show actionable feedback and retain entered data.

---

### Task 1: Protect user APIs and support username edits

**Files:**
- Modify: `apps/worker/src/index.ts`
- Modify: `apps/worker/src/services/users.service.ts`

**Interfaces:**
- `listUsers(env, viewerRole)` returns all accounts for `super_admin` and excludes `super_admin` accounts for other roles.
- `updateUser` accepts optional `username`, normalizes it to lowercase, and rejects collisions with another user.

- [x] Update `GET /users` to pass the authenticated role to `listUsers`, filtering Super Admin accounts on the server for all other roles.
- [x] Keep the create and update routes guarded by the service's Super Admin check; make unauthorized promotion/creation attempts return `403` before writing to D1.
- [x] Add optional `username` validation to `PATCH /users/:id` and persist normalized unique usernames in `updateUser`.
- [x] Keep current-user deactivation prevention intact.
- [x] Refresh the CMS session cookie when the Super Admin edits their own name or username so `/auth/me` reflects the saved data.
- [x] Check current account status and role in D1 for `/auth/me` and protected CMS requests so deactivation and role changes take effect immediately.

### Task 2: Add Super Admin account editing in CMS

**Files:**
- Modify: `apps/web/src/pages/cms/CmsModulesPages.tsx`
- Modify: `apps/web/src/pages/cms/LoginDashboardPages.tsx`
- Modify: `README.md`

**Interfaces:**
- Reuse `PATCH /users/:id` for name, username, role, and active status.
- Reuse `POST /users/:id/password` for the separate password reset action.

- [x] Add an Edit action for each row that opens a focused form for display name, username, role, and status.
- [x] Show password reset as a separate Super Admin-only action and call the existing password endpoint.
- [x] Refresh the users query after successful changes; show success/error feedback and retain form values on failure.
- [x] Keep editing controls available only to Super Admin; continue disabling self-deactivation.
- [x] Remove the demo credential hint from the login screen and remove the demo credential section from README; leave local seed data untouched.

### Task 3: Check the implementation

**Files:**
- Review: `apps/worker/src/index.ts`
- Review: `apps/worker/src/services/users.service.ts`
- Review: `apps/web/src/pages/cms/CmsModulesPages.tsx`

- [x] Review the final diff against the design spec and confirm that no non-Super Admin response includes a Super Admin account.
- [x] Run the project build and TypeScript checks; do not add or run tests unless requested.

## Self-review

- Spec coverage: editing fields, separate password reset, and removing visible demo credentials are Task 2; username uniqueness and server authorization/filtering are Task 1; safety rules and build checks are Task 3.
- Interfaces match the existing `/users` routes and DTO shape; `username` is added only as a PATCH input.
- Scope remains limited to staff accounts; no delete action or other role permission changes are included.
