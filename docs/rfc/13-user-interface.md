# Section 13: User Interface

## 13.1 Overview

LoreBI has two user roles with different capabilities:

| Role | Description | Access |
|------|-------------|--------|
| **Viewer** | Consumes dashboards, asks ad-hoc questions | Read-only data access |
| **Editor** | Creates/manages sources, dashboards, lore | Full data + config access |

## 13.2 Page Structure

```
/                           # Home
/ask                        # Ad-hoc questions (Viewer+)
/dashboards                 # Browse published dashboards (Viewer+)
/dashboards/:name           # View dashboard (Viewer+)

/manage                     # Editor home
/manage/sources             # List data sources (Editor)
/manage/sources/new         # Create data source (Editor)
/manage/sources/:name       # Edit source + lore (Editor)
/manage/dashboards          # List dashboards (Editor)
/manage/dashboards/new      # Create dashboard (Editor)
/manage/dashboards/:name    # Edit dashboard (Editor)

/settings                   # User settings
```

## 13.3 Home Page (`/`)

Landing page with quick access to key features.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                                        [Ask] [Dashboards]   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Welcome back                                                       │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  🔍 Ask a question about your data...                       │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  Recent Dashboards                                                  │
│  ─────────────────                                                  │
│  📊 Q4 Sales Report ...................... viewed 2 hours ago      │
│  📊 Production by Site ................... viewed yesterday        │
│  📊 Dealer Performance ................... viewed 3 days ago       │
│                                                                     │
│  [View All Dashboards]                                              │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## 13.4 Ask Page (`/ask`)

Chat interface for ad-hoc data exploration. Available to all users.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                                        [Ask] [Dashboards]   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │                                                             │   │
│  │  You: How did production compare month over month this      │   │
│  │       quarter?                                              │   │
│  │                                                             │   │
│  │  ─────────────────────────────────────────────────────────  │   │
│  │                                                             │   │
│  │  Claude: Here's production by month for Q4:                 │   │
│  │                                                             │   │
│  │  ┌─────────────────────────────────────────────────────┐   │   │
│  │  │  [Bar chart: Oct, Nov, Dec production]              │   │   │
│  │  │  ████████ Oct: 2,450 tons                           │   │   │
│  │  │  ██████████ Nov: 2,890 tons (+18%)                  │   │   │
│  │  │  █████████ Dec: 2,670 tons (-8%)                    │   │   │
│  │  └─────────────────────────────────────────────────────┘   │   │
│  │                                                             │   │
│  │  November was the strongest month, up 18% from October.    │   │
│  │  December dipped slightly due to holiday shutdowns.        │   │
│  │                                                             │   │
│  │  ─────────────────────────────────────────────────────────  │   │
│  │                                                             │   │
│  │  You: Break that down by site                               │   │
│  │                                                             │   │
│  │  ─────────────────────────────────────────────────────────  │   │
│  │                                                             │   │
│  │  Claude: Here's the breakdown by site:                      │   │
│  │                                                             │   │
│  │  ┌─────────────────────────────────────────────────────┐   │   │
│  │  │  [Grouped bar chart by site and month]              │   │   │
│  │  └─────────────────────────────────────────────────────┘   │   │
│  │                                                             │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Ask a follow-up question...                        [Send]  │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  [New conversation]                    [Save as Dashboard] (Editor) │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Conversational interface with Claude
- Visualizations render inline (Mosaic specs)
- Follow-up questions maintain context
- Editors can save conversation results as a dashboard

## 13.5 Dashboards List (`/dashboards`)

Browse published dashboards.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                                        [Ask] [Dashboards]   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Dashboards                                    🔍 [Search...]       │
│                                                                     │
│  Filter: [All] [Sales] [Production] [Operations]                    │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📊 Q4 Sales Report                                           │  │
│  │    Revenue and volume by region and dealer type              │  │
│  │    Tags: sales, quarterly          Updated: 2 hours ago      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📊 Production by Site                                        │  │
│  │    Daily production volumes with month-over-month comparison │  │
│  │    Tags: production, operations    Updated: yesterday        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📊 Dealer Performance                                        │  │
│  │    Top dealers by revenue, order frequency, growth           │  │
│  │    Tags: sales, dealers            Updated: 3 days ago       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## 13.6 Dashboard View (`/dashboards/:name`)

View a published dashboard with interactive filters.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                                        [Ask] [Dashboards]   │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Q4 Sales Report                                     [Edit] (Editor)│
│  Revenue and volume by region and dealer type                       │
│                                                                     │
│  Filters: [Region: All ▼] [Dealer Type: All ▼] [Date: Q4 2025 ▼]   │
│                                                                     │
│  ┌─────────────────────────────┐  ┌─────────────────────────────┐  │
│  │  Revenue by Region          │  │  Revenue by Dealer Type     │  │
│  │                             │  │                             │  │
│  │  ████████ Midwest: $2.4M    │  │  ██████████ Turf: $3.1M     │  │
│  │  ██████ Northeast: $1.8M    │  │  ████████ Ag: $2.2M         │  │
│  │  ████ Southeast: $1.1M      │  │  ████ Hybrid: $980K         │  │
│  │                             │  │                             │  │
│  └─────────────────────────────┘  └─────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  Revenue Trend                                               │  │
│  │                                                              │  │
│  │       ___/\___                                               │  │
│  │   ___/        \___                                           │  │
│  │  /                \                                          │  │
│  │  Oct      Nov      Dec                                       │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │  [Brush to filter]                                           │  │
│  │  |████████████████|                                          │  │
│  │  Oct              Dec                                        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Interactive Mosaic visualizations
- Cross-filtering between charts
- Dropdown/slider filters
- Editors see "Edit" button

## 13.7 Editor: Manage Home (`/manage`)

Editor landing page with quick access to management functions.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                              [Ask] [Dashboards] [Manage ●]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Manage                                                             │
│                                                                     │
│  ┌─────────────────────────┐  ┌─────────────────────────┐          │
│  │  📁 Data Sources        │  │  📊 Dashboards          │          │
│  │                         │  │                         │          │
│  │  5 sources configured   │  │  12 dashboards          │          │
│  │  3 live, 2 extracts     │  │  8 published, 4 drafts  │          │
│  │                         │  │                         │          │
│  │  [Manage Sources]       │  │  [Manage Dashboards]    │          │
│  └─────────────────────────┘  └─────────────────────────┘          │
│                                                                     │
│  Recent Activity                                                    │
│  ───────────────                                                    │
│  • sales_db refreshed ...................... 2 hours ago           │
│  • "Q4 Report" dashboard updated ........... yesterday             │
│  • production_daily extract failed ......... 2 days ago ⚠️         │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## 13.8 Editor: Sources List (`/manage/sources`)

List and manage data sources.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                              [Ask] [Dashboards] [Manage ●]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Data Sources                                      [+ New Source]   │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 🔗 erp_sales                                    ● Connected   │  │
│  │    Type: Live (Postgres)                                     │  │
│  │    Tables: orders, customers, products, returns              │  │
│  │    Lore: ✓ Documented                                        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 🔗 dealer_master                                ● Connected   │  │
│  │    Type: Live (Postgres)                                     │  │
│  │    Tables: dealers, territories, tiers                       │  │
│  │    Lore: ✓ Documented                                        │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📦 production_daily                             ● Healthy     │  │
│  │    Type: Extract (Parquet)     Schedule: Daily 2am           │  │
│  │    Last refresh: 6 hours ago   Rows: 45,230                  │  │
│  │    Lore: ✗ Not documented                                    │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 🔒 erp_core                                     ● Connected   │  │
│  │    Type: Live (Postgres)                        [Provisioned] │  │
│  │    Tables: ...                                               │  │
│  │    ⚠️ Read-only - managed by configuration                   │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Notes:**
- Provisioned sources show lock icon, cannot be edited
- Status indicators: Connected, Healthy, Error, Refreshing
- Lore status shows if documentation exists

## 13.9 Editor: Source Detail (`/manage/sources/:name`)

Edit a data source and its lore.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                              [Ask] [Dashboards] [Manage ●]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ← Back to Sources                                                  │
│                                                                     │
│  erp_sales                                    ● Connected           │
│  ═══════════════════════════════════════════════════════════════   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ Connection                                                   │   │
│  ├─────────────────────────────────────────────────────────────┤   │
│  │ Type:       [Live (Postgres) ▼]                             │   │
│  │ Host:       [erp.internal____________]                      │   │
│  │ Database:   [sales___________________]                      │   │
│  │ User:       [readonly________________]                      │   │
│  │ Password:   [••••••••________________]                      │   │
│  │                                                             │   │
│  │ [Test Connection]                        [Save Changes]     │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ Schema                                      [Refresh Schema] │   │
│  ├─────────────────────────────────────────────────────────────┤   │
│  │ Tables:                                                     │   │
│  │   📋 orders (order_id, customer_id, product_id, ...)       │   │
│  │   📋 customers (id, name, region, type, ...)               │   │
│  │   📋 products (id, name, category, unit_price, ...)        │   │
│  │   📋 returns (id, order_id, reason, amount, ...)           │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │ Lore                                    [Generate with AI]   │   │
│  ├─────────────────────────────────────────────────────────────┤   │
│  │ # Sales Data                                                │   │
│  │                                                             │   │
│  │ ## What's Here                                              │   │
│  │ Orders, customers, returns. Source of truth for revenue.   │   │
│  │                                                             │   │
│  │ ## Key Metrics                                              │   │
│  │ - **Revenue**: `SUM(quantity * unit_price)` from orders    │   │
│  │ - **Net Revenue**: Revenue minus returns                   │   │
│  │                                                             │   │
│  │ ## Related Data                                             │   │
│  │ - Dealer info in `dealer_master` - join on `dealer_id`     │   │
│  │ - Product details in `production.products`                 │   │
│  │                                                             │   │
│  │ ## Gotchas                                                  │   │
│  │ - Exclude `status = 'CANCELLED'` orders                    │   │
│  │ - `revenue` column is stale, compute from qty * price      │   │
│  │                                                             │   │
│  │ [Save Lore]                                                 │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
│  [Delete Source]                                                    │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Connection settings (type, credentials)
- Schema browser (tables, columns)
- Inline lore editor (markdown)
- "Generate with AI" button to draft lore from schema
- Test connection button

## 13.10 Editor: New Source (`/manage/sources/new`)

Create a new data source with AI assistance.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                              [Ask] [Dashboards] [Manage ●]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ← Back to Sources                                                  │
│                                                                     │
│  New Data Source                                                    │
│  ═══════════════════════════════════════════════════════════════   │
│                                                                     │
│  ┌──────────────────────────┬──────────────────────────────────┐   │
│  │                          │                                  │   │
│  │  Chat with Claude:       │  Preview                         │   │
│  │                          │                                  │   │
│  │  Claude: What data       │  Name: [________________]        │   │
│  │  source would you like   │  Type: [Live ▼]                  │   │
│  │  to connect?             │                                  │   │
│  │                          │  Connection:                     │   │
│  │  You: I need to connect  │  Host: [erp.internal___]         │   │
│  │  to our ERP database.    │  Database: [sales______]         │   │
│  │  It's Postgres on        │  User: [readonly______]          │   │
│  │  erp.internal            │  Password: [__________]          │   │
│  │                          │                                  │   │
│  │  Claude: Got it. What's  │  Status: ⏳ Not tested           │   │
│  │  the database name and   │                                  │   │
│  │  credentials?            │  [Test Connection]               │   │
│  │                          │                                  │   │
│  │  You: Database is        │                                  │   │
│  │  "sales", user           │                                  │   │
│  │  "readonly" password     │                                  │   │
│  │  "hunter2"               │                                  │   │
│  │                          │                                  │   │
│  │  Claude: Testing...      │                                  │   │
│  │  ✓ Connected! I found    │                                  │   │
│  │  4 tables: orders,       │                                  │   │
│  │  customers, products,    │                                  │   │
│  │  returns. Want me to     │                                  │   │
│  │  generate lore?          │                                  │   │
│  │                          │                                  │   │
│  │  [___________________]   │                                  │   │
│  │                 [Send]   │                                  │   │
│  │                          │                                  │   │
│  └──────────────────────────┴──────────────────────────────────┘   │
│                                                                     │
│                                              [Cancel] [Create Source]│
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Chat-driven source creation
- Claude helps with connection details
- Auto-detects schema on successful connection
- Offers to generate initial lore

## 13.11 Editor: Dashboards List (`/manage/dashboards`)

Manage dashboards with draft/published status.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                              [Ask] [Dashboards] [Manage ●]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  Dashboards                                      [+ New Dashboard]  │
│                                                                     │
│  Filter: [All] [Published] [Drafts]                                 │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📊 Q4 Sales Report                              ● Published   │  │
│  │    Revenue and volume by region and dealer type              │  │
│  │    Updated: 2 hours ago                          [Edit]      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📊 Production by Site                           ● Published   │  │
│  │    Daily production volumes                                  │  │
│  │    Updated: yesterday                            [Edit]      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
│  ┌──────────────────────────────────────────────────────────────┐  │
│  │ 📝 Inventory Analysis                           ○ Draft      │  │
│  │    Work in progress                                          │  │
│  │    Updated: 3 days ago                           [Edit]      │  │
│  └──────────────────────────────────────────────────────────────┘  │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

## 13.12 Editor: Dashboard Editor (`/manage/dashboards/:name`)

Create/edit dashboards with AI assistance and live preview.

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                              [Ask] [Dashboards] [Manage ●]  │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ← Back to Dashboards                                               │
│                                                                     │
│  Q4 Sales Report                               ● Published          │
│  ═══════════════════════════════════════════════════════════════   │
│                                                                     │
│  Title: [Q4 Sales Report____________________]                       │
│  Description: [Revenue and volume by region and dealer type___]    │
│  Tags: [sales, quarterly, q4]                                       │
│                                                                     │
│  ┌──────────────────────────┬──────────────────────────────────┐   │
│  │                          │                                  │   │
│  │  Chat with Claude:       │  Live Preview                    │   │
│  │                          │                                  │   │
│  │  You: Add a bar chart    │  ┌────────────────────────────┐ │   │
│  │  showing revenue by      │  │ Revenue by Region          │ │   │
│  │  region                  │  │                            │ │   │
│  │                          │  │ ████████ Midwest: $2.4M    │ │   │
│  │  Claude: Added. Here's   │  │ ██████ Northeast: $1.8M    │ │   │
│  │  the revenue breakdown.  │  │ ████ Southeast: $1.1M      │ │   │
│  │  Want me to add a filter │  └────────────────────────────┘ │   │
│  │  for date range?         │                                  │   │
│  │                          │  ┌────────────────────────────┐ │   │
│  │  You: Yes, and add a     │  │ Monthly Trend              │ │   │
│  │  monthly trend line      │  │     /\                     │ │   │
│  │  below it                │  │   _/  \_                   │ │   │
│  │                          │  │  /      \                  │ │   │
│  │  Claude: Done. I've      │  │ Oct  Nov  Dec              │ │   │
│  │  added a date filter     │  └────────────────────────────┘ │   │
│  │  and trend chart.        │                                  │   │
│  │                          │  Filters:                        │   │
│  │  [___________________]   │  [Date: Q4 2025 ▼]              │   │
│  │                 [Send]   │                                  │   │
│  │                          │                                  │   │
│  └──────────────────────────┴──────────────────────────────────┘   │
│                                                                     │
│  [Delete]              [Save Draft] [Unpublish] [Save & Publish]   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘
```

**Features:**
- Split view: chat + live preview
- Claude adds/modifies charts based on conversation
- Preview updates in real-time
- Save as draft or publish
- Metadata editing (title, description, tags)

## 13.13 Navigation

### Header (All Pages)

```
┌─────────────────────────────────────────────────────────────────────┐
│  LoreBI                                [Ask] [Dashboards] [Manage]  │
└─────────────────────────────────────────────────────────────────────┘
```

- **Logo**: Links to home
- **Ask**: Ad-hoc questions (`/ask`)
- **Dashboards**: Browse published dashboards (`/dashboards`)
- **Manage**: Editor section (`/manage`) - only visible to Editors

### Editor Subnav (Manage Pages)

```
┌─────────────────────────────────────────────────────────────────────┐
│  [Overview] [Sources] [Dashboards]                                  │
└─────────────────────────────────────────────────────────────────────┘
```

## 13.14 Authentication & Roles

### 13.14.1 Role Assignment

Roles are configured externally (environment variable, reverse proxy header, or future: database):

```typescript
// Simple: environment-based
const EDITORS = process.env.LOREBI_EDITORS?.split(',') || [];

function getRole(user: string): 'viewer' | 'editor' {
  return EDITORS.includes(user) ? 'editor' : 'viewer';
}
```

### 13.14.2 Route Protection

```typescript
// Editor routes require editor role
app.use('/manage/*', requireRole('editor'));

// API routes for mutations require editor role
app.post('/api/sources/*', requireRole('editor'));
app.put('/api/sources/*', requireRole('editor'));
app.delete('/api/sources/*', requireRole('editor'));
app.post('/api/dashboards/*', requireRole('editor'));
app.put('/api/dashboards/*', requireRole('editor'));
app.delete('/api/dashboards/*', requireRole('editor'));
```

### 13.14.3 UI Adaptation

- Editors see "Manage" nav item
- Editors see "Edit" buttons on dashboards
- Editors see "Save as Dashboard" on `/ask`
- Viewers see read-only interface

## 13.15 Mobile Considerations

Dashboard viewing should be responsive:
- Charts resize to viewport
- Filters collapse to dropdown menu
- Side-by-side layouts stack vertically

Editor functions (source management, dashboard creation) are desktop-optimized - complex enough that mobile editing isn't prioritized for v1.

## 13.16 Component Library

LoreBI uses:
- **React** for UI components
- **Tailwind CSS** for styling
- **Mosaic/vgplot** for visualizations
- **shadcn/ui** for UI primitives (buttons, inputs, dialogs)

No custom design system for v1 - use shadcn defaults.
