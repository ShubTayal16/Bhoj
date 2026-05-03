'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface SectionFormProps {
  initialName?: string
  onSubmit: (name: string) => Promise<void>
  onCancel: () => void
  isLoading?: boolean
  error?: string | null
  isEditing?: boolean
}

export function SectionForm({
  initialName = '',
  onSubmit,
  onCancel,
  isLoading = false,
  error = null,
  isEditing = false,
}: SectionFormProps) {
  const [name, setName] = useState(initialName)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    setName(initialName)
  }, [initialName])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return

    setIsSubmitting(true)
    try {
      await onSubmit(name.trim())
      setName('')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{isEditing ? 'Edit Section' : 'Add New Section'}</CardTitle>
        <CardDescription>
          {isEditing
            ? 'Update the section name'
            : 'Create a new seating section for your restaurant'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="section-name" className="block text-sm font-medium text-gray-700 mb-2">
              Section Name
            </label>
            <input
              id="section-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Main Hall, Garden, Rooftop"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              disabled={isLoading || isSubmitting}
              maxLength={100}
              required
            />
            <p className="text-xs text-gray-500 mt-1">{name.length}/100</p>
          </div>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="flex gap-3">
            <Button
              type="submit"
              disabled={isLoading || isSubmitting || !name.trim()}
              className="flex-1"
            >
              {isSubmitting ? (isEditing ? 'Updating...' : 'Adding...') : isEditing ? 'Update Section' : 'Add Section'}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={onCancel}
              disabled={isLoading || isSubmitting}
              className="flex-1"
            >
              Cancel
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
