# Section 0: Abstract

## Status of This Document

This document specifies LoreBI, a conversational business intelligence system. Distribution of this document is unlimited.

## Abstract

LoreBI is a full-stack application that enables natural language querying of organizational data. It consists of three primary components:

1. **Lore System**: Markdown-based domain knowledge files that provide Claude with context about organizational terminology, metrics, business rules, and data locations.

2. **Data Layer**: DuckDB serving as a universal query engine that abstracts heterogeneous data sources (databases, files, APIs) into a unified SQL interface.

3. **Visualization Layer**: Mosaic-based interactive dashboards that support crossfiltering, multiple chart types, and persistent specifications.

Users interact with LoreBI through Claude (via MCP) or directly through a web interface. Claude interprets natural language questions, references lore for domain context, generates appropriate SQL queries, and produces Mosaic visualization specifications. These specifications can be rendered immediately or saved for future use.

## Goals

1. Enable non-technical users to query complex data through natural language
2. Capture and operationalize institutional knowledge that typically exists only in people's heads
3. Provide a unified interface to heterogeneous data sources without complex ETL
4. Generate interactive, shareable dashboards without manual chart building
5. Deploy as a single container for simplicity

## Non-Goals

1. Replace existing BI tools for power users who prefer SQL or drag-and-drop interfaces
2. Provide real-time streaming analytics (batch/near-real-time is acceptable)
3. Support multi-tenant SaaS deployment (initially single-tenant/internal)
4. Implement fine-grained access control (initially trusts all authenticated users)

## Target Audience

- **Primary**: Business analysts, operations managers, and domain experts who understand their data but may not write SQL
- **Secondary**: Data engineers setting up data sources and writing lore
- **Tertiary**: Developers extending or customizing the system
