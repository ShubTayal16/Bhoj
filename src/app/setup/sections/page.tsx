"use client";

import { useState, useEffect } from "react";
import apiClient from "@/lib/utils/apiClient";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/store/auth";
import { useRestaurantStore } from "@/store/restaurant";
import { SectionForm } from "@/components/sections/SectionForm";
import { SectionList } from "@/components/sections/SectionList";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Section } from "@/types";

export default function SectionsPage() {
  const router = useRouter();
  const { token } = useAuthStore();
  const { restaurant } = useRestaurantStore();
  const [sections, setSections] = useState<Section[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingSection, setEditingSection] = useState<Section | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Redirect if not authenticated or no restaurant selected
  useEffect(() => {
    if (!token) {
      router.push("/auth/login");
      return;
    }
    if (!restaurant?.id) {
      router.push("/dashboard");
      return;
    }
  }, [token, restaurant, router]);

  // Fetch sections
  useEffect(() => {
    if (!restaurant?.id) return;

    const fetchSections = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const { data } = await apiClient.get("/api/sections", {
          params: { restaurantId: restaurant.id },
        });

        if (data.success) {
          setSections(data.data || []);
        } else {
          setError(data.error || "Failed to load sections");
        }
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Failed to load sections",
        );
      } finally {
        setIsLoading(false);
      }
    };

    fetchSections();
  }, [restaurant?.id]);

  const handleAddSection = async (name: string) => {
    if (!restaurant?.id) return;

    try {
      setFormError(null);
      const { data } = await apiClient.post("/api/sections", {
        restaurantId: restaurant.id,
        name,
      });

      if (data.success) {
        setSections([...sections, data.data]);
        setShowForm(false);
      } else {
        setFormError(data.error);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to add section",
      );
    }
  };

  const handleEditSection = async (name: string) => {
    if (!editingSection || !restaurant?.id) return;

    try {
      setFormError(null);
      const { data } = await apiClient.put("/api/sections", {
        sectionId: editingSection.id,
        name,
      });

      if (data.success) {
        setSections(
          sections.map((s) => (s.id === editingSection.id ? data.data : s)),
        );
        setEditingSection(null);
      } else {
        setFormError(data.error);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to update section",
      );
    }
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (!confirm("Are you sure you want to delete this section?")) return;

    try {
      setError(null);
      const { data } = await apiClient.delete("/api/sections", {
        data: { sectionId },
      });

      if (data.success) {
        setSections(sections.filter((s) => s.id !== sectionId));
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete section");
    }
  };

  if (!restaurant?.id) {
    return null;
  }

  return (
    <div className="min-h-screen bg-white p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-indigo-950">
                Restaurant Sections
              </h1>
              <p className="text-indigo-600 mt-2">
                Manage seating areas and sections for {restaurant.name}
              </p>
            </div>
            {!showForm && !editingSection && (
              <Button
                onClick={() => setShowForm(true)}
                size="lg"
                className="bg-indigo-600 hover:bg-indigo-700"
              >
                + Add Section
              </Button>
            )}
          </div>
        </div>

        {/* Global Error */}
        {error && (
          <Card className="mb-6 border-red-200 bg-red-50">
            <CardContent className="pt-6">
              <p className="text-sm text-red-800">{error}</p>
            </CardContent>
          </Card>
        )}

        {/* Main Content */}
        <div className="grid gap-6 lg:grid-cols-2">
          {/* Form Column */}
          {(showForm || editingSection) && (
            <div>
              <SectionForm
                initialName={editingSection?.name || ""}
                onSubmit={editingSection ? handleEditSection : handleAddSection}
                onCancel={() => {
                  setShowForm(false);
                  setEditingSection(null);
                  setFormError(null);
                }}
                isLoading={isLoading}
                error={formError}
                isEditing={!!editingSection}
              />
            </div>
          )}

          {/* List Column */}
          <div className={showForm || editingSection ? "" : "lg:col-span-2"}>
            <SectionList
              sections={sections}
              onEdit={(section) => {
                setEditingSection(section);
                setShowForm(false);
                setFormError(null);
              }}
              onDelete={handleDeleteSection}
              isLoading={isLoading}
            />
          </div>
        </div>

        {/* Info Card */}
        {sections.length > 0 && (
          <Card className="mt-8 bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="text-lg">Quick Stats</CardTitle>
            </CardHeader>
            <CardContent>
              <ul className="space-y-2 text-sm text-gray-700">
                <li>
                  📍 Total Sections:{" "}
                  <span className="font-semibold">{sections.length}</span>
                </li>
                <li>✨ Ready to assign tables to these sections</li>
                <li>🔄 You can edit or delete sections anytime</li>
              </ul>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
