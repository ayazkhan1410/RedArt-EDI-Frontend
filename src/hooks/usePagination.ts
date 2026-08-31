import { useState, useCallback } from 'react'

export function usePagination(initialPageSize = 20) {
  const [page, setPage] = useState(1)
  const [pageSize] = useState(initialPageSize)

  const reset = useCallback(() => setPage(1), [])

  return { page, pageSize, setPage, reset }
}

export function useSearch() {
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const update = useCallback((value: string) => {
    setSearch(value)
    const t = setTimeout(() => setDebouncedSearch(value), 300)
    return () => clearTimeout(t)
  }, [])

  return { search, debouncedSearch, setSearch: update }
}
