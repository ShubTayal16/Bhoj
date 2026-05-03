import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db/prisma'
import { comparePassword } from '@/lib/auth/password'
import { generateToken } from '@/lib/auth/jwt'
import { createSuccessResponse, createErrorResponse } from '@/lib/utils/api'
import { LoginCredentials } from '@/types'

export async function POST(req: NextRequest) {
  try {
    const body: LoginCredentials = await req.json()
    const { email, password, restaurantId } = body

    // Validate input
    if (!email || !password || !restaurantId) {
      return NextResponse.json(
        createErrorResponse(400, 'Email, password, and restaurantId are required'),
        { status: 400 }
      )
    }

    // Find user
    const user = await prisma.user.findUnique({
      where: {
        restaurantId_email: {
          restaurantId,
          email,
        },
      },
    })

    if (!user) {
      return NextResponse.json(
        createErrorResponse(401, 'Invalid email or password'),
        { status: 401 }
      )
    }

    // Verify password
    const isPasswordValid = await comparePassword(password, user.password)

    if (!isPasswordValid) {
      return NextResponse.json(
        createErrorResponse(401, 'Invalid email or password'),
        { status: 401 }
      )
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    })

    // Generate token
    const token = generateToken({
      userId: user.id,
      restaurantId: user.restaurantId,
      email: user.email,
      role: user.role,
    })

    return NextResponse.json(
      createSuccessResponse(
        {
          token,
          user: {
            id: user.id,
            email: user.email,
            firstName: user.firstName,
            lastName: user.lastName,
            role: user.role,
            restaurantId: user.restaurantId,
            phoneNumber: user.phoneNumber,
          },
        },
        'Login successful'
      )
    )
  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      createErrorResponse(500, 'Internal server error'),
      { status: 500 }
    )
  }
}
