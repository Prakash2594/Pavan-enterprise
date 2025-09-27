import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Truck, Users, FileText, Plus, Edit, Trash2, ShoppingCart, DollarSign } from "lucide-react";
import { format } from "date-fns";

// Types for purchase orders
interface PurchaseOrder {
  id: number;
  orderNumber: string;
  supplierId: number;
  supplierName: string;
  totalAmount: string;
  status: string;
  orderDate: Date;
  expectedDate: Date | null;
  notes: string | null;
  createdAt: Date;
}

interface PurchaseOrderItem {
  id?: number;
  purchaseOrderId?: number;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
}

interface Supplier {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  contact: string | null;
  address: string | null;
  createdAt: Date;
}

interface Product {
  id: number;
  name: string;
  sku: string;
  costPrice: string;
  sellPrice: string;
  stockQuantity: number;
}

// Form schemas
const purchaseOrderSchema = z.object({
  supplierId: z.number().min(1, "Please select a supplier"),
  orderDate: z.string().min(1, "Order date is required"),
  expectedDate: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.number().min(1, "Please select a product"),
    quantity: z.number().min(1, "Quantity must be at least 1"),
    unitPrice: z.string().min(1, "Unit price is required")
  })).min(1, "At least one item is required")
});

const supplierSchema = z.object({
  name: z.string().min(1, "Supplier name is required"),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().optional(),
  contact: z.string().optional(),
  address: z.string().optional()
});

export default function Purchases() {
  const { appUser } = useAuth();
  const { canPerformModuleAction, hasRestriction, userRole, isAdmin } = usePermissions();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("orders");
  const [isCreateOrderOpen, setIsCreateOrderOpen] = useState(false);
  const [isCreateSupplierOpen, setIsCreateSupplierOpen] = useState(false);
  
  if (!appUser) return null;

  // Role-specific restrictions
  const isViewOnly = hasRestriction("PURCHASES", "supplier_info_only");
  const needsApproval = hasRestriction("PURCHASES", "purchase_orders_need_approval");
  const canCreate = canPerformModuleAction("PURCHASES", "create") && !isViewOnly;
  const canEdit = canPerformModuleAction("PURCHASES", "edit");

  // Data fetching
  const { data: purchaseOrders = [], isLoading: ordersLoading } = useQuery({
    queryKey: ["/api/purchase-orders"],
    enabled: true
  });

  const { data: suppliers = [], isLoading: suppliersLoading } = useQuery({
    queryKey: ["/api/suppliers"],
    enabled: true
  });

  const { data: products = [], isLoading: productsLoading } = useQuery({
    queryKey: ["/api/products"],
    enabled: true
  });

  // Create Purchase Order Form
  const purchaseOrderForm = useForm({
    resolver: zodResolver(purchaseOrderSchema),
    defaultValues: {
      supplierId: 0,
      orderDate: new Date().toISOString().split('T')[0],
      expectedDate: "",
      notes: "",
      items: [{ productId: 0, quantity: 1, unitPrice: "" }]
    }
  });

  // Create Supplier Form
  const supplierForm = useForm({
    resolver: zodResolver(supplierSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      contact: "",
      address: ""
    }
  });

  // Mutations
  const createPurchaseOrderMutation = useMutation({
    mutationFn: async (data: any) => {
      const { items, ...purchaseOrderData } = data;
      
      // Generate order number
      const orderNumber = `PO-${Date.now()}`;
      
      // Calculate total amount
      const totalAmount = items.reduce((sum: number, item: any) => {
        return sum + (parseFloat(item.unitPrice) * item.quantity);
      }, 0).toFixed(2);

      const purchaseOrder = {
        ...purchaseOrderData,
        orderNumber,
        totalAmount,
        status: needsApproval ? "pending_approval" : "approved"
      };

      const processedItems = items.map((item: any) => ({
        ...item,
        totalPrice: (parseFloat(item.unitPrice) * item.quantity).toFixed(2),
        productName: products.find(p => p.id === item.productId)?.name || "Unknown Product"
      }));

      return await apiRequest(`/api/purchase-orders`, {
        method: "POST",
        body: { purchaseOrder, items: processedItems }
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/purchase-orders"] });
      setIsCreateOrderOpen(false);
      purchaseOrderForm.reset();
      toast({
        title: "Success",
        description: needsApproval ? "Purchase order created and pending approval" : "Purchase order created successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create purchase order",
        variant: "destructive"
      });
    }
  });

  const createSupplierMutation = useMutation({
    mutationFn: async (data: any) => {
      return await apiRequest(`/api/suppliers`, {
        method: "POST",
        body: data
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/suppliers"] });
      setIsCreateSupplierOpen(false);
      supplierForm.reset();
      toast({
        title: "Success",
        description: "Supplier created successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create supplier",
        variant: "destructive"
      });
    }
  });

  // Form handlers
  const onCreatePurchaseOrder = (data: any) => {
    createPurchaseOrderMutation.mutate(data);
  };

  const onCreateSupplier = (data: any) => {
    createSupplierMutation.mutate(data);
  };

  // Helper functions
  const addOrderItem = () => {
    const currentItems = purchaseOrderForm.getValues("items");
    purchaseOrderForm.setValue("items", [...currentItems, { productId: 0, quantity: 1, unitPrice: "" }]);
  };

  const removeOrderItem = (index: number) => {
    const currentItems = purchaseOrderForm.getValues("items");
    if (currentItems.length > 1) {
      purchaseOrderForm.setValue("items", currentItems.filter((_, i) => i !== index));
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending_approval: { label: "Pending Approval", variant: "outline" as const },
      approved: { label: "Approved", variant: "default" as const },
      received: { label: "Received", variant: "secondary" as const },
      cancelled: { label: "Cancelled", variant: "destructive" as const }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.approved;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  return (
    <div className="space-y-6 page-transition">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-dark animate-fadeInDown">Purchases</h1>
          <p className="text-gray-600 animate-fadeInUp">Manage purchase orders, suppliers, and procurement</p>
        </div>
        {canCreate && (
          <div className="flex gap-2 animate-fadeInRight">
            <Dialog open={isCreateSupplierOpen} onOpenChange={setIsCreateSupplierOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" data-testid="button-add-supplier">
                  <Users className="w-4 h-4 mr-2" />
                  Add Supplier
                </Button>
              </DialogTrigger>
            </Dialog>
            <Dialog open={isCreateOrderOpen} onOpenChange={setIsCreateOrderOpen}>
              <DialogTrigger asChild>
                <Button data-testid="button-new-purchase-order">
                  <Plus className="w-4 h-4 mr-2" />
                  New Purchase Order
                </Button>
              </DialogTrigger>
            </Dialog>
          </div>
        )}
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 animate-fadeInUp">
          <TabsTrigger value="orders" data-testid="tab-orders">Purchase Orders</TabsTrigger>
          <TabsTrigger value="suppliers" data-testid="tab-suppliers">Suppliers</TabsTrigger>
          <TabsTrigger value="ledger" data-testid="tab-ledger">Supplier Ledger</TabsTrigger>
        </TabsList>

        <TabsContent value="orders" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <ShoppingCart className="w-5 h-5 mr-2" />
                Purchase Orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ordersLoading ? (
                <div className="text-center py-8">Loading purchase orders...</div>
              ) : purchaseOrders.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Truck className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No Purchase Orders</h3>
                  <p className="text-sm mb-4">Start by creating your first purchase order</p>
                  {canCreate && (
                    <Button onClick={() => setIsCreateOrderOpen(true)} data-testid="button-create-first-order">
                      <Plus className="w-4 h-4 mr-2" />
                      Create Purchase Order
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Order Number</TableHead>
                      <TableHead>Supplier</TableHead>
                      <TableHead>Order Date</TableHead>
                      <TableHead>Expected Date</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {purchaseOrders.map((order: PurchaseOrder) => (
                      <TableRow key={order.id} data-testid={`row-purchase-order-${order.id}`}>
                        <TableCell className="font-medium">{order.orderNumber}</TableCell>
                        <TableCell>{order.supplierName}</TableCell>
                        <TableCell>{format(new Date(order.orderDate), "MMM d, yyyy")}</TableCell>
                        <TableCell>
                          {order.expectedDate ? format(new Date(order.expectedDate), "MMM d, yyyy") : "-"}
                        </TableCell>
                        <TableCell>${order.totalAmount}</TableCell>
                        <TableCell>{getStatusBadge(order.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-edit-order-${order.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-delete-order-${order.id}`}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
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
              {suppliersLoading ? (
                <div className="text-center py-8">Loading suppliers...</div>
              ) : suppliers.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No Suppliers</h3>
                  <p className="text-sm mb-4">Add suppliers to manage your procurement</p>
                  {canCreate && (
                    <Button onClick={() => setIsCreateSupplierOpen(true)} data-testid="button-add-first-supplier">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Supplier
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Address</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {suppliers.map((supplier: Supplier) => (
                      <TableRow key={supplier.id} data-testid={`row-supplier-${supplier.id}`}>
                        <TableCell className="font-medium">{supplier.name}</TableCell>
                        <TableCell>{supplier.contact || "-"}</TableCell>
                        <TableCell>{supplier.email || "-"}</TableCell>
                        <TableCell>{supplier.phone || "-"}</TableCell>
                        <TableCell>{supplier.address || "-"}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-edit-supplier-${supplier.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-delete-supplier-${supplier.id}`}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="ledger" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="w-5 h-5 mr-2" />
                Supplier Ledger
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12 text-gray-500">
                <DollarSign className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium mb-2">Supplier Payment Tracking</h3>
                <p className="text-sm">Payment history and outstanding balances will appear here</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Create Purchase Order Dialog */}
      <Dialog open={isCreateOrderOpen} onOpenChange={setIsCreateOrderOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Purchase Order</DialogTitle>
          </DialogHeader>
          <Form {...purchaseOrderForm}>
            <form onSubmit={purchaseOrderForm.handleSubmit(onCreatePurchaseOrder)} className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={purchaseOrderForm.control}
                  name="supplierId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Supplier</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger data-testid="select-supplier">
                            <SelectValue placeholder="Select supplier" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {suppliers.map((supplier: Supplier) => (
                            <SelectItem key={supplier.id} value={supplier.id.toString()}>
                              {supplier.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={purchaseOrderForm.control}
                  name="orderDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Order Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-order-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={purchaseOrderForm.control}
                  name="expectedDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Expected Delivery Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-expected-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-lg font-medium">Order Items</h3>
                  <Button type="button" variant="outline" onClick={addOrderItem} data-testid="button-add-item">
                    <Plus className="w-4 h-4 mr-2" />
                    Add Item
                  </Button>
                </div>

                {purchaseOrderForm.watch("items").map((_, index) => (
                  <div key={index} className="grid grid-cols-5 gap-4 items-end p-4 border rounded-lg">
                    <FormField
                      control={purchaseOrderForm.control}
                      name={`items.${index}.productId`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Product</FormLabel>
                          <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                            <FormControl>
                              <SelectTrigger data-testid={`select-product-${index}`}>
                                <SelectValue placeholder="Select product" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {products.map((product: Product) => (
                                <SelectItem key={product.id} value={product.id.toString()}>
                                  {product.name} ({product.sku})
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={purchaseOrderForm.control}
                      name={`items.${index}.quantity`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Quantity</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              min="1" 
                              {...field} 
                              onChange={(e) => field.onChange(parseInt(e.target.value))}
                              data-testid={`input-quantity-${index}`}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={purchaseOrderForm.control}
                      name={`items.${index}.unitPrice`}
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Unit Price</FormLabel>
                          <FormControl>
                            <Input 
                              type="number" 
                              step="0.01" 
                              min="0" 
                              {...field}
                              data-testid={`input-unit-price-${index}`}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="text-sm font-medium">
                      Total: ${(
                        (purchaseOrderForm.watch(`items.${index}.quantity`) || 0) * 
                        (parseFloat(purchaseOrderForm.watch(`items.${index}.unitPrice`) || "0"))
                      ).toFixed(2)}
                    </div>
                    <Button 
                      type="button" 
                      variant="outline" 
                      size="sm" 
                      onClick={() => removeOrderItem(index)}
                      disabled={purchaseOrderForm.watch("items").length === 1}
                      data-testid={`button-remove-item-${index}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
              </div>

              <FormField
                control={purchaseOrderForm.control}
                name="notes"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Notes</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} data-testid="textarea-notes" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateOrderOpen(false)}
                  data-testid="button-cancel-order"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createPurchaseOrderMutation.isPending}
                  data-testid="button-save-order"
                >
                  {createPurchaseOrderMutation.isPending ? "Creating..." : "Create Purchase Order"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Create Supplier Dialog */}
      <Dialog open={isCreateSupplierOpen} onOpenChange={setIsCreateSupplierOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Supplier</DialogTitle>
          </DialogHeader>
          <Form {...supplierForm}>
            <form onSubmit={supplierForm.handleSubmit(onCreateSupplier)} className="space-y-4">
              <FormField
                control={supplierForm.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Supplier Name</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-supplier-name" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={supplierForm.control}
                  name="contact"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Contact Person</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-supplier-contact" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={supplierForm.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" {...field} data-testid="input-supplier-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={supplierForm.control}
                name="phone"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Phone</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-supplier-phone" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={supplierForm.control}
                name="address"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Address</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} data-testid="textarea-supplier-address" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateSupplierOpen(false)}
                  data-testid="button-cancel-supplier"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createSupplierMutation.isPending}
                  data-testid="button-save-supplier"
                >
                  {createSupplierMutation.isPending ? "Adding..." : "Add Supplier"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}