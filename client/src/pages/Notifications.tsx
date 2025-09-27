import { useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { usePermissions } from "@/hooks/usePermissions";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, AlertTriangle, Info, CheckCircle, X } from "lucide-react";

export default function Notifications() {
  const { appUser } = useAuth();
  const { hasRestriction, userRole } = usePermissions();
  
  if (!appUser) return null;

  // Role-specific restrictions
  const isSalesAlertsOnly = hasRestriction("NOTIFICATIONS", "sales_alerts_only");
  const isStockAlertsOnly = hasRestriction("NOTIFICATIONS", "stock_alerts_only");
  const isPosAlertsOnly = hasRestriction("NOTIFICATIONS", "pos_alerts_only");

  // Mock notifications for demo
  const mockNotifications = [
    {
      id: 1,
      type: "warning",
      title: "Low Stock Alert",
      message: "5 products are running low on stock",
      time: "2 hours ago",
      read: false,
      category: "inventory"
    },
    {
      id: 2,
      type: "info",
      title: "New Lead Assigned",
      message: "You have been assigned a new lead: John Doe",
      time: "4 hours ago",
      read: false,
      category: "sales"
    },
    {
      id: 3,
      type: "success",
      title: "Payment Received",
      message: "₹25,000 payment received from ABC Corp",
      time: "1 day ago",
      read: true,
      category: "pos"
    }
  ];

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "warning": return <AlertTriangle className="w-4 h-4 text-orange-500" />;
      case "info": return <Info className="w-4 h-4 text-blue-500" />;
      case "success": return <CheckCircle className="w-4 h-4 text-green-500" />;
      default: return <Bell className="w-4 h-4 text-gray-500" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case "warning": return "border-l-4 border-l-orange-500 bg-orange-50";
      case "info": return "border-l-4 border-l-blue-500 bg-blue-50";
      case "success": return "border-l-4 border-l-green-500 bg-green-50";
      default: return "border-l-4 border-l-gray-500 bg-gray-50";
    }
  };

  const filteredNotifications = mockNotifications.filter(notification => {
    if (isSalesAlertsOnly) return notification.category === "sales";
    if (isStockAlertsOnly) return notification.category === "inventory";
    if (isPosAlertsOnly) return notification.category === "pos";
    return true; // Admin and other roles see all
  });

  return (
    <div className="space-y-6 page-transition">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-neutral-dark animate-fadeInDown">Notifications</h1>
          <p className="text-gray-600 animate-fadeInUp">Stay updated with important alerts and system notifications</p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="secondary" className="animate-fadeInRight">
            {filteredNotifications.filter(n => !n.read).length} unread
          </Badge>
          <Button variant="outline" size="sm">
            Mark All Read
          </Button>
        </div>
      </div>

      {/* Notifications List */}
      <div className="space-y-4">
        {filteredNotifications.length === 0 ? (
          <Card className="hover-lift animate-fadeInUp">
            <CardContent className="text-center py-12">
              <Bell className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium mb-2 text-gray-500">No Notifications</h3>
              <p className="text-sm text-gray-400">You're all caught up! New alerts will appear here.</p>
            </CardContent>
          </Card>
        ) : (
          filteredNotifications.map((notification, index) => (
            <Card 
              key={notification.id} 
              className={`hover-lift animate-fadeInUp ${getNotificationColor(notification.type)} ${!notification.read ? 'shadow-md' : 'opacity-75'}`}
              style={{ animationDelay: `${index * 0.1}s` }}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex items-start space-x-3 flex-1">
                    {getNotificationIcon(notification.type)}
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-1">
                        <h4 className={`text-sm font-medium ${!notification.read ? 'text-gray-900' : 'text-gray-600'}`}>
                          {notification.title}
                        </h4>
                        {!notification.read && (
                          <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                        )}
                      </div>
                      <p className={`text-sm ${!notification.read ? 'text-gray-700' : 'text-gray-500'}`}>
                        {notification.message}
                      </p>
                      <p className="text-xs text-gray-400 mt-2">{notification.time}</p>
                    </div>
                  </div>
                  <Button variant="ghost" size="sm" className="ml-2">
                    <X className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}