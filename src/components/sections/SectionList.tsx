"use client";

import { useState } from "react";
import { Edit2, Trash2 } from "lucide-react";

interface Section {
  id: string;
  name: string;
  restaurantId: string;
  createdAt: string;
}

interface SectionListProps {
  sections: Section[];
  onEdit: (section: Section) => void;
  onDelete: (sectionId: string) => void;
  isLoading?: boolean;
}

export function SectionList({
  sections,
  onEdit,
  onDelete,
  isLoading,
}: SectionListProps) {
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const handleDelete = (sectionId: string) => {
    if (!confirm("Are you sure you want to delete this section?")) return;
    setDeletingId(sectionId);
    onDelete(sectionId);
    setDeletingId(null);
  };

  if (sections.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-8 text-center">
        <p className="text-gray-600">
          No sections added yet. Click "Add Section" to get started.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow overflow-hidden">
      {/* Grid Header */}
      <div className="hidden md:grid grid-cols-12 gap-4 bg-gray-50 border-b p-4 font-semibold text-gray-700 text-sm">
        <div className="col-span-8">Section Name</div>
        <div className="col-span-2">Created</div>
        <div className="col-span-2 text-right">Actions</div>
      </div>

      {/* Grid Body */}
      <div className="divide-y">
        {sections.map((section) => (
          <div
            key={section.id}
            className="grid md:grid-cols-12 gap-4 p-4 hover:bg-gray-50 transition-colors"
          >
            {/* Section Name */}
            <div className="md:col-span-8">
              <p className="text-sm font-medium text-gray-600 md:hidden">
                Section:
              </p>
              <div>
                <p className="text-sm font-semibold text-gray-900">
                  {section.name}
                </p>
                <p className="text-xs text-gray-600 mt-1">
                  ID: {section.id.slice(0, 8)}...
                </p>
              </div>
            </div>

            {/* Created Date */}
            <div className="md:col-span-2">
              <p className="text-sm font-medium text-gray-600 md:hidden">
                Created:
              </p>
              <p className="text-sm text-gray-900">
                {new Date(section.createdAt).toLocaleDateString()}
              </p>
            </div>

            {/* Actions */}
            <div className="md:col-span-2 flex gap-2 justify-end">
              <button
                onClick={() => onEdit(section)}
                disabled={isLoading || deletingId === section.id}
                className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
                title="Edit section"
              >
                <Edit2 size={18} />
              </button>
              <button
                onClick={() => handleDelete(section.id)}
                disabled={isLoading || deletingId === section.id}
                className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                title="Delete section"
              >
                <Trash2 size={18} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
