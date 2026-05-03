import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, JWTPayload } from '@/lib/auth/jwt'

export interface AuthenticatedRequest extends NextRequest {
  user?: JWTPayload
}

export async function withAuth(
  handler: (req: AuthenticatedRequest, { params }: { params: any }) => Promise<any>
) {
  return async (req: NextRequest, { params }: { params: any }) => {
    try {
      const authHeader = req.headers.get('authorization')
      
      if (!authHeader?.startsWith('Bearer ')) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized - No token provided' },
          { status: 401 }
        )
      }

      const token = authHeader.substring(7)
      const decoded = verifyToken(token)

      if (!decoded) {
        return NextResponse.json(
          { success: false, error: 'Unauthorized - Invalid token' },
          { status: 401 }
        )
      }

      const authenticatedReq = req as AuthenticatedRequest
      authenticatedReq.user = decoded

      return handler(authenticatedReq, { params })
    } catch (error) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }
  }
}

export async function withRole(...roles: string[]) {
  return (
    handler: (req: AuthenticatedRequest, { params }: { params: any }) => Promise<any>
  ) => {
    return async (req: AuthenticatedRequest, { params }: { params: any }) => {
      if (!req.user || !roles.includes(req.user.role)) {
        return NextResponse.json(
          { success: false, error: 'Forbidden - Insufficient permissions' },
          { status: 403 }
        )
      }

      return handler(req, { params })
    }
  }
}
