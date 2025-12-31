# Section 5: Lore System

## 5.1 Overview

Lore is documentation that helps Claude understand your data. It's stored as a markdown field on each data source - not a separate system.

## 5.2 Storage

Lore is a text field on `lorebi.sources`:

```sql
CREATE TABLE lorebi.sources (
  name VARCHAR PRIMARY KEY,
  type VARCHAR NOT NULL,
  connection VARCHAR,
  query TEXT,
  schedule VARCHAR,
  format VARCHAR,
  path VARCHAR,
  options JSON,
  
  lore TEXT,                    -- Markdown documentation for this source
  
  created_at TIMESTAMP DEFAULT now(),
  created_by VARCHAR,
  last_refresh TIMESTAMP,
  last_error TEXT
);
```

## 5.3 What Lore Contains

Lore is freeform markdown that helps Claude understand the data:

```markdown
# Sales Data

## What's Here
Orders, customers, returns. This is the source of truth for revenue.

## Key Tables
- `orders` - One row per order line item
- `customers` - Customer master data
- `returns` - Return requests, join to orders on `order_id`

## Key Metrics
- **Revenue**: `SUM(quantity * unit_price)` from `orders`
- **Net Revenue**: Revenue minus returns
- **ASP**: Average selling price = Revenue / SUM(quantity)

## Related Data
- Dealer info is in the `dealer_master` source - join on `dealer_id`
- Product details in `production.products` - join on `product_id`
- For shipping status, check `logistics.shipments`

## Business Rules
- Orders with `status = 'CANCELLED'` should usually be excluded
- Turf dealers (type = 'TURF') have ~40% higher ASP than ag dealers
- Q4 = Oct-Dec, not calendar Q4

## Gotchas
- Orders before 2020 are in `legacy_orders`, different schema
- `revenue` column is pre-calculated but sometimes stale - compute from quantity * unit_price
- Customer names have trailing whitespace in older records

## Common Questions
"How are sales this month?" → revenue from orders, current month, exclude cancelled
"Compare turf vs ag" → group by dealer type, join to dealer_master
```

## 5.4 Cross-Source References

Lore can reference other sources. Claude reads all relevant lore and figures out joins:

```markdown
## Related Data
- Dealer info is in the `dealer_master` source - join on `dealer_id`
- Product details live in `production.products` - join on `product_id`
```

No enforcement, no foreign keys - just documentation. Claude queries across sources as needed.

## 5.5 How Claude Uses Lore

When a user asks a question:

1. Claude identifies relevant sources from the question
2. Claude reads lore for those sources
3. Lore mentions related sources → Claude reads that lore too
4. Claude writes SQL informed by terminology, metrics, gotchas
5. Claude explains results using business language from lore

**Example:**

> User: "How did turf dealers do vs ag last quarter?"

Claude reads `sales` lore, sees:
- "Turf dealers (type = 'TURF')" 
- "Join to dealer_master on dealer_id"
- "Q4 = Oct-Dec"

Claude reads `dealer_master` lore, writes:

```sql
SELECT 
  d.type,
  SUM(o.quantity * o.unit_price) as revenue
FROM sales.orders o
JOIN dealer_master d ON d.id = o.dealer_id
WHERE o.order_date >= '2025-10-01' 
  AND o.order_date < '2026-01-01'
  AND o.status != 'CANCELLED'
GROUP BY d.type;
```

## 5.6 Best Practices

### Be Specific
```markdown
-- Bad
Revenue is calculated from orders.

-- Good
Revenue = SUM(quantity * unit_price) from orders table. 
Exclude status = 'CANCELLED'. Use order_date for time filtering.
```

### Include SQL Examples
```markdown
## Common Queries

Monthly revenue:
SELECT DATE_TRUNC('month', order_date) as month, SUM(quantity * unit_price)
FROM orders WHERE status != 'CANCELLED' GROUP BY 1;
```

### Document Gotchas
```markdown
## Gotchas
- `revenue` column exists but is stale - always compute from quantity * unit_price
- Customer `region` is NULL for ~5% of records (pre-2021 data)
- Timezone is UTC, not local
```

### Reference Other Sources
```markdown
## Related Data
For X, see `source_name` - join on `column`.
```

## 5.7 Lore in the UI

Lore is edited inline on the source management page. See [Section 13: User Interface](./13-user-interface.md).
