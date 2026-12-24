export const installed = () => matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true
export const isIPhone = () => /iPhone|iPad|iPod/.test(navigator.userAgent)

/** Pide al navegador que no borre los datos. Devuelve si lo ha aceptado. */
export async function keepData(): Promise<boolean> {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export async function shareFile(name: string, text: string) {
  const file = new File([text], name, { type: 'application/json' })
  if (isIPhone() && navigator.canShare?.({ files: [file] })) {
    try {
      return await navigator.share({ files: [file] })
    } catch (e) {
      if ((e as Error).name === 'AbortError') return
    }
  }
  const a = document.createElement('a')
  a.href = URL.createObjectURL(file)
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 10000)
}
