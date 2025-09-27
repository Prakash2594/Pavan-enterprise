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
import { Calculator, Users, Receipt, Plus, FileText, DollarSign, Calendar, Edit, Trash2, TrendingUp, TrendingDown } from "lucide-react";
import { format, startOfMonth, endOfMonth } from "date-fns";

// Types for financial management
interface VendorBill {
  id: number;
  billNumber: string;
  vendorId: number;
  vendorName: string;
  amount: string;
  dueDate: Date;
  billDate: Date;
  status: string;
  description: string | null;
  month: string;
  year: number;
  createdAt: Date;
}

interface CustomerInvoice {
  id: number;
  invoiceNumber: string;
  customerId: number;
  customerName: string;
  amount: string;
  dueDate: Date;
  invoiceDate: Date;
  status: string;
  description: string | null;
  month: string;
  year: number;
  createdAt: Date;
}

interface FinancialSummary {
  totalVendorBills: number;
  totalCustomerInvoices: number;
  pendingPayments: number;
  pendingReceivables: number;
  currentMonth: string;
  currentYear: number;
}

// Form schemas
const vendorBillSchema = z.object({
  billNumber: z.string().min(1, "Bill number is required"),
  vendorId: z.number().min(1, "Please select a vendor"),
  amount: z.string().min(1, "Amount is required"),
  billDate: z.string().min(1, "Bill date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  description: z.string().optional(),
  month: z.string().min(1, "Month is required"),
  year: z.number().min(2020, "Invalid year")
});

const customerInvoiceSchema = z.object({
  invoiceNumber: z.string().min(1, "Invoice number is required"),
  customerId: z.number().min(1, "Please select a customer"),
  amount: z.string().min(1, "Amount is required"),
  invoiceDate: z.string().min(1, "Invoice date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  description: z.string().optional(),
  month: z.string().min(1, "Month is required"),
  year: z.number().min(2020, "Invalid year")
});

const expenseSchema = z.object({
  description: z.string().min(1, "Description is required"),
  amount: z.string().min(1, "Amount is required"),
  category: z.string().min(1, "Category is required"),
  date: z.string().min(1, "Date is required"),
  month: z.string().min(1, "Month is required"),
  year: z.number().min(2020, "Invalid year")
});

export default function Accounts() {
  const { appUser } = useAuth();
  const { canPerformModuleAction, hasRestriction, userRole, isAdmin } = usePermissions();
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("vendor-bills");
  const [isCreateVendorBillOpen, setIsCreateVendorBillOpen] = useState(false);
  const [isCreateInvoiceOpen, setIsCreateInvoiceOpen] = useState(false);
  const [isCreateExpenseOpen, setIsCreateExpenseOpen] = useState(false);
  const [selectedMonth, setSelectedMonth] = useState(format(new Date(), "MM"));
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  
  if (!appUser) return null;

  // Role-specific restrictions
  const isCustomerLedgerOnly = hasRestriction("ACCOUNTS", "customer_ledger_only");
  const isExpenseTrackingOnly = hasRestriction("ACCOUNTS", "expense_tracking_only");
  const isPaymentCollectionOnly = hasRestriction("ACCOUNTS", "payment_collection_only");
  const canCreate = canPerformModuleAction("ACCOUNTS", "create");
  const canEdit = canPerformModuleAction("ACCOUNTS", "edit");

  // Mock data queries - In a real app, these would fetch from the backend
  const { data: vendorBills = [], isLoading: vendorBillsLoading } = useQuery({
    queryKey: ["/api/vendor-bills", selectedMonth, selectedYear],
    queryFn: async () => {
      // Mock data for demonstration
      return [];
    }
  });

  const { data: customerInvoices = [], isLoading: invoicesLoading } = useQuery({
    queryKey: ["/api/customer-invoices", selectedMonth, selectedYear],
    queryFn: async () => {
      // Mock data for demonstration
      return [];
    }
  });

  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ["/api/expenses", selectedMonth, selectedYear],
    queryFn: async () => {
      // Mock data for demonstration
      return [];
    }
  });

  const { data: suppliers = [] } = useQuery({
    queryKey: ["/api/suppliers"],
    enabled: true
  });

  // Create Vendor Bill Form
  const vendorBillForm = useForm({
    resolver: zodResolver(vendorBillSchema),
    defaultValues: {
      billNumber: "",
      vendorId: 0,
      amount: "",
      billDate: new Date().toISOString().split('T')[0],
      dueDate: "",
      description: "",
      month: format(new Date(), "MMMM"),
      year: new Date().getFullYear()
    }
  });

  // Create Customer Invoice Form
  const invoiceForm = useForm({
    resolver: zodResolver(customerInvoiceSchema),
    defaultValues: {
      invoiceNumber: "",
      customerId: 0,
      amount: "",
      invoiceDate: new Date().toISOString().split('T')[0],
      dueDate: "",
      description: "",
      month: format(new Date(), "MMMM"),
      year: new Date().getFullYear()
    }
  });

  // Create Expense Form
  const expenseForm = useForm({
    resolver: zodResolver(expenseSchema),
    defaultValues: {
      description: "",
      amount: "",
      category: "",
      date: new Date().toISOString().split('T')[0],
      month: format(new Date(), "MMMM"),
      year: new Date().getFullYear()
    }
  });

  // Mock mutations - In a real app, these would call the backend
  const createVendorBillMutation = useMutation({
    mutationFn: async (data: any) => {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/vendor-bills"] });
      setIsCreateVendorBillOpen(false);
      vendorBillForm.reset();
      toast({
        title: "Success",
        description: "Vendor bill created successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create vendor bill",
        variant: "destructive"
      });
    }
  });

  const createInvoiceMutation = useMutation({
    mutationFn: async (data: any) => {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/customer-invoices"] });
      setIsCreateInvoiceOpen(false);
      invoiceForm.reset();
      toast({
        title: "Success",
        description: "Customer invoice created successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to create customer invoice",
        variant: "destructive"
      });
    }
  });

  const createExpenseMutation = useMutation({
    mutationFn: async (data: any) => {
      // Mock API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/expenses"] });
      setIsCreateExpenseOpen(false);
      expenseForm.reset();
      toast({
        title: "Success",
        description: "Expense recorded successfully"
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to record expense",
        variant: "destructive"
      });
    }
  });

  // Form handlers
  const onCreateVendorBill = (data: any) => {
    createVendorBillMutation.mutate(data);
  };

  const onCreateInvoice = (data: any) => {
    createInvoiceMutation.mutate(data);
  };

  const onCreateExpense = (data: any) => {
    createExpenseMutation.mutate(data);
  };

  // Helper functions
  const getStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { label: "Pending", variant: "outline" as const },
      paid: { label: "Paid", variant: "default" as const },
      overdue: { label: "Overdue", variant: "destructive" as const },
      cancelled: { label: "Cancelled", variant: "secondary" as const }
    };
    
    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const months = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  const years = Array.from({ length: 10 }, (_, i) => new Date().getFullYear() - 5 + i);

  const expenseCategories = [
    "Office Supplies", "Utilities", "Rent", "Marketing", "Travel", 
    "Equipment", "Insurance", "Professional Services", "Other"
  ];

  return (
    <div className="space-y-6 page-transition">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-dark animate-fadeInDown">Accounts & Finance</h1>
          <p className="text-gray-600 animate-fadeInUp">Manage monthly bills, invoices, and financial records</p>
        </div>
        <div className="flex gap-2 items-center animate-fadeInRight">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-32" data-testid="select-month">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map((month, index) => (
                <SelectItem key={month} value={String(index + 1).padStart(2, '0')}>
                  {month}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
            <SelectTrigger className="w-24" data-testid="select-year">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((year) => (
                <SelectItem key={year} value={year.toString()}>
                  {year}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Financial Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 animate-fadeInUp">
        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Vendor Bills</p>
                <p className="text-2xl font-bold text-red-600">${vendorBills.reduce((sum: number, bill: any) => sum + parseFloat(bill.amount || 0), 0).toFixed(2)}</p>
              </div>
              <TrendingDown className="h-8 w-8 text-red-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Customer Invoices</p>
                <p className="text-2xl font-bold text-green-600">${customerInvoices.reduce((sum: number, invoice: any) => sum + parseFloat(invoice.amount || 0), 0).toFixed(2)}</p>
              </div>
              <TrendingUp className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Expenses</p>
                <p className="text-2xl font-bold text-orange-600">${expenses.reduce((sum: number, expense: any) => sum + parseFloat(expense.amount || 0), 0).toFixed(2)}</p>
              </div>
              <Receipt className="h-8 w-8 text-orange-600" />
            </div>
          </CardContent>
        </Card>
        <Card className="hover-lift">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Net Position</p>
                <p className="text-2xl font-bold text-blue-600">$0.00</p>
              </div>
              <Calculator className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-3 animate-fadeInUp">
          <TabsTrigger value="vendor-bills" data-testid="tab-vendor-bills">Vendor Bills</TabsTrigger>
          <TabsTrigger value="customer-invoices" data-testid="tab-customer-invoices">Customer Invoices</TabsTrigger>
          <TabsTrigger value="expenses" data-testid="tab-expenses">Expenses</TabsTrigger>
        </TabsList>

        <TabsContent value="vendor-bills" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center">
                <FileText className="w-5 h-5 mr-2" />
                Vendor Bills - {months[parseInt(selectedMonth) - 1]} {selectedYear}
              </CardTitle>
              {canCreate && (
                <Dialog open={isCreateVendorBillOpen} onOpenChange={setIsCreateVendorBillOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-vendor-bill">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Vendor Bill
                    </Button>
                  </DialogTrigger>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {vendorBillsLoading ? (
                <div className="text-center py-8">Loading vendor bills...</div>
              ) : vendorBills.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No Vendor Bills</h3>
                  <p className="text-sm mb-4">Record and track monthly vendor bills and payments</p>
                  {canCreate && (
                    <Button onClick={() => setIsCreateVendorBillOpen(true)} data-testid="button-add-first-vendor-bill">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Vendor Bill
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bill Number</TableHead>
                      <TableHead>Vendor</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Bill Date</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {vendorBills.map((bill: VendorBill) => (
                      <TableRow key={bill.id} data-testid={`row-vendor-bill-${bill.id}`}>
                        <TableCell className="font-medium">{bill.billNumber}</TableCell>
                        <TableCell>{bill.vendorName}</TableCell>
                        <TableCell>${bill.amount}</TableCell>
                        <TableCell>{format(new Date(bill.billDate), "MMM d, yyyy")}</TableCell>
                        <TableCell>{format(new Date(bill.dueDate), "MMM d, yyyy")}</TableCell>
                        <TableCell>{getStatusBadge(bill.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-edit-bill-${bill.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-delete-bill-${bill.id}`}>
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

        <TabsContent value="customer-invoices" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center">
                <Users className="w-5 h-5 mr-2" />
                Customer Invoices - {months[parseInt(selectedMonth) - 1]} {selectedYear}
              </CardTitle>
              {canCreate && (
                <Dialog open={isCreateInvoiceOpen} onOpenChange={setIsCreateInvoiceOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-customer-invoice">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Customer Invoice
                    </Button>
                  </DialogTrigger>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {invoicesLoading ? (
                <div className="text-center py-8">Loading customer invoices...</div>
              ) : customerInvoices.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Users className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No Customer Invoices</h3>
                  <p className="text-sm mb-4">Create and manage customer invoices and receivables</p>
                  {canCreate && (
                    <Button onClick={() => setIsCreateInvoiceOpen(true)} data-testid="button-add-first-invoice">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Customer Invoice
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Invoice Number</TableHead>
                      <TableHead>Customer</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Invoice Date</TableHead>
                      <TableHead>Due Date</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {customerInvoices.map((invoice: CustomerInvoice) => (
                      <TableRow key={invoice.id} data-testid={`row-customer-invoice-${invoice.id}`}>
                        <TableCell className="font-medium">{invoice.invoiceNumber}</TableCell>
                        <TableCell>{invoice.customerName}</TableCell>
                        <TableCell>${invoice.amount}</TableCell>
                        <TableCell>{format(new Date(invoice.invoiceDate), "MMM d, yyyy")}</TableCell>
                        <TableCell>{format(new Date(invoice.dueDate), "MMM d, yyyy")}</TableCell>
                        <TableCell>{getStatusBadge(invoice.status)}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-edit-invoice-${invoice.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-delete-invoice-${invoice.id}`}>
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

        <TabsContent value="expenses" className="space-y-6">
          <Card className="hover-lift animate-fadeInUp">
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="flex items-center">
                <Receipt className="w-5 h-5 mr-2" />
                Expenses - {months[parseInt(selectedMonth) - 1]} {selectedYear}
              </CardTitle>
              {canCreate && (
                <Dialog open={isCreateExpenseOpen} onOpenChange={setIsCreateExpenseOpen}>
                  <DialogTrigger asChild>
                    <Button data-testid="button-add-expense">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Expense
                    </Button>
                  </DialogTrigger>
                </Dialog>
              )}
            </CardHeader>
            <CardContent>
              {expensesLoading ? (
                <div className="text-center py-8">Loading expenses...</div>
              ) : expenses.length === 0 ? (
                <div className="text-center py-12 text-gray-500">
                  <Receipt className="w-16 h-16 mx-auto mb-4 text-gray-300" />
                  <h3 className="text-lg font-medium mb-2">No Expenses</h3>
                  <p className="text-sm mb-4">Track and categorize business expenses</p>
                  {canCreate && (
                    <Button onClick={() => setIsCreateExpenseOpen(true)} data-testid="button-add-first-expense">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Expense
                    </Button>
                  )}
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Description</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Amount</TableHead>
                      <TableHead>Date</TableHead>
                      <TableHead className="w-[100px]">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {expenses.map((expense: any) => (
                      <TableRow key={expense.id} data-testid={`row-expense-${expense.id}`}>
                        <TableCell className="font-medium">{expense.description}</TableCell>
                        <TableCell>{expense.category}</TableCell>
                        <TableCell>${expense.amount}</TableCell>
                        <TableCell>{format(new Date(expense.date), "MMM d, yyyy")}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-edit-expense-${expense.id}`}>
                                <Edit className="w-4 h-4" />
                              </Button>
                            )}
                            {canEdit && (
                              <Button variant="ghost" size="sm" data-testid={`button-delete-expense-${expense.id}`}>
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
      </Tabs>

      {/* Create Vendor Bill Dialog */}
      <Dialog open={isCreateVendorBillOpen} onOpenChange={setIsCreateVendorBillOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Vendor Bill</DialogTitle>
          </DialogHeader>
          <Form {...vendorBillForm}>
            <form onSubmit={vendorBillForm.handleSubmit(onCreateVendorBill)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={vendorBillForm.control}
                  name="billNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bill Number</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-bill-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vendorBillForm.control}
                  name="vendorId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Vendor</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger data-testid="select-vendor">
                            <SelectValue placeholder="Select vendor" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {suppliers.map((supplier: any) => (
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
                  control={vendorBillForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} data-testid="input-bill-amount" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vendorBillForm.control}
                  name="billDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Bill Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-bill-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vendorBillForm.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-due-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={vendorBillForm.control}
                  name="month"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Month</FormLabel>
                      <Select onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-bill-month">
                            <SelectValue placeholder="Select month" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {months.map((month) => (
                            <SelectItem key={month} value={month}>
                              {month}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={vendorBillForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} data-testid="textarea-bill-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateVendorBillOpen(false)}
                  data-testid="button-cancel-bill"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createVendorBillMutation.isPending}
                  data-testid="button-save-bill"
                >
                  {createVendorBillMutation.isPending ? "Saving..." : "Save Bill"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Create Customer Invoice Dialog */}
      <Dialog open={isCreateInvoiceOpen} onOpenChange={setIsCreateInvoiceOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Add Customer Invoice</DialogTitle>
          </DialogHeader>
          <Form {...invoiceForm}>
            <form onSubmit={invoiceForm.handleSubmit(onCreateInvoice)} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={invoiceForm.control}
                  name="invoiceNumber"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invoice Number</FormLabel>
                      <FormControl>
                        <Input {...field} data-testid="input-invoice-number" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={invoiceForm.control}
                  name="customerId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Customer</FormLabel>
                      <Select onValueChange={(value) => field.onChange(parseInt(value))}>
                        <FormControl>
                          <SelectTrigger data-testid="select-customer">
                            <SelectValue placeholder="Select customer" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="1">Sample Customer 1</SelectItem>
                          <SelectItem value="2">Sample Customer 2</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={invoiceForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} data-testid="input-invoice-amount" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={invoiceForm.control}
                  name="invoiceDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Invoice Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-invoice-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={invoiceForm.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-invoice-due-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={invoiceForm.control}
                  name="month"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Month</FormLabel>
                      <Select onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-invoice-month">
                            <SelectValue placeholder="Select month" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {months.map((month) => (
                            <SelectItem key={month} value={month}>
                              {month}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <FormField
                control={invoiceForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Textarea {...field} rows={3} data-testid="textarea-invoice-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateInvoiceOpen(false)}
                  data-testid="button-cancel-invoice"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createInvoiceMutation.isPending}
                  data-testid="button-save-invoice"
                >
                  {createInvoiceMutation.isPending ? "Saving..." : "Save Invoice"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>

      {/* Create Expense Dialog */}
      <Dialog open={isCreateExpenseOpen} onOpenChange={setIsCreateExpenseOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Expense</DialogTitle>
          </DialogHeader>
          <Form {...expenseForm}>
            <form onSubmit={expenseForm.handleSubmit(onCreateExpense)} className="space-y-4">
              <FormField
                control={expenseForm.control}
                name="description"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Description</FormLabel>
                    <FormControl>
                      <Input {...field} data-testid="input-expense-description" />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <div className="grid grid-cols-2 gap-4">
                <FormField
                  control={expenseForm.control}
                  name="category"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Category</FormLabel>
                      <Select onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-expense-category">
                            <SelectValue placeholder="Select category" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {expenseCategories.map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={expenseForm.control}
                  name="amount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Amount</FormLabel>
                      <FormControl>
                        <Input type="number" step="0.01" {...field} data-testid="input-expense-amount" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={expenseForm.control}
                  name="date"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Date</FormLabel>
                      <FormControl>
                        <Input type="date" {...field} data-testid="input-expense-date" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={expenseForm.control}
                  name="month"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Month</FormLabel>
                      <Select onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-expense-month">
                            <SelectValue placeholder="Select month" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {months.map((month) => (
                            <SelectItem key={month} value={month}>
                              {month}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button 
                  type="button" 
                  variant="outline" 
                  onClick={() => setIsCreateExpenseOpen(false)}
                  data-testid="button-cancel-expense"
                >
                  Cancel
                </Button>
                <Button 
                  type="submit" 
                  disabled={createExpenseMutation.isPending}
                  data-testid="button-save-expense"
                >
                  {createExpenseMutation.isPending ? "Saving..." : "Save Expense"}
                </Button>
              </div>
            </form>
          </Form>
        </DialogContent>
      </Dialog>
    </div>
  );
}