# Appendix C: Example Lore Files

## C.1 Overview

This appendix provides complete example lore files for common domains.

## C.2 Operations Domain Example

```markdown
# Fertilizer Operations

Operations for converting chicken manure into fertilizer products across 
multiple production sites.

## Terminology

### Products

- **4-3-2 Pellets**: Our flagship product. NPK ratio 4-3-2. Premium pricing 
  for turf/lawn care market. Sold in 50lb bags or bulk.
  
- **Crumbles**: Broken/undersized pellets from the pelletizing process. 
  Sold at 20% discount for agricultural use. Same NPK as pellets.
  
- **Raw Compost**: Minimally processed material. Bulk sales only to 
  landscapers and farms. Lowest margin but moves volume.

### Metrics

- **Tons Out**: Finished product shipped to customers. This is the primary 
  volume metric. NOT the same as tons produced (some production goes to 
  inventory).
  
- **Shrink**: Moisture loss during processing. Calculated as:
  `(input_weight - output_weight) / input_weight * 100`
  Target: <15%. Alarm threshold: >20%.
  
- **Uptime**: Equipment operating hours / scheduled hours. Does NOT include 
  planned maintenance windows. Target: >85%.

- **Yield**: Tons out / tons in. Accounts for shrink and waste. Target: >80%.

### Sites

| Code | Name | Capacity (tons/day) | Products |
|------|------|---------------------|----------|
| SITE-A | Saranac | 80 | Pellets, Crumbles |
| SITE-B | Coldwater | 60 | Pellets, Crumbles |
| SITE-C | Ionia | 40 | Raw Compost only |

### Equipment

- **Pellet Mill**: Main production equipment. Each site has 1-2 mills.
- **Dryer**: Reduces moisture content. Bottleneck in wet conditions.
- **Screener**: Separates pellets from crumbles by size.
- **Bagger**: Packages product into 50lb bags.

## Business Rules

### Seasonality

- **Peak Season**: March-June (spring turf), September-October (fall ag)
- **Slow Season**: July-August (summer lull), December-February (winter)
- Production ramps up 4-6 weeks before peak to build inventory

### Pricing

- Turf channel: 40% premium over ag channel
- Bulk discount: 10% for orders >20 tons
- Dealer pricing: Net 30 terms, 2% early pay discount

### Quality

- Moisture target: 8-10% for pellets
- Product with moisture >12% is held for reprocessing
- All product tested for NPK accuracy monthly

## Data Locations

| Concept | Table | Key Columns | Refresh |
|---------|-------|-------------|---------|
| Daily production | `production_daily` | site, date, product, tons, shrink_pct | Daily 2am |
| Equipment status | `equipment_status` | site, equipment_id, status, uptime_pct | Live |
| Inventory | `inventory_current` | site, product, quantity, last_updated | Hourly |

## Common Questions

### "How did we do yesterday/last week/last month?"

Context: Means production volume (tons out) by site.

```sql
-- Last month example
SELECT 
  site,
  SUM(tons) as total_tons,
  AVG(shrink_pct) as avg_shrink,
  AVG(uptime_pct) as avg_uptime
FROM production_daily
WHERE date >= DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
  AND date < DATE_TRUNC('month', CURRENT_DATE)
GROUP BY site
ORDER BY total_tons DESC;
```

### "What's our inventory situation?"

Context: Current inventory levels, flagging low stock.

```sql
SELECT 
  site,
  product,
  quantity,
  CASE 
    WHEN quantity < 50 THEN 'CRITICAL'
    WHEN quantity < 200 THEN 'LOW'
    ELSE 'OK'
  END as status
FROM inventory_current
ORDER BY 
  CASE WHEN quantity < 50 THEN 1 WHEN quantity < 200 THEN 2 ELSE 3 END,
  quantity;
```

### "Why was production down at [site]?"

Context: Check equipment status and uptime.

```sql
SELECT 
  equipment_id,
  status,
  uptime_pct,
  last_status_change,
  notes
FROM equipment_status
WHERE site = '<site>'
  AND (status != 'Running' OR uptime_pct < 80)
ORDER BY uptime_pct;
```
```

## C.3 Sales Domain Example

```markdown
# Dealer Network

Sales and distribution through dealer network serving turf care and 
agricultural markets.

## Terminology

### Dealer Types

- **Turf Dealer**: Serves lawn care, golf courses, landscaping. Higher 
  margin, seasonal (spring/fall peaks).
  
- **Ag Dealer**: Serves farms and agricultural operations. Lower margin 
  but larger volumes.
  
- **Hybrid Dealer**: Serves both markets. Approximately 20% of network.

### Metrics

- **Revenue**: Total invoiced amount. Includes product + delivery fees.
  
- **Volume**: Total tons shipped. Primary metric for operations planning.
  
- **ASP (Average Selling Price)**: Revenue / Volume. Turf should be 
  ~40% higher than Ag.
  
- **Order Frequency**: Orders per month. Target: 2+ for active dealers.

### Territories

| Region | States | Manager |
|--------|--------|---------|
| Midwest | MI, OH, IN, IL | J. Smith |
| Northeast | NY, PA, NJ | M. Johnson |
| Southeast | GA, FL, SC, NC | R. Williams |

### Dealer Tiers

| Tier | Annual Revenue | Discount | Terms |
|------|---------------|----------|-------|
| Gold | >$500K | 15% | Net 45 |
| Silver | $100K-$500K | 10% | Net 30 |
| Bronze | <$100K | 5% | Net 15 |

## Business Rules

### Minimum Orders

- Standard: 2 pallets (2 tons)
- New dealers: 1 pallet first order allowed
- Bulk (>20 tons): Direct from plant, additional 10% discount

### Delivery

- Standard lead time: 5-7 business days
- Peak season: 7-10 business days
- Expedited (additional fee): 2-3 business days

### Credit

- Credit check required for terms >Net 15
- Credit hold at 60 days past due
- Collections process starts at 90 days

## Data Locations

| Concept | Table | Key Columns | Notes |
|---------|-------|-------------|-------|
| Dealers | `dealers` | id, name, type, tier, region | Master data |
| Orders | `orders` | id, dealer_id, order_date, status | Order header |
| Order Lines | `order_lines` | order_id, product_id, quantity, unit_price | |
| Shipments | `shipments` | order_id, ship_date, delivered_date, tons | |

## Common Questions

### "How are dealers performing?"

Context: Usually means revenue by dealer, compared to prior period.

```sql
SELECT 
  d.name,
  d.type,
  d.tier,
  SUM(ol.quantity * ol.unit_price) as revenue,
  SUM(ol.quantity) as tons,
  COUNT(DISTINCT o.id) as order_count
FROM dealers d
JOIN orders o ON o.dealer_id = d.id
JOIN order_lines ol ON ol.order_id = o.id
WHERE o.order_date >= CURRENT_DATE - INTERVAL '30 days'
GROUP BY d.id, d.name, d.type, d.tier
ORDER BY revenue DESC
LIMIT 20;
```

### "Compare turf vs ag this quarter"

```sql
SELECT 
  d.type,
  SUM(ol.quantity * ol.unit_price) as revenue,
  SUM(ol.quantity) as tons,
  SUM(ol.quantity * ol.unit_price) / SUM(ol.quantity) as asp
FROM dealers d
JOIN orders o ON o.dealer_id = d.id
JOIN order_lines ol ON ol.order_id = o.id
WHERE o.order_date >= DATE_TRUNC('quarter', CURRENT_DATE)
GROUP BY d.type;
```

### "Which dealers haven't ordered recently?"

Context: Identify at-risk dealers (no orders in 60+ days).

```sql
SELECT 
  d.name,
  d.type,
  d.tier,
  MAX(o.order_date) as last_order,
  CURRENT_DATE - MAX(o.order_date) as days_since_order
FROM dealers d
LEFT JOIN orders o ON o.dealer_id = d.id
GROUP BY d.id, d.name, d.type, d.tier
HAVING MAX(o.order_date) < CURRENT_DATE - INTERVAL '60 days'
   OR MAX(o.order_date) IS NULL
ORDER BY days_since_order DESC NULLS FIRST;
```
```

## C.4 Data Dictionary Example

```markdown
# Data Dictionary

Technical reference for all tables and columns in LoreBI.

## Tables Overview

| Table | Type | Description | Refresh |
|-------|------|-------------|---------|
| `production_daily` | View (File) | Daily production by site | Daily 2am |
| `equipment_status` | View (Live) | Real-time equipment status | Live |
| `inventory_current` | View (File) | Current inventory levels | Hourly |
| `dealers` | View (File) | Dealer master data | Daily |
| `orders` | Table (Extract) | Order headers | Daily 2am |
| `order_lines` | Table (Extract) | Order line items | Daily 2am |
| `shipments` | Table (Extract) | Shipment records | Daily 2am |

## production_daily

Daily aggregated production data from plant systems.

| Column | Type | Description |
|--------|------|-------------|
| `site` | VARCHAR | Site code (SITE-A, SITE-B, SITE-C) |
| `date` | DATE | Production date |
| `product` | VARCHAR | Product code (PELLETS, CRUMBLES, RAW) |
| `tons` | DOUBLE | Tons produced |
| `shrink_pct` | DOUBLE | Shrink percentage (0-100) |
| `uptime_pct` | DOUBLE | Equipment uptime percentage (0-100) |
| `shift_count` | INTEGER | Number of shifts run |

**Primary Key:** (site, date, product)

**Notes:**
- Data available from 2020-01-01
- Weekend production is typically lower
- December data may be incomplete due to holiday shutdowns

## dealers

Dealer master data.

| Column | Type | Description |
|--------|------|-------------|
| `id` | INTEGER | Unique dealer ID |
| `name` | VARCHAR | Dealer business name |
| `type` | VARCHAR | TURF, AG, or HYBRID |
| `tier` | VARCHAR | GOLD, SILVER, or BRONZE |
| `region` | VARCHAR | Sales region |
| `state` | VARCHAR | State code |
| `status` | VARCHAR | ACTIVE, INACTIVE, SUSPENDED |
| `credit_limit` | DOUBLE | Credit limit in dollars |
| `created_date` | DATE | Date dealer was added |

**Primary Key:** id

## orders

Order header records.

| Column | Type | Description |
|--------|------|-------------|
| `id` | INTEGER | Unique order ID |
| `dealer_id` | INTEGER | FK to dealers.id |
| `order_date` | DATE | Date order was placed |
| `status` | VARCHAR | PENDING, CONFIRMED, SHIPPED, DELIVERED, CANCELLED |
| `po_number` | VARCHAR | Customer PO number (optional) |
| `notes` | VARCHAR | Order notes |

**Primary Key:** id

**Foreign Keys:** dealer_id → dealers.id

## order_lines

Order line item details.

| Column | Type | Description |
|--------|------|-------------|
| `id` | INTEGER | Unique line ID |
| `order_id` | INTEGER | FK to orders.id |
| `product_id` | VARCHAR | Product code |
| `quantity` | DOUBLE | Quantity in tons |
| `unit_price` | DOUBLE | Price per ton |
| `discount_pct` | DOUBLE | Discount percentage applied |

**Primary Key:** id

**Foreign Keys:** order_id → orders.id

## Common Joins

### Orders with Dealer Info

```sql
SELECT o.*, d.name as dealer_name, d.type, d.region
FROM orders o
JOIN dealers d ON d.id = o.dealer_id;
```

### Full Order Details

```sql
SELECT 
  o.id as order_id,
  o.order_date,
  d.name as dealer_name,
  ol.product_id,
  ol.quantity,
  ol.unit_price,
  ol.quantity * ol.unit_price as line_total
FROM orders o
JOIN dealers d ON d.id = o.dealer_id
JOIN order_lines ol ON ol.order_id = o.id;
```

## Known Issues

1. **Historical data quality**: Data before 2020 was migrated from legacy 
   system and may have inconsistencies.

2. **Timezone**: All dates are in US Eastern time.

3. **Null handling**: Some older records have NULL in optional fields 
   that newer records populate.
```

## C.5 Best Practices Summary

When writing lore files:

1. **Be specific** - Include exact column names, table names, and SQL examples
2. **Explain context** - What does "performance" mean in this domain?
3. **Document edge cases** - What about weekends? Holidays? Null values?
4. **Include examples** - SQL queries that answer common questions
5. **Update regularly** - Review quarterly as business evolves
