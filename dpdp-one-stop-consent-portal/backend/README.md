# Portal Backend

Simple Express.js backend for the DPDP One-Stop Consent Portal demo. Handles grievances, DPO details, and user profiles using flat JSON file storage.

Runs on **port 3001**.

---

## Prerequisites

- Node.js 20+

---

## Install & Run

```bash
npm install
node server.js
```

Or with auto-reload on file changes:

```bash
node --watch server.js
```

---

## API Endpoints

### Grievances

```
GET  /api/grievances          # All grievances (admin)
GET  /api/grievances?userId=x # Grievances for a specific user
POST /api/grievances          # Submit a new grievance
PUT  /api/grievances/:id      # Update a grievance (e.g. mark resolved)
```

### DPO Details

```
GET /api/dpo    # Get DPO info
PUT /api/dpo    # Update DPO info
```

### Users

```
GET  /api/users            # List all users
GET  /api/users/:username  # Get a user's profile
POST /api/users            # Register a new user
PUT  /api/users/:username  # Update a user's profile
```

---

## Data Storage

All data is stored in the `data/` folder as JSON files. Edit them directly to seed demo data.

```
data/
  grievances.json   # Grievance records
  dpo.json          # DPO contact info
  users.json        # Registered users
```

---

## CORS

All origins are allowed — safe for local demo use only.
