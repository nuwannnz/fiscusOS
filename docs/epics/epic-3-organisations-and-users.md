# Epic 3: Organisations and Users

**Goal:** A new user creates an organisation, adds users with roles, and reaches an empty dashboard.

**Not included:** Chart of accounts, accounting, further entities, client management, custom roles, changing edition, support access, API credentials, organisations created by platform admins.

Organisation users get the same session, password, email and one-time link behaviour as Epic 2.

## Create an organisation

| Story | Accepted when |
|---|---|
| **E3-1. Organisation model** | An organisation has a name, edition and unique key, such as `acme`. The key is suggested from the name, cannot clash with a system URL, and is fixed after sign-up |
| **E3-2. First entity model** | An entity has a name, base currency and fiscal year start |
| **E3-3. Sign-up API** | Organisation, entity and owner are created together or not at all. Submitting twice creates one organisation |
| **E3-4. Sign-up: your details** | The user enters their name, email, password, organisation name and key |
| **E3-5. Sign-up: edition and entity** | Editions are explained plainly, including TN-2 for firms. Finishing signs the owner in |
| **E3-6. Verify email** | The owner receives a verification link. They can use the product straight away, but cannot invite others until verified |

## Sign in

| Story | Accepted when |
|---|---|
| **E3-7. Sign-in API** | Uses the organisation key, email and password. A wrong email and a wrong password look the same. Finding the organisation does not weaken RLS |
| **E3-8. Organisation login page** | One shared page serves every organisation, with its key in the URL, such as `/acme/login` |
| **E3-9. Landing page and organisation address** | The landing page offers sign-up and login. Login asks for "Your organisation's address", shown as part of the URL, then opens that login page. Only an exact match works, with no search or suggestions. An unknown address gets a clear message, and attempts are limited |
| **E3-10. Forgotten organisation** | The user enters their email and is sent the organisations they can access, with login links. The page responds the same whether or not the email is known, and requests are limited. The lookup across organisations returns nothing else, and has its own isolation tests |
| **E3-11. Remember the organisation** | Login on the same device opens the last organisation's page, with a "Use a different organisation" link. Only the key is stored |
| **E3-12. Sign out** | Returns to the organisation's login page. The back button then shows no organisation data |

The organisation's address is its key. Text typed in E3-9 is converted the same way as at sign-up, so "Acme Ltd" opens `acme-ltd`.

Invitation and password reset emails include the organisation's login link.

## Roles

| Story | Accepted when |
|---|---|
| **E3-13. Roles and permissions** | The five built-in roles map to granular permissions. Code checks permissions, never role names. Solo has only owner and accountant |
| **E3-14. Role assignment** | Owner and admin cover the organisation; other roles are assigned per entity |
| **E3-15. Enforcement** | Every request checks current permissions. Access to one entity never grants another |

### Permissions

For this epic only. Later epics define accounting permissions.

| Action | Owner | Admin | Accountant, firm-user, viewer |
|---|---|---|---|
| View dashboard, manage own sessions and password | Yes | Yes | Yes |
| View, invite, change and revoke users | Yes | Yes, except owners | No |
| Grant or remove the owner role | Yes | No | No |

## Users

| Story | Accepted when |
|---|---|
| **E3-16. List users** | Owners and admins see users with their role and status |
| **E3-17. Invite a user** | The inviter sets name, email and role, and the system emails a one-time link. A duplicate email in the organisation is rejected; use elsewhere is never revealed |
| **E3-18. Solo invitation** | The invitee is always an accountant, and no role is shown or accepted. The API allows one invitee, counting pending invitations, even with simultaneous requests |
| **E3-19. Accept an invitation** | The invited user sets a password and is signed in |
| **E3-20. Manage invitations** | Pending invitations can be resent or cancelled. Failed sends are shown |
| **E3-21. Change a role** | Requires password re-entry and applies on the next request. Not available in Solo |
| **E3-22. Revoke access** | All the user's sessions end immediately, and their history remains |
| **E3-23. Protect the last owner** | An organisation always has an active owner, even with simultaneous changes |
| **E3-24. Forgotten password** | Works as E2-20, from the organisation's login page |

## Dashboard

| Story | Accepted when |
|---|---|
| **E3-25. App shell** | Shows organisation, entity, navigation and user menu. Navigation lists only what exists and what the edition and role allow |
| **E3-26. Empty dashboard** | Explains plainly that there is no activity yet, without promising unavailable features |

**Complete when:** a new user creates an organisation, reaches the dashboard and invites a viewer by email. The viewer can sign in, cannot manage users or see another organisation, and loses access immediately when revoked.
