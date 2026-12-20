import { apiClient } from './client'

/** Le back nomme le fichier : `filename*` garde les accents, `filename` en est le repli ASCII. */
function attachmentName(disposition: string): string | undefined {
  const encoded = /filename\*=utf-8''([^;]+)/i.exec(disposition)?.[1]
  return encoded ? decodeURIComponent(encoded) : /filename="([^"]+)"/.exec(disposition)?.[1]
}

/** Souvent, un fichier revient de la même URL que son JSON : seul le header `Accept` change. */
export async function downloadFile(url: string, accept: string, fallbackName: string, params?: Record<string, string>) {
  const response = await apiClient.get(url, { headers: { Accept: accept }, params, responseType: 'blob' })
  const objectUrl = URL.createObjectURL(response.data as Blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = attachmentName(String(response.headers['content-disposition'] ?? '')) ?? fallbackName
  link.click()
  URL.revokeObjectURL(objectUrl)
}
