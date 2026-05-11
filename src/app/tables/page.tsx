"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { Section, TableInfo } from "@/types";
import apiClient from "@/lib/utils/apiClient";
import { TableList } from "@/components/tables/TableList";
import { TableModal } from "@/components/tables/TableModal";

export default function TablesPage() {
  const { user } = useAuthStore();
  const { restaurant, fetchRestaurant } = useRestaurantStore();
  const [sections, setSections] = useState<Section[]>([]);
  const [tables, setTables] = useState<TableInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedTable, setSelectedTable] = useState<TableInfo | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        // Fetch restaurant if not already loaded
        if (!restaurant) {
          await fetchRestaurant(user.restaurantId);
        }

        // Fetch sections
        const sectionsRes = await apiClient.get("/api/sections", {
          params: { restaurantId: user.restaurantId },
        });
        setSections(sectionsRes.data.data || []);

        // Fetch all tables
        const tablesRes = await apiClient.get("/api/tables", {
          params: { restaurantId: user.restaurantId },
        });
        setTables(tablesRes.data.data || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
        console.error("Error loading tables:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, restaurant, fetchRestaurant]);

  const handleTableSelect = (table: TableInfo) => {
    setSelectedTable(table);
    setIsModalOpen(true);
  };

  const handleTablesUpdate = async () => {
    try {
      const tablesRes = await apiClient.get("/api/tables", {
        params: { restaurantId: user?.restaurantId },
      });
      setTables(tablesRes.data.data || []);
    } catch (err) {
      console.error("Error refreshing tables:", err);
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-indigo-600">
        Please log in to continue.
      </div>
    );
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-indigo-600">Loading tables...</div>
    );
  }

  if (error) {
    return <div className="p-8 text-center text-red-600">Error: {error}</div>;
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-white shadow">
        <div className="max-w-6xl mx-auto px-6 py-8">
          <h1 className="text-3xl font-bold text-indigo-950">
            Table Management
          </h1>
          <p className="text-indigo-600 mt-2">
            Manage tables for each section of {restaurant?.name}
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-6 py-8">
        {sections.length === 0 ? (
          <div className="bg-white rounded-lg shadow p-8 text-center">
            <p className="text-indigo-600 mb-4">
              No sections found. Please create sections first.
            </p>
            <a
              href="/sections"
              className="text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Go to Section Management
            </a>
          </div>
        ) : (
          <div className="space-y-6">
            {sections.map((section) => (
              <TableList
                key={section.id}
                section={section}
                tables={tables}
                restaurantId={user.restaurantId}
                onTableSelect={handleTableSelect}
                onTablesUpdate={handleTablesUpdate}
              />
            ))}
          </div>
        )}
      </div>

      {/* Modal */}
      <TableModal
        table={selectedTable}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedTable(null);
        }}
        onSuccess={handleTablesUpdate}
      />
    </div>
  );
}
