export function usd(n: number, digits = 0): string {
  const text = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return (n < 0 && Number(text.replace(/,/g, '')) !== 0 ? '\u2212$' : '$') + text
}

export function niceDate(day: string): string {
  return new Date(`${day}T12:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export async function saveFile(name: string, text: string, type = 'text/csv;charset=utf-8'): Promise<void> {
  const blob = new Blob([text], { type })
  const file = new File([blob], name, { type })
  // Phones save files through their share sheet.
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return } catch (error) { if ((error as DOMException).name === 'AbortError') return }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 30_000)
}
