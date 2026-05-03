/**
 * Format currency based on locale
 */
export function formatCurrency(amount: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount)
}

/**
 * Generate order ID
 */
export function generateOrderId(restaurantId: string, timestamp: number = Date.now()): string {
  const date = new Date(timestamp)
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  const random = Math.random().toString(36).substring(2, 5).toUpperCase()

  return `ORD-${year}${month}${day}-${hours}${minutes}${seconds}-${random}`
}

/**
 * Generate KOT Number
 */
export function generateKOTNumber(restaurantId: string): string {
  const date = new Date()
  const random = Math.random().toString(36).substring(2, 8).toUpperCase()
  return `KOT-${random}`
}

/**
 * Generate Bill Number
 */
export function generateBillNumber(restaurantId: string): string {
  const date = new Date()
  const timestamp = Math.floor(Date.now() / 1000)
  return `BILL-${timestamp}`
}

/**
 * Format phone number
 */
export function formatPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\D/g, '')
  const match = cleaned.match(/^(\d{3})(\d{3})(\d{4})$/)
  if (match) {
    return `(${match[1]}) ${match[2]}-${match[3]}`
  }
  return phone
}

/**
 * Validate email
 */
export function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

/**
 * Validate phone number (basic)
 */
export function validatePhoneNumber(phone: string): boolean {
  const cleaned = phone.replace(/\D/g, '')
  return cleaned.length >= 10
}

/**
 * Calculate bill summary
 */
export function calculateBillSummary(
  items: Array<{ price: number; quantity: number; tax?: number }>,
  discountAmount: number = 0
) {
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const tax = items.reduce((sum, item) => sum + (item.tax || 0) * item.quantity, 0)
  const finalAmount = subtotal + tax - discountAmount

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    tax: Math.round(tax * 100) / 100,
    discountAmount: Math.round(discountAmount * 100) / 100,
    finalAmount: Math.round(finalAmount * 100) / 100,
  }
}
