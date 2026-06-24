# DPDP Demo — UI Requirements

## Two Portals, Two Codebases

| | Portal A — Insurance Portal | Portal B — One-Stop Consent Portal |
|---|---|---|
| **Folder** | `dpdp-insuarance-portal/` | `dpdp-one-stop-consent-portal/frontend/` |
| **Built by** | Enterprise (the insurance org) | WSO2 (provided product) |
| **Stack** | Vanilla HTML/CSS/JS + Express.js | React 19 + TypeScript + `@wso2/oxygen-ui` |
| **Theme** | Navy `#1e3a5f` + Gold `#c8963a` | WSO2 Oxygen UI design system (MUI-based) |
| **Purpose** | Quotation services only | Consent lifecycle management — the main demo focus |

---

## Portal A — Insurance Portal (`dpdp-insuarance-portal/`)

**Scope: narrow.** This portal exists only to show how the enterprise's own service integrates with consent — capturing consent at the point of a quote, and gating the quotation view behind an active consent check. It does not do any consent management itself.

### Design tokens (existing, keep consistent)
```css
--primary:       #1e3a5f
--primary-dark:  #132540
--primary-light: #e8f0fc
--accent:        #c8963a
--accent-light:  #fdf3e3
--success:       #2e7d32   --success-light: #e8f5e9
--danger:        #c62828   --danger-light:  #fbe9e7
--warning:       #b45309
--bg:            #f5f7fa   --card: #ffffff
--text:          #1e293b   --muted: #64748b   --border: #e2e8f0
```

---

### A1. Landing Page (`public/home.html`) — EXISTS ✓

Hero section with "Get Quote" CTA. No changes needed.

---

### A2. Quotation Form + Consent Capture (`public/quotation.html`) — EXISTS, NEEDS UPDATES

**Scene 1 — the consent capture moment**

This is the most important page in Portal A. It must make consent visible and meaningful.

Updates needed:
- **Purpose 1 — mandatory:** "Generate Insurance Quotation"
  - Pre-ticked checkbox, locked
  - Lists the data elements collected: Full Name, Age, Email Address
  - States why: "needed to generate a personalised policy quote"
- **Purpose 2 — optional:** "Receive Marketing Emails"
  - Opt-in checkbox, unticked by default
  - States what's shared: Email Address
- **Consent validity slider** — 6 months / 1 year / 2 years (maps to `expirationTime` in the API call)
- **DPO contact panel** — name + email shown prominently below the form (read from `config.json`)
- **"Manage your data" link** — points to Portal B, so the customer knows where to go later
- **API call inspector panel** — collapsible, shows the POST /consents request + response after submit; highlights the returned `consentId`

**API call on submit:**
```
POST /consents
  Headers: org-id, group-id
  Body: {
    expirationTime: <from slider>,
    purposes: [
      { name: "generate_quotation", version: "v1",
        elements: [{ name: "full_name", approved: true }, { name: "age", approved: true },
                   { name: "email", approved: true }] },
      { name: "marketing_email", version: "v1",          ← only if checkbox ticked
        elements: [{ name: "email", approved: true }] }
    ],
    authorizations: [{ userId: <email>, type: "authorisation", status: "APPROVED" }]
  }
```

---

### A3. Confirmation (`public/thank-you.html`) — EXISTS, MINOR UPDATE

Show the `consentId` returned from POST /consents. Add a "Manage your consent" link to Portal B.

---

### A4. Customer Login + Quotation View (`public/account.html`) — EXISTS, SCOPE REDUCTION

**Scene 4 — gating the quotation behind active consent**

This page is already built. Reduce its scope to only:
- Login form (email + password)
- On login: call GET /consents to check for an active `generate_quotation` consent
  - **Active consent found** → show quotation status card (Submitted / Under Review / Ready) + "Download Quotation" button
  - **No active consent** → show a warning: "We couldn't find an active consent. Please complete the quotation form."
- "Manage My Consents" link → Portal B customer view

Remove anything unrelated to quotation services (policy management, account settings, etc.).

**API calls on login:**
```
GET /consents?userId={email}&purposeName=generate_quotation&consentStatuses=ACTIVE
GET /consents?userId={email}&purposeName=marketing_email&consentStatuses=ACTIVE
  → if active: show / suppress marketing banner accordingly
```

---

### A5. Demo Launcher (`public/index.html`) — EXISTS, UPDATE

Update the two-card launcher to three cards:
1. Insurance Portal (customer flow) → `home.html`
2. One-Stop Portal — Admin/DPO view → Portal B `/admin`
3. One-Stop Portal — Customer view → Portal B `/customer`

Remove the card that linked to `setup/index.html` — Scene 0 admin configuration now belongs in Portal B.

---

### A5-REMOVE. Admin Consent Setup (`public/setup/index.html`) — DROP FROM PORTAL A

The consent element and purpose configuration (Scene 0) is part of the One-Stop Portal's Admin view, not the insurance portal. This page should not be extended or maintained — it will be replaced by the Portal B configuration section.

---

### A6. Minor Sign-Up / Guardian Delegation (`public/minor-signup.html`) — NEW

**Scene 2 — delegated consent**

Simple sign-up form. When entered age < 18:
- Form transforms: "Guardian approval is required"
- Guardian email input appears
- "Send Approval Request" button
- On submit: POST /consents with delegated authorization, show API call panel
- Success: "Your guardian will receive an email to approve"

---

## Portal B — One-Stop Consent Portal (`dpdp-one-stop-consent-portal/frontend/`)

**This is the main demo focus.** Two user views, merged Admin+DPO for demo simplicity.

### Tech stack
```
@wso2/oxygen-ui             — all UI components (AppShell, Header, Sidebar, Box, Stack,
                              Typography, Card, Button, Chip, Dialog, TextField, Alert,
                              Tabs, Accordion, Table, …)
@wso2/oxygen-ui-icons-react — icon set
react-router-dom            — routing
@tanstack/react-query       — data fetching / mutations
react-i18next               — all strings via src/i18n/resources/en/common.ts
```

### What already exists
| Route | File | Notes |
|-------|------|-------|
| `/dashboard` | `features/dashboard/DashboardPage.tsx` | Stub — extend |
| `/consents` | `features/consent-registry/ConsentRegistryPage.tsx` | Full list with filters, approve/revoke |
| `/consents/:id` | `features/consent-registry/ConsentDetailsPage.tsx` | Metadata + purposes + authorizations + approve/revoke |

Sidebar: Dashboard · All Consents · Pending Consents.

---

### Login & Role Determination

Portal B has a simple **login page** (`/login`) that is the entry point for both views. No password validation — username alone determines the role:

| Username | Role | Redirects to |
|----------|------|--------------|
| `admin` | Admin / DPO | `/admin/dashboard` |
| anything else | Customer | `/customer/consents` |

Implementation:
- `LoginPage.tsx` — single text field for username, "Sign In" button, WSO2 branding
- On submit: store username in a `AuthContext` (React context + `sessionStorage`)
- `AuthContext` exposes `{ username, role: 'admin' | 'customer', logout }`
- Protected routes redirect to `/login` if no session exists
- Logout button in the Header clears the session and returns to `/login`
- In a real deployment this is replaced by SSO via WSO2 Identity Platform; the login page would never exist

The Header shows the logged-in username and a Logout button. The sidebar nav, page content, and API query scoping all read `role` from `AuthContext`.

---

## Portal B — Admin / DPO View

Sidebar nav for this view:
```
Dashboard                 (House icon)
─ Consent Management ────────────────
  All Consents            (ShieldCheck icon)  → /admin/consents
─ Compliance ────────────────────────
  Grievances              (MessageCircle icon) → /admin/grievances
─ Administration ────────────────────
  Configuration           (Settings icon)     → /admin/configuration
```

---

### B-Admin-1. Dashboard (`/admin/dashboard`) — EXTEND EXISTING

**Scene 0 + 5 intro**

Extend the stub `DashboardPage.tsx`:
- Summary stat cards using `Card` + `Typography`:
  - Total Consents · Active · Revoked · Pending Grievances
- Quick-action tiles: Configure System → All Consents → Grievances
- Wire up from GET /consents counts

---

### B-Admin-2. All Consents (`/admin/consents`) — EXISTS ✓

**Scene 5 admin — full consent registry**

The existing `ConsentRegistryPage.tsx` covers this. No structural changes needed.

Filter bar already supports: status, consent type, date range. Table has approve/revoke actions.

---

### B-Admin-3. Consent Detail + Audit Log (`/admin/consents/:id`) — EXISTS, ADD AUDIT SECTION

**Scene 5 admin + Scene 8 audit**

The existing `ConsentDetailsPage.tsx` covers metadata, purposes, and authorizations.

**Add:** an "Audit History" section at the bottom of the page.
- Immutable timeline of status changes: Created → Active → [Revoked / Expired]
- Each entry: event type, timestamp, actor (userId or "system")
- Built using `@wso2/oxygen-ui` `Box` + `Divider` or a `Stepper` in vertical orientation
- Emphasize immutability in the UI ("This history cannot be altered")

---

### B-Admin-4. Grievance Management (`/admin/grievances`) — NEW

**Scene 5 DPO — complaints handling**

New route and page. Add `MessageCircle` icon to sidebar under "Compliance".

Page layout:
- Filter bar: status (Open / In Progress / Resolved), date range, search by customer email
- Table columns: Ticket ID · Customer · Subject · Submitted · 90-day deadline · Status chip
- Status chips: Open (`color="warning"`) / In Progress (`color="info"`) / Resolved (`color="success"`)
- Row click → detail side-panel or sub-page:
  - Complaint text, customer reference, internal notes textarea
  - "Mark as Resolved" button (`color="success"`)
  - 90-day countdown clock calculated from submission date

Data: grievances are separate from the Consent API — use mocked JSON for the demo, or a lightweight local endpoint in a backend BFF.

---

### B-Admin-5. System Configuration (`/admin/configuration`) — NEW

**Scene 0 — admin configures the system before anything else**

New route and page. Add `Settings` icon to sidebar under "Administration".

Tabbed layout (`@wso2/oxygen-ui` `Tabs`):

**Tab 1: Consent Elements**
- Table of existing elements from GET /consent-elements (name, namespace, type, version, displayName)
- "+ Add Element" → `Dialog`:
  - Fields: name, namespace, type (basic/json/xml), displayName, description
  - On submit: POST /consent-elements → success toast, table refreshes

**Tab 2: Consent Purposes**
- Table of existing purposes from GET /consent-purposes?details=true
- "+ Add Purpose" → `Dialog`:
  - Fields: name, displayName, description
  - Element picker: multi-select from Tab 1's elements, with mandatory toggle per element
  - On submit: POST /consent-purposes → success toast, table refreshes

**Tab 3: DPO & Data Processors**
- DPO section: name, email, phone — editable form, "Save" button
- Data Processors table: name, type, callback URL, status
- "+ Register Processor" → `Dialog`: processor name, callback URL
- Explain: "When consent status changes, WSO2 sends a callback to this URL automatically"

---

## Portal B — Customer View

Sidebar nav for this view:
```
My Consents               (ShieldCheck icon)  → /customer/consents
My Personal Data          (User icon)         → /customer/my-data
File a Concern            (MessageSquare icon) → /customer/grievance
Account                   (Settings icon)     → /customer/account
```

---

### B-Customer-1. My Consents (`/customer/consents`) — NEW

**Scene 5 customer + entry point for Scene 6 revocation**

Card-based layout (not a table — more personal):
- One card per consent:
  - **Purpose display name** as card title (e.g. "Generate Insurance Quotation")
  - Status chip: ACTIVE (green) / EXPIRED (grey) / REVOKED (red)
  - Data elements listed with checkmark icons for approved, dash for not approved
  - "Valid until [date]" + a thin progress bar showing remaining validity percentage
  - "View Details" → `/customer/consents/:id`
  - "Revoke" button (only if ACTIVE) → opens `ConsentRevocationDialog` (reuse existing component)
- Separate section below: **"Delegated Consents"** — consents this user manages on behalf of others
  - Pending guardian approval card → "Approve / Decline" → `ConsentApprovalDialog` (reuse existing)

**API calls:**
```
GET /consents?userId={userId}&consentStatuses=ACTIVE,EXPIRED,REVOKED
GET /consents/{consentId}     ← for revocation/approval dialogs
POST /consents/{consentId}/revoke
```

---

### B-Customer-2. My Consent Detail (`/customer/consents/:id`) — NEW

Reuse the layout of `ConsentDetailsPage.tsx` but customer-scoped:
- Show purpose display names and element descriptions in plain language (not tech field names)
- Prominent "Revoke This Consent" button (`color="error"`, `variant="contained"`) if ACTIVE
- Consent history timeline (same audit section as B-Admin-3)
- No admin-only controls (no approve button, no raw JSON)

---

### B-Customer-3. My Personal Data (`/customer/my-data`) — NEW

**Scene 5 — view and update PII**

- Card per data category (e.g. "Personal Information", "Contact Details")
- Each field displayed with an "Edit" pencil icon; clicking enters inline edit mode
- "Save" / "Cancel" per field
- Last-updated timestamp shown per field
- Note for demo: calls the org's user/CDS endpoint — can be mocked

---

### B-Customer-4. File a Concern (`/customer/grievance`) — NEW

**Scene 5 customer — complaint submission**

Two-column layout:
- Left: form
  - `TextField` select — Subject: Data Breach / Incorrect Data / Consent Not Honoured / Unlawful Processing / Other
  - `TextField` multiline — Description
  - "Submit" button
- Right: info card
  - DPO contact details (name, email, phone)
  - "Your concern will be reviewed within 90 days as required by the DPDP Act"

On submit:
- Success `Alert`: "Submitted — Reference #GRV-XXXX · 90-day deadline: [date]"
- "An email notification has been sent to the Data Protection Officer"

---

### B-Customer-5. Delete Account — Right to Erasure (`/customer/account/delete`) — NEW

**Scene 7**

Accessed from an "Account" page or via a "Delete My Account" link in the Account settings section.

**Two-step flow:**

Step 1 — Impact summary:
- `Alert severity="warning"`: "This action permanently removes your account"
- Checklist (with icons) of what happens:
  - Your user account will be deleted from WSO2 systems
  - Your personal data will be anonymized using the forget-me tool
  - Your consent records will be anonymized (audit history preserved — you can no longer be identified)
  - The marketing agency and other data processors will be notified automatically
- "Continue to delete" button → Step 2

Step 2 — Confirm:
- Final "Delete My Account" red button (`color="error"` `variant="contained"`)
- On click: show a progress stepper while the deletion runs (User removed → Data anonymized → Processors notified)
- Post-confirm: brief "Account deleted" screen with a goodbye message

---

## API Call Inspector Panel — Portal A Only

The voice script calls out REST calls scene by scene ("observe the REST API invocation on screen"). This transparency layer lives **only in the Insurance Portal (Portal A)** — it represents the enterprise showing what their custom integration does under the hood.

**Portal B (One-Stop Consent Portal) shows no request/response panels.** It is a real product portal delivered to customers; surfacing raw API calls would break that illusion.

**Portal A implementation** — plain HTML `<details>` element with `<pre>` blocks, styled to match the navy/gold theme:
```html
<details class="api-panel">
  <summary>API Call — POST /consents</summary>
  <div class="api-panel-body">
    <p class="api-label">Request</p>
    <pre class="api-pre">{ … }</pre>
    <p class="api-label">Response</p>
    <pre class="api-pre">{ … }</pre>
  </div>
</details>
```

Pages in Portal A that show the inspector:
| Page | API call shown |
|------|---------------|
| `quotation.html` | POST /consents (Scene 1) |
| `minor-signup.html` | POST /consents with delegated auth (Scene 2) |
| `account.html` | GET /consents validation check (Scene 4) |
| `setup/index.html` (retiring) | Replaced by Portal B admin config |

---

## Scene → Page Map

| Scene | Portal | Page | Key API |
|-------|--------|------|---------|
| 0 — Admin setup | B Admin | `/admin/configuration` | POST /consent-elements, POST /consent-purposes |
| 1 — Consent at quote | A | `quotation.html` | POST /consents |
| 2 — Minor signup | A | `minor-signup.html` | POST /consents (delegated auth) |
| 2 — Guardian approves | B Customer | `/customer/consents` (delegated section) | PUT /consents/:id/authorizations |
| 4 — Authenticated portal | A | `account.html` | GET /consents?userId&purposeName=generate_quotation |
| 5 — Admin consent view | B Admin | `/admin/consents`, `/admin/consents/:id` | GET /consents (search + detail) |
| 5 — DPO grievances | B Admin | `/admin/grievances` | — (mocked) |
| 5 — Customer consent view | B Customer | `/customer/consents` | GET /consents?userId=... |
| 5 — Customer PII | B Customer | `/customer/my-data` | — (mocked / CDS API) |
| 5 — File grievance | B Customer | `/customer/grievance` | — (mocked) |
| 6 — Revoke consent | B Customer | `/customer/consents` → revoke dialog | POST /consents/:id/revoke |
| 7 — Delete account | B Customer | `/customer/account/delete` | user delete + consent anonymize |
| 8 — Audit log | B Admin | `/admin/consents/:id` (audit section) | GET /consents/:id |

---

## File Structure

```
dpdp-insuarance-portal/public/
├── index.html              ← demo launcher (3 entry points)
├── home.html               ← A1: landing page ✓
├── quotation.html          ← A2: quote + consent capture (update)
├── thank-you.html          ← A3: confirmation (minor update)
├── account.html            ← A4: login + quotation view (scope-reduce)
├── minor-signup.html       ← A6: delegated consent (NEW)
└── setup/index.html        ← RETIRE — Scene 0 moves to Portal B

dpdp-one-stop-consent-portal/frontend/src/
├── App.tsx                 ← add /login, /admin/*, /customer/* routes
├── context/
│   └── AuthContext.tsx     ← NEW: { username, role, logout } — drives all role-aware rendering
├── components/layout/
│   ├── MainLayout.tsx      ← show username + Logout in Header; no role toggle
│   └── sidebar/AppSidebar.tsx ← render admin or customer nav based on role from AuthContext
├── features/
│   ├── auth/
│   │   └── LoginPage.tsx            ← NEW: username input → role redirect (no password)
│   ├── dashboard/
│   │   └── DashboardPage.tsx        ← extend with stat cards (admin only)
│   ├── consent-registry/            ← admin view ✓ (existing)
│   │   ├── ConsentRegistryPage.tsx
│   │   └── ConsentDetailsPage.tsx   ← add audit timeline section
│   ├── grievances/                  ← NEW (admin/DPO)
│   │   └── GrievancesPage.tsx
│   ├── configuration/               ← NEW (admin — Scene 0)
│   │   └── ConfigurationPage.tsx
│   └── customer/                    ← NEW (all customer pages)
│       ├── MyConsentsPage.tsx
│       ├── MyConsentDetailPage.tsx
│       ├── MyDataPage.tsx
│       ├── GrievanceFormPage.tsx
│       └── DeleteAccountPage.tsx
```
