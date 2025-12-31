# Section 1: Introduction

## 1.1 Problem Statement

Organizations accumulate significant institutional knowledge—often called "tribal knowledge"—that exists primarily in the minds of experienced employees. This knowledge includes:

- How metrics are calculated and what they actually mean
- Which data sources are authoritative for which purposes
- Business rules that affect data interpretation
- Seasonal patterns, exceptions, and edge cases
- Relationships between entities that aren't captured in schemas

When employees need answers from data, they often face two choices:

1. **Ask an expert**: Find someone who knows both the domain and the data, wait for their availability, and hope they understand the question correctly.

2. **Self-service BI**: Use existing tools that require SQL knowledge or complex drag-and-drop interfaces, without the domain context needed to ask the right questions or interpret results correctly.

Both approaches have significant friction. LoreBI addresses this by encoding institutional knowledge into machine-readable "lore" that Claude can reference when answering questions.

## 1.2 Solution Overview

LoreBI combines three capabilities:

### Natural Language Interface

Users ask questions in plain English:

> "How did our turf dealers perform compared to ag dealers last quarter?"

Claude interprets this using lore context:
- "Turf dealers" and "ag dealers" are dealer categories in the `dealers` table
- "Perform" in a dealer context means revenue (not volume or margin)
- "Last quarter" means Q4 2024 given current date

### Unified Data Access

DuckDB serves as a universal query layer that can:
- Proxy queries to live databases (Postgres, MySQL, SQL Server)
- Query files directly (Parquet, CSV, JSON)
- Maintain extracted tables refreshed on schedules

This eliminates the need for complex ETL pipelines while providing a consistent SQL interface.

### Interactive Visualization

Query results are rendered as Mosaic specifications—declarative JSON that defines interactive charts with crossfiltering. Users can:
- Explore data through linked visualizations
- Save dashboards for repeated use
- Share specifications with colleagues

## 1.3 Scope

### In Scope

- Single-container deployment with Bun runtime
- DuckDB as embedded query engine
- MCP protocol for Claude integration
- Mosaic specifications for visualization
- File-based dashboard persistence
- Markdown-based lore system
- Basic authentication (single-user or shared secret)

### Out of Scope (Future Work)

- Multi-tenant deployment
- Role-based access control
- Real-time streaming data
- Custom visualization types beyond Mosaic
- Mobile-native interface
- Offline/disconnected operation

## 1.4 Design Principles

### 1.4.1 Simplicity Over Flexibility

LoreBI favors convention over configuration. Rather than supporting every possible deployment model, it provides sensible defaults that work for most internal use cases.

### 1.4.2 Files Over Databases (Where Appropriate)

Lore is stored as markdown files. Dashboards are stored as JSON files. This enables:
- Version control with git
- Easy editing with any text editor
- Simple backup and restore
- No additional database dependencies

### 1.4.3 SQL as the Universal Interface

All data access goes through DuckDB SQL. This provides:
- A well-understood query language
- Consistent semantics across data sources
- Powerful analytical capabilities (window functions, CTEs, etc.)
- Easy debugging and logging

### 1.4.4 Declarative Visualization

Mosaic specifications are declarative JSON, not imperative code. This enables:
- Easy generation by Claude
- Validation and transformation
- Persistence and sharing
- Future rendering alternatives

## 1.5 Document Organization

This specification is organized as follows:

- [Section 2](./02-terminology.md): Terminology and conventions
- [Section 3](./03-architecture.md): System architecture and components
- [Section 4](./04-data-sources.md): Data source configuration
- [Section 5](./05-lore-system.md): Lore file format and usage
- [Section 6](./06-query-engine.md): DuckDB integration
- [Section 7](./07-mcp-interface.md): MCP tool definitions
- [Section 8](./08-visualization.md): Mosaic visualization
- [Section 9](./09-dashboard-persistence.md): Dashboard storage
- [Section 10](./10-deployment.md): Deployment and configuration
- [Section 11](./11-security.md): Security considerations
- [Section 12](./12-references.md): References
