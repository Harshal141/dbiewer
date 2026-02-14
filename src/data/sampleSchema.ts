import type { TableSchema } from "@/types/schema";

export const sampleSchema: TableSchema[] = [
  {
    name: "users",
    description: "Application user accounts",
    columns: [
      { name: "id", type: "uuid", primaryKey: true, description: "Unique identifier for each user" },
      { name: "email", type: "varchar(255)", description: "User email address, must be unique" },
      { name: "name", type: "varchar(100)", description: "Display name" },
      { name: "created_at", type: "timestamp", default: "now()", description: "Account creation timestamp" },
      { name: "updated_at", type: "timestamp", default: "now()", description: "Last profile update" },
    ],
    indexes: [
      { name: "idx_users_email", columns: ["email"], unique: true },
      { name: "idx_users_created_at", columns: ["created_at"], unique: false },
    ],
    enrichmentHistory: [
      {
        timestamp: "2026-02-10T14:30:00Z",
        author: "Harshal",
        comment: "Added updated_at column to track profile edits for analytics dashboard.",
        duration: "45m",
        decisionLink: "https://github.com/atlas-tech-inc/dbiewer/issues/12",
      },
      {
        timestamp: "2025-11-05T09:00:00Z",
        author: "Priya",
        comment: "Initial table creation with core user fields. Migrated from legacy auth_users table.",
        duration: "2h 15m",
        decisionLink: "https://github.com/atlas-tech-inc/dbiewer/issues/1",
      },
    ],
  },
  {
    name: "orders",
    description: "Customer purchase orders",
    columns: [
      { name: "id", type: "uuid", primaryKey: true, description: "Order identifier" },
      { name: "user_id", type: "uuid", references: { table: "users", column: "id" }, description: "Reference to the ordering user" },
      { name: "status", type: "enum", default: "'pending'", description: "Order status: pending, confirmed, shipped, delivered, cancelled" },
      { name: "total", type: "decimal(10,2)", default: "0.00", description: "Computed order total" },
      { name: "created_at", type: "timestamp", default: "now()" },
    ],
    indexes: [
      { name: "idx_orders_user_id", columns: ["user_id"], unique: false },
      { name: "idx_orders_status", columns: ["status"], unique: false },
      { name: "idx_orders_created_at", columns: ["created_at"], unique: false },
    ],
    enrichmentHistory: [
      {
        timestamp: "2026-01-20T11:00:00Z",
        author: "Harshal",
        comment: "Added status index to speed up dashboard queries filtering by order state.",
        duration: "30m",
      },
      {
        timestamp: "2025-12-01T16:45:00Z",
        author: "Arjun",
        comment: "Backfilled total column from order_items aggregation. Ran in batches of 10k.",
        duration: "1h 30m",
        decisionLink: "https://github.com/atlas-tech-inc/dbiewer/issues/8",
      },
    ],
  },
  {
    name: "products",
    description: "Product catalog",
    columns: [
      { name: "id", type: "uuid", primaryKey: true, description: "Product identifier" },
      { name: "name", type: "varchar(255)", description: "Product display name" },
      { name: "price", type: "decimal(10,2)", description: "Current selling price" },
      { name: "stock", type: "integer", default: "0", description: "Available inventory count" },
      { name: "created_at", type: "timestamp", default: "now()" },
    ],
    indexes: [
      { name: "idx_products_name", columns: ["name"], unique: false },
    ],
    enrichmentHistory: [
      {
        timestamp: "2026-02-01T10:00:00Z",
        author: "Priya",
        comment: "Added stock column for real-time inventory tracking. Default 0 for existing rows.",
        duration: "1h",
        decisionLink: "https://github.com/atlas-tech-inc/dbiewer/issues/15",
      },
    ],
  },
  {
    name: "order_items",
    description: "Line items within an order",
    columns: [
      { name: "id", type: "uuid", primaryKey: true, description: "Line item identifier" },
      { name: "order_id", type: "uuid", references: { table: "orders", column: "id" }, description: "Parent order reference" },
      { name: "product_id", type: "uuid", references: { table: "products", column: "id" }, description: "Referenced product" },
      { name: "quantity", type: "integer", default: "1", description: "Number of units" },
      { name: "unit_price", type: "decimal(10,2)", description: "Price at time of purchase" },
    ],
    indexes: [
      { name: "idx_order_items_order_id", columns: ["order_id"], unique: false },
      { name: "idx_order_items_product_id", columns: ["product_id"], unique: false },
      { name: "idx_order_items_composite", columns: ["order_id", "product_id"], unique: true },
    ],
    enrichmentHistory: [
      {
        timestamp: "2026-01-15T13:00:00Z",
        author: "Arjun",
        comment: "Added composite unique index on (order_id, product_id) to prevent duplicate line items. Deduplicated 34 existing rows.",
        duration: "2h",
        decisionLink: "https://github.com/atlas-tech-inc/dbiewer/issues/11",
      },
    ],
  },
  {
    name: "tasks",
    description: "Polymorphic tasks linked to any entity",
    columns: [
      { name: "id", type: "uuid", primaryKey: true, description: "Task identifier" },
      { name: "title", type: "varchar(255)", description: "Task title" },
      { name: "entity", type: "varchar(50)", description: "Target entity type: orders, products, users" },
      {
        name: "entity_id",
        type: "uuid",
        description: "ID of the referenced entity row",
        conditionalReferences: {
          discriminator: "entity",
          mapping: {
            orders: { table: "orders", column: "id" },
            products: { table: "products", column: "id" },
            users: { table: "users", column: "id" },
          },
        },
      },
      { name: "status", type: "enum", default: "'open'", description: "Task status: open, in_progress, done" },
      { name: "created_at", type: "timestamp", default: "now()" },
    ],
    indexes: [
      { name: "idx_tasks_entity", columns: ["entity", "entity_id"], unique: false },
    ],
    enrichmentHistory: [
      {
        timestamp: "2026-02-12T09:30:00Z",
        author: "Harshal",
        comment: "Created tasks table with polymorphic entity references for cross-table task tracking.",
        duration: "1h 15m",
      },
    ],
  },
];
