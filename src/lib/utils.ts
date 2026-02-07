import { format, parseISO } from 'date-fns'
import { ptBR } from 'date-fns/locale'

// Formatar valor em reais
export function formatarReal(valor: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(valor)
}

// Formatar data para exibição
export function formatarData(data: string): string {
  try {
    return format(parseISO(data), "dd/MM/yyyy", { locale: ptBR })
  } catch {
    return data
  }
}

// Formatar data relativa (hoje, ontem, etc)
export function formatarDataRelativa(data: string): string {
  try {
    const date = parseISO(data)
    const hoje = new Date()
    const ontem = new Date(hoje)
    ontem.setDate(ontem.getDate() - 1)
    
    if (format(date, 'yyyy-MM-dd') === format(hoje, 'yyyy-MM-dd')) {
      return 'Hoje'
    }
    if (format(date, 'yyyy-MM-dd') === format(ontem, 'yyyy-MM-dd')) {
      return 'Ontem'
    }
    
    return format(date, "dd/MM", { locale: ptBR })
  } catch {
    return data
  }
}

// Pegar mês atual no formato YYYY-MM
export function mesAtual(): string {
  return format(new Date(), 'yyyy-MM')
}

// Pegar nome do mês
export function nomeMes(mesAno: string): string {
  try {
    const [ano, mes] = mesAno.split('-')
    const data = new Date(parseInt(ano), parseInt(mes) - 1)
    return format(data, 'MMMM yyyy', { locale: ptBR })
  } catch {
    return mesAno
  }
}

// Validar email
export function validarEmail(email: string): boolean {
  const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return regex.test(email)
}

// Classe CSS condicional (tipo clsx)
export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ')
}
