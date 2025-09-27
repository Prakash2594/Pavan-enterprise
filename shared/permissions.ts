export type AccessLevel = "FULL_ACCESS" | "VIEW_ONLY" | "OWN_DATA_ONLY" | "APPROVAL_REQUIRED" | "NO_ACCESS";

export interface Permission {
  level: AccessLevel;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canView: boolean;
  needsApproval?: boolean;
  restrictions?: readonly string[];
}

export const PERMISSIONS = {
  CRM: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "OWN_DATA_ONLY", canCreate: true, canEdit: true, canDelete: false, canView: true, restrictions: ["own_leads_only"] },
    Inventory: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["delivery_info_only"] },
    Cashier: { level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false },
    "Office Administrator": { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true }
  },
  INVENTORY: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["stock_availability_only"] },
    Inventory: { level: "APPROVAL_REQUIRED", canCreate: true, canEdit: true, canDelete: true, canView: true, needsApproval: true, restrictions: ["price_changes_need_approval"] },
    Cashier: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["counter_queries_only"] },
    "Office Administrator": { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true }
  },
  POS: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "APPROVAL_REQUIRED", canCreate: true, canEdit: true, canDelete: false, canView: true, needsApproval: true, restrictions: ["quotes_orders_only", "high_discounts_need_approval"] },
    Inventory: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["price_stock_only"] },
    Cashier: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true, restrictions: ["billing_returns_payments"] },
    "Office Administrator": { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true }
  },
  REPORTS: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["own_sales_pipeline_only"] },
    Inventory: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["stock_reports_only"] },
    Cashier: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["shift_collection_only"] },
    "Office Administrator": { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true }
  },
  PURCHASES: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["supplier_info_only"] },
    Inventory: { level: "APPROVAL_REQUIRED", canCreate: true, canEdit: true, canDelete: false, canView: true, needsApproval: true, restrictions: ["purchase_orders_need_approval"] },
    Cashier: { level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false },
    "Office Administrator": { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true }
  },
  ACCOUNTS: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "OWN_DATA_ONLY", canCreate: true, canEdit: true, canDelete: false, canView: true, restrictions: ["customer_ledger_only"] },
    Inventory: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["expense_tracking_only"] },
    Cashier: { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["payment_collection_only"] },
    "Office Administrator": { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true }
  },
  NOTIFICATIONS: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["sales_alerts_only"] },
    Inventory: { level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["stock_alerts_only"] },
    Cashier: { level: "OWN_DATA_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true, restrictions: ["pos_alerts_only"] },
    "Office Administrator": { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true }
  },
  SETTINGS: {
    Admin: { level: "FULL_ACCESS", canCreate: true, canEdit: true, canDelete: true, canView: true },
    Sales: { level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false },
    Inventory: { level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false },
    Cashier: { level: "NO_ACCESS", canCreate: false, canEdit: false, canDelete: false, canView: false },
    "Office Administrator": { level: "VIEW_ONLY", canCreate: false, canEdit: false, canDelete: false, canView: true }
  }
} as const;

export type ModuleName = keyof typeof PERMISSIONS;
export type UserRole = "Admin" | "Sales" | "Inventory" | "Cashier" | "Office Administrator";

export function getPermission(module: ModuleName, role: UserRole): Permission {
  return PERMISSIONS[module][role];
}

export function canAccess(module: ModuleName, role: UserRole): boolean {
  const permission = getPermission(module, role);
  return permission.level !== "NO_ACCESS";
}

export function canPerformAction(module: ModuleName, role: UserRole, action: "create" | "edit" | "delete" | "view"): boolean {
  const permission = getPermission(module, role);
  switch (action) {
    case "create": return permission.canCreate;
    case "edit": return permission.canEdit;
    case "delete": return permission.canDelete;
    case "view": return permission.canView;
    default: return false;
  }
}

export function getAccessLabel(level: AccessLevel): string {
  switch (level) {
    case "FULL_ACCESS": return "✅ Full Access";
    case "VIEW_ONLY": return "👁️ View Only";
    case "OWN_DATA_ONLY": return "📝 Own Data Only";
    case "APPROVAL_REQUIRED": return "🔐 Approval Required";
    case "NO_ACCESS": return "🔒 No Access";
    default: return "";
  }
}