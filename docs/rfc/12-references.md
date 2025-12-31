# Section 12: References

## 12.1 Normative References

These documents are required for implementation:

### DuckDB

- **DuckDB Documentation**  
  https://duckdb.org/docs/  
  Reference for SQL syntax, data types, and extensions.

- **DuckDB Node API (Neo)**  
  https://duckdb.org/docs/stable/clients/node_neo/overview  
  Official Node.js client documentation.

- **DuckDB Postgres Extension**  
  https://duckdb.org/docs/extensions/postgres  
  Documentation for attaching PostgreSQL databases.

- **DuckDB MySQL Extension**  
  https://duckdb.org/docs/extensions/mysql  
  Documentation for attaching MySQL databases.

### Mosaic

- **Mosaic Documentation**  
  https://uwdata.github.io/mosaic/  
  Reference for Mosaic specification format and APIs.

- **Mosaic Specification Schema**  
  https://github.com/uwdata/mosaic/tree/main/packages/spec  
  JSON Schema for Mosaic specifications.

- **vgplot Mark Reference**  
  https://uwdata.github.io/mosaic/vgplot/marks/  
  Documentation for available visualization marks.

### Bun

- **Bun Documentation**  
  https://bun.sh/docs  
  Reference for Bun runtime APIs and configuration.

- **Bun.serve() API**  
  https://bun.sh/docs/api/http  
  Documentation for Bun's HTTP server.

### MCP

- **Model Context Protocol Specification**  
  https://modelcontextprotocol.io/  
  Reference for MCP protocol and tool definitions.

## 12.2 Informative References

These documents provide additional context:

### Architecture

- **RFC 2119 - Key words for use in RFCs**  
  https://www.rfc-editor.org/rfc/rfc2119  
  Definition of MUST, SHOULD, MAY terminology.

- **The Twelve-Factor App**  
  https://12factor.net/  
  Best practices for building software-as-a-service apps.

### Data Formats

- **Apache Parquet**  
  https://parquet.apache.org/  
  Columnar storage format specification.

- **JSON Schema**  
  https://json-schema.org/  
  Schema language for JSON validation.

### Security

- **OWASP SQL Injection Prevention**  
  https://cheatsheetseries.owasp.org/cheatsheets/SQL_Injection_Prevention_Cheat_Sheet.html  
  Best practices for preventing SQL injection.

### Related Projects

- **Evidence**  
  https://evidence.dev/  
  Markdown-based BI tool (alternative approach).

- **Metabase**  
  https://www.metabase.com/  
  Open-source BI tool (alternative).

- **Apache Superset**  
  https://superset.apache.org/  
  Open-source data exploration platform.

## 12.3 Package Dependencies

### Runtime Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `@duckdb/node-api` | ^1.0.0 | Official DuckDB Node bindings |
| `hono` | ^4.0.0 | HTTP framework (optional) |
| `yaml` | ^2.0.0 | YAML parsing for configuration |

### Frontend Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `react` | ^18.0.0 | UI framework |
| `react-dom` | ^18.0.0 | React DOM renderer |
| `@uwdata/mosaic-core` | ^0.10.0 | Mosaic coordinator |
| `@uwdata/mosaic-spec` | ^0.10.0 | Mosaic specification parser |
| `@uwdata/vgplot` | ^0.10.0 | Mosaic visualization |

### Development Dependencies

| Package | Version | Purpose |
|---------|---------|---------|
| `typescript` | ^5.0.0 | Type checking |
| `vite` | ^5.0.0 | Frontend build tool |
| `@types/bun` | latest | Bun type definitions |

## 12.4 Version History

| Spec Version | Date | DuckDB | Mosaic | Bun |
|--------------|------|--------|--------|-----|
| 0.1.0-draft | 2025-12-31 | 1.1.x | 0.10.x | 1.1.x |
