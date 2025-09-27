import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useApp } from "@/contexts/AppContext";
import { usePermissions } from "@/hooks/usePermissions";
import { useAppConfig } from "@/contexts/AppConfigContext";
import { useEffect } from "react";
import { 
  LayoutDashboard, 
  Users, 
  Package, 
  ShoppingCart, 
  BarChart3, 
  Settings,
  ChevronLeft,
  ChevronRight,
  Truck,
  Calculator,
  Bell
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const navigationItems = [
  { href: "/dashboard", icon: LayoutDashboard, label: "Dashboard", module: null },
  { href: "/crm", icon: Users, label: "CRM", module: "CRM" as const },
  { href: "/inventory", icon: Package, label: "Inventory", module: "INVENTORY" as const },
  { href: "/pos", icon: ShoppingCart, label: "POS", module: "POS" as const },
  { href: "/purchases", icon: Truck, label: "Purchases", module: "PURCHASES" as const },
  { href: "/accounts", icon: Calculator, label: "Accounts", module: "ACCOUNTS" as const },
  { href: "/reports", icon: BarChart3, label: "Reports", module: "REPORTS" as const },
  { href: "/notifications", icon: Bell, label: "Notifications", module: "NOTIFICATIONS" as const },
  { href: "/settings", icon: Settings, label: "Settings", module: "SETTINGS" as const },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { appUser, justLoggedIn, setJustLoggedIn } = useAuth();
  const { sidebarCollapsed, setSidebarCollapsed } = useApp();
  const { canAccessModule, getModuleAccessLabel } = usePermissions();
  const { appName } = useAppConfig();

  // Auto-collapse sidebar after login for better UX (with delay for smoother transition)
  useEffect(() => {
    if (justLoggedIn) {
      const timer = setTimeout(() => {
        setSidebarCollapsed(true);
        setJustLoggedIn(false);
      }, 2000); // Wait 2 seconds before auto-collapsing
      
      return () => clearTimeout(timer);
    }
  }, [justLoggedIn, setSidebarCollapsed, setJustLoggedIn]);

  if (!appUser) return null;

  const filteredNavigation = navigationItems.filter(item => 
    item.module === null || canAccessModule(item.module)
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside 
        className={`fixed left-0 top-0 h-full bg-white shadow-lg transition-all duration-500 ease-in-out z-40 hover:shadow-xl ${sidebarCollapsed ? 'w-16' : 'w-64'}`}
        onMouseEnter={() => {
          // Only expand on hover if not just logged in
          if (!justLoggedIn) {
            setSidebarCollapsed(false);
          }
        }}
        onMouseLeave={() => {
          // Only collapse on mouse leave if not just logged in  
          if (!justLoggedIn) {
            setTimeout(() => setSidebarCollapsed(true), 500); // Add delay before collapsing
          }
        }}
      >
        <div className="p-6">
          {/* Logo */}
          <div className={`flex items-center mb-8 transition-all duration-300 ${sidebarCollapsed ? 'justify-center' : 'space-x-3'}`}>
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center transition-all duration-300 hover:scale-110 hover:rotate-3 hover:shadow-lg">
              <span className="text-white font-inter font-bold text-lg transition-transform duration-300">P</span>
            </div>
            {!sidebarCollapsed && (
              <span className="font-inter font-bold text-xl text-neutral-dark transition-all duration-300 animate-slideInRight">{appName}</span>
            )}
          </div>

          {/* Navigation */}
          <nav className="space-y-2">
            {filteredNavigation.map((item) => {
              const Icon = item.icon;
              const isActive = location === item.href;
              const accessLabel = item.module ? getModuleAccessLabel(item.module) : null;
              
              return (
                <Link key={item.href} href={item.href}>
                  <div className={`group flex items-center px-4 py-3 rounded-xl transition-all duration-300 cursor-pointer hover:scale-[1.02] hover:-translate-y-0.5 ${
                    isActive 
                      ? 'bg-primary text-white shadow-lg' 
                      : 'text-neutral-dark hover:bg-neutral-light hover:shadow-md'
                  } ${sidebarCollapsed ? 'justify-center' : 'space-x-3'}`}>
                    <Icon className="w-5 h-5 transition-transform duration-300 group-hover:scale-110" />
                    {!sidebarCollapsed && (
                      <div className="flex items-center justify-between flex-1">
                        <span className="font-medium">{item.label}</span>
                        {accessLabel && accessLabel !== "✅ Full Access" && (
                          <Badge variant="secondary" className="text-xs ml-2">
                            {accessLabel.replace(/[✅👁️📝🔐🔒]/g, '').trim()}
                          </Badge>
                        )}
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </nav>

          {/* State Indicator */}
          <div className="mt-8 flex justify-center">
            <div className="text-gray-400 transition-transform duration-300">
              {sidebarCollapsed ? (
                <ChevronRight className="w-4 h-4 animate-pulse" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      <div className="lg:hidden">
        {/* Mobile menu button and overlay would go here */}
      </div>
    </>
  );
}
