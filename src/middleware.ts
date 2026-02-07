import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyToken } from '@/lib/auth'

// Rotas públicas (não precisam de autenticação)
const PUBLIC_ROUTES = ['/login', '/register']

// Rotas de auth (redirecionam se já autenticado)
const AUTH_ROUTES = ['/login', '/register']

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  
  // Pegar token do cookie
  const token = request.cookies.get('auth_token')?.value
  
  // Verificar se token é válido
  const user = token ? await verifyToken(token) : null
  const isAuthenticated = !!user
  
  // Se está em rota pública e não autenticado, permitir
  if (PUBLIC_ROUTES.includes(pathname) && !isAuthenticated) {
    return NextResponse.next()
  }
  
  // Se está em rota de auth e JÁ autenticado, redirecionar para dashboard
  if (AUTH_ROUTES.includes(pathname) && isAuthenticated) {
    return NextResponse.redirect(new URL('/dashboard', request.url))
  }
  
  // Se não está autenticado e tentando acessar rota protegida
  if (!isAuthenticated && !PUBLIC_ROUTES.includes(pathname)) {
    return NextResponse.redirect(new URL('/login', request.url))
  }
  
  // Permitir acesso
  return NextResponse.next()
}

// Configurar quais rotas o middleware deve interceptar
export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
}
