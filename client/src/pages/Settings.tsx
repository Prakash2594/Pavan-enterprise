import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useAppConfig } from "@/contexts/AppConfigContext";
import { apiRequest } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Plus, Edit, Trash2, Users, Package, Building, Settings2, Bell, Palette, MapPin, Shield, Check, X } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { User, Category, InsertCategory, Supplier, InsertSupplier, InsertUser, Role, InsertRole, RolePermission, InsertRolePermission } from "@shared/schema";
import { PERMISSIONS, type ModuleName, type UserRole, type AccessLevel, getAccessLabel } from "@shared/permissions";

export default function Settings() {
  const { appUser } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { appName, updateAppName, isLoading: configLoading } = useAppConfig();
  
  const [activeTab, setActiveTab] = useState("users");
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isAddCategoryOpen, setIsAddCategoryOpen] = useState(false);
  const [isAddSupplierOpen, setIsAddSupplierOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [editingRole, setEditingRole] = useState<Role | null>(null);
  const [isAddRoleOpen, setIsAddRoleOpen] = useState(false);
  
  const [newUser, setNewUser] = useState<Partial<InsertUser>>({
    role: "Sales", // Will be updated when roles load
    isActive: true,
  });
  const [newCategory, setNewCategory] = useState<Partial<InsertCategory>>({});
  const [newSupplier, setNewSupplier] = useState<Partial<InsertSupplier>>({});
  const [newRole, setNewRole] = useState<Partial<InsertRole>>({
    isActive: true,
    isSystemRole: false,
  });
  const [tempAppName, setTempAppName] = useState<string>(appName);
  const [isSavingAppName, setIsSavingAppName] = useState(false);
  
  // Permission management state
  const [modifiedPermissions, setModifiedPermissions] = useState<typeof PERMISSIONS>(PERMISSIONS);
  const [isSavingPermissions, setIsSavingPermissions] = useState(false);
  const [rolePermissions, setRolePermissions] = useState<Record<number, RolePermission[]>>({});

  // Update tempAppName when appName changes
  useEffect(() => {
    setTempAppName(appName);
  }, [appName]);

  // Helper function to get default role
  const getDefaultRole = () => {
    if (roles.length > 0) {
      // Try to find Sales role first (for backward compatibility)
      const salesRole = roles.find(role => role.name === "Sales" && role.isActive);
      if (salesRole) return salesRole.name;
      
      // Fall back to the first active role
      const firstRole = roles.find(role => role.isActive);
      if (firstRole) return firstRole.name;
    }
    // Final fallback
    return "Sales";
  };

  // Handle app name save
  const handleSaveAppName = async () => {
    if (!appUser || appUser.role !== "Admin") {
      toast({
        variant: "destructive",
        title: "Access denied",
        description: "Only Admin users can update app configuration.",
      });
      return;
    }

    if (tempAppName.trim() === "") {
      toast({
        variant: "destructive",
        title: "Invalid name",
        description: "App name cannot be empty.",
      });
      return;
    }

    setIsSavingAppName(true);
    try {
      await updateAppName(tempAppName.trim(), appUser.id);
      toast({
        title: "Settings updated",
        description: "App name has been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update app name.",
      });
      setTempAppName(appName); // Revert on error
    } finally {
      setIsSavingAppName(false);
    }
  };

  // Fetch data
  const { data: users = [], isLoading: usersLoading } = useQuery<User[]>({
    queryKey: ["/api/users"],
    enabled: !!appUser,
  });

  const { data: categories = [], isLoading: categoriesLoading } = useQuery<Category[]>({
    queryKey: ["/api/categories"],
    enabled: !!appUser,
  });

  const { data: suppliers = [], isLoading: suppliersLoading } = useQuery<Supplier[]>({
    queryKey: ["/api/suppliers"],
    enabled: !!appUser,
  });

  const { data: roles = [], isLoading: rolesLoading } = useQuery<Role[]>({
    queryKey: ["/api/roles"],
    enabled: !!appUser && appUser.role === "Admin",
  });

  // Load role permissions for Permission Management
  useEffect(() => {
    if (appUser?.role === "Admin" && roles.length > 0) {
      const loadRolePermissions = async () => {
        const permissions: Record<number, RolePermission[]> = {};
        for (const role of roles) {
          try {
            const response = await apiRequest("GET", `/api/roles/${role.id}/permissions`);
            const rolePerms = await response.json();
            permissions[role.id] = rolePerms;
          } catch (error) {
            console.error(`Failed to load permissions for role ${role.name}:`, error);
          }
        }
        setRolePermissions(permissions);
      };
      loadRolePermissions();
    }
  }, [roles, appUser]);

  // Update default role when roles are loaded
  useEffect(() => {
    if (roles.length > 0 && newUser.role === "Sales") {
      setNewUser(prev => ({ ...prev, role: getDefaultRole() }));
    }
  }, [roles]);

  // User mutations
  const createUserMutation = useMutation({
    mutationFn: async (userData: InsertUser) => {
      const response = await apiRequest("POST", "/api/auth/register", userData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setIsAddUserOpen(false);
      setNewUser({ role: "Sales", isActive: true });
      toast({
        title: "User created",
        description: "New user has been added successfully.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create user.",
      });
    },
  });

  const updateUserMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertUser> }) => {
      const response = await apiRequest("PUT", `/api/users/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/users"] });
      setEditingUser(null);
      toast({
        title: "User updated",
        description: "User has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update user.",
      });
    },
  });

  // Category mutations
  const createCategoryMutation = useMutation({
    mutationFn: async (categoryData: InsertCategory) => {
      const response = await apiRequest("POST", "/api/categories", categoryData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setIsAddCategoryOpen(false);
      setNewCategory({});
      toast({
        title: "Category created",
        description: "New category has been added successfully.",
      });
    },
  });

  const updateCategoryMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertCategory> }) => {
      const response = await apiRequest("PUT", `/api/categories/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      setEditingCategory(null);
      toast({
        title: "Category updated",
        description: "Category has been updated successfully.",
      });
    },
  });

  const deleteCategoryMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/categories/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/categories"] });
      toast({
        title: "Category deleted",
        description: "Category has been deleted successfully.",
      });
    },
  });

  // Supplier mutations
  const createSupplierMutation = useMutation({
    mutationFn: async (supplierData: InsertSupplier) => {
      const response = await apiRequest("POST", "/api/suppliers", supplierData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      setIsAddSupplierOpen(false);
      setNewSupplier({});
      toast({
        title: "Supplier created",
        description: "New supplier has been added successfully.",
      });
    },
  });

  const updateSupplierMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertSupplier> }) => {
      const response = await apiRequest("PUT", `/api/suppliers/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      setEditingSupplier(null);
      toast({
        title: "Supplier updated",
        description: "Supplier has been updated successfully.",
      });
    },
  });

  const deleteSupplierMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/suppliers/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      toast({
        title: "Supplier deleted",
        description: "Supplier has been deleted successfully.",
      });
    },
  });

  // Role mutations
  const createRoleMutation = useMutation({
    mutationFn: async (roleData: InsertRole) => {
      const response = await apiRequest("POST", "/api/roles", roleData);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      setIsAddRoleOpen(false);
      setNewRole({ isActive: true, isSystemRole: false });
      toast({
        title: "Role created",
        description: "New role has been added successfully.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to create role.",
      });
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: async ({ id, data }: { id: number; data: Partial<InsertRole> }) => {
      const response = await apiRequest("PUT", `/api/roles/${id}`, data);
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      setEditingRole(null);
      toast({
        title: "Role updated",
        description: "Role has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to update role.",
      });
    },
  });

  const deleteRoleMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/roles/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/roles"] });
      toast({
        title: "Role deleted",
        description: "Role has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        variant: "destructive",
        title: "Error",
        description: "Failed to delete role. System roles cannot be deleted.",
      });
    },
  });

  const handleUserSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Please fill in all required fields.",
      });
      return;
    }

    if (editingUser) {
      updateUserMutation.mutate({ id: editingUser.id, data: newUser as InsertUser });
    } else {
      createUserMutation.mutate(newUser as InsertUser);
    }
  };

  const handleCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategory.name) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Category name is required.",
      });
      return;
    }

    if (editingCategory) {
      updateCategoryMutation.mutate({ id: editingCategory.id, data: newCategory as InsertCategory });
    } else {
      createCategoryMutation.mutate(newCategory as InsertCategory);
    }
  };

  const handleSupplierSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplier.name) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Supplier name is required.",
      });
      return;
    }

    if (editingSupplier) {
      updateSupplierMutation.mutate({ id: editingSupplier.id, data: newSupplier as InsertSupplier });
    } else {
      createSupplierMutation.mutate(newSupplier as InsertSupplier);
    }
  };

  const handleRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRole.name) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Role name is required.",
      });
      return;
    }

    if (!newRole.displayName) {
      toast({
        variant: "destructive",
        title: "Validation Error",
        description: "Display name is required.",
      });
      return;
    }

    if (editingRole) {
      updateRoleMutation.mutate({ id: editingRole.id, data: newRole as InsertRole });
    } else {
      // Add createdBy field for new roles
      const roleData = {
        ...newRole,
        createdBy: appUser?.id
      } as InsertRole;
      createRoleMutation.mutate(roleData);
    }
  };

  // Permission management handlers  
  const handlePermissionChange = (module: ModuleName, role: UserRole, field: keyof typeof PERMISSIONS.CRM.Admin, value: any) => {
    setModifiedPermissions(prev => ({
      ...prev,
      [module]: {
        ...prev[module],
        [role]: {
          ...prev[module][role],
          [field]: value
        }
      }
    }));
  };

  // Dynamic permission change handler for database-driven permissions
  const handleDynamicPermissionChange = (roleId: number, module: string, field: string, value: any) => {
    setRolePermissions(prev => {
      const updated = { ...prev };
      if (!updated[roleId]) {
        updated[roleId] = [];
      }
      
      const existingPermissionIndex = updated[roleId].findIndex(p => p.module === module);
      if (existingPermissionIndex >= 0) {
        updated[roleId][existingPermissionIndex] = {
          ...updated[roleId][existingPermissionIndex],
          [field]: value
        };
      } else {
        // Create new permission entry
        const newPermission = {
          id: 0, // Will be set by backend
          roleId,
          module,
          level: "VIEW_ONLY",
          canView: true,
          canCreate: false,
          canEdit: false,
          canDelete: false,
          needsApproval: false,
          restrictions: [],
          createdAt: new Date(),
          updatedAt: new Date(),
          [field]: value
        } as RolePermission;
        updated[roleId].push(newPermission);
      }
      
      return updated;
    });
  };

  const handleSavePermissions = async () => {
    if (!appUser || appUser.role !== "Admin") {
      toast({
        variant: "destructive",
        title: "Access denied",
        description: "Only Admin users can modify permissions.",
      });
      return;
    }

    setIsSavingPermissions(true);
    try {
      // Save permissions for each role to the database
      for (const [roleIdStr, permissions] of Object.entries(rolePermissions)) {
        const roleId = parseInt(roleIdStr);
        
        // Convert permissions to the format expected by the API
        const permissionsToSave = permissions.map(p => ({
          module: p.module,
          level: p.level,
          canView: p.canView,
          canCreate: p.canCreate,
          canEdit: p.canEdit,
          canDelete: p.canDelete,
          needsApproval: p.needsApproval,
          restrictions: p.restrictions,
        }));

        await apiRequest("PUT", `/api/roles/${roleId}/permissions`, {
          permissions: permissionsToSave
        });
      }
      
      toast({
        title: "Permissions updated",
        description: "User permissions have been updated successfully.",
      });
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update failed",
        description: error.message || "Failed to update permissions.",
      });
    } finally {
      setIsSavingPermissions(false);
    }
  };

  const resetPermissions = async () => {
    try {
      // Reload permissions from database
      if (roles.length > 0) {
        const permissions: Record<number, RolePermission[]> = {};
        for (const role of roles) {
          const response = await apiRequest("GET", `/api/roles/${role.id}/permissions`);
          const rolePerms = await response.json();
          permissions[role.id] = rolePerms;
        }
        setRolePermissions(permissions);
      }
      setModifiedPermissions(PERMISSIONS);
      toast({
        title: "Permissions reset",
        description: "All permissions have been reset to default values.",
      });
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Reset failed",
        description: "Failed to reset permissions.",
      });
    }
  };

  const handleEditUser = (user: User) => {
    setEditingUser(user);
    setNewUser({
      name: user.name,
      email: user.email,
      phone: user.phone || "",
      role: user.role,
      isActive: user.isActive,
    });
    setIsAddUserOpen(true);
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setNewCategory({
      name: category.name,
      description: category.description || "",
    });
    setIsAddCategoryOpen(true);
  };

  const handleEditSupplier = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setNewSupplier({
      name: supplier.name,
      contact: supplier.contact || "",
      email: supplier.email || "",
      phone: supplier.phone || "",
      address: supplier.address || "",
    });
    setIsAddSupplierOpen(true);
  };

  const handleEditRole = (role: Role) => {
    setEditingRole(role);
    setNewRole({
      name: role.name,
      description: role.description || "",
      isActive: role.isActive,
      isSystemRole: role.isSystemRole,
    });
    setIsAddRoleOpen(true);
  };

  if (usersLoading || categoriesLoading || suppliersLoading || rolesLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Settings</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-gray-200 rounded animate-pulse"></div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-neutral-dark">Settings</h1>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className={`grid w-full ${appUser?.role === "Admin" ? "grid-cols-8" : "grid-cols-6"}`}>
          <TabsTrigger value="users" className="flex items-center space-x-2">
            <Users className="w-4 h-4" />
            <span>Users</span>
          </TabsTrigger>
          <TabsTrigger value="categories" className="flex items-center space-x-2">
            <Package className="w-4 h-4" />
            <span>Categories</span>
          </TabsTrigger>
          <TabsTrigger value="suppliers" className="flex items-center space-x-2">
            <Building className="w-4 h-4" />
            <span>Suppliers</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="flex items-center space-x-2">
            <Settings2 className="w-4 h-4" />
            <span>System</span>
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center space-x-2">
            <Bell className="w-4 h-4" />
            <span>Notifications</span>
          </TabsTrigger>
          <TabsTrigger value="branding" className="flex items-center space-x-2">
            <Palette className="w-4 h-4" />
            <span>Branding</span>
          </TabsTrigger>
          {appUser?.role === "Admin" && (
            <>
              <TabsTrigger value="roles" className="flex items-center space-x-2">
                <Shield className="w-4 h-4" />
                <span>Roles</span>
              </TabsTrigger>
              <TabsTrigger value="permissions" className="flex items-center space-x-2">
                <Shield className="w-4 h-4" />
                <span>Permissions</span>
              </TabsTrigger>
            </>
          )}
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>User Management</CardTitle>
                <Dialog open={isAddUserOpen} onOpenChange={(open) => {
                  setIsAddUserOpen(open);
                  if (!open) {
                    setEditingUser(null);
                    setNewUser({ role: getDefaultRole(), isActive: true });
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Add User
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingUser ? "Edit User" : "Add New User"}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleUserSubmit} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="userName">Name *</Label>
                          <Input
                            id="userName"
                            value={newUser.name || ""}
                            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                            placeholder="Full name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="userEmail">Email *</Label>
                          <Input
                            id="userEmail"
                            type="email"
                            value={newUser.email || ""}
                            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                            placeholder="email@example.com"
                            required
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="userPhone">Phone</Label>
                          <Input
                            id="userPhone"
                            value={newUser.phone || ""}
                            onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                            placeholder="Phone number"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="userRole">Role *</Label>
                          <Select value={newUser.role || ""} onValueChange={(value) => setNewUser({ ...newUser, role: value })}>
                            <SelectTrigger>
                              <SelectValue placeholder="Select role" />
                            </SelectTrigger>
                            <SelectContent>
                              {roles.filter(role => role.isActive).map(role => (
                                <SelectItem key={role.id} value={role.name}>
                                  {role.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>

                      {!editingUser && (
                        <div className="space-y-2">
                          <Label htmlFor="userPassword">Password *</Label>
                          <Input
                            id="userPassword"
                            type="password"
                            value={newUser.password || ""}
                            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                            placeholder="Password"
                            required
                          />
                        </div>
                      )}

                      <div className="flex items-center space-x-2">
                        <Switch
                          checked={newUser.isActive || false}
                          onCheckedChange={(checked) => setNewUser({ ...newUser, isActive: checked })}
                        />
                        <Label>Active User</Label>
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setIsAddUserOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={createUserMutation.isPending || updateUserMutation.isPending}>
                          {(createUserMutation.isPending || updateUserMutation.isPending) ? "Saving..." : editingUser ? "Update User" : "Create User"}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map((user: User) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{user.role}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.isActive ? "default" : "secondary"}>
                          {user.isActive ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditUser(user)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Categories Tab */}
        <TabsContent value="categories" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Product Categories</CardTitle>
                <Dialog open={isAddCategoryOpen} onOpenChange={(open) => {
                  setIsAddCategoryOpen(open);
                  if (!open) {
                    setEditingCategory(null);
                    setNewCategory({});
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Category
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingCategory ? "Edit Category" : "Add New Category"}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleCategorySubmit} className="space-y-4">
                      <div className="space-y-2">
                        <Label htmlFor="categoryName">Name *</Label>
                        <Input
                          id="categoryName"
                          value={newCategory.name || ""}
                          onChange={(e) => setNewCategory({ ...newCategory, name: e.target.value })}
                          placeholder="Category name"
                          required
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="categoryDescription">Description</Label>
                        <Textarea
                          id="categoryDescription"
                          value={newCategory.description || ""}
                          onChange={(e) => setNewCategory({ ...newCategory, description: e.target.value })}
                          placeholder="Category description"
                          rows={3}
                        />
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setIsAddCategoryOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={createCategoryMutation.isPending || updateCategoryMutation.isPending}>
                          {(createCategoryMutation.isPending || updateCategoryMutation.isPending) ? "Saving..." : editingCategory ? "Update Category" : "Create Category"}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {categories.map((category: Category) => (
                    <TableRow key={category.id}>
                      <TableCell className="font-medium">{category.name}</TableCell>
                      <TableCell>{category.description || "-"}</TableCell>
                      <TableCell>{new Date(category.createdAt!).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditCategory(category)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this category?")) {
                                deleteCategoryMutation.mutate(category.id);
                              }
                            }}
                            disabled={deleteCategoryMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Suppliers Tab */}
        <TabsContent value="suppliers" className="space-y-6">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <CardTitle>Supplier Management</CardTitle>
                <Dialog open={isAddSupplierOpen} onOpenChange={(open) => {
                  setIsAddSupplierOpen(open);
                  if (!open) {
                    setEditingSupplier(null);
                    setNewSupplier({});
                  }
                }}>
                  <DialogTrigger asChild>
                    <Button className="bg-primary hover:bg-blue-700">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Supplier
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>{editingSupplier ? "Edit Supplier" : "Add New Supplier"}</DialogTitle>
                    </DialogHeader>
                    <form onSubmit={handleSupplierSubmit} className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="supplierName">Name *</Label>
                          <Input
                            id="supplierName"
                            value={newSupplier.name || ""}
                            onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                            placeholder="Supplier name"
                            required
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="supplierContact">Contact Person</Label>
                          <Input
                            id="supplierContact"
                            value={newSupplier.contact || ""}
                            onChange={(e) => setNewSupplier({ ...newSupplier, contact: e.target.value })}
                            placeholder="Contact person"
                          />
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="supplierEmail">Email</Label>
                          <Input
                            id="supplierEmail"
                            type="email"
                            value={newSupplier.email || ""}
                            onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                            placeholder="email@example.com"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="supplierPhone">Phone</Label>
                          <Input
                            id="supplierPhone"
                            value={newSupplier.phone || ""}
                            onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })}
                            placeholder="Phone number"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="supplierAddress">Address</Label>
                        <Textarea
                          id="supplierAddress"
                          value={newSupplier.address || ""}
                          onChange={(e) => setNewSupplier({ ...newSupplier, address: e.target.value })}
                          placeholder="Supplier address"
                          rows={3}
                        />
                      </div>

                      <div className="flex justify-end space-x-2">
                        <Button type="button" variant="outline" onClick={() => setIsAddSupplierOpen(false)}>
                          Cancel
                        </Button>
                        <Button type="submit" disabled={createSupplierMutation.isPending || updateSupplierMutation.isPending}>
                          {(createSupplierMutation.isPending || updateSupplierMutation.isPending) ? "Saving..." : editingSupplier ? "Update Supplier" : "Create Supplier"}
                        </Button>
                      </div>
                    </form>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {suppliers.map((supplier: Supplier) => (
                    <TableRow key={supplier.id}>
                      <TableCell className="font-medium">{supplier.name}</TableCell>
                      <TableCell>{supplier.contact || "-"}</TableCell>
                      <TableCell>{supplier.email || "-"}</TableCell>
                      <TableCell>{supplier.phone || "-"}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditSupplier(supplier)}
                          >
                            <Edit className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              if (confirm("Are you sure you want to delete this supplier?")) {
                                deleteSupplierMutation.mutate(supplier.id);
                              }
                            }}
                            disabled={deleteSupplierMutation.isPending}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* System Tab */}
        <TabsContent value="system" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Multi-Location Support</h3>
                    <p className="text-sm text-gray-500">Enable multiple store/warehouse locations</p>
                  </div>
                  <Switch />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Auto Backup</h3>
                    <p className="text-sm text-gray-500">Automatically backup data daily</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Two-Factor Authentication</h3>
                    <p className="text-sm text-gray-500">Require 2FA for all users</p>
                  </div>
                  <Switch />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Notifications Tab */}
        <TabsContent value="notifications" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Notification Preferences</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Email Notifications</h3>
                    <p className="text-sm text-gray-500">Receive notifications via email</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">SMS Notifications</h3>
                    <p className="text-sm text-gray-500">Receive notifications via SMS</p>
                  </div>
                  <Switch />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">Low Stock Alerts</h3>
                    <p className="text-sm text-gray-500">Get notified when products are low in stock</p>
                  </div>
                  <Switch defaultChecked />
                </div>
                
                <Separator />
                
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-medium">New Lead Notifications</h3>
                    <p className="text-sm text-gray-500">Get notified when new leads are added</p>
                  </div>
                  <Switch defaultChecked />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Branding Tab */}
        <TabsContent value="branding" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Branding & Appearance</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="appName">Application Name</Label>
                  <div className="flex space-x-2">
                    <Input
                      id="appName"
                      placeholder="Application name"
                      value={tempAppName}
                      onChange={(e) => setTempAppName(e.target.value)}
                      disabled={appUser?.role !== "Admin" || configLoading}
                    />
                    <Button 
                      onClick={handleSaveAppName}
                      disabled={tempAppName === appName || isSavingAppName || configLoading || appUser?.role !== "Admin"}
                    >
                      {isSavingAppName ? "Saving..." : "Save"}
                    </Button>
                  </div>
                  <p className="text-sm text-gray-500 mt-1">
                    {appUser?.role !== "Admin" ? "Only Admin users can change the application name" : "This name appears throughout the application"}
                  </p>
                </div>
                
                <div>
                  <Label htmlFor="companyLogo">Company Logo</Label>
                  <div className="mt-2 flex items-center space-x-4">
                    <div className="w-16 h-16 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center">
                      <span className="text-white font-inter font-bold text-2xl">P</span>
                    </div>
                    <Button variant="outline">Upload Logo</Button>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="primaryColor">Primary Color</Label>
                    <div className="mt-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-primary rounded border"></div>
                      <Input id="primaryColor" value="#0057ff" readOnly />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="accentColor">Accent Color</Label>
                    <div className="mt-2 flex items-center space-x-2">
                      <div className="w-8 h-8 bg-accent rounded border"></div>
                      <Input id="accentColor" value="#00c896" readOnly />
                    </div>
                  </div>
                </div>
                
                <div>
                  <Button className="bg-primary hover:bg-blue-700">
                    Save Changes
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Roles Management Tab */}
        {appUser?.role === "Admin" && (
          <TabsContent value="roles" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Role Management</CardTitle>
                  <Dialog open={isAddRoleOpen} onOpenChange={(open) => {
                    setIsAddRoleOpen(open);
                    if (!open) {
                      setEditingRole(null);
                      setNewRole({ isActive: true, isSystemRole: false });
                    }
                  }}>
                    <DialogTrigger asChild>
                      <Button className="bg-primary hover:bg-blue-700">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Role
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>{editingRole ? "Edit Role" : "Add New Role"}</DialogTitle>
                      </DialogHeader>
                      <form onSubmit={handleRoleSubmit} className="space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="roleName">Role Name *</Label>
                          <Input
                            id="roleName"
                            value={newRole.name || ""}
                            onChange={(e) => setNewRole({ ...newRole, name: e.target.value })}
                            placeholder="e.g., Manager, Marketing Executive"
                            required
                            disabled={editingRole?.isSystemRole ?? false}
                          />
                        </div>

                        <div className="space-y-2">
                          <Label htmlFor="roleDisplayName">Display Name *</Label>
                          <Input
                            id="roleDisplayName"
                            value={newRole.displayName || ""}
                            onChange={(e) => setNewRole({ ...newRole, displayName: e.target.value })}
                            placeholder="e.g., Marketing Executive"
                            required
                            disabled={editingRole?.isSystemRole ?? false}
                          />
                        </div>
                        
                        <div className="space-y-2">
                          <Label htmlFor="roleDescription">Description</Label>
                          <Textarea
                            id="roleDescription"
                            value={newRole.description || ""}
                            onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                            placeholder="Brief description of this role's responsibilities"
                            rows={3}
                            disabled={editingRole?.isSystemRole ?? false}
                          />
                        </div>

                        <div className="flex items-center space-x-2">
                          <Switch
                            checked={newRole.isActive ?? false}
                            onCheckedChange={(checked) => setNewRole({ ...newRole, isActive: checked })}
                            disabled={editingRole?.isSystemRole ?? false}
                          />
                          <Label>Active Role</Label>
                        </div>

                        {editingRole?.isSystemRole && (
                          <div className="bg-blue-50 p-3 rounded-lg">
                            <p className="text-sm text-blue-700">
                              This is a system role and cannot be modified. System roles are essential for the application to function properly.
                            </p>
                          </div>
                        )}

                        <div className="flex justify-end space-x-2">
                          <Button type="button" variant="outline" onClick={() => setIsAddRoleOpen(false)}>
                            Cancel
                          </Button>
                          <Button 
                            type="submit" 
                            disabled={createRoleMutation.isPending || updateRoleMutation.isPending || (editingRole?.isSystemRole ?? false)}
                          >
                            {(createRoleMutation.isPending || updateRoleMutation.isPending) ? "Saving..." : editingRole ? "Update Role" : "Create Role"}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Role Name</TableHead>
                      <TableHead>Description</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {roles.map((role: Role) => (
                      <TableRow key={role.id}>
                        <TableCell className="font-medium">{role.name}</TableCell>
                        <TableCell>
                          <div className="max-w-xs truncate">
                            {role.description || "No description"}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant={role.isSystemRole ? "default" : "outline"}>
                            {role.isSystemRole ? "System" : "Custom"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={role.isActive ? "default" : "secondary"}>
                            {role.isActive ? "Active" : "Inactive"}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleEditRole(role)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                            {!role.isSystemRole && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => deleteRoleMutation.mutate(role.id)}
                                disabled={deleteRoleMutation.isPending}
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </TabsContent>
        )}

        {/* Permission Management Tab */}
        {appUser?.role === "Admin" && (
          <TabsContent value="permissions" className="space-y-6">
            <Card className="hover-lift animate-fadeInUp">
              <CardHeader>
                <div className="flex justify-between items-center">
                  <div>
                    <CardTitle className="flex items-center">
                      <Shield className="w-5 h-5 mr-2" />
                      Permission Management
                    </CardTitle>
                    <p className="text-sm text-gray-600 mt-1">
                      Configure access levels for different user roles across all modules
                    </p>
                  </div>
                  <div className="flex space-x-2">
                    <Button 
                      variant="outline" 
                      onClick={resetPermissions}
                      disabled={isSavingPermissions}
                    >
                      Reset to Default
                    </Button>
                    <Button 
                      onClick={handleSavePermissions}
                      disabled={isSavingPermissions}
                      className="bg-primary hover:bg-blue-700"
                    >
                      {isSavingPermissions ? "Saving..." : "Save Changes"}
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Legend */}
                  <div className="bg-gray-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-3">Access Levels:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-sm">
                      <div className="flex items-center space-x-2">
                        <span className="text-green-600">✅</span>
                        <span>Full Access</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-blue-600">👁️</span>
                        <span>View Only</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-orange-600">📝</span>
                        <span>Own Data Only</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-purple-600">🔐</span>
                        <span>Approval Required</span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="text-red-600">🔒</span>
                        <span>No Access</span>
                      </div>
                    </div>
                  </div>

                  {/* Permission Matrix */}
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead className="font-bold">Module</TableHead>
                          {roles.filter(role => role.isActive).map(role => (
                            <TableHead key={role.id} className="text-center font-bold">
                              {role.name}
                            </TableHead>
                          ))}
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {["CRM", "INVENTORY", "POS", "PURCHASES", "ACCOUNTS", "REPORTS", "NOTIFICATIONS", "SETTINGS"].map((module) => (
                          <TableRow key={module}>
                            <TableCell className="font-medium">
                              <div className="flex items-center space-x-2">
                                {module === "CRM" && <Users className="w-4 h-4" />}
                                {module === "INVENTORY" && <Package className="w-4 h-4" />}
                                {module === "POS" && <MapPin className="w-4 h-4" />}
                                {module === "PURCHASES" && <Building className="w-4 h-4" />}
                                {module === "ACCOUNTS" && <Package className="w-4 h-4" />}
                                {module === "REPORTS" && <Bell className="w-4 h-4" />}
                                {module === "NOTIFICATIONS" && <Bell className="w-4 h-4" />}
                                {module === "SETTINGS" && <Settings2 className="w-4 h-4" />}
                                <span>{module}</span>
                              </div>
                            </TableCell>
                            {roles.filter(role => role.isActive).map((role) => {
                              const rolePermission = rolePermissions[role.id]?.find(p => p.module === module);
                              const isAdminRole = role.name === "Admin";
                              return (
                              <TableCell key={role.id} className="text-center">
                                <div className="space-y-2">
                                  {/* Access Level Selector */}
                                  <Select
                                    value={rolePermission?.level || "NO_ACCESS"}
                                    onValueChange={(value) => 
                                      handleDynamicPermissionChange(role.id, module, "level", value)
                                    }
                                    disabled={isAdminRole} // Admin always has full access
                                  >
                                    <SelectTrigger className="w-full text-xs">
                                      <SelectValue />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="FULL_ACCESS">✅ Full Access</SelectItem>
                                      <SelectItem value="VIEW_ONLY">👁️ View Only</SelectItem>
                                      <SelectItem value="OWN_DATA_ONLY">📝 Own Data Only</SelectItem>
                                      <SelectItem value="APPROVAL_REQUIRED">🔐 Approval Required</SelectItem>
                                      <SelectItem value="NO_ACCESS">🔒 No Access</SelectItem>
                                    </SelectContent>
                                  </Select>

                                  {/* Action Permissions */}
                                  {(rolePermission?.level !== "NO_ACCESS" && rolePermission?.level) && (
                                    <div className="grid grid-cols-2 gap-1 text-xs">
                                      <div className="flex items-center space-x-1">
                                        <Switch
                                          checked={rolePermission?.canView ?? false}
                                          onCheckedChange={(checked) => 
                                            handleDynamicPermissionChange(role.id, module, "canView", checked)
                                          }
                                          disabled={isAdminRole}
                                          className="scale-75"
                                        />
                                        <span>View</span>
                                      </div>
                                      <div className="flex items-center space-x-1">
                                        <Switch
                                          checked={rolePermission?.canCreate ?? false}
                                          onCheckedChange={(checked) => 
                                            handleDynamicPermissionChange(role.id, module, "canCreate", checked)
                                          }
                                          disabled={isAdminRole}
                                          className="scale-75"
                                        />
                                        <span>Create</span>
                                      </div>
                                      <div className="flex items-center space-x-1">
                                        <Switch
                                          checked={rolePermission?.canEdit ?? false}
                                          onCheckedChange={(checked) => 
                                            handleDynamicPermissionChange(role.id, module, "canEdit", checked)
                                          }
                                          disabled={isAdminRole}
                                          className="scale-75"
                                        />
                                        <span>Edit</span>
                                      </div>
                                      <div className="flex items-center space-x-1">
                                        <Switch
                                          checked={rolePermission?.canDelete ?? false}
                                          onCheckedChange={(checked) => 
                                            handleDynamicPermissionChange(role.id, module, "canDelete", checked)
                                          }
                                          disabled={isAdminRole}
                                          className="scale-75"
                                        />
                                        <span>Delete</span>
                                      </div>
                                    </div>
                                  )}
                                </div>
                              </TableCell>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Special Restrictions Info */}
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-medium mb-2 text-blue-800">Special Restrictions & Notes:</h4>
                    <ul className="text-sm text-blue-700 space-y-1">
                      <li>• <strong>Sales:</strong> CRM restricted to own leads only, POS requires approval for high discounts</li>
                      <li>• <strong>Inventory:</strong> Can manage stock but price changes need approval</li>
                      <li>• <strong>Cashier:</strong> Full POS access but limited to transaction-related data elsewhere</li>
                      <li>• <strong>Admin:</strong> Has unrestricted access to all modules and cannot be modified</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
