import { useAuth } from "@/contexts/AuthContext";
import { getPermission, canAccess, canPerformAction, getAccessLabel, type ModuleName, type UserRole, type Permission } from "@shared/permissions";

export function usePermissions() {
  const { appUser } = useAuth();

  const getModulePermission = (module: ModuleName): Permission | null => {
    if (!appUser) return null;
    return getPermission(module, appUser.role as UserRole);
  };

  const canAccessModule = (module: ModuleName): boolean => {
    if (!appUser) return false;
    return canAccess(module, appUser.role as UserRole);
  };

  const canPerformModuleAction = (module: ModuleName, action: "create" | "edit" | "delete" | "view"): boolean => {
    if (!appUser) return false;
    return canPerformAction(module, appUser.role as UserRole, action);
  };

  const getModuleAccessLabel = (module: ModuleName): string => {
    const permission = getModulePermission(module);
    if (!permission) return "🔒 No Access";
    return getAccessLabel(permission.level);
  };

  const hasRestriction = (module: ModuleName, restriction: string): boolean => {
    const permission = getModulePermission(module);
    return permission?.restrictions?.includes(restriction) || false;
  };

  const needsApproval = (module: ModuleName): boolean => {
    const permission = getModulePermission(module);
    return permission?.needsApproval || false;
  };

  return {
    getModulePermission,
    canAccessModule,
    canPerformModuleAction,
    getModuleAccessLabel,
    hasRestriction,
    needsApproval,
    userRole: appUser?.role as UserRole,
    isAdmin: appUser?.role === "Admin"
  };
}