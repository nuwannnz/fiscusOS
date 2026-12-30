# Epic 3: Organisations and Users

**Goal:** A new user creates an organisation, adds users with roles, and reaches an empty dashboard.

**Not included:** Chart of accounts, accounting, further entities, client management, custom roles, changing edition, support access, API credentials, organisations created by platform admins.

Organisation users get the same session, password, email and one-time link behaviour as Epic 2.

## Sign in

The organisation's address is its key. Text typed in E3-9 is converted the same way as at sign-up, so "Acme Ltd" opens `acme-ltd`.

Invitation and password reset emails include the organisation's login link.

## Roles

### Permissions

For this epic only. Later epics define accounting permissions.

| Action | Owner | Admin | Accountant, firm-user, viewer |
|---|---|---|---|
| View dashboard, manage own sessions and password | Yes | Yes | Yes |
| View, invite, change and revoke users | Yes | Yes, except owners | No |
| Grant or remove the owner role | Yes | No | No |

**Stories:** [Epic 3 milestone](https://github.com/nuwannnz/fiscusOS/milestone/4)

**Complete when:** a new user creates an organisation, reaches the dashboard and invites a viewer by email. The viewer can sign in, cannot manage users or see another organisation, and loses access immediately when revoked.
