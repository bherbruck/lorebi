# Section 11: Security Considerations

## 11.1 Overview

This section describes security considerations for LoreBI deployments. LoreBI is designed for internal/trusted environments; additional hardening may be required for other deployment scenarios.

## 11.2 Threat Model

### 11.2.1 Assumed Trust

LoreBI assumes:
- Authenticated users are trusted to query any accessible data
- The network between LoreBI and data sources is trusted
- The deployment environment is secured at the infrastructure level

### 11.2.2 Primary Threats

| Threat | Risk | Mitigation |
|--------|------|------------|
| SQL injection | High | Query validation, read-only enforcement |
| Unauthorized data access | Medium | Authentication, network isolation |
| Credential exposure | High | Environment variables, secrets management |
| Denial of service | Medium | Query timeouts, rate limiting |
| Data exfiltration | Medium | Row limits, audit logging |

## 11.3 SQL Injection Prevention

### 11.3.1 Read-Only Enforcement

LoreBI MUST reject write operations:

```typescript
const WRITE_PATTERNS = [
  /^\s*(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE|GRANT|REVOKE)/i,
  /;\s*(INSERT|UPDATE|DELETE|DROP|CREATE|ALTER|TRUNCATE)/i,
];

export function validateReadOnly(sql: string): void {
  for (const pattern of WRITE_PATTERNS) {
    if (pattern.test(sql)) {
      throw new Error('Write operations are not allowed');
    }
  }
}
```

### 11.3.2 Identifier Validation

Table and column names MUST be validated:

```typescript
export function validateIdentifier(name: string): void {
  if (!/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
    throw new Error(`Invalid identifier: ${name}`);
  }
}
```

### 11.3.3 DuckDB Read-Only Mode

For additional protection, attach external databases in read-only mode:

```sql
ATTACH 'postgres:...' AS erp READ_ONLY;
```

## 11.4 Authentication

### 11.4.1 Options

LoreBI supports multiple authentication approaches:

| Method | Use Case | Configuration |
|--------|----------|---------------|
| None | Development only | `AUTH_ENABLED=false` |
| Shared secret | Internal tools | `AUTH_SECRET=<token>` |
| Reverse proxy | Enterprise SSO | Trust `X-User` header |

### 11.4.2 Shared Secret

```typescript
// src/auth.ts

const AUTH_SECRET = process.env.AUTH_SECRET;

export function authenticate(req: Request): boolean {
  if (!AUTH_SECRET) return true; // Auth disabled
  
  const token = req.headers.get('Authorization')?.replace('Bearer ', '');
  return token === AUTH_SECRET;
}
```

Usage:

```bash
curl -H "Authorization: Bearer ${AUTH_SECRET}" http://localhost:3000/api/query
```

### 11.4.3 Reverse Proxy Authentication

When behind an authenticating reverse proxy:

```typescript
const TRUST_PROXY = process.env.TRUST_PROXY === 'true';

export function getUser(req: Request): string | null {
  if (!TRUST_PROXY) return null;
  return req.headers.get('X-User');
}
```

> **Warning:** Only enable `TRUST_PROXY` when LoreBI is behind a trusted reverse proxy that sets the `X-User` header.

## 11.5 Credential Management

### 11.5.1 Environment Variables

Database credentials MUST be passed via environment variables, never committed to source control:

```yaml
# docker-compose.yaml
services:
  lorebi:
    environment:
      - POSTGRES_URL=${POSTGRES_URL}  # From .env file or secrets manager
```

### 11.5.2 Kubernetes Secrets

```yaml
apiVersion: v1
kind: Secret
metadata:
  name: lorebi-secrets
type: Opaque
stringData:
  postgres-url: "postgres://user:pass@host/db"
```

### 11.5.3 Secrets Rotation

When rotating database credentials:

1. Update secret in secrets manager
2. Restart LoreBI container to pick up new credentials
3. Verify connectivity

## 11.6 Network Security

### 11.6.1 Internal Network

LoreBI SHOULD be deployed on an internal network, not exposed to the public internet.

### 11.6.2 TLS

For production deployments, TLS SHOULD be terminated at a reverse proxy:

```nginx
# nginx.conf
server {
    listen 443 ssl;
    ssl_certificate /etc/nginx/certs/cert.pem;
    ssl_certificate_key /etc/nginx/certs/key.pem;
    
    location / {
        proxy_pass http://lorebi:3000;
    }
}
```

### 11.6.3 Database Connections

Connections to external databases SHOULD use TLS:

```yaml
sources:
  - name: erp
    type: live
    connection: "postgres:host=erp.local dbname=prod sslmode=require"
```

## 11.7 Query Safety

### 11.7.1 Timeouts

All queries MUST have a timeout to prevent runaway queries:

```typescript
const QUERY_TIMEOUT_MS = parseInt(process.env.QUERY_TIMEOUT_MS || '30000');
```

### 11.7.2 Row Limits

Queries SHOULD be limited to prevent memory exhaustion:

```typescript
const MAX_ROWS = parseInt(process.env.MAX_QUERY_ROWS || '10000');
```

### 11.7.3 Rate Limiting

LoreBI SHOULD implement rate limiting:

```typescript
const rateLimiter = new Map<string, number[]>();
const RATE_LIMIT = 100; // requests per minute

export function checkRateLimit(clientId: string): boolean {
  const now = Date.now();
  const windowStart = now - 60000;
  
  const requests = rateLimiter.get(clientId) || [];
  const recentRequests = requests.filter(t => t > windowStart);
  
  if (recentRequests.length >= RATE_LIMIT) {
    return false;
  }
  
  recentRequests.push(now);
  rateLimiter.set(clientId, recentRequests);
  return true;
}
```

## 11.8 Audit Logging

### 11.8.1 Query Logging

All queries SHOULD be logged with context:

```typescript
function logQuery(sql: string, user: string | null, duration: number) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    event: 'query',
    user,
    sql: sql.substring(0, 1000), // Truncate long queries
    duration_ms: duration,
  }));
}
```

### 11.8.2 Dashboard Access Logging

Dashboard operations SHOULD be logged:

```typescript
function logDashboardAccess(action: string, name: string, user: string | null) {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    level: 'info',
    event: 'dashboard',
    action, // 'view', 'create', 'update', 'delete'
    name,
    user,
  }));
}
```

## 11.9 Data Protection

### 11.9.1 Sensitive Data

LoreBI does not implement field-level access control. If data sources contain sensitive information:

1. Create views that exclude sensitive columns
2. Use database-level permissions to restrict LoreBI's access
3. Document sensitive data in lore files with warnings

### 11.9.2 Dashboard Data

Saved dashboards may contain query results or references to sensitive data. Ensure the dashboard directory has appropriate filesystem permissions.

## 11.10 Security Checklist

Before production deployment:

- [ ] Authentication enabled (`AUTH_SECRET` or reverse proxy)
- [ ] TLS enabled (via reverse proxy)
- [ ] Database credentials in secrets manager
- [ ] External databases attached read-only
- [ ] Query timeout configured
- [ ] Row limit configured
- [ ] Rate limiting enabled
- [ ] Audit logging enabled
- [ ] Network isolation configured
- [ ] Dashboard directory permissions verified
