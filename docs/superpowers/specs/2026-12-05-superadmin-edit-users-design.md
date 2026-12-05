# Super Admin user editing

## Intent

Allow Super Admins to maintain CMS staff account details from the Users page.

## Scope

- Edit a user's display name, username, role, and active status.
- Keep password reset as a separate action, using the existing endpoint.
- Enforce Super Admin authorization server-side and reject duplicate usernames.
- Only a Super Admin can create or promote an account to the `super_admin` role.
- Do not return Super Admin accounts in user lists requested by other roles.
- Preserve the existing safeguard that prevents a Super Admin from disabling their own account.
- Apply account deactivation and role changes immediately to existing sessions.
- Remove the demo credential hint from the CMS login screen and the README; keep local seed accounts unchanged.
- Do not change permissions for other roles or add account deletion.

## Approaches

- Inline fields in every user row: quick to edit, but makes the existing list crowded.
- An edit dialog/panel per row: keeps the list readable and allows all account fields to be changed together. **Recommended.**

## Design

Add an Edit action for each account that opens a focused form for display name, username, role, and active status. Save the fields through the existing PATCH endpoint, extending its validation and service update to support a unique username. The API must reject `super_admin` creation or promotion unless the actor is a Super Admin, and filter Super Admin accounts from lists for every other role. Keep password reset separate and Super Admin-only. After a successful save, refresh the user list and show clear success or error feedback.

## Constraints

The existing `users` permission and server-side Super Admin guard remain authoritative. Current-account safeguards remain in place. No tests are added or run unless requested.
