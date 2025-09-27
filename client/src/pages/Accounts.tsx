import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calculator, Users, Receipt, Plus } from "lucide-react";

export default function Accounts() {
  const { appUser } = useAuth();
  const { canPerformModuleAction, hasRestriction, userRole, isAdmin } = usePermissions();
  
  if (!appUser) return null;

  // Role-specific restrictions
  const isCustomerLedgerOnly = hasRestriction("ACCOUNTS", "customer_ledger_only"); // Sales users
  const isExpenseTrackingOnly = hasRestriction("ACCOUNTS", "expense_tracking_only"); // Inventory users
  const isPaymentCollectionOnly = hasRestriction("ACCOUNTS", "payment_collection_only"); // Cashier users
  const canCreate = canPerformModuleAction("ACCOUNTS", "create");

  return (
    <div className="space-y-6 page-transition">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-dark animate-fadeInDown">Accounts</h1>
          <p className="text-gray-600 animate-fadeInUp">Manage customer ledgers, expenses, and financial records</p>
        </div>
        {canCreate && (
          <Button className="animate-fadeInRight">
            <Plus className="w-4 h-4 mr-2" />
            New Entry
          </Button>
        )}
      </div>

      {/* Main Content */}
      <Tabs defaultValue="customers" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2 animate-fadeInUp">
          <TabsTrigger value="customers">Customer Ledger</TabsTrigger>
          <TabsTrigger value="expenses">Expenses</TabsTrigger>
        </TabsList>

        <TabsContent value="customers" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Customer Ledger (Receivables)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Customer Transactions</h3>
                <p className="text-sm mb-4">Customer payment history and outstanding amounts will appear here</p>
                {canCreate && (
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Payment Entry
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="expenses" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Receipt className="w-5 h-5 mr-2" />
                Expenses
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <Receipt className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">No Expenses</h3>
                <p className="text-sm mb-4">Track and manage business expenses</p>
                {canCreate && (
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Add Expense
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}