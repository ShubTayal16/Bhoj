import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { hashPassword } from '@/lib/auth/password'
import { createSuccessResponse, createErrorResponse } from '@/lib/utils/api'
import { RestaurantSetup } from '@/types'

export async function POST(req: NextRequest) {
  try {
    const body: RestaurantSetup & { ownerPassword: string } = await req.json()

    const {
      name,
      phoneNumber,
      email,
      address,
      city,
      state,
      pincode,
      country,
      timezone,
      currency,
      ownerName,
      ownerEmail,
      ownerPhone,
      ownerPassword,
      description,
      logoUrl,
      licenseNumber,
      gstin,
    } = body

    // Validate required fields
    if (!name || !phoneNumber || !email || !address || !city || !state || !pincode || !country) {
      return NextResponse.json(
        createErrorResponse(400, 'Missing required fields'),
        { status: 400 }
      )
    }

    // Check if restaurant email already exists
    const existingRestaurant = await prisma.restaurant.findUnique({
      where: { email },
    })
    if (existingRestaurant) {
      return NextResponse.json(
        createErrorResponse(409, 'Restaurant with this email already exists'),
        { status: 409 }
      )
    }

    // Hash password
    const hashedPassword = await hashPassword(ownerPassword)

    // Create restaurant with default sections
    const restaurant = await prisma.restaurant.create({
      data: {
        name,
        description,
        phoneNumber,
        email,
        address,
        city,
        state,
        pincode,
        country,
        timezone: timezone || 'UTC',
        currency: currency || 'USD',
        logoUrl,
        ownerName,
        ownerEmail,
        ownerPhone,
        licenseNumber,
        gstin,
        users: {
          create: {
            email: ownerEmail,
            password: hashedPassword,
            firstName: ownerName.split(' ')[0],
            lastName: ownerName.split(' ').slice(1).join(' ') || '',
            role: 'OWNER',
            phoneNumber: ownerPhone,
          },
        },
        sections: {
          create: [
            { name: 'AC Hall' },
            { name: 'Non AC Hall' },
            { name: 'Garden' },
          ],
        },
      },
      include: {
        users: true,
        sections: true,
      },
    })

    console.log('Restaurant created with default sections:', restaurant)

    return NextResponse.json(
      createSuccessResponse(
        {
          id: restaurant.id,
          name: restaurant.name,
          email: restaurant.email,
          contactEmail: ownerEmail,
        },
        'Restaurant setup successful'
      ),
      { status: 201 }
    )
  } catch (error) {
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}

// Get restaurant details
export async function GET(req: NextRequest) {
  try {
    const restaurantId = req.nextUrl.searchParams.get('id')

    if (!restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, 'Restaurant ID is required'),
        { status: 400 }
      )
    }

    const restaurant = await prisma.restaurant.findUnique({
      where: { id: restaurantId },
      select: {
        id: true,
        name: true,
        description: true,
        logoUrl: true,
        phoneNumber: true,
        email: true,
        address: true,
        city: true,
        state: true,
        timezone: true,
        currency: true,
      },
    })

    if (!restaurant) {
      return NextResponse.json(
        createErrorResponse(404, 'Restaurant not found'),
        { status: 404 }
      )
    }

    return NextResponse.json(createSuccessResponse(restaurant))
  } catch (error) {
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}
