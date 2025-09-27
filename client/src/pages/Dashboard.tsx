import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/contexts/AuthContext";
import { useApp } from "@/contexts/AppContext";
import { usePermissions } from "@/hooks/usePermissions";
import { apiRequest } from "@/lib/queryClient";
import StatsCard from "@/components/StatsCard";
import DashboardWidget from "@/components/DashboardWidget";
import { TrendingUp, Users, AlertTriangle, DollarSign, Package, UserPlus, Download, Settings, Edit3, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";

export default function Dashboard() {
  const { appUser } = useAuth();
  const { currency } = useApp();
  const { isAdmin } = usePermissions();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isSalesDetailOpen, setIsSalesDetailOpen] = useState(false);
  const [isTargetEditOpen, setIsTargetEditOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<number>(1000000);
  const [currentTarget, setCurrentTarget] = useState<number>(1000000);

  const { data: stats = {}, isLoading } = useQuery<any>({
    queryKey: ["/api/dashboard/stats"],
    enabled: !!appUser,
  });

  const { data: targetConfig } = useQuery<any>({
    queryKey: ["/api/config"],
    enabled: !!appUser && isAdmin,
    select: (data) => {
      const monthlyTarget = data.find((item: any) => item.key === 'monthly_target');
      return monthlyTarget ? parseInt(monthlyTarget.value) : 1000000;
    }
  });

  // Update target mutation (Admin only)
  const updateTargetMutation = useMutation({
    mutationFn: async (newTarget: number) => {
      if (!isAdmin) throw new Error('Admin access required');
      const response = await apiRequest('PUT', '/api/config/monthly_target', {
        value: newTarget.toString(),
        updatedBy: appUser?.id
      });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/config'] });
      setCurrentTarget(editingTarget);
      setIsTargetEditOpen(false);
      toast({
        title: 'Target updated',
        description: 'Monthly revenue target has been updated successfully.',
      });
    },
    onError: (error: any) => {
      toast({
        variant: 'destructive',
        title: 'Update failed',
        description: error.message || 'Failed to update target.',
      });
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6 animate-fadeInUp">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl shadow-sm p-6 animate-pulse border border-gray-100">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="skeleton h-4 w-20 mb-3"></div>
                  <div className="skeleton h-8 w-24 mb-2"></div>
                  <div className="skeleton h-3 w-16"></div>
                </div>
                <div className="skeleton w-12 h-12 rounded-xl"></div>
              </div>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="skeleton h-6 w-32 mb-4"></div>
            <div className="skeleton h-64 w-full rounded-lg"></div>
          </div>
          <div className="bg-white rounded-xl shadow-sm p-6 border border-gray-100">
            <div className="skeleton h-6 w-28 mb-4"></div>
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="skeleton w-4 h-4 rounded-full"></div>
                    <div className="skeleton h-4 w-20"></div>
                  </div>
                  <div className="skeleton h-4 w-8"></div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const formatCurrency = (amount: number) => {
    return `${currency}${amount.toLocaleString()}`;
  };

  // Use config target if available, otherwise use state
  const displayTarget = targetConfig || currentTarget;

  const handleSalesClick = () => {
    setIsSalesDetailOpen(true);
  };

  const handleTargetEdit = () => {
    if (!isAdmin) {
      toast({
        variant: 'destructive',
        title: 'Access denied',
        description: 'Only Admin users can edit targets.',
      });
      return;
    }
    setEditingTarget(displayTarget);
    setIsTargetEditOpen(true);
  };

  const handleSaveTarget = () => {
    updateTargetMutation.mutate(editingTarget);
  };

  return (
    <div className="space-y-6 page-transition">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Sales"
          value={formatCurrency(stats.totalSales || 0)}
          subtitle="+12.5% from last month"
          icon={TrendingUp}
          trend="up"
          clickable={true}
          onClick={handleSalesClick}
        />
        <StatsCard
          title="Active Leads"
          value={stats.activeLeads || 0}
          subtitle="23 need follow-up"
          icon={Users}
          iconColor="text-accent"
          iconBgColor="bg-accent/10"
        />
        <StatsCard
          title="Stock Alerts"
          value={stats.stockAlerts || 0}
          subtitle="Items below threshold"
          icon={AlertTriangle}
          trend="down"
          iconColor="text-red-500"
          iconBgColor="bg-red-100"
        />
        <StatsCard
          title="Monthly Revenue"
          value={formatCurrency(stats.monthlyRevenue || 0)}
          subtitle={`Target: ${formatCurrency(displayTarget)}${isAdmin ? ' (Click to edit)' : ''}`}
          icon={DollarSign}
          iconColor="text-green-500"
          iconBgColor="bg-green-100"
          clickable={isAdmin}
          onClick={handleTargetEdit}
        />
      </div>

      {/* Charts and Data */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Chart */}
        <DashboardWidget title="Sales Overview">
          <div className="flex items-center justify-between mb-6">
            <Select defaultValue="7days">
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="7days">Last 7 days</SelectItem>
                <SelectItem value="30days">Last 30 days</SelectItem>
                <SelectItem value="3months">Last 3 months</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="h-64 bg-neutral-light rounded-xl flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 bg-primary/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <TrendingUp className="w-8 h-8 text-primary" />
              </div>
              <p className="text-gray-500 font-medium">Sales chart will be displayed here</p>
              <p className="text-sm text-gray-400 mt-1">Integration with Chart.js pending</p>
            </div>
          </div>
        </DashboardWidget>

        {/* Lead Pipeline */}
        <DashboardWidget title="Lead Pipeline">
          <div className="space-y-4">
            {stats.leadsByStatus?.map((stage: any, index: number) => {
              const colors = [
                { bg: "bg-primary", text: "text-primary" },
                { bg: "bg-accent", text: "text-accent" },
                { bg: "bg-orange-500", text: "text-orange-500" },
                { bg: "bg-green-500", text: "text-green-500" },
              ];
              const color = colors[index % colors.length];
              
              return (
                <div key={stage.status} className="flex items-center justify-between p-3 bg-neutral-light rounded-xl">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 ${color.bg} rounded-full`}></div>
                    <span className="font-medium text-neutral-dark">{stage.status}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg font-bold text-neutral-dark">{stage.count}</span>
                    <span className="text-sm text-gray-500">leads</span>
                  </div>
                </div>
              );
            }) || [
              { status: "New Leads", count: 0 },
              { status: "Contacted", count: 0 },
              { status: "Follow-up", count: 0 },
              { status: "Converted", count: 0 },
            ].map((stage, index) => {
              const colors = [
                { bg: "bg-primary", text: "text-primary" },
                { bg: "bg-accent", text: "text-accent" },
                { bg: "bg-orange-500", text: "text-orange-500" },
                { bg: "bg-green-500", text: "text-green-500" },
              ];
              const color = colors[index % colors.length];
              
              return (
                <div key={stage.status} className="flex items-center justify-between p-3 bg-neutral-light rounded-xl">
                  <div className="flex items-center space-x-3">
                    <div className={`w-4 h-4 ${color.bg} rounded-full`}></div>
                    <span className="font-medium text-neutral-dark">{stage.status}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className="text-lg font-bold text-neutral-dark">{stage.count}</span>
                    <span className="text-sm text-gray-500">leads</span>
                  </div>
                </div>
              );
            })}
          </div>
        </DashboardWidget>
      </div>

      {/* Recent Activity & Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <div className="lg:col-span-2">
          <DashboardWidget title="Recent Orders">
            <div className="flex items-center justify-between mb-6">
              <span></span>
              <Button variant="ghost" className="text-primary hover:text-blue-700">
                View All
              </Button>
            </div>
            <div className="space-y-4">
              {stats.recentOrders?.length ? (
                stats.recentOrders.slice(0, 3).map((order: any) => (
                  <div key={order.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl hover:bg-neutral-light transition-colors">
                    <div className="flex items-center space-x-4">
                      <div className="w-12 h-12 bg-gray-200 rounded-xl flex items-center justify-center">
                        <Package className="w-6 h-6 text-gray-500" />
                      </div>
                      <div>
                        <p className="font-medium text-neutral-dark">{order.customerName || "Walk-in Customer"}</p>
                        <p className="text-sm text-gray-500">Order #{order.orderNumber}</p>
                        <p className="text-xs text-gray-400">{new Date(order.createdAt).toLocaleTimeString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-neutral-dark">{formatCurrency(parseFloat(order.total))}</p>
                      <Badge variant="secondary" className="text-xs">
                        {order.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <Package className="w-12 h-12 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500">No recent orders</p>
                </div>
              )}
            </div>
          </DashboardWidget>
        </div>

        {/* Quick Actions */}
        <DashboardWidget title="Quick Actions">
          <div className="space-y-3">
            <Button className="w-full justify-start space-x-3 bg-primary hover:bg-blue-700">
              <UserPlus className="w-5 h-5" />
              <span>Add New User</span>
            </Button>
            <Button className="w-full justify-start space-x-3 bg-accent hover:bg-green-700">
              <Package className="w-5 h-5" />
              <span>Add Product</span>
            </Button>
            <Button variant="outline" className="w-full justify-start space-x-3">
              <Download className="w-5 h-5" />
              <span>Export Report</span>
            </Button>
            <Button variant="outline" className="w-full justify-start space-x-3">
              <Settings className="w-5 h-5" />
              <span>System Settings</span>
            </Button>
          </div>

          {/* Stock Alert Widget */}
          {(stats.stockAlerts || 0) > 0 && (
            <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-xl">
              <div className="flex items-center space-x-2 mb-2">
                <AlertTriangle className="w-4 h-4 text-red-500" />
                <span className="text-sm font-medium text-red-700">Low Stock Alert</span>
              </div>
              <p className="text-xs text-red-600 mb-2">{stats.stockAlerts || 0} items are running low on stock</p>
              <Button variant="ghost" size="sm" className="text-red-700 hover:text-red-800 p-0 h-auto">
                Manage Inventory →
              </Button>
            </div>
          )}
        </DashboardWidget>
      </div>

      {/* Sales Detail Modal */}
      <Dialog open={isSalesDetailOpen} onOpenChange={setIsSalesDetailOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Sales Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4">
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-500">Today's Sales</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatCurrency(stats.todaySales || 0)}</p>
                  <p className="text-sm text-green-600 mt-1">+15% from yesterday</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-gray-500">This Month</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold">{formatCurrency(stats.monthlyRevenue || 0)}</p>
                  <p className="text-sm text-blue-600 mt-1">Target: {formatCurrency(displayTarget)}</p>
                </CardContent>
              </Card>
            </div>
            
            <div className="space-y-3">
              <h3 className="font-semibold">Recent Transactions</h3>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium">Order #{String(i).padStart(4, '0')}</p>
                      <p className="text-sm text-gray-500">Customer {i}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold">{formatCurrency(Math.floor(Math.random() * 5000) + 1000)}</p>
                      <p className="text-sm text-gray-500">{Math.floor(Math.random() * 24)}h ago</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Target Edit Modal (Admin Only) */}
      {isAdmin && (
        <Dialog open={isTargetEditOpen} onOpenChange={setIsTargetEditOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Edit Monthly Revenue Target</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label htmlFor="target">Monthly Revenue Target</Label>
                <div className="flex space-x-2 mt-2">
                  <div className="flex-1">
                    <Input
                      id="target"
                      type="number"
                      value={editingTarget}
                      onChange={(e) => setEditingTarget(parseInt(e.target.value) || 0)}
                      placeholder="Enter target amount"
                      data-testid="input-monthly-target"
                    />
                  </div>
                </div>
                <p className="text-sm text-gray-500 mt-1">
                  Current: {formatCurrency(displayTarget)}
                </p>
              </div>
              
              <div className="flex space-x-2 pt-4">
                <Button 
                  onClick={handleSaveTarget}
                  disabled={updateTargetMutation.isPending}
                  className="flex-1"
                  data-testid="button-save-target"
                >
                  {updateTargetMutation.isPending ? 'Saving...' : 'Save Target'}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setIsTargetEditOpen(false)}
                  className="flex-1"
                  data-testid="button-cancel-target"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
