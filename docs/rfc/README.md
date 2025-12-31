# LoreBI Specification

**Version:** 0.1.0-draft  
**Status:** Draft  
**Last Updated:** 2025-12-31

## Abstract

LoreBI is a conversational business intelligence system that combines embedded domain knowledge ("lore") with a unified data layer (DuckDB) and interactive visualization (Mosaic). Users query organizational data through natural language via Claude, which interprets questions using domain-specific context, executes queries against heterogeneous data sources, and generates interactive dashboards that can be saved and reused.

## Table of Contents

1. [Abstract](./00-abstract.md)
2. [Introduction](./01-introduction.md)
3. [Terminology](./02-terminology.md)
4. [Architecture](./03-architecture.md)
5. [Data Sources](./04-data-sources.md)
6. [Lore System](./05-lore-system.md)
7. [Query Engine](./06-query-engine.md)
8. [MCP Interface](./07-mcp-interface.md)
9. [Visualization](./08-visualization.md)
10. [Dashboard Persistence](./09-dashboard-persistence.md)
11. [Deployment](./10-deployment.md)
12. [Security Considerations](./11-security.md)
13. [References](./12-references.md)
14. [User Interface](./13-user-interface.md)

**Appendices:**

- [Appendix A: API Reference](./appendix-a-api.md)
- [Appendix B: Mosaic Spec Schema](./appendix-b-mosaic-schema.md)
- [Appendix C: Example Lore Files](./appendix-c-lore-examples.md)

## Document Index

| Section | File | Description | Lines |
|---------|------|-------------|-------|
| Abstract | [00-abstract.md](./00-abstract.md) | Status and summary | ~60 |
| Introduction | [01-introduction.md](./01-introduction.md) | Problem, goals, scope | ~150 |
| Terminology | [02-terminology.md](./02-terminology.md) | Definitions and conventions | ~100 |
| Architecture | [03-architecture.md](./03-architecture.md) | System overview, components | ~250 |
| Data Sources | [04-data-sources.md](./04-data-sources.md) | DuckDB data source types | ~300 |
| Lore System | [05-lore-system.md](./05-lore-system.md) | Domain knowledge format | ~200 |
| Query Engine | [06-query-engine.md](./06-query-engine.md) | DuckDB integration | ~200 |
| MCP Interface | [07-mcp-interface.md](./07-mcp-interface.md) | Tool definitions, protocol | ~250 |
| Visualization | [08-visualization.md](./08-visualization.md) | Mosaic integration | ~200 |
| Dashboard Persistence | [09-dashboard-persistence.md](./09-dashboard-persistence.md) | Save/load specs | ~150 |
| Deployment | [10-deployment.md](./10-deployment.md) | Container, configuration | ~200 |
| Security | [11-security.md](./11-security.md) | Security considerations | ~150 |
| References | [12-references.md](./12-references.md) | Normative/informative refs | ~50 |
| User Interface | [13-user-interface.md](./13-user-interface.md) | Pages, roles, navigation | ~450 |

## Quick Navigation

- **Implementers**: Start with [Architecture](./03-architecture.md), then [MCP Interface](./07-mcp-interface.md)
- **Data engineers**: See [Data Sources](./04-data-sources.md) and [Query Engine](./06-query-engine.md)
- **Frontend developers**: See [User Interface](./13-user-interface.md), [Visualization](./08-visualization.md), and [Appendix B](./appendix-b-mosaic-schema.md)
- **DevOps**: See [Deployment](./10-deployment.md)
- **Security review**: See [Security Considerations](./11-security.md)

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────────┐
│                         SOURCE SYSTEMS                              │
│   Postgres │ SQL Server │ MySQL │ Files (CSV/Parquet) │ APIs       │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                    DuckDB (Universal Data Layer)                    │
│  ┌─────────────┐  ┌─────────────────┐  ┌─────────────────────────┐ │
│  │ Live Proxy  │  │ Extract (Table) │  │ Extract (File)          │ │
│  │ ATTACH ...  │  │ CREATE TABLE AS │  │ read_parquet/read_csv   │ │
│  └─────────────┘  └─────────────────┘  └─────────────────────────┘ │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
                               ▼
┌─────────────────────────────────────────────────────────────────────┐
│                         Bun Server                                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐  ┌───────────┐  │
│  │ Query API   │  │ MCP Server  │  │ Dashboard   │  │ Static    │  │
│  │             │  │             │  │ Persistence │  │ Files     │  │
│  └─────────────┘  └─────────────┘  └─────────────┘  └───────────┘  │
└──────────────────────────────┬──────────────────────────────────────┘
                               │
              ┌────────────────┴────────────────┐
              ▼                                 ▼
┌─────────────────────────┐       ┌─────────────────────────────────┐
│        Claude           │       │         Frontend                │
│  ┌───────────────────┐  │       │  ┌───────────────────────────┐  │
│  │   Lore (Skills)   │  │       │  │   React + Mosaic          │  │
│  │   - Domain terms  │  │       │  │   - Interactive charts    │  │
│  │   - Metrics       │  │       │  │   - Crossfilter           │  │
│  │   - Table maps    │  │       │  │   - Dashboard management  │  │
│  └───────────────────┘  │       │  └───────────────────────────┘  │
└─────────────────────────┘       └─────────────────────────────────┘
```

## Status

This specification is in **Draft** status. All sections are subject to change based on implementation experience and feedback.

### Changelog

| Version | Date | Changes |
|---------|------|---------|
| 0.1.0-draft | 2025-12-31 | Initial draft |
