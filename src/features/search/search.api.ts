import { apiClient } from '@/shared/api/client'
import type { SearchResults } from './search.types'

export async function search(q: string): Promise<SearchResults> {
  const { data } = await apiClient.get<{ data: SearchResults }>('/search', { params: { q } })
  return data.data
}
