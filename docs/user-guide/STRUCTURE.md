# POSR Documentation structure

Generated from `docs-automation/guide-catalog.mjs` (edit the catalog, not this file by hand).

```
POSR Documentation
│
├── 📘 Employee Guide
│   ├── Login
│   ├── Menu and order taking
│   ├── Quick Order
│   ├── Cart
│   ├── Payment screen
│   ├── Orders
│   ├── Customer display
│   ├── AI assistant
│   ├── Session lock, logout, and clock
│   ├── Settings
│   ├── License
│   ├── Tables and dine-in
│   └── Security re-authentication
│
├── 📗 Manager Guide
│   ├── Summary
│   ├── Kitchen
│   ├── Order display
│   ├── Delivery
│   ├── Closing
│   ├── Reports (operations)
│   └── Tip oversight
│
├── 📙 Inventory Guide
│   ├── Inventory overview
│   ├── Units and suppliers
│   ├── Items and stock master data
│   ├── Purchases
│   ├── Issues and returns
│   ├── Wastes
│   ├── Stock counts and transfers
│   ├── Kitchen reconciliation
│   ├── Recipes & production
│   └── Buffet menus & sessions
│
├── 📕 Accounts Guide
│   ├── Accounts overview
│   ├── Journal entries and account groups
│   └── Ledgers, P&L, and cash flow
│
├── 📒 HR Guide
│   ├── HR overview
│   ├── Employees
│   ├── Cost centers
│   ├── Attendance
│   ├── Leave
│   ├── Pay profiles & rules
│   ├── Payroll periods & runs
│   ├── Employee documents
│   ├── Performance notes
│   └── Tip distribution
│
├── 📓 Administrator Guide
│   ├── Manage overview
│   ├── Menus, categories, and dishes
│   ├── Floors and tables
│   ├── Discounts and coupons
│   ├── Kitchens and workflows
│   ├── Printers and print settings
│   ├── Payment types, taxes, and order types
│   ├── Users and roles
│   ├── QR / self ordering
│   ├── Item availability
│   ├── Security alerts
│   ├── Catalog publish
│   ├── Reports hub (administrator packs)
│   ├── Integrations
│   └── Advanced device settings
│
└── 🧭 How-to Guide
    ├── How to: Printers end-to-end
    ├── How to: Kitchen stations
    ├── How to: Floors and dine-in
    ├── How to: Users and roles
    ├── How to: Remote payments
    ├── How to: Discounts and coupons
    ├── How to: QR ordering
    ├── How to: Closing cycle
    ├── How to: Tips and distribution
    ├── How to: Delivery
    ├── How to: Fiscal integrations
    ├── How to: Recipe to production
    ├── How to: Hire to payroll
    └── How to: Customer display
```

## Build output

| Path | Description |
|------|-------------|
| `dist/{lang}/index.html` | Documentation hub |
| `dist/{lang}/{guide}/user-guide.html` | Role guide HTML |
| `dist/{lang}/{guide}/posr-*-guide.pdf` | Role guide PDF |
