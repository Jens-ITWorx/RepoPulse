# RepoPulse documentation

| Document | Contents |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Runtime shape, repository identity, exact source acquisition, scan boundary, signals, scoring, history and job handling |
| [Roadmap](ROADMAP.md) | Delivered milestones and planned enhancements |
| [Release notes](release-notes/) | User-visible changes per version, from v1.1.0 to v1.6.0 |

## Operations

These runbooks describe the maintained self-hosted installation (an Unraid Docker host behind an authenticated HTTPS proxy). They are reference material for operators, not required for a local setup.

| Document | Contents |
| --- | --- |
| [Release checklist](operations/RELEASE_CHECKLIST.md) | Production release and recovery checks, with recorded evidence per release |
| [Project release](operations/PROJECT_RELEASE.md) | The project-owned release and rollback executor (`scripts/repopulse_release.py`) |
| [Backup and recovery](operations/BACKUP_AND_RECOVERY.md) | SQLite online backup, verification and data-tree restore procedure |
| [Deployment v2 audit (2026-09-23)](operations/DEPLOYMENT_V2_AUDIT_2026-09-23.md) | Historical preflight of the interrupted managed-deployment migration |

## Screenshots

[`screenshots/`](screenshots/) contains the interface previews used in the main README. They are generated from deterministic browser-test fixtures and show only fictional repositories.
