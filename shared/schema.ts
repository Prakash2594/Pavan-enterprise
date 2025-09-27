import { pgTable, text, serial, integer, boolean, timestamp, decimal, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Roles table for dynamic role management
export const roles = pgTable("roles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(), // Admin, Sales, Inventory, Cashier, Manager, Marketing Executive, etc.
  displayName: text("display_name").notNull(), // User-friendly name like "Marketing Executive"
  description: text("description"),
  isSystemRole: boolean("is_system_role").default(false), // Cannot be deleted if true
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by"), // Will be populated after users table is created
});

// Role Permissions table for dynamic permission management
export const rolePermissions = pgTable("role_permissions", {
  id: serial("id").primaryKey(),
  roleId: integer("role_id").references(() => roles.id).notNull(),
  module: text("module").notNull(), // CRM, INVENTORY, POS, PURCHASES, ACCOUNTS, REPORTS, NOTIFICATIONS, SETTINGS
  level: text("level").notNull(), // FULL_ACCESS, VIEW_ONLY, OWN_DATA_ONLY, APPROVAL_REQUIRED, NO_ACCESS
  canCreate: boolean("can_create").default(false),
  canEdit: boolean("can_edit").default(false),
  canDelete: boolean("can_delete").default(false),
  canView: boolean("can_view").default(false),
  needsApproval: boolean("needs_approval").default(false),
  restrictions: text("restrictions").array(), // Array of restriction strings
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Users table with role-based access
export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  password: text("password").notNull(),
  name: text("name").notNull(),
  phone: text("phone"),
  roleId: integer("role_id").references(() => roles.id), // Reference to roles table
  role: text("role"), // Keep for backward compatibility during migration
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Leads table for CRM
export const leads = pgTable("leads", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  company: text("company"),
  email: text("email"),
  phone: text("phone"),
  source: text("source"), // Website, Referral, Cold Call, etc.
  status: text("status").notNull().default("New"), // New, Contacted, Follow-Up, Converted, Dropped
  assignedTo: integer("assigned_to").references(() => users.id),
  notes: text("notes"),
  value: decimal("value", { precision: 10, scale: 2 }),
  dueDate: timestamp("due_date"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Categories table for products
export const categories = pgTable("categories", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Suppliers table
export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  contact: text("contact"),
  email: text("email"),
  phone: text("phone"),
  address: text("address"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Purchase Orders table for vendor purchases
export const purchaseOrders = pgTable("purchase_orders", {
  id: serial("id").primaryKey(),
  poNumber: text("po_number").notNull().unique(), // PO001, PO002, etc.
  supplierId: integer("supplier_id").references(() => suppliers.id).notNull(),
  supplierName: text("supplier_name").notNull(),
  orderDate: timestamp("order_date").defaultNow(),
  expectedDate: timestamp("expected_date"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  status: text("status").default("Pending"), // Pending, Received, Cancelled
  notes: text("notes"),
  createdBy: integer("created_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
});

// Purchase Order items table
export const purchaseOrderItems = pgTable("purchase_order_items", {
  id: serial("id").primaryKey(),
  purchaseOrderId: integer("purchase_order_id").references(() => purchaseOrders.id),
  productId: integer("product_id").references(() => products.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
});

// Products table for inventory
export const products = pgTable("products", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sku: varchar("sku", { length: 50 }).notNull().unique(),
  categoryId: integer("category_id").references(() => categories.id),
  supplierId: integer("supplier_id").references(() => suppliers.id),
  costPrice: decimal("cost_price", { precision: 10, scale: 2 }).notNull(),
  sellPrice: decimal("sell_price", { precision: 10, scale: 2 }).notNull(),
  quantity: integer("quantity").default(0),
  threshold: integer("threshold").default(10),
  barcode: text("barcode"),
  imageUrl: text("image_url"),
  description: text("description"),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Orders table for sales
export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customerId: integer("customer_id").references(() => users.id),
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  customerPhone: text("customer_phone"),
  cashierId: integer("cashier_id").references(() => users.id),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  tax: decimal("tax", { precision: 10, scale: 2 }).default("0"),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  paymentMethod: text("payment_method"), // Cash, Card, UPI
  status: text("status").default("Completed"), // Pending, Completed, Cancelled
  createdAt: timestamp("created_at").defaultNow(),
});

// Order items table
export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").references(() => orders.id),
  productId: integer("product_id").references(() => products.id),
  productName: text("product_name").notNull(),
  quantity: integer("quantity").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull(),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
});

// Lead interactions for tracking communication
export const leadInteractions = pgTable("lead_interactions", {
  id: serial("id").primaryKey(),
  leadId: integer("lead_id").references(() => leads.id),
  userId: integer("user_id").references(() => users.id),
  type: text("type").notNull(), // Call, Email, Meeting, Note
  subject: text("subject"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Stock Ledger for inventory movement tracking
export const stockLedger = pgTable("stock_ledger", {
  id: serial("id").primaryKey(),
  productId: integer("product_id").references(() => products.id).notNull(),
  refType: text("ref_type").notNull(), // OPENING, PURCHASE, SALE, ADJUSTMENT, RETURN
  refId: integer("ref_id"), // Reference to order_id, purchase_id, etc.
  quantity: integer("quantity").notNull(), // Positive for IN, negative for OUT
  balanceAfter: integer("balance_after").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
});

// Customer Ledger for receivables tracking
export const customerLedger = pgTable("customer_ledger", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").references(() => users.id).notNull(),
  refType: text("ref_type").notNull(), // OPENING, SALE, PAYMENT, CREDIT_NOTE, ADJUSTMENT
  refId: integer("ref_id"), // Reference to order_id, payment_id, etc.
  debit: decimal("debit", { precision: 10, scale: 2 }).default("0"), // Amount owed by customer
  credit: decimal("credit", { precision: 10, scale: 2 }).default("0"), // Amount paid by customer
  balanceAfter: decimal("balance_after", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
});

// Supplier Ledger for payables tracking
export const supplierLedger = pgTable("supplier_ledger", {
  id: serial("id").primaryKey(),
  supplierId: integer("supplier_id").references(() => suppliers.id).notNull(),
  refType: text("ref_type").notNull(), // OPENING, PURCHASE, PAYMENT, DEBIT_NOTE, ADJUSTMENT
  refId: integer("ref_id"), // Reference to purchase_id, payment_id, etc.
  debit: decimal("debit", { precision: 10, scale: 2 }).default("0"), // Amount paid to supplier
  credit: decimal("credit", { precision: 10, scale: 2 }).default("0"), // Amount owed to supplier
  balanceAfter: decimal("balance_after", { precision: 10, scale: 2 }).notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  createdBy: integer("created_by").references(() => users.id),
});

// App configuration table for centralized settings
export const appConfig = pgTable("app_config", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  value: text("value").notNull(),
  description: text("description"),
  updatedAt: timestamp("updated_at").defaultNow(),
  updatedBy: integer("updated_by").references(() => users.id),
});

// Insert schemas
export const insertRoleSchema = createInsertSchema(roles).omit({ id: true, createdAt: true });
export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({ id: true, createdAt: true, updatedAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, createdAt: true });
export const insertSupplierSchema = createInsertSchema(suppliers).omit({ id: true, createdAt: true });
export const insertProductSchema = createInsertSchema(products).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOrderSchema = createInsertSchema(orders).omit({ id: true, createdAt: true });
export const insertOrderItemSchema = createInsertSchema(orderItems).omit({ id: true });
export const insertPurchaseOrderSchema = createInsertSchema(purchaseOrders).omit({ id: true, createdAt: true });
export const insertPurchaseOrderItemSchema = createInsertSchema(purchaseOrderItems).omit({ id: true });
export const insertLeadInteractionSchema = createInsertSchema(leadInteractions).omit({ id: true, createdAt: true });
export const insertStockLedgerSchema = createInsertSchema(stockLedger).omit({ id: true, createdAt: true });
export const insertCustomerLedgerSchema = createInsertSchema(customerLedger).omit({ id: true, createdAt: true });
export const insertSupplierLedgerSchema = createInsertSchema(supplierLedger).omit({ id: true, createdAt: true });
export const insertAppConfigSchema = createInsertSchema(appConfig).omit({ id: true, updatedAt: true });

// Types
export type Role = typeof roles.$inferSelect;
export type InsertRole = z.infer<typeof insertRoleSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Lead = typeof leads.$inferSelect;
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type Category = typeof categories.$inferSelect;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type Supplier = typeof suppliers.$inferSelect;
export type InsertSupplier = z.infer<typeof insertSupplierSchema>;
export type Product = typeof products.$inferSelect;
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Order = typeof orders.$inferSelect;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type PurchaseOrder = typeof purchaseOrders.$inferSelect;
export type InsertPurchaseOrder = z.infer<typeof insertPurchaseOrderSchema>;
export type PurchaseOrderItem = typeof purchaseOrderItems.$inferSelect;
export type InsertPurchaseOrderItem = z.infer<typeof insertPurchaseOrderItemSchema>;
export type LeadInteraction = typeof leadInteractions.$inferSelect;
export type InsertLeadInteraction = z.infer<typeof insertLeadInteractionSchema>;
export type StockLedger = typeof stockLedger.$inferSelect;
export type InsertStockLedger = z.infer<typeof insertStockLedgerSchema>;
export type CustomerLedger = typeof customerLedger.$inferSelect;
export type InsertCustomerLedger = z.infer<typeof insertCustomerLedgerSchema>;
export type SupplierLedger = typeof supplierLedger.$inferSelect;
export type InsertSupplierLedger = z.infer<typeof insertSupplierLedgerSchema>;
export type AppConfig = typeof appConfig.$inferSelect;
export type InsertAppConfig = z.infer<typeof insertAppConfigSchema>;
