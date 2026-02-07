/**
 * Utility functions for the Financeiro IA application
 */

export function formatCurrency(value: number): string {
  return `R$ ${value.toFixed(2).replace('.', ',')}`
}

export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleDateString('pt-BR')
}

export function formatDatetime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date
  return d.toLocaleString('pt-BR')
}

export function getCurrentMonth(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function getMonthName(monthStr: string): string {
  const [year, month] = monthStr.split('-').map(Number)
  const months = [
    'Janeiro',
    'Fevereiro',
    'Março',
    'Abril',
    'Maio',
    'Junho',
    'Julho',
    'Agosto',
    'Setembro',
    'Outubro',
    'Novembro',
    'Dezembro',
  ]
  return `${months[month - 1]} ${year}`
}

export function getMonthYearDisplay(monthStr: string): string {
  const [year, month] = monthStr.split('-').map(Number)
  const months = [
    'Jan',
    'Fev',
    'Mar',
    'Abr',
    'Mai',
    'Jun',
    'Jul',
    'Ago',
    'Set',
    'Out',
    'Nov',
    'Dez',
  ]
  return `${months[month - 1]} ${year}`
}

export function getPreviousMonth(monthStr: string): string {
  const [year, month] = monthStr.split('-').map(Number)
  let newMonth = month - 1
  let newYear = year
  if (newMonth < 1) {
    newMonth = 12
    newYear--
  }
  return `${newYear}-${String(newMonth).padStart(2, '0')}`
}

export function getNextMonth(monthStr: string): string {
  const [year, month] = monthStr.split('-').map(Number)
  let newMonth = month + 1
  let newYear = year
  if (newMonth > 12) {
    newMonth = 1
    newYear++
  }
  return `${newYear}-${String(newMonth).padStart(2, '0')}`
}

export function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

export function formatPercentage(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`
}
