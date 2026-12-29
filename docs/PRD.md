# fiscusOS: Product Requirements Document

| | |
|---|---|
| Status | Draft for review |
| Date | 2026-12-29 |
| Scope | First release |
| Source | [Project brief](project-brief.md) and product owner interview |

The requirements come from the brief, the product owner interview and proposals the product owner has since accepted. Unresolved decisions are in [section 12](#12-open-questions).

## 1. Summary

fiscusOS is an open-source, multi-tenant bookkeeping and accounting platform. It gives small business owners an interface they can use without accounting training, and gives accounting firms and larger businesses the full accounting depth they need. Fixed editions provide only the modules each scale of user requires.

The product competes on two things:

1. **Simple, high-quality UX** over complete accounting functionality.
2. **Architectural rigour and integrity**, so that the books can be trusted.

## 2. Problem

Accounting software has to serve two groups with different needs. Business owners need to invoice, pay and get paid without learning accounting terms. Accountants need journals, controls, period close and full reporting. Serving one group often costs the other: simple tools run out of depth, and deep tools overwhelm non-accountants.

fiscusOS addresses this by keeping one rigorous ledger beneath an interface that reveals accounting detail only when it is needed.

## 3. Goals and non-goals

### Goals

- **G1.** Non-accountants complete everyday bookkeeping tasks quickly and without help.
- **G2.** Accountants can do complete, multi-currency, double-entry accounting without leaving the product.
- **G3.** The ledger is always balanced, traceable and protected from alteration.
- **G4.** One product serves freelancers through to multi-entity companies, using fixed editions.
- **G5.** Organisations can self-host the product or use a hosted cloud service.

### Not in the first release

- Payroll
- Inventory
- Live bank feeds (statement file import is in scope)
- Native mobile apps (the web app must be responsive)
- Country-specific tax rules and electronic tax filing
- Translated user interface
- Multi-factor authentication (MFA) and single sign-on (SSO), which are planned for later releases
- AI assistant, planned for a later release (see [section 14](#14-later-releases))
- Handing a client's books over from a firm's organisation to the client's own organisation with history

## 4. Users

| User | Needs | Typical edition |
|---|---|---|
| Freelancer or sole trader | Invoice, record expenses, know what tax is due | Solo |
| Small business owner | Manage sales, bills and cash in plain language | Small business |
| Accountant or bookkeeper at a firm | Keep many clients' books accurately and switch between them quickly | Firm |
| Finance team at a larger company | Control, approvals and consolidated reporting across entities | Enterprise |
| Invited firm user | Work in a client's own organisation with suitable access | Any |
| Platform operator | Run the deployment and support its organisations | Not applicable |

## 5. Product principles

1. **Plain language first.** Everyday tasks are described by what the user is doing ("Record a payment"), not by their accounting effect.
2. **Progressive disclosure.** There is one interface. Accounting detail, such as the journal behind an invoice, is available on demand and never forced on the user.
3. **Simple is not reduced.** Simplifying a screen must not remove or misstate the accounting beneath it.
4. **Correct by construction.** The system prevents invalid books instead of reporting them later.
5. **Corrections are easy and visible.** Posted entries cannot change, so reversing and correcting must take little effort.

## 6. Tenancy and access model

### Concepts

- **Organisation:** the tenant, and the boundary for data isolation.
- **Entity:** a legal entity or client business with its own set of books. An organisation holds one or more entities.
- **User:** a login that belongs to exactly one organisation. A person who works with several organisations has a separate login for each.
- **Platform user:** a login for the people who operate a fiscusOS deployment, whether the cloud service or a self-hosted install. It sits outside all organisations and holds a platform role, not an organisation role.

### How firms work with clients

| Situation | Model |
|---|---|
| The client does not use fiscusOS | The firm keeps the client's books as an entity inside the firm's own organisation. The client needs no account. |
| The business uses fiscusOS | The business owns its organisation and invites firm users with a firm-user role. The business can revoke access at any time. |

- **TN-1.** An invited firm user does not need to belong to a Firm organisation in fiscusOS. The invitation creates a login in the inviting organisation, separate from any login the person has elsewhere.
- **TN-2.** A Firm organisation holds only its clients' books. A firm that wants to keep its own books in fiscusOS uses a separate organisation.

## 7. Editions

Editions are fixed bundles. Organisations do not switch individual modules on or off.

| Capability | Solo | Small business | Firm | Enterprise |
|---|---|---|---|---|
| Users | 1 user + 1 invitee | Multiple | Multiple | Multiple |
| Entities | 1 | 1 | Many client businesses | Many legal entities |
| Ledger and journals | Yes | Yes | Yes | Yes |
| Invoicing and receivables | Yes | Yes | Yes | Yes |
| Expenses | Yes | Yes | Yes | Yes |
| Vendor bills and payables | No | Yes | Yes | Yes |
| Banking and reconciliation | Yes | Yes | Yes | Yes |
| Tax codes and tax summary | Yes | Yes | Yes | Yes |
| Multi-currency | No | Yes | Yes | Yes |
| Reports | Basic | Full, single entity | Full, per client | Full |
| Consolidated reports | No | No | No | Yes |
| Approval workflows | No | Yes | Yes | Yes |
| Client business management | No | No | Yes | No |
| Custom roles | No | No | No | Yes |
| Import, export and public API | Yes | Yes | Yes | Yes |

Solo's basic reports are profit and loss, balance sheet, receivables ageing and tax summary.

- **ED-1.** The interface shows only what the organisation's edition includes, with no disabled menus for missing modules.
- **ED-2.** The API enforces edition limits as well as the interface.
- **ED-3.** Moving to a larger edition keeps all data and history, with no re-entry.

## 8. Functional requirements

Requirements apply to the editions shown in section 7.

### 8.1 Authentication, roles and permissions

- **AC-1.** Users sign in securely to the one organisation their login belongs to. There is no switching between organisations within a session.
- **AC-8.** The same email address can be used for logins in different organisations. Each login has its own credentials, and an email address is unique only within an organisation. Sign-in, invitations and password reset identify the organisation, through its own URL or an organisation field.
- **AC-2.** Organisations have built-in roles. They are owner, admin, accountant, firm-user and viewer. Solo has only owner and accountant, and its invitee is always an accountant.
- **AC-3.** Roles can be assigned per entity, so a user can have different access to different books.
- **AC-4.** Enterprise admins can create custom roles from granular permissions.
- **AC-5.** Admins can invite users, change their roles and revoke access. Revocation takes effect immediately.
- **AC-6.** Permissions are enforced on the server for every request.

#### Platform roles

- **PA-1.** There are two platform roles, platform-admin and platform-staff, separate from organisation roles. Organisation admins cannot grant them.
- **PA-2.** The platform-admin manages platform users, platform settings, and organisations, including their edition and suspension.
- **PA-3.** Platform-staff support organisations. They can view organisation status, edition and user list, but cannot change platform settings or platform users.
- **PA-4.** Neither role can see an organisation's financial data by default. An organisation admin can grant time-limited, read-only support access, and can revoke it at any time.
- **PA-5.** All platform user actions are recorded in the audit log. Support access is also visible to the organisation concerned.
- **PA-7.** Installing a self-hosted deployment creates its first platform-admin.

### 8.2 Organisation and account management

- **OM-1.** A user can create an organisation, choose an edition and set up a first entity through guided onboarding. Later, only platform admins will create Enterprise organisations.
- **OM-2.** Each entity has a base currency, fiscal year and chart of accounts.
- **OM-3.** Onboarding supplies a ready-to-use default chart of accounts.
- **OM-4.** Authorised users can add, edit and deactivate accounts in the chart. Accounts with postings cannot be deleted.

### 8.3 Client and contact management

- **CM-1.** Firms can create, view and archive client businesses, each with separate books.
- **CM-2.** Firm users can see all the clients they have access to and switch between them quickly.
- **CM-3.** Each entity keeps its own customers and vendors, including contact details, currency, default tax code and transaction history.
- **CM-4.** The interface uses "client" only for a firm's client business, and "customer" or "vendor" for an entity's trading contacts.

### 8.4 Ledger

- **LG-1.** All financial activity posts to one double-entry general ledger per entity.
- **LG-2.** An entry cannot be posted unless its debits equal its credits.
- **LG-3.** Posted entries cannot be edited or deleted. Corrections are made through linked reversing entries.
- **LG-4.** A user can reverse and correct an entry in one guided action that explains the result in plain language.
- **LG-5.** Drafts can be edited freely and have no effect on the ledger.
- **LG-6.** Authorised users can post manual journals.
- **LG-7.** Authorised users can close a period, after which nothing can be posted to it. Reopening requires specific permission and is audited.
- **LG-8.** Every ledger entry links to its source document, and every posted document links to its ledger entries.

### 8.5 Invoicing and receivables

- **AR-1.** Users can create, issue, send and download sales invoices.
- **AR-2.** Users can issue credit notes and apply them to invoices.
- **AR-3.** Users can record full, partial and multi-invoice customer payments.
- **AR-4.** Each invoice shows its status and balance due.

### 8.6 Expenses, bills and payables

- **AP-1.** Users can record expenses, with a receipt attached.
- **AP-2.** Users can record vendor bills with due dates, and apply vendor credits.
- **AP-3.** Users can record full, partial and multi-bill payments. The first release records payments and does not send money.

### 8.7 Banking

- **BK-1.** Users can import bank statement files. CSV and OFX are supported.
- **BK-2.** Import detects likely duplicates before anything is added.
- **BK-3.** The system suggests matches between statement lines and recorded transactions. The user confirms them.
- **BK-4.** Users can create a transaction from an unmatched statement line.
- **BK-5.** Users can reconcile an account to a statement balance and see any difference.

### 8.8 Multi-currency

- **FX-1.** Transactions can be recorded in a foreign currency and are also held in the entity's base currency.
- **FX-2.** Users can enter exchange rates or override them per transaction. The rate used is stored with the transaction.
- **FX-3.** Realised gains and losses are posted when a balance is settled.
- **FX-4.** Unrealised gains and losses can be calculated and posted at period end.

### 8.9 Tax management

- **TX-1.** Authorised users can configure tax codes and rates for their jurisdiction, with effective dates.
- **TX-2.** The engine supports tax-inclusive, tax-exclusive, exempt and zero-rated amounts, and more than one tax on a line.
- **TX-3.** Tax is calculated on sales and purchases and posted to the correct accounts.
- **TX-4.** Changing a rate never alters posted transactions.
- **TX-5.** The product states clearly that users are responsible for configuring the correct tax treatment.

### 8.10 Approval workflows

- **AW-1.** An organisation can require approval for bills, payments and manual journals before they are posted.
- **AW-2.** Approvers can approve, or reject with a comment. Submitters can see the status.
- **AW-3.** Changing a submitted item sends it back for approval.
- **AW-4.** Submitters cannot approve their own items when approval is required.
- **AW-5.** Every approval decision is recorded in the audit log.

### 8.11 Reports

- **RP-1.** The product provides:
  - Trial balance
  - Profit and loss
  - Balance sheet
  - General ledger
  - Cash flow statement
  - Receivables and payables ageing
  - Tax summary by code and period
  - Consolidated statements across entities, with intercompany eliminations
- **RP-2.** Books are kept on an accrual basis. Profit and loss, balance sheet and trial balance can be viewed on an accrual or cash basis.
- **RP-3.** Users can drill down from any reported figure to its ledger entries and source documents.
- **RP-4.** Reports support date ranges and prior-period comparison.
- **RP-5.** Reports can be exported to PDF and CSV.

### 8.12 Data import and export

- **DX-1.** Users can import opening balances, the chart of accounts, customers and vendors from CSV.
- **DX-2.** Imports are validated and previewed first. Errors identify the row and explain the fix.
- **DX-3.** An authorised user can export all of an organisation's data in a documented, open format.

## 9. UX requirements

- **UX-1.** A new user can reach a first issued invoice without configuring accounting settings.
- **UX-2.** Everyday tasks use plain language. Accounting terms appear in detailed views, with short explanations.
- **UX-3.** Any transaction can reveal its accounting effect in place.
- **UX-4.** Sensible defaults are filled in wherever the system can determine them, and can be changed.
- **UX-5.** Errors say what went wrong and how to fix it, and do not lose the user's work.
- **UX-6.** Actions that cannot be undone state their consequences before confirmation.
- **UX-7.** High-volume accounting work can be done entirely by keyboard.
- **UX-8.** The product conforms to WCAG 2.2 AA.
- **UX-9.** The web app is responsive on desktop, tablet and phone.

## 10. Architecture and integrity requirements

The technology stack and design are in [architecture.md](architecture.md). These requirements constrain them.

### Non-negotiable guarantees

- **AI-1. Enforced ledger balance.** The data layer, as well as the application, rejects unbalanced entries and changes to posted entries.
- **AI-2. Tamper-evident audit log.** Every financial and permission change records who, when and what, including the previous and new values. Altering or removing a record is detectable.
- **AI-3. Strict tenant isolation.** The data layer enforces isolation. Automated tests attempt cross-tenant access on every data path and must pass before release.
- **AI-4. API-first.** Everything available in the interface is available through a documented, versioned public API, under the same permissions and rules.

### Supporting requirements

- **AI-5.** Monetary amounts use exact decimal arithmetic, never binary floating point. Rounding rules are explicit and tested.
- **AI-6.** Each financial operation completes in full or has no effect.
- **AI-7.** Retrying a request cannot create duplicate postings.
- **AI-8.** Reports can be reproduced from the ledger. Any stored balances can be rebuilt from it and checked against it.
- **AI-9.** Access between entities in one organisation is enforced as strictly as the user's permissions require.
- **AI-10.** Self-hosted and cloud deployments run the same core product.
- **AI-11.** Data is encrypted in transit and at rest in the cloud service. Self-hosting documentation explains how to achieve the same.
- **AI-12.** Backup and restore are documented and tested, including a ledger integrity check after restore.
- **AI-13.** Self-hosters can upgrade between versions without losing data.

## 11. Success measures

The primary measure is usability. The targets should be checked against a first round of testing.

| Measure, for users without accounting training | Target |
|---|---|
| Complete key tasks without help | At least 90% |
| Sign up and issue a first invoice | Median under 5 minutes |
| Record an expense | Median under 1 minute |
| Reconcile a 25-line statement | Median under 10 minutes |
| Correct a posted mistake without help | At least 85% |
| System Usability Scale score | 80 or higher |

Key tasks are: issue an invoice, record a payment, record an expense, reconcile a statement, correct a mistake, and find out what tax is due.

Accountants should be tested separately on journals, period close and reporting, so that simplicity for one group does not slow down the other.

Release also requires that:

- No known defect can unbalance, alter or expose a ledger.
- All tenant isolation tests pass.
- WCAG 2.2 AA conformance has been assessed and blocking issues fixed.

## 12. Open questions

| # | Question | Why it matters |
|---|---|---|
| 1 | What are the licence, edition pricing and cloud pricing? | Determines whether any edition is restricted when self-hosted |
| 2 | Is Solo's one invitee limited to a firm user, or can it be anyone? | Decided: the invitee is always an accountant, and the owner does not choose a role |
| 3 | How should consolidation handle different base currencies, fiscal years and partial ownership? The product owner is considering this. | Large effect on consolidation complexity. Deferred: the ledger design supports many entities now, but the rules must be settled before consolidation epics are written |
| 4 | Are exchange rates entered manually only, or also fetched from a provider? | Affects external dependencies and self-hosting |
| 5 | What performance and scale should the product support? | Partly decided: design for 10 organisations for now. Journal volume and performance targets are still open |
| 6 | Which security or privacy standards must the cloud service meet, and where may data be stored? | Partly decided: there is no data residency constraint. Standards are still open and affect hosting and audit design |
| 7 | How long must financial records be kept, and how does that interact with deletion requests? | Immutable records can conflict with privacy obligations |

## 13. Main risks

| Risk | Response |
|---|---|
| First-release scope is large: four editions, multi-currency, consolidation and approvals | Sequence delivery when defining epics, starting with the ledger, tenancy and audit foundations |
| Immutable entries frustrate non-accountants | Treat correction as a key usability task (LG-4) and test it early |
| Plain language hides something the user needs to know | Make the accounting effect available on every transaction (UX-3) and review wording with accountants |
| A country-neutral engine cannot express some local tax rules | Validate it against several real tax systems before fixing the design |
| Four editions drift apart | Keep one codebase and ledger, with editions controlling only access to modules |

## 14. Later releases

### AI assistant

A chat assistant that automates heavy workflows. For example, users can:

- Ask questions about their accounts.
- Run approvals from the chat.

Detailed requirements will be defined when the assistant is planned. The guarantees in this document already apply to it:

- It acts through the public API (AI-4), with only the permissions of the user it is acting for (AC-6).
- It cannot bypass the ledger, approval or tenant isolation rules (LG-2, LG-3, AW-4, AI-3).
- Its actions are recorded in the audit log (AI-2).

### Also planned

- Multi-factor authentication and single sign-on
