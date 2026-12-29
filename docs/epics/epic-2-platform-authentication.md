# Epic 2: Platform Authentication

**Goal:** Platform users sign in securely and manage each other. Epic 3 reuses the session and password design.

**Not included:** Organisation users, managing organisations, support access, platform settings, API credentials, MFA, SSO.

Session and password rules are in architecture section 9.

## Sign-in

| Story | Accepted when |
|---|---|
| **E2-1. Platform user model** | Platform users have a name, email, status and one role: platform-admin or platform-staff. They sit outside all organisations |
| **E2-2. Password rules** | Length and offline breached-password checks work, and passwords are stored with Argon2id |
| **E2-3. First admin** | An installation command creates the first platform-admin, and refuses if one exists. The password never appears in logs or command history |
| **E2-4. Session creation** | Sessions use the agreed cookie and store only a hash of the secret |
| **E2-5. Sign-in API** | Valid users get a new session. Every failure looks the same |
| **E2-6. Sign-in limits** | Repeated attempts are slowed by account and network address, without locking the account |
| **E2-7. Request protection** | Requests resolve their session and permissions each time. CSRF attempts are rejected |
| **E2-8. Sign-in page and shell** | A separate platform sign-in page leads to a home page showing the user's name, role and menu |
| **E2-9. Sign out** | The session ends on the server, so a copied cookie stops working |

## Session safety

| Story | Accepted when |
|---|---|
| **E2-10. Expiry** | Sessions end after 2 hours idle or 12 hours in total |
| **E2-11. Secret rotation** | Secrets rotate every 10 minutes with a 60-second grace period. Tabs, parallel requests and lost responses do not sign users out |
| **E2-12. Copied sessions** | Reusing an old secret after the grace period ends that session only |
| **E2-13. Expired-session form** | The form stays while the user signs in again, then resubmits without creating duplicates. A different user's sign-in discards it |

## Managing users

| Story | Accepted when |
|---|---|
| **E2-14. Email sending** | The system sends mail over SMTP, so any provider works. Local mail goes to a catcher in Compose, never to real people |
| **E2-15. One-time links** | Links work once, are stored as hashes, and are cancelled by a newer link. Invitation and email verification links expire after 72 hours, and password reset links after 1 hour |
| **E2-16. Password re-entry** | Sensitive actions can require the current password |
| **E2-17. Change password** | Requires the current password, and ends the user's other sessions |
| **E2-18. List and invite users** | Admins list users and invite one by email. The invited user sets a password by link. If sending fails, the admin is told and can resend. Staff can do neither |
| **E2-19. Change role or deactivate** | Requires password re-entry and applies on the next request. The last active admin is protected, even from simultaneous changes |
| **E2-20. Forgotten password** | The user requests a reset email, and the response is the same whether or not the account exists. Using the link ends all their sessions. An installation command covers admins when email is unavailable |
| **E2-21. Manage sessions** | Users see their active sessions and can end any of them |

**Complete when:** a new deployment creates its first admin, who invites a staff user by email. The API refuses that user admin actions, and deactivation removes access immediately.
