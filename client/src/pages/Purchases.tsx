import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Truck, Users, FileText, Plus } from "lucide-react";

export default function Purchases() {
  const { appUser } = useAuth();
  const { canPerformModuleAction, hasRestriction, userRole, isAdmin } = usePermissions();
  
  if (!appUser) return null;

  // Role-specific restrictions
  const isViewOnly = hasRestriction("PURCHASES", "supplier_info_only"); // Sales users
  const needsApproval = hasRestriction("PURCHASES", "purchase_orders_need_approval"); // Inventory users
  const canCreate = canPerformModuleAction("PURCHASES", "create") && !isViewOnly;
  const canEdit = canPerformModuleAction("PURCHASES", "edit");

  return (
    <div className="space-y-6 page-transition">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-dark animate-fadeInDown">Purchases</h1>
          <p className="text-gray-600 animate-fadeInUp">Manage purchase orders, suppliers, and procurement</p>
        </div>
        {canCreate && (
          <Button className="animate-fadeInRight">
            <Plus className="w-4 h-4 mr-2" />
            New Purchase Order
          </Button>
        )}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="orders" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 animate-fadeInUp">
          <TabsTrigger value="orders">Purchase Orders</TabsTrigger>
          <TabsTrigger value="suppliers">Suppliers</TabsTrigger>
          <TabsTrigger value="ledger">Supplier Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Purchase Orders (Stock In)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Truck className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Purchase Orders</h3>
                <p className="text-sm mb-4">Start by creating your first purchase order</p>
                {canCreate && (
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Purchase Order
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="suppliers" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Suppliers
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Suppliers</h3>
                <p className="text-sm mb-4">Add suppliers to manage your procurement</p>
                {canCreate && (
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Supplier
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Supplier Ledger
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Transactions</h3>
                <p className="text-sm">Supplier payment history will appear here</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}