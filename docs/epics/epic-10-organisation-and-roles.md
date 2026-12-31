# Epic 10: Organisation and roles

**Goal:** An organisation exists with its first entity, an owner and roles.

**Not included:** Chart of accounts, accounting, further entities, client management, custom roles, changing edition, support access, API credentials, organisations created by platform admins.

Organisation users get the same session, password, email and one-time link behaviour as platform users in Epics 5 to 9.

## Roles

### Permissions

For Epics 10 to 15 only. Later epics define accounting permissions.

| Action | Owner | Admin | Accountant, firm-user, viewer |
|---|---|---|---|
| View dashboard, manage own sessions and password | Yes | Yes | Yes |
| View, invite, change and revoke users | Yes | Yes, except owners | No |
| Grant or remove the owner role | Yes | No | No |

**Stories:** [Epic 10 milestone](https://github.com/nuwannnz/fiscusOS/milestone/11)

**Complete when:** the API creates an organisation, its entity and its owner together or not at all.
