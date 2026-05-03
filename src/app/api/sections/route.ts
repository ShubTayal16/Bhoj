import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { createSuccessResponse, createErrorResponse } from '@/lib/utils/api'

export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get('restaurantId')

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, 'Restaurant ID is required'),
        { status: 400 }
      )
    }

    const sections = await prisma.restaurantSection.findMany({
      where: { restaurantId },
      orderBy: { createdAt: 'asc' },
    })

    return NextResponse.json(createSuccessResponse(sections))
  } catch (error) {
    console.error('Get sections error:', error)
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}

export async function POST(req: NextRequest) {
  try {
    const { restaurantId, name } = await req.json()

    if (!restaurantId || !name) {
      return NextResponse.json(
        createErrorResponse(400, 'Restaurant ID and section name are required'),
        { status: 400 }
      )
    }

    // Check if section with same name already exists
    const existingSection = await prisma.restaurantSection.findFirst({
      where: {
        restaurantId,
        name: { equals: name, mode: 'insensitive' },
      },
    })

    if (existingSection) {
      return NextResponse.json(
        createErrorResponse(409, `Section "${name}" already exists`),
        { status: 409 }
      )
    }

    const section = await prisma.restaurantSection.create({
      data: {
        restaurantId,
        name: name.trim(),
      },
    })

    console.log('Section created:', section)

    return NextResponse.json(
      createSuccessResponse(section, 'Section added successfully'),
      { status: 201 }
    )
  } catch (error) {
    console.error('Create section error:', error)
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}

export async function PUT(req: NextRequest) {
  try {
    const { sectionId, name } = await req.json()

    if (!sectionId || !name) {
      return NextResponse.json(
        createErrorResponse(400, 'Section ID and name are required'),
        { status: 400 }
      )
    }

    // Get the section to verify it exists
    const section = await prisma.restaurantSection.findUnique({
      where: { id: sectionId },
    })

    if (!section) {
      return NextResponse.json(
        createErrorResponse(404, 'Section not found'),
        { status: 404 }
      )
    }

    // Check if another section with the same name exists
    const existingSection = await prisma.restaurantSection.findFirst({
      where: {
        restaurantId: section.restaurantId,
        id: { not: sectionId },
        name: { equals: name, mode: 'insensitive' },
      },
    })

    if (existingSection) {
      return NextResponse.json(
        createErrorResponse(409, `Section "${name}" already exists`),
        { status: 409 }
      )
    }

    const updatedSection = await prisma.restaurantSection.update({
      where: { id: sectionId },
      data: { name: name.trim() },
    })

    console.log('Section updated:', updatedSection)

    return NextResponse.json(
      createSuccessResponse(updatedSection, 'Section updated successfully')
    )
  } catch (error) {
    console.error('Update section error:', error)
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { sectionId } = await req.json()

    if (!sectionId) {
      return NextResponse.json(
        createErrorResponse(400, 'Section ID is required'),
        { status: 400 }
      )
    }

    // Check if section exists
    const section = await prisma.restaurantSection.findUnique({
      where: { id: sectionId },
    })

    if (!section) {
      return NextResponse.json(
        createErrorResponse(404, 'Section not found'),
        { status: 404 }
      )
    }

    await prisma.restaurantSection.delete({
      where: { id: sectionId },
    })

    console.log('Section deleted:', sectionId)

    return NextResponse.json(
      createSuccessResponse(null, 'Section deleted successfully')
    )
  } catch (error) {
    console.error('Delete section error:', error)
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}
