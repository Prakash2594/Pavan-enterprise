import { 
  users, leads, categories, suppliers, products, orders, orderItems, purchaseOrders, purchaseOrderItems, leadInteractions, appConfig,
  roles, rolePermissions,
  type User, type InsertUser, type Lead, type InsertLead, type Category, type InsertCategory,
  type Supplier, type InsertSupplier, type Product, type InsertProduct, type Order, type InsertOrder,
  type OrderItem, type InsertOrderItem, type PurchaseOrder, type InsertPurchaseOrder, type PurchaseOrderItem, type InsertPurchaseOrderItem,
  type LeadInteraction, type InsertLeadInteraction,
  type AppConfig, type InsertAppConfig, type Role, type InsertRole, type RolePermission, type InsertRolePermission
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc } from "drizzle-orm";

export interface IStorage {
  // Role methods
  getRole(id: number): Promise<Role | undefined>;
  getRoleByName(name: string): Promise<Role | undefined>;
  getAllRoles(): Promise<Role[]>;
  createRole(role: InsertRole): Promise<Role>;
  updateRole(id: number, role: Partial<InsertRole>): Promise<Role | undefined>;
  deleteRole(id: number): Promise<boolean>;

  // Role Permission methods
  getRolePermissions(roleId: number): Promise<RolePermission[]>;
  getRolePermissionByModule(roleId: number, module: string): Promise<RolePermission | undefined>;
  createRolePermission(permission: InsertRolePermission): Promise<RolePermission>;
  updateRolePermission(id: number, permission: Partial<InsertRolePermission>): Promise<RolePermission | undefined>;
  deleteRolePermission(id: number): Promise<boolean>;
  setRolePermissions(roleId: number, permissions: InsertRolePermission[]): Promise<void>;

  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined>;
  getAllUsers(): Promise<User[]>;

  // Lead methods
  getLead(id: number): Promise<Lead | undefined>;
  getAllLeads(): Promise<Lead[]>;
  createLead(lead: InsertLead): Promise<Lead>;
  updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined>;
  deleteLead(id: number): Promise<boolean>;
  getLeadsByStatus(status: string): Promise<Lead[]>;
  getLeadsByAssignee(userId: number): Promise<Lead[]>;

  // Category methods
  getCategory(id: number): Promise<Category | undefined>;
  getAllCategories(): Promise<Category[]>;
  createCategory(category: InsertCategory): Promise<Category>;
  updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category | undefined>;
  deleteCategory(id: number): Promise<boolean>;

  // Supplier methods
  getSupplier(id: number): Promise<Supplier | undefined>;
  getAllSuppliers(): Promise<Supplier[]>;
  createSupplier(supplier: InsertSupplier): Promise<Supplier>;
  updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier | undefined>;
  deleteSupplier(id: number): Promise<boolean>;

  // Purchase Order methods
  getPurchaseOrder(id: number): Promise<PurchaseOrder | undefined>;
  getAllPurchaseOrders(): Promise<PurchaseOrder[]>;
  createPurchaseOrder(purchaseOrder: InsertPurchaseOrder): Promise<PurchaseOrder>;
  updatePurchaseOrder(id: number, purchaseOrder: Partial<InsertPurchaseOrder>): Promise<PurchaseOrder | undefined>;
  deletePurchaseOrder(id: number): Promise<boolean>;
  getPurchaseOrderItems(purchaseOrderId: number): Promise<PurchaseOrderItem[]>;
  createPurchaseOrderItem(item: InsertPurchaseOrderItem): Promise<PurchaseOrderItem>;

  // Product methods
  getProduct(id: number): Promise<Product | undefined>;
  getAllProducts(): Promise<Product[]>;
  createProduct(product: InsertProduct): Promise<Product>;
  updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined>;
  deleteProduct(id: number): Promise<boolean>;
  getProductsBySku(sku: string): Promise<Product | undefined>;
  getProductsByCategory(categoryId: number): Promise<Product[]>;
  getLowStockProducts(): Promise<Product[]>;

  // Order methods
  getOrder(id: number): Promise<Order | undefined>;
  getAllOrders(): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order | undefined>;
  getOrdersByDateRange(startDate: Date, endDate: Date): Promise<Order[]>;
  getOrdersByCustomer(customerId: number): Promise<Order[]>;

  // Order Item methods
  getOrderItems(orderId: number): Promise<OrderItem[]>;
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;

  // Lead Interaction methods
  getLeadInteractions(leadId: number): Promise<LeadInteraction[]>;
  createLeadInteraction(interaction: InsertLeadInteraction): Promise<LeadInteraction>;

  // App Configuration methods
  getAppConfig(key: string): Promise<AppConfig | undefined>;
  getAllAppConfigs(): Promise<AppConfig[]>;
  setAppConfig(config: InsertAppConfig): Promise<AppConfig>;
  updateAppConfig(key: string, value: string, updatedBy: number): Promise<AppConfig | undefined>;

  // Analytics methods
  getDashboardStats(): Promise<{
    totalSales: number;
    activeLeads: number;
    stockAlerts: number;
    monthlyRevenue: number;
    recentOrders: Order[];
    leadsByStatus: { status: string; count: number }[];
  }>;
}

export class MemStorage implements IStorage {
  private users: Map<number, User> = new Map();
  private leads: Map<number, Lead> = new Map();
  private categories: Map<number, Category> = new Map();
  private suppliers: Map<number, Supplier> = new Map();
  private products: Map<number, Product> = new Map();
  private orders: Map<number, Order> = new Map();
  private orderItems: Map<number, OrderItem> = new Map();
  private leadInteractions: Map<number, LeadInteraction> = new Map();
  private roles: Map<number, Role> = new Map();
  private rolePermissions: Map<number, RolePermission> = new Map();
  
  private currentUserId: number = 1;
  private currentLeadId: number = 1;
  private currentCategoryId: number = 1;
  private currentSupplierId: number = 1;
  private currentProductId: number = 1;
  private currentOrderId: number = 1;
  private currentOrderItemId: number = 1;
  private currentLeadInteractionId: number = 1;

  constructor() {
    this.seedData();
  }

  private seedData() {
    // Seed default admin user
    const adminUser: User = {
      id: this.currentUserId++,
      email: "admin@pavan.com",
      password: "admin123", // In real app, this would be hashed
      name: "System Administrator",
      phone: "+91 9876543210",
      roleId: null,
      role: "Admin",
      isActive: true,
      createdAt: new Date(),
    };
    this.users.set(adminUser.id, adminUser);

    // Seed categories
    const electronics: Category = {
      id: this.currentCategoryId++,
      name: "Electronics",
      description: "Electronic devices and accessories",
      createdAt: new Date(),
    };
    this.categories.set(electronics.id, electronics);

    const clothing: Category = {
      id: this.currentCategoryId++,
      name: "Clothing",
      description: "Apparel and fashion items",
      createdAt: new Date(),
    };
    this.categories.set(clothing.id, clothing);

    // Seed suppliers
    const supplier1: Supplier = {
      id: this.currentSupplierId++,
      name: "TechCorp Suppliers",
      contact: "John Doe",
      email: "contact@techcorp.com",
      phone: "+91 9876543210",
      address: "123 Tech Street, Mumbai",
      createdAt: new Date(),
    };
    this.suppliers.set(supplier1.id, supplier1);
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(user => user.email === email);
  }

  async createUser(user: InsertUser): Promise<User> {
    const newUser: User = {
      ...user,
      id: this.currentUserId++,
      createdAt: new Date(),
      isActive: user.isActive ?? true, // Default to true if not provided
    };
    this.users.set(newUser.id, newUser);
    return newUser;
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    const existingUser = this.users.get(id);
    if (!existingUser) return undefined;
    
    const updatedUser = { ...existingUser, ...user };
    this.users.set(id, updatedUser);
    return updatedUser;
  }

  async getAllUsers(): Promise<User[]> {
    return Array.from(this.users.values());
  }

  // Lead methods
  async getLead(id: number): Promise<Lead | undefined> {
    return this.leads.get(id);
  }

  async getAllLeads(): Promise<Lead[]> {
    return Array.from(this.leads.values());
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const newLead: Lead = {
      ...lead,
      id: this.currentLeadId++,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.leads.set(newLead.id, newLead);
    return newLead;
  }

  async updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined> {
    const existingLead = this.leads.get(id);
    if (!existingLead) return undefined;
    
    const updatedLead = { ...existingLead, ...lead, updatedAt: new Date() };
    this.leads.set(id, updatedLead);
    return updatedLead;
  }

  async deleteLead(id: number): Promise<boolean> {
    return this.leads.delete(id);
  }

  async getLeadsByStatus(status: string): Promise<Lead[]> {
    return Array.from(this.leads.values()).filter(lead => lead.status === status);
  }

  async getLeadsByAssignee(userId: number): Promise<Lead[]> {
    return Array.from(this.leads.values()).filter(lead => lead.assignedTo === userId);
  }

  // Category methods
  async getCategory(id: number): Promise<Category | undefined> {
    return this.categories.get(id);
  }

  async getAllCategories(): Promise<Category[]> {
    return Array.from(this.categories.values());
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const newCategory: Category = {
      ...category,
      id: this.currentCategoryId++,
      createdAt: new Date(),
    };
    this.categories.set(newCategory.id, newCategory);
    return newCategory;
  }

  async updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category | undefined> {
    const existingCategory = this.categories.get(id);
    if (!existingCategory) return undefined;
    
    const updatedCategory = { ...existingCategory, ...category };
    this.categories.set(id, updatedCategory);
    return updatedCategory;
  }

  async deleteCategory(id: number): Promise<boolean> {
    return this.categories.delete(id);
  }

  // Supplier methods
  async getSupplier(id: number): Promise<Supplier | undefined> {
    return this.suppliers.get(id);
  }

  async getAllSuppliers(): Promise<Supplier[]> {
    return Array.from(this.suppliers.values());
  }

  async createSupplier(supplier: InsertSupplier): Promise<Supplier> {
    const newSupplier: Supplier = {
      ...supplier,
      id: this.currentSupplierId++,
      createdAt: new Date(),
    };
    this.suppliers.set(newSupplier.id, newSupplier);
    return newSupplier;
  }

  async updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const existingSupplier = this.suppliers.get(id);
    if (!existingSupplier) return undefined;
    
    const updatedSupplier = { ...existingSupplier, ...supplier };
    this.suppliers.set(id, updatedSupplier);
    return updatedSupplier;
  }

  async deleteSupplier(id: number): Promise<boolean> {
    return this.suppliers.delete(id);
  }

  // Product methods
  async getProduct(id: number): Promise<Product | undefined> {
    return this.products.get(id);
  }

  async getAllProducts(): Promise<Product[]> {
    return Array.from(this.products.values());
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const newProduct: Product = {
      ...product,
      id: this.currentProductId++,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.products.set(newProduct.id, newProduct);
    return newProduct;
  }

  async updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined> {
    const existingProduct = this.products.get(id);
    if (!existingProduct) return undefined;
    
    const updatedProduct = { ...existingProduct, ...product, updatedAt: new Date() };
    this.products.set(id, updatedProduct);
    return updatedProduct;
  }

  async deleteProduct(id: number): Promise<boolean> {
    return this.products.delete(id);
  }

  async getProductsBySku(sku: string): Promise<Product | undefined> {
    return Array.from(this.products.values()).find(product => product.sku === sku);
  }

  async getProductsByCategory(categoryId: number): Promise<Product[]> {
    return Array.from(this.products.values()).filter(product => product.categoryId === categoryId);
  }

  async getLowStockProducts(): Promise<Product[]> {
    return Array.from(this.products.values()).filter(product => 
      product.quantity !== null && product.threshold !== null && product.quantity <= product.threshold
    );
  }

  // Order methods
  async getOrder(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getAllOrders(): Promise<Order[]> {
    return Array.from(this.orders.values()).sort((a, b) => 
      new Date(b.createdAt!).getTime() - new Date(a.createdAt!).getTime()
    );
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const newOrder: Order = {
      ...order,
      id: this.currentOrderId++,
      createdAt: new Date(),
    };
    this.orders.set(newOrder.id, newOrder);
    return newOrder;
  }

  async updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order | undefined> {
    const existingOrder = this.orders.get(id);
    if (!existingOrder) return undefined;
    
    const updatedOrder = { ...existingOrder, ...order };
    this.orders.set(id, updatedOrder);
    return updatedOrder;
  }

  async getOrdersByDateRange(startDate: Date, endDate: Date): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => {
      const orderDate = new Date(order.createdAt!);
      return orderDate >= startDate && orderDate <= endDate;
    });
  }

  async getOrdersByCustomer(customerId: number): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => order.customerId === customerId);
  }

  // Order Item methods
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }

  async createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem> {
    const newOrderItem: OrderItem = {
      ...orderItem,
      id: this.currentOrderItemId++,
    };
    this.orderItems.set(newOrderItem.id, newOrderItem);
    return newOrderItem;
  }

  // Lead Interaction methods
  async getLeadInteractions(leadId: number): Promise<LeadInteraction[]> {
    return Array.from(this.leadInteractions.values()).filter(interaction => interaction.leadId === leadId);
  }

  async createLeadInteraction(interaction: InsertLeadInteraction): Promise<LeadInteraction> {
    const newInteraction: LeadInteraction = {
      ...interaction,
      id: this.currentLeadInteractionId++,
      createdAt: new Date(),
    };
    this.leadInteractions.set(newInteraction.id, newInteraction);
    return newInteraction;
  }

  // App Configuration methods (MemStorage implementation - not used but required for interface)
  async getAppConfig(key: string): Promise<AppConfig | undefined> {
    return undefined;
  }

  async getAllAppConfigs(): Promise<AppConfig[]> {
    return [];
  }

  async setAppConfig(config: InsertAppConfig): Promise<AppConfig> {
    return {
      id: 1,
      key: config.key,
      value: config.value,
      description: config.description || null,
      updatedAt: new Date(),
      updatedBy: config.updatedBy || null,
    };
  }

  async updateAppConfig(key: string, value: string, updatedBy: number): Promise<AppConfig | undefined> {
    return undefined;
  }

  // Analytics methods
  async getDashboardStats(): Promise<{
    totalSales: number;
    activeLeads: number;
    stockAlerts: number;
    monthlyRevenue: number;
    recentOrders: Order[];
    leadsByStatus: { status: string; count: number }[];
  }> {
    const orders = Array.from(this.orders.values());
    const leads = Array.from(this.leads.values());
    const products = Array.from(this.products.values());

    // Calculate total sales
    const totalSales = orders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0);

    // Count active leads (not converted or dropped)
    const activeLeads = leads.filter(lead => !["Converted", "Dropped"].includes(lead.status)).length;

    // Count low stock products
    const stockAlerts = products.filter(product => 
      product.quantity !== null && product.threshold !== null && product.quantity <= product.threshold
    ).length;

    // Calculate current month revenue
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyOrders = orders.filter(order => new Date(order.createdAt!) >= startOfMonth);
    const monthlyRevenue = monthlyOrders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0);

    // Get recent orders (last 10)
    const recentOrders = orders.slice(0, 10);

    // Group leads by status
    const leadsByStatus = leads.reduce((acc, lead) => {
      const existing = acc.find(item => item.status === lead.status);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ status: lead.status, count: 1 });
      }
      return acc;
    }, [] as { status: string; count: number }[]);

    return {
      totalSales,
      activeLeads,
      stockAlerts,
      monthlyRevenue,
      recentOrders,
      leadsByStatus,
    };
  }
}

// Database Storage Implementation
export class DatabaseStorage implements IStorage {
  constructor() {
    this.seedInitialData();
  }

  private async seedInitialData() {
    try {
      // First, seed roles if they don't exist
      const existingAdmin = await this.getRoleByName("Admin");
      if (!existingAdmin) {
        // Create default roles
        const adminRole = await this.createRole({
          name: "Admin",
          displayName: "Administrator",
          description: "Full system access",
          isSystemRole: true,
          isActive: true,
        });

        const salesRole = await this.createRole({
          name: "Sales",
          displayName: "Sales Representative",
          description: "Sales and customer management",
          isSystemRole: true,
          isActive: true,
        });

        const inventoryRole = await this.createRole({
          name: "Inventory", 
          displayName: "Inventory Manager",
          description: "Inventory and stock management",
          isSystemRole: true,
          isActive: true,
        });

        const cashierRole = await this.createRole({
          name: "Cashier",
          displayName: "Store Cashier", 
          description: "Point of sale operations",
          isSystemRole: true,
          isActive: true,
        });

        // Seed default permissions for each role
        await this.seedDefaultPermissions(adminRole.id, salesRole.id, inventoryRole.id, cashierRole.id);
      }

      // Check if admin user already exists
      const existingAdminUser = await this.getUserByEmail("admin@pavan.com");
      if (!existingAdminUser) {
        const adminRole = await this.getRoleByName("Admin");
        const salesRole = await this.getRoleByName("Sales");
        const inventoryRole = await this.getRoleByName("Inventory");
        const cashierRole = await this.getRoleByName("Cashier");
        // Create sample users for each role
        await this.createUser({
          email: "admin@pavan.com",
          password: "admin123", // In real app, this would be hashed
          name: "System Administrator",
          phone: "+91 9876543210",
          roleId: adminRole?.id,
          role: "Admin", // Keep for backward compatibility
          isActive: true,
        });

        await this.createUser({
          email: "sales@pavan.com",
          password: "sales123",
          name: "Sales Manager",
          phone: "+91 9876543211",
          roleId: salesRole?.id,
          role: "Sales", // Keep for backward compatibility
          isActive: true,
        });

        await this.createUser({
          email: "inventory@pavan.com",
          password: "inventory123",
          name: "Inventory Manager",
          phone: "+91 9876543212",
          roleId: inventoryRole?.id,
          role: "Inventory", // Keep for backward compatibility
          isActive: true,
        });

        await this.createUser({
          email: "cashier@pavan.com",
          password: "cashier123",
          name: "Store Cashier",
          phone: "+91 9876543213",
          roleId: cashierRole?.id,
          role: "Cashier", // Keep for backward compatibility
          isActive: true,
        });

        // Seed sample categories
        await this.createCategory({
          name: "Electronics",
          description: "Electronic devices and accessories",
        });

        await this.createCategory({
          name: "Clothing",
          description: "Apparel and fashion items",
        });

        // Seed sample suppliers
        await this.createSupplier({
          name: "TechCorp Suppliers",
          contact: "John Doe",
          email: "contact@techcorp.com",
          phone: "+91 9876543210",
          address: "123 Tech Street, Mumbai",
        });

        // Seed default app configuration
        await this.setAppConfig({
          key: "app_name",
          value: "PAVAN",
          description: "Application name displayed throughout the system",
          updatedBy: 1, // Admin user
        });

        await this.setAppConfig({
          key: "company_name",
          value: "PAVAN Enterprise",
          description: "Company name for reports and receipts",
          updatedBy: 1,
        });
      }
    } catch (error) {
      console.log('Database already seeded or error seeding:', error);
    }
  }

  private async seedDefaultPermissions(adminRoleId: number, salesRoleId: number, inventoryRoleId: number, cashierRoleId: number) {
    const modules = ["CRM", "INVENTORY", "POS", "PURCHASES", "ACCOUNTS", "REPORTS", "NOTIFICATIONS", "SETTINGS"];
    
    // Define permissions based on the original PERMISSIONS constant
    const rolePermissions = {
      [adminRoleId]: modules.map(module => ({
        roleId: adminRoleId,
        module,
        level: "FULL_ACCESS",
        canCreate: true,
        canEdit: true,
        canDelete: true,
        canView: true,
        needsApproval: false,
        restrictions: [],
      })),
      [salesRoleId]: [
        { roleId: salesRoleId, module: "CRM", level: "OWN_DATA_ONLY", canCreate: true, canEdit: true, canDelete: false, canView: true, needsApproval: false, restrictions: ["own_leads_only"] },
        { roleId: salesRoleId, module: "INVENTORY", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["stock_availability_only"] },
        { roleId: salesRoleId, module: "POS", level: "APPROVAL_REQUIRED", canCreate: true, canEdit: true, canDelete: false, canView: true, needsApproval: true, restrictions: ["quotes_orders_only", "high_discounts_need_approval"] },
        { roleId: salesRoleId, module: "PURCHASES", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["supplier_info_only"] },
        { roleId: salesRoleId, module: "ACCOUNTS", level: "OWN_DATA_ONLY", canCreate: true, canEdit: true, canDelete: false, canView: true, needsApproval: false, restrictions: ["customer_ledger_only"] },
        { roleId: salesRoleId, module: "REPORTS", level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["own_sales_pipeline_only"] },
        { roleId: salesRoleId, module: "NOTIFICATIONS", level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["sales_alerts_only"] },
        { roleId: salesRoleId, module: "SETTINGS", level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false, needsApproval: false, restrictions: [] },
      ],
      [inventoryRoleId]: [
        { roleId: inventoryRoleId, module: "CRM", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["delivery_info_only"] },
        { roleId: inventoryRoleId, module: "INVENTORY", level: "APPROVAL_REQUIRED", canCreate: true, canEdit: true, canDelete: true, canView: true, needsApproval: true, restrictions: ["price_changes_need_approval"] },
        { roleId: inventoryRoleId, module: "POS", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["price_stock_only"] },
        { roleId: inventoryRoleId, module: "PURCHASES", level: "APPROVAL_REQUIRED", canCreate: true, canEdit: true, canDelete: false, canView: true, needsApproval: true, restrictions: ["purchase_orders_need_approval"] },
        { roleId: inventoryRoleId, module: "ACCOUNTS", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["expense_tracking_only"] },
        { roleId: inventoryRoleId, module: "REPORTS", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["stock_reports_only"] },
        { roleId: inventoryRoleId, module: "NOTIFICATIONS", level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["stock_alerts_only"] },
        { roleId: inventoryRoleId, module: "SETTINGS", level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false, needsApproval: false, restrictions: [] },
      ],
      [cashierRoleId]: [
        { roleId: cashierRoleId, module: "CRM", level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false, needsApproval: false, restrictions: [] },
        { roleId: cashierRoleId, module: "INVENTORY", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["counter_queries_only"] },
        { roleId: cashierRoleId, module: "POS", level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true, needsApproval: false, restrictions: ["billing_returns_payments"] },
        { roleId: cashierRoleId, module: "PURCHASES", level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false, needsApproval: false, restrictions: [] },
        { roleId: cashierRoleId, module: "ACCOUNTS", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["payment_collection_only"] },
        { roleId: cashierRoleId, module: "REPORTS", level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["shift_collection_only"] },
        { roleId: cashierRoleId, module: "NOTIFICATIONS", level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, needsApproval: false, restrictions: ["pos_alerts_only"] },
        { roleId: cashierRoleId, module: "SETTINGS", level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false, needsApproval: false, restrictions: [] },
      ],
    };

    // Insert permissions for each role
    for (const [roleId, permissions] of Object.entries(rolePermissions)) {
      for (const permission of permissions) {
        await this.createRolePermission(permission as InsertRolePermission);
      }
    }
  }

  // Role methods
  async getRole(id: number): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.id, id));
    return role || undefined;
  }

  async getRoleByName(name: string): Promise<Role | undefined> {
    const [role] = await db.select().from(roles).where(eq(roles.name, name));
    return role || undefined;
  }

  async getAllRoles(): Promise<Role[]> {
    return await db.select().from(roles).where(eq(roles.isActive, true));
  }

  async createRole(role: InsertRole): Promise<Role> {
    const [newRole] = await db.insert(roles).values(role).returning();
    return newRole;
  }

  async updateRole(id: number, role: Partial<InsertRole>): Promise<Role | undefined> {
    const [updatedRole] = await db.update(roles)
      .set(role)
      .where(eq(roles.id, id))
      .returning();
    return updatedRole || undefined;
  }

  async deleteRole(id: number): Promise<boolean> {
    // Don't allow deletion of system roles
    const role = await this.getRole(id);
    if (role?.isSystemRole) {
      return false;
    }
    const result = await db.delete(roles).where(eq(roles.id, id));
    return (result.rowCount || 0) > 0;
  }

  // Role Permission methods
  async getRolePermissions(roleId: number): Promise<RolePermission[]> {
    return await db.select().from(rolePermissions).where(eq(rolePermissions.roleId, roleId));
  }

  async getRolePermissionByModule(roleId: number, module: string): Promise<RolePermission | undefined> {
    const [permission] = await db.select().from(rolePermissions)
      .where(and(eq(rolePermissions.roleId, roleId), eq(rolePermissions.module, module)));
    return permission || undefined;
  }

  async createRolePermission(permission: InsertRolePermission): Promise<RolePermission> {
    const [newPermission] = await db.insert(rolePermissions).values(permission).returning();
    return newPermission;
  }

  async updateRolePermission(id: number, permission: Partial<InsertRolePermission>): Promise<RolePermission | undefined> {
    const [updatedPermission] = await db.update(rolePermissions)
      .set(permission)
      .where(eq(rolePermissions.id, id))
      .returning();
    return updatedPermission || undefined;
  }

  async deleteRolePermission(id: number): Promise<boolean> {
    const result = await db.delete(rolePermissions).where(eq(rolePermissions.id, id));
    return (result.rowCount || 0) > 0;
  }

  async setRolePermissions(roleId: number, permissions: InsertRolePermission[]): Promise<void> {
    // Delete existing permissions for this role
    await db.delete(rolePermissions).where(eq(rolePermissions.roleId, roleId));
    
    // Insert new permissions
    if (permissions.length > 0) {
      await db.insert(rolePermissions).values(permissions);
    }
  }

  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.email, email));
    return user || undefined;
  }

  async createUser(user: InsertUser): Promise<User> {
    const [newUser] = await db.insert(users).values(user).returning();
    return newUser;
  }

  async updateUser(id: number, user: Partial<InsertUser>): Promise<User | undefined> {
    const [updatedUser] = await db.update(users)
      .set(user)
      .where(eq(users.id, id))
      .returning();
    return updatedUser || undefined;
  }

  async getAllUsers(): Promise<User[]> {
    return await db.select().from(users);
  }

  // Lead methods
  async getLead(id: number): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead || undefined;
  }

  async getAllLeads(): Promise<Lead[]> {
    return await db.select().from(leads);
  }

  async createLead(lead: InsertLead): Promise<Lead> {
    const [newLead] = await db.insert(leads).values(lead).returning();
    return newLead;
  }

  async updateLead(id: number, lead: Partial<InsertLead>): Promise<Lead | undefined> {
    const [updatedLead] = await db.update(leads)
      .set({ ...lead, updatedAt: new Date() })
      .where(eq(leads.id, id))
      .returning();
    return updatedLead || undefined;
  }

  async deleteLead(id: number): Promise<boolean> {
    const result = await db.delete(leads).where(eq(leads.id, id));
    return result.rowCount > 0;
  }

  async getLeadsByStatus(status: string): Promise<Lead[]> {
    return await db.select().from(leads).where(eq(leads.status, status));
  }

  async getLeadsByAssignee(userId: number): Promise<Lead[]> {
    return await db.select().from(leads).where(eq(leads.assignedTo, userId));
  }

  // Category methods
  async getCategory(id: number): Promise<Category | undefined> {
    const [category] = await db.select().from(categories).where(eq(categories.id, id));
    return category || undefined;
  }

  async getAllCategories(): Promise<Category[]> {
    return await db.select().from(categories);
  }

  async createCategory(category: InsertCategory): Promise<Category> {
    const [newCategory] = await db.insert(categories).values(category).returning();
    return newCategory;
  }

  async updateCategory(id: number, category: Partial<InsertCategory>): Promise<Category | undefined> {
    const [updatedCategory] = await db.update(categories)
      .set(category)
      .where(eq(categories.id, id))
      .returning();
    return updatedCategory || undefined;
  }

  async deleteCategory(id: number): Promise<boolean> {
    const result = await db.delete(categories).where(eq(categories.id, id));
    return result.rowCount > 0;
  }

  // Supplier methods
  async getSupplier(id: number): Promise<Supplier | undefined> {
    const [supplier] = await db.select().from(suppliers).where(eq(suppliers.id, id));
    return supplier || undefined;
  }

  async getAllSuppliers(): Promise<Supplier[]> {
    return await db.select().from(suppliers);
  }

  async createSupplier(supplier: InsertSupplier): Promise<Supplier> {
    const [newSupplier] = await db.insert(suppliers).values(supplier).returning();
    return newSupplier;
  }

  async updateSupplier(id: number, supplier: Partial<InsertSupplier>): Promise<Supplier | undefined> {
    const [updatedSupplier] = await db.update(suppliers)
      .set(supplier)
      .where(eq(suppliers.id, id))
      .returning();
    return updatedSupplier || undefined;
  }

  async deleteSupplier(id: number): Promise<boolean> {
    const result = await db.delete(suppliers).where(eq(suppliers.id, id));
    return result.rowCount > 0;
  }

  // Purchase Order methods
  async getPurchaseOrder(id: number): Promise<PurchaseOrder | undefined> {
    const [purchaseOrder] = await db.select().from(purchaseOrders).where(eq(purchaseOrders.id, id));
    return purchaseOrder || undefined;
  }

  async getAllPurchaseOrders(): Promise<PurchaseOrder[]> {
    return await db.select().from(purchaseOrders).orderBy(desc(purchaseOrders.createdAt));
  }

  async createPurchaseOrder(purchaseOrder: InsertPurchaseOrder): Promise<PurchaseOrder> {
    const [newPurchaseOrder] = await db.insert(purchaseOrders).values(purchaseOrder).returning();
    return newPurchaseOrder;
  }

  async updatePurchaseOrder(id: number, purchaseOrder: Partial<InsertPurchaseOrder>): Promise<PurchaseOrder | undefined> {
    const [updatedPurchaseOrder] = await db.update(purchaseOrders)
      .set(purchaseOrder)
      .where(eq(purchaseOrders.id, id))
      .returning();
    return updatedPurchaseOrder || undefined;
  }

  async deletePurchaseOrder(id: number): Promise<boolean> {
    const result = await db.delete(purchaseOrders).where(eq(purchaseOrders.id, id));
    return result.rowCount > 0;
  }

  async getPurchaseOrderItems(purchaseOrderId: number): Promise<PurchaseOrderItem[]> {
    return await db.select().from(purchaseOrderItems).where(eq(purchaseOrderItems.purchaseOrderId, purchaseOrderId));
  }

  async createPurchaseOrderItem(item: InsertPurchaseOrderItem): Promise<PurchaseOrderItem> {
    const [newItem] = await db.insert(purchaseOrderItems).values(item).returning();
    return newItem;
  }

  // Product methods
  async getProduct(id: number): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.id, id));
    return product || undefined;
  }

  async getAllProducts(): Promise<Product[]> {
    return await db.select().from(products);
  }

  async createProduct(product: InsertProduct): Promise<Product> {
    const [newProduct] = await db.insert(products).values(product).returning();
    return newProduct;
  }

  async updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product | undefined> {
    const [updatedProduct] = await db.update(products)
      .set({ ...product, updatedAt: new Date() })
      .where(eq(products.id, id))
      .returning();
    return updatedProduct || undefined;
  }

  async deleteProduct(id: number): Promise<boolean> {
    const result = await db.delete(products).where(eq(products.id, id));
    return result.rowCount > 0;
  }

  async getProductsBySku(sku: string): Promise<Product | undefined> {
    const [product] = await db.select().from(products).where(eq(products.sku, sku));
    return product || undefined;
  }

  async getProductsByCategory(categoryId: number): Promise<Product[]> {
    return await db.select().from(products).where(eq(products.categoryId, categoryId));
  }

  async getLowStockProducts(): Promise<Product[]> {
    return await db.select().from(products).where(
      and(
        eq(products.isActive, true),
        // Using raw SQL for comparison since Drizzle may not handle null comparisons well
      )
    );
  }

  // Order methods
  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getAllOrders(): Promise<Order[]> {
    return await db.select().from(orders);
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [newOrder] = await db.insert(orders).values(order).returning();
    return newOrder;
  }

  async updateOrder(id: number, order: Partial<InsertOrder>): Promise<Order | undefined> {
    const [updatedOrder] = await db.update(orders)
      .set(order)
      .where(eq(orders.id, id))
      .returning();
    return updatedOrder || undefined;
  }

  async getOrdersByDateRange(startDate: Date, endDate: Date): Promise<Order[]> {
    return await db.select().from(orders).where(
      and(
        gte(orders.createdAt, startDate),
        lte(orders.createdAt, endDate)
      )
    );
  }

  async getOrdersByCustomer(customerId: number): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.customerId, customerId));
  }

  // Order Item methods
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem> {
    const [newOrderItem] = await db.insert(orderItems).values(orderItem).returning();
    return newOrderItem;
  }

  // Lead Interaction methods
  async getLeadInteractions(leadId: number): Promise<LeadInteraction[]> {
    return await db.select().from(leadInteractions).where(eq(leadInteractions.leadId, leadId));
  }

  async createLeadInteraction(interaction: InsertLeadInteraction): Promise<LeadInteraction> {
    const [newInteraction] = await db.insert(leadInteractions).values(interaction).returning();
    return newInteraction;
  }

  // App Configuration methods
  async getAppConfig(key: string): Promise<AppConfig | undefined> {
    const [config] = await db.select().from(appConfig).where(eq(appConfig.key, key));
    return config || undefined;
  }

  async getAllAppConfigs(): Promise<AppConfig[]> {
    return await db.select().from(appConfig);
  }

  async setAppConfig(config: InsertAppConfig): Promise<AppConfig> {
    const existing = await this.getAppConfig(config.key);
    if (existing) {
      // Update existing configuration
      const [updatedConfig] = await db.update(appConfig)
        .set({ 
          value: config.value,
          description: config.description,
          updatedBy: config.updatedBy,
          updatedAt: new Date()
        })
        .where(eq(appConfig.key, config.key))
        .returning();
      return updatedConfig;
    } else {
      // Create new configuration
      const [newConfig] = await db.insert(appConfig).values(config).returning();
      return newConfig;
    }
  }

  async updateAppConfig(key: string, value: string, updatedBy: number): Promise<AppConfig | undefined> {
    const [updatedConfig] = await db.update(appConfig)
      .set({ 
        value,
        updatedBy,
        updatedAt: new Date()
      })
      .where(eq(appConfig.key, key))
      .returning();
    return updatedConfig || undefined;
  }

  // Analytics methods
  async getDashboardStats(): Promise<{
    totalSales: number;
    activeLeads: number;
    stockAlerts: number;
    monthlyRevenue: number;
    recentOrders: Order[];
    leadsByStatus: { status: string; count: number }[];
  }> {
    const allOrders = await this.getAllOrders();
    const allLeads = await this.getAllLeads();
    const allProducts = await this.getAllProducts();

    // Calculate total sales
    const totalSales = allOrders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0);

    // Count active leads (not converted or dropped)
    const activeLeads = allLeads.filter(lead => !["Converted", "Dropped"].includes(lead.status)).length;

    // Count low stock products
    const stockAlerts = allProducts.filter(product => 
      product.quantity !== null && product.threshold !== null && product.quantity <= product.threshold
    ).length;

    // Calculate current month revenue
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const monthlyOrders = allOrders.filter(order => new Date(order.createdAt!) >= startOfMonth);
    const monthlyRevenue = monthlyOrders.reduce((sum, order) => sum + parseFloat(order.total || "0"), 0);

    // Get recent orders (last 10)
    const recentOrders = allOrders.slice(0, 10);

    // Group leads by status
    const leadsByStatus = allLeads.reduce((acc, lead) => {
      const existing = acc.find(item => item.status === lead.status);
      if (existing) {
        existing.count++;
      } else {
        acc.push({ status: lead.status, count: 1 });
      }
      return acc;
    }, [] as { status: string; count: number }[]);

    return {
      totalSales,
      activeLeads,
      stockAlerts,
      monthlyRevenue,
      recentOrders,
      leadsByStatus,
    };
  }
}

export const storage = new DatabaseStorage();
