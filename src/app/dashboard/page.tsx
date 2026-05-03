"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChefHat } from "lucide-react";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TablesList } from "@/components/orders/TablesList";

export default function Dashboard() {
  const router = useRouter();
  const { logout, token, user } = useAuthStore();
  const { restaurant } = useRestaurantStore();
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) {
      router.push("/auth/login");
      return;
    }
    setLoading(false);
  }, [token, router]);

  const handleLogout = () => {
    logout();
    router.push("/");
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-indigo-50">
        <p className="text-indigo-600">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-indigo-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 bg-indigo-600 rounded-lg">
              <ChefHat size={24} className="text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-indigo-950">भोज</h1>
              <p className="text-indigo-600 text-sm">
                Welcome, {user?.firstName || "User"}! (
                {restaurant?.name || "Select Restaurant"})
              </p>
            </div>
          </div>
          <Button
            onClick={handleLogout}
            variant="outline"
            className="text-red-600 hover:text-red-700"
          >
            Logout
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        {/* Info Banner */}
        <div className="mb-8 p-4 bg-indigo-50 border border-indigo-200 rounded-lg">
          <p className="text-indigo-950">
            <strong>Welcome to Bhoj!</strong> Manage your restaurant operations
            efficiently with our complete management system.
          </p>
        </div>

        {/* Quick Stats */}
        <div className="grid md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-indigo-600">
                Total Orders
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-indigo-950">0</p>
              <p className="text-xs text-indigo-500 mt-1">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-indigo-600">
                Revenue
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-indigo-950">$0</p>
              <p className="text-xs text-indigo-500 mt-1">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-indigo-600">
                Active Tables
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-indigo-950">0</p>
              <p className="text-xs text-indigo-500 mt-1">Currently occupied</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-indigo-600">
                Staff
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-indigo-950">1</p>
              <p className="text-xs text-indigo-500 mt-1">Team members</p>
            </CardContent>
          </Card>
        </div>

        {/* Primary Action */}
        <div className="mb-8 space-y-4">
          {/* Take Orders Card */}
          <Card className="bg-gradient-to-br from-indigo-50 to-blue-50 border-indigo-300 hover:shadow-xl transition-shadow">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-indigo-950">
                <span className="text-3xl">🍽️</span> Take New Orders
              </CardTitle>
              <CardDescription>
                Start taking orders from customers at available tables
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-indigo-700">
                Select an available table and start managing orders. Orders will
                be automatically saved every 10 seconds.
              </p>
              <Button
                onClick={() => setShowTablesList(true)}
                className="w-full md:w-auto bg-indigo-600 hover:bg-indigo-700 text-white text-lg py-6"
              >
                Select Table & Take Orders →
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Management Options */}
        <div className="grid md:grid-cols-4 gap-6 mb-8">
          <Card
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => router.push("/setup/sections")}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>🪑</span> Manage Sections
              </CardTitle>
              <CardDescription>Setup and manage seating areas</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-indigo-600">
                Create and organize different sections of your restaurant.
                Assign tables to sections for better table management.
              </p>
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                Go to Sections →
              </Button>
            </CardContent>
          </Card>

          <Card
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => router.push("/tables")}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>🍽️</span> Manage Tables
              </CardTitle>
              <CardDescription>Setup and organize tables</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-indigo-600">
                Add and manage tables for each section. Set seating capacity and
                configure table details.
              </p>
              <Button className="w-full bg-indigo-600 hover:bg-indigo-700">
                Go to Tables →
              </Button>
            </CardContent>
          </Card>

          <Card
            className="hover:shadow-lg transition-shadow cursor-pointer"
            onClick={() => router.push("/menu")}
          >
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <span>📖</span> Manage Menu
              </CardTitle>
              <CardDescription>Setup categories and items</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-indigo-600">
                Create menu categories and add menu items. Setup default
                categories like Starters, Main Course, and Desserts.
              </p>
              <Button className="w-full text-white bg-indigo-600 hover:bg-indigo-700">
                Go to Menu →
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Next Steps */}
        <div className="grid md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Getting Started</CardTitle>
              <CardDescription>Set up your restaurant</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <h4 className="font-medium text-indigo-950">
                  Setup Checklist:
                </h4>
                <ul className="list-disc list-inside space-y-1 text-sm text-indigo-600">
                  <li>✓ Restaurant Setup Complete</li>
                  <li>⏳ Setup Sections (Recommended Next)</li>
                  <li>⏳ Setup Tables and seating capacity</li>
                  <li>Create menu categories and items</li>
                  <li>Configure payment modes</li>
                  <li>Invite staff members</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Quick Tips</CardTitle>
              <CardDescription>Get the most out of Bhoj</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-sm">
                <p className="font-medium text-indigo-950">
                  💡 Start with Sections
                </p>
                <p className="text-indigo-600">
                  Create different seating areas (AC Hall, Garden, etc.) before
                  adding tables.
                </p>
              </div>
              <div className="text-sm">
                <p className="font-medium text-indigo-950">
                  📊 Real-time Updates
                </p>
                <p className="text-indigo-600">
                  Table status and orders update in real-time for better
                  coordination.
                </p>
              </div>
              <div className="text-sm">
                <p className="font-medium text-indigo-950">🔒 Secure & Fast</p>
                <p className="text-indigo-600">
                  All data is encrypted and stored securely on your local
                  server.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tables List Modal */}
        <TablesList
          restaurantId={user?.restaurantId || ""}
          onTableSelect={handleTableSelect}
          isOpen={showTablesList}
          onClose={() => setShowTablesList(false)}
        />
      </main>
    </div>
  );
}
