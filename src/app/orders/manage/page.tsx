"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { TablesList } from "@/components/orders/TablesList";
import { ChefHat, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function ManageOrdersPage() {
  const router = useRouter();
  const { user, token } = useAuthStore();
  const { restaurant } = useRestaurantStore();

  useEffect(() => {
    if (!token) {
      router.push("/auth/login");
    }
  }, [token, router]);

  const handleTableSelect = (tableId: string) => {
    // Navigate to orders page to manage this table's orders
    router.push(`/orders?tableId=${tableId}`);
  };

  if (!token) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-indigo-50">
        <p className="text-indigo-600">Redirecting...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-indigo-50">
        <p className="text-indigo-600">Please log in to continue</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <header className="bg-white border-b border-indigo-200 sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push("/dashboard")}
              className="text-indigo-600 hover:text-indigo-700"
            >
              <ArrowLeft size={20} />
            </Button>
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-10 h-10 bg-indigo-600 rounded-lg">
                <ChefHat size={24} className="text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-indigo-950">भोज</h1>
                <p className="text-indigo-600 text-sm">
                  Manage Orders - {restaurant?.name}
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-8">
        <TablesList
          restaurantId={user.restaurantId}
          onTableSelect={handleTableSelect}
          isOpen={true}
          onClose={() => router.push("/dashboard")}
          isManageOrders={true}
        />
      </main>
    </div>
  );
}
