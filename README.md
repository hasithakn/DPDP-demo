# DPDP Demo — One-Stop Consent Portal

Consent management demo under India's Digital Personal Data Protection (DPDP) Act.

**Prerequisite:** [Docker Desktop](https://www.docker.com/products/docker-desktop/)

---

## Run

```bash
./start.sh          # build images + start (first run ~3–5 min)
./start.sh build    # build images only
./start.sh start    # start already-built containers
./start.sh stop     # stop and delete all containers + data
```

| | URL |
|---|---|
| Consent Portal | http://localhost:5173 |
| Insurance Portal | http://localhost:3020 |

---

## Accounts

Login at http://localhost:5173 — no registration needed.

| Username | Access |
|---|---|
| `admin` | Admin / DPO view |
| anything else | Customer view (auto-created on first login) |

---

## Demo Flow

1. **Admin** → Configuration — set up DPO and data processors
2. **Insurance Portal** → Get a Quote — triggers the consent flow
3. **Customer** → Consent Portal — review and grant consent
4. **Admin** → Consent Registry — view all consents and full audit trail
5. **Customer** → Complaints — file a grievance; Admin resolves it
6. **Customer** → Profile → Delete Account — anonymises all consent data

---

## Purge Data (fresh demo without rebuild)

```bash
./scripts/purge-data.sh
```

Wipes all consents, users, and grievances. Keeps containers running. Default admin and DPO are re-seeded automatically.
