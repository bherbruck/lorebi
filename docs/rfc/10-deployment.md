# Section 10: Deployment

## 10.1 Overview

LoreBI is deployed as a single Docker container. This section covers container configuration, environment variables, and deployment patterns.

## 10.2 Container Image

### 10.2.1 Dockerfile

```dockerfile
FROM oven/bun:1.1-alpine

WORKDIR /app

# Install dependencies
COPY package.json bun.lockb ./
RUN bun install --frozen-lockfile --production

# Copy application
COPY src/ ./src/
COPY config/ ./config/

# Build frontend
COPY frontend/ ./frontend/
RUN bun run build:frontend

# Create directories for mounted volumes
RUN mkdir -p /app/lore /app/dashboards /data

# Runtime configuration
ENV NODE_ENV=production
ENV PORT=3000
ENV DATABASE_PATH=:memory:
ENV DASHBOARD_DIR=/app/dashboards

EXPOSE 3000

VOLUME ["/app/lore", "/app/dashboards", "/data", "/app/config"]

CMD ["bun", "run", "src/index.ts"]
```

### 10.2.2 Build

```bash
docker build -t lorebi:latest .
```

### 10.2.3 Image Size

Target image size: <150MB

| Component | Size |
|-----------|------|
| Base (bun:alpine) | ~90MB |
| Dependencies | ~30MB |
| Application | ~5MB |
| Frontend (built) | ~10MB |

## 10.3 Configuration

### 10.3.1 Environment Variables

| Variable | Description | Default | Required |
|----------|-------------|---------|----------|
| `PORT` | HTTP server port | `3000` | No |
| `DATABASE_PATH` | DuckDB database path | `:memory:` | No |
| `DASHBOARD_DIR` | Dashboard storage directory | `/app/dashboards` | No |
| `LORE_DIR` | Lore files directory | `/app/lore` | No |
| `CONFIG_DIR` | Configuration directory | `/app/config` | No |
| `QUERY_TIMEOUT_MS` | Query timeout in milliseconds | `30000` | No |
| `MAX_QUERY_ROWS` | Maximum rows returned | `10000` | No |
| `LOG_LEVEL` | Logging level (debug/info/warn/error) | `info` | No |

### 10.3.2 Database Connection Variables

For live database connections, credentials SHOULD be passed via environment variables:

| Variable | Description |
|----------|-------------|
| `POSTGRES_URL` | PostgreSQL connection URL |
| `MYSQL_URL` | MySQL connection URL |
| `MSSQL_URL` | SQL Server connection URL |

These are referenced in `datasources.yaml`:

```yaml
sources:
  - name: erp
    type: live
    connection: "${POSTGRES_URL}"
```

## 10.4 Volume Mounts

### 10.4.1 Required Volumes

| Mount Point | Purpose | Mode |
|-------------|---------|------|
| `/app/lore` | Lore markdown files | Read-only |
| `/app/config` | Configuration files | Read-only |
| `/app/dashboards` | Saved dashboards | Read-write |
| `/data` | Data files (Parquet, CSV) | Read-only or Read-write |

### 10.4.2 Docker Compose Example

```yaml
# docker-compose.yaml

services:
  lorebi:
    image: lorebi:latest
    ports:
      - "3000:3000"
    volumes:
      - ./lore:/app/lore:ro
      - ./config:/app/config:ro
      - ./dashboards:/app/dashboards
      - ./data:/data:ro
    environment:
      - PORT=3000
      - DATABASE_PATH=/data/lorebi.db
      - POSTGRES_URL=postgres://user:pass@db.example.com/erp
      - LOG_LEVEL=info
    restart: unless-stopped
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
```

## 10.5 Health Checks

### 10.5.1 Health Endpoint

```
GET /health
```

Response (healthy):
```json
{
  "status": "healthy",
  "version": "0.1.0",
  "uptime": 3600,
  "checks": {
    "database": "ok",
    "dashboards": "ok"
  }
}
```

Response (unhealthy):
```json
{
  "status": "unhealthy",
  "checks": {
    "database": "ok",
    "dashboards": "error: directory not writable"
  }
}
```

### 10.5.2 Readiness Endpoint

```
GET /ready
```

Returns 200 when the server is ready to accept requests, 503 otherwise.

## 10.6 Logging

### 10.6.1 Log Format

LoreBI SHOULD output structured JSON logs:

```json
{
  "timestamp": "2025-12-31T10:00:00.000Z",
  "level": "info",
  "message": "Query executed",
  "context": {
    "sql": "SELECT ...",
    "duration_ms": 45,
    "rows": 100
  }
}
```

### 10.6.2 Log Levels

| Level | Description |
|-------|-------------|
| `debug` | Detailed debugging information |
| `info` | Normal operational messages |
| `warn` | Warning conditions |
| `error` | Error conditions |

## 10.7 Deployment Patterns

### 10.7.1 Single Container (Development/Small Scale)

```bash
docker run -d \
  --name lorebi \
  -p 3000:3000 \
  -v $(pwd)/lore:/app/lore:ro \
  -v $(pwd)/config:/app/config:ro \
  -v $(pwd)/dashboards:/app/dashboards \
  -v $(pwd)/data:/data:ro \
  lorebi:latest
```

### 10.7.2 With Reverse Proxy (Production)

```yaml
# docker-compose.yaml

services:
  lorebi:
    image: lorebi:latest
    expose:
      - "3000"
    volumes:
      - ./lore:/app/lore:ro
      - ./config:/app/config:ro
      - ./dashboards:/app/dashboards
      - ./data:/data:ro
    environment:
      - DATABASE_PATH=/data/lorebi.db
    restart: unless-stopped

  nginx:
    image: nginx:alpine
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx.conf:/etc/nginx/nginx.conf:ro
      - ./certs:/etc/nginx/certs:ro
    depends_on:
      - lorebi
```

### 10.7.3 Kubernetes (Enterprise)

```yaml
# deployment.yaml

apiVersion: apps/v1
kind: Deployment
metadata:
  name: lorebi
spec:
  replicas: 1  # Single replica for embedded DB
  selector:
    matchLabels:
      app: lorebi
  template:
    metadata:
      labels:
        app: lorebi
    spec:
      containers:
        - name: lorebi
          image: lorebi:latest
          ports:
            - containerPort: 3000
          env:
            - name: DATABASE_PATH
              value: "/data/lorebi.db"
            - name: POSTGRES_URL
              valueFrom:
                secretKeyRef:
                  name: lorebi-secrets
                  key: postgres-url
          volumeMounts:
            - name: lore
              mountPath: /app/lore
              readOnly: true
            - name: config
              mountPath: /app/config
              readOnly: true
            - name: dashboards
              mountPath: /app/dashboards
            - name: data
              mountPath: /data
          livenessProbe:
            httpGet:
              path: /health
              port: 3000
            initialDelaySeconds: 10
            periodSeconds: 30
          readinessProbe:
            httpGet:
              path: /ready
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
      volumes:
        - name: lore
          configMap:
            name: lorebi-lore
        - name: config
          configMap:
            name: lorebi-config
        - name: dashboards
          persistentVolumeClaim:
            claimName: lorebi-dashboards
        - name: data
          persistentVolumeClaim:
            claimName: lorebi-data
```

## 10.8 Scaling Considerations

### 10.8.1 Horizontal Scaling

LoreBI with embedded DuckDB does NOT support horizontal scaling of the query engine. For high-availability:

1. Run single replica with persistent storage
2. Use external DuckDB server (future) for multi-replica deployment
3. Cache query results at a load balancer level

### 10.8.2 Vertical Scaling

DuckDB benefits from:
- More CPU cores (parallel query execution)
- More RAM (larger working sets)
- Fast storage (SSD for persistent mode)

Recommended minimums:
- Development: 1 CPU, 512MB RAM
- Production: 2+ CPU, 2GB+ RAM

## 10.9 Upgrades

### 10.9.1 Blue-Green Deployment

1. Deploy new version alongside old
2. Run health checks on new version
3. Switch traffic to new version
4. Keep old version for rollback

### 10.9.2 Rolling Update

For Kubernetes:

```yaml
spec:
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxUnavailable: 0
      maxSurge: 1
```

### 10.9.3 Database Migrations

If using persistent DuckDB storage, migrations may be required between versions:

```typescript
// src/migrations.ts

const migrations = [
  {
    version: 2,
    up: "ALTER TABLE dashboards ADD COLUMN tags TEXT[]",
  },
];

export async function runMigrations(db: Database) {
  const currentVersion = await db.query("PRAGMA user_version").then(r => r[0].user_version);
  
  for (const migration of migrations) {
    if (migration.version > currentVersion) {
      await db.exec(migration.up);
      await db.exec(`PRAGMA user_version = ${migration.version}`);
    }
  }
}
```
