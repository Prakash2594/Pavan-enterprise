import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import { AppProvider } from "@/contexts/AppContext";
import { AppConfigProvider } from "@/contexts/AppConfigContext";
import Layout from "@/components/Layout";
import ProtectedRoute from "@/components/ProtectedRoute";

// Auth pages
import Login from "@/pages/auth/Login";
import Signup from "@/pages/auth/Signup";
import ForgotPassword from "@/pages/auth/ForgotPassword";

// App pages
import Dashboard from "@/pages/Dashboard";
import CRM from "@/pages/CRM";
import Inventory from "@/pages/Inventory";
import POS from "@/pages/POS";
import Purchases from "@/pages/Purchases";
import Accounts from "@/pages/Accounts";
import Reports from "@/pages/Reports";
import Notifications from "@/pages/Notifications";
import Settings from "@/pages/Settings";
import RoleSelection from "@/pages/RoleSelection";
import NotFound from "@/pages/not-found";

function Router() {
  return (
    <Switch>
      {/* Public routes */}
      <Route path="/auth/login" component={Login} />
      <Route path="/auth/signup" component={Signup} />
      <Route path="/auth/forgot-password" component={ForgotPassword} />
      
      {/* Protected routes */}
      <Route path="/">
        <ProtectedRoute>
          <RoleSelection />
        </ProtectedRoute>
      </Route>
      <Route path="/dashboard">
        <ProtectedRoute>
          <Dashboard />
        </ProtectedRoute>
      </Route>
      <Route path="/crm">
        <ProtectedRoute requiredRoles={["Admin", "Sales", "Inventory"]}>
          <CRM />
        </ProtectedRoute>
      </Route>
      <Route path="/inventory">
        <ProtectedRoute requiredRoles={["Admin", "Inventory", "Sales", "Cashier"]}>
          <Inventory />
        </ProtectedRoute>
      </Route>
      <Route path="/pos">
        <ProtectedRoute requiredRoles={["Admin", "Cashier", "Sales", "Inventory"]}>
          <POS />
        </ProtectedRoute>
      </Route>
      <Route path="/purchases">
        <ProtectedRoute requiredRoles={["Admin", "Inventory", "Sales", "Office Administrator"]}>
          <Purchases />
        </ProtectedRoute>
      </Route>
      <Route path="/accounts">
        <ProtectedRoute requiredRoles={["Admin", "Sales", "Inventory", "Cashier", "Office Administrator"]}>
          <Accounts />
        </ProtectedRoute>
      </Route>
      <Route path="/reports">
        <ProtectedRoute requiredRoles={["Admin", "Sales", "Inventory", "Cashier"]}>
          <Reports />
        </ProtectedRoute>
      </Route>
      <Route path="/notifications">
        <ProtectedRoute requiredRoles={["Admin", "Sales", "Inventory", "Cashier"]}>
          <Notifications />
        </ProtectedRoute>
      </Route>
      <Route path="/settings">
        <ProtectedRoute requiredRoles={["Admin"]}>
          <Settings />
        </ProtectedRoute>
      </Route>
      
      {/* Fallback to 404 */}
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AppConfigProvider>
        <AuthProvider>
          <AppProvider>
            <TooltipProvider>
              <Layout>
                <Router />
              </Layout>
              <Toaster />
            </TooltipProvider>
          </AppProvider>
        </AuthProvider>
      </AppConfigProvider>
    </QueryClientProvider>
  );
}

export default App;
