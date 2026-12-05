# Super Admin user deletion

## Intent

Allow Super Admins to permanently remove eligible CMS accounts while keeping historical records and the last administrator safe.

## Approaches

- Delete only when no records reference the account; otherwise block deletion and direct the admin to deactivate it. **Recommended:** preserves all existing audit links without cascading or rewriting history.
- Delete regardless and detach historical references. This would lose actor attribution and requires schema changes because some references are required.
- Treat delete as deactivation. This is reversible, but duplicates the existing active/inactive control.

## Proposed design

Add a Super Admin-only delete action with a confirmation dialog. The API permanently deletes an account only when it is not the current account, not the last active Super Admin, and no historical row references it. If an account is referenced by financial uploads/imports or resident reviews, return a conflict and explain that it can be deactivated instead. Enforce all safeguards server-side; do not cascade or mutate historical records.

## Constraints

Keep user visibility and authorization rules from `2026-12-05-superadmin-edit-users-design.md`. No existing user is deleted as part of adding this feature.
