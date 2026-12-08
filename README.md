# RepoPulse

**See which Gitea repositories need attention and what to fix first.**

RepoPulse is a self-hosted dashboard for repository health and release readiness. It inspects exact Git revisions, explains each finding and keeps scan history so you can see what changed after a fix. Analysis runs locally with deterministic rules.

[Interface preview](#interface-preview) · [Local setup](#deploy) · [Gitea connection](#connect-gitea) · [First review](#run-your-first-repository-review)

## Interface preview

![RepoPulse dashboard showing repository coverage, a release blocker and the recommended next maintenance action](docs/screenshots/demo-portfolio.png)

*The dashboard brings scan coverage, readiness and recommended actions into one place.*

![RepoPulse Explorer showing the blocked repository after applying the readiness filter, with its score and scan status](docs/screenshots/demo-explorer.png)

*The Explorer narrows the catalog by release readiness, scan state and other signals. Open a row to inspect the supporting findings.*

Both views show the RepoPulse 1.6.0 interface running locally with a fictional repository catalog and deterministic browser-test data.

## What RepoPulse tracks

| Area | Evidence |
| --- | --- |
| Release readiness | Policy gates, visible score deductions and prioritized remediation with a suggested next step |
| Repository health | Test and CI signals, dependency manifests, lockfiles, maintenance debt and redacted credential warnings |
| Architecture | Language inventory, local import graph, churn and hotspots |
| Change over time | Scan history by revision, finding deltas and standalone HTML or JSON reports |

RepoPulse discovers repositories with a read-only Gitea connector, resolves revisions and queues scans in SQLite. An optional signed push webhook can trigger scans. Per-scan budgets show exactly where coverage is limited.

## Deploy

```bash
git clone https://github.com/Jens-ITWorx/RepoPulse.git
cd RepoPulse
cp .env.example .env
# Select the intended repository directory and configure your Gitea connector.
docker compose up --build
```

Open `http://localhost:1254`. Compose runs a Python API and React frontend. `REPOPULSE_SOURCE_ROOT` defaults to the parent directory and is mounted read-only at `/scan`; narrow it to the repository collection you intend to inspect. The Advanced path flow accepts paths inside that boundary.

`REPOPULSE_DATA_ROOT=./data` in the local template retains SQLite history, queue and repository mirrors. If unset, Compose uses the named `repopulse_data` volume. Keep persisted data outside a replaceable checkout and back it up before upgrades. The durable queue intentionally runs one active scan worker.

## Connect Gitea

Configure these values on the server, never in the frontend:

```dotenv
REPOPULSE_GITEA_URL=https://gitea.example.test
REPOPULSE_GITEA_TOKEN=<repository-read-token>
REPOPULSE_OPERATOR_TOKEN=<independent-operator-token>
```

Use only the repository-read permissions needed for the intended catalog and revisions. An optional `REPOPULSE_GITEA_WEBHOOK_SECRET` authenticates push notifications. RepoPulse discovers repositories, resolves revisions, queues stale work, scans exact SHAs and retains results by revision. Incomplete or failed discovery preserves existing evidence rather than silently declaring missing repositories unavailable.

Protect deployment with an authenticated proxy or configure `REPOPULSE_OPERATOR_TOKEN`; the mutation API uses `X-RepoPulse-Token`. Limit network access and the scan mount. Direct development without `REPOPULSE_SCAN_ROOT` can read any path accessible to that process.

When the server requires an operator token, open **Operator access** in the top bar before scanning or syncing. The browser keeps the token in memory for that tab. Reload the page or choose **Clear token** to remove it. The Gitea repository-read token stays on the server.

## Run your first repository review

1. **Choose a repository.** Open the Explorer and select a Gitea repository, or use an allowed local path.
2. **Scan a revision.** Select **Scan now** and confirm the recorded commit and coverage when the job finishes.
3. **Investigate a finding.** Open the highest-priority finding to see its file, rationale and suggested first action.
4. **Compare after a fix.** Run another scan and use **History** to see which findings appeared or cleared.

Resolve connector or acquisition failures before interpreting a stale report as the latest repository state. A clean scan means that no enabled heuristic reported a finding within the scan budget; it is not proof of security, correctness or deployment readiness.

## Interpret results

Findings are deterministic observations with locations and severity. Health scores reflect documented deductions; release gates report **READY**, **READY WITH WARNINGS** or **BLOCKED** under repository policy. Remediation guidance explains confidence, priority and a suggested first action. RepoPulse never edits external repositories automatically.

Heuristics are engineering guidance, not a substitute for review, runtime tests or specialized security audits. Truncated scans expose their limits. Credential warnings redact values but still require human investigation. Repository history and retained reports contain source-derived metadata, so treat the persisted store as sensitive.

## Development

```bash
python -m venv .venv
# Activate .venv for your shell.
pip install -r requirements.txt
uvicorn app.main:app --app-dir backend --reload --port 8000
```

In another terminal:

```bash
npm --prefix frontend ci
npm --prefix frontend run dev
```

Run `python -m pytest`, `npm --prefix frontend test`, `npm --prefix frontend run typecheck` and `npm --prefix frontend run build`. See [architecture](docs/ARCHITECTURE.md) for implementation detail.

## Source distribution and licensing

This is the curated public source edition of RepoPulse 1.6.0. The reviewed publication branch supplies code, documentation and generic deployment templates. Repository inventories and runtime data stay with the original installation.

No project-wide license is included. Public visibility does not grant reuse or redistribution rights; obtain the owner's terms and review third-party dependencies before redistribution.
