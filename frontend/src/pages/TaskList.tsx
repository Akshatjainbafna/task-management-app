import { useState, useEffect, useCallback, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useInfiniteQuery } from '@tanstack/react-query'
import { tasksApi, type TaskListParams, type TaskStatus, type TaskPriority } from '../api/tasks'
import { TaskListVirtualized } from '../components/TaskListVirtualized'
import DebouncedSearchInput from '../components/DebouncedSearchInput'
import FiltersPopupForm from '../components/FiltersPopupForm'
import { useToast } from '../contexts/ToastContext'

const PAGE_SIZE = 20

export default function TaskList() {
  const toast = useToast()
  const [params, setParams] = useState<TaskListParams>({ skip: 0, limit: PAGE_SIZE, sort_by: 'created_at', sort_order: 'desc' })
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('')
  const [priorityFilter, setPriorityFilter] = useState<string>('')
  const [assignedFilter, setAssignedFilter] = useState<string>('')
  const [filtersOpen, setFiltersOpen] = useState(false)

  const baseParams = useMemo<Omit<TaskListParams, 'skip'>>(
    () => ({
      limit: PAGE_SIZE,
      sort_by: params.sort_by,
      sort_order: params.sort_order,
      search: debouncedSearch || undefined,
      status: (statusFilter || undefined) as TaskStatus | undefined,
      priority: (priorityFilter || undefined) as TaskPriority | undefined,
      assigned_to_me: assignedFilter === 'me' || undefined,
    }),
    [params.sort_by, params.sort_order, debouncedSearch, statusFilter, priorityFilter, assignedFilter]
  )

  const {
    data,
    isLoading,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['tasks', baseParams],
    queryFn: ({ pageParam }) =>
      tasksApi.list({ ...baseParams, skip: pageParam as number }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) =>
      lastPage.length < PAGE_SIZE ? undefined : allPages.length * PAGE_SIZE,
    staleTime: 2 * 60 * 1000,
  })

  const taskList = useMemo(() => data?.pages.flatMap((p) => p) ?? [], [data])

  const exportCsv = useCallback(() => {
    tasksApi
      .export()
      .then((blob) => {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'tasks.csv'
        a.click()
        URL.revokeObjectURL(url)
        toast.success('Tasks exported')
      })
      .catch((err: Error) => toast.error(err?.message || 'Export failed'))
  }, [toast])

  useEffect(() => {
    if (error) toast.error((error as Error).message)
  }, [error, toast])

  const handleSearchSubmit = useCallback((e: React.FormEvent) => {
    e.preventDefault()
    setParams((p) => ({ ...p, skip: 0 }))
  }, [])

  const applyFiltersAndClose = useCallback((values: { search: string; status: string; priority: string; assigned: string }) => {
    setDebouncedSearch(values.search)
    setStatusFilter(values.status)
    setPriorityFilter(values.priority)
    setAssignedFilter(values.assigned)
    setParams((p) => ({ ...p, skip: 0 }))
    setFiltersOpen(false)
  }, [])

  const onLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) fetchNextPage()
  }, [hasNextPage, isFetchingNextPage, fetchNextPage])

  return (
    <>
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>Tasks</h2>
          <div className="page-header-actions-mobile">
            <button
              type="button"
              className="btn-icon btn-secondary"
              aria-label="Search and filters"
              onClick={() => setFiltersOpen(true)}
              title="Search & filters"
            >
              🔍
            </button>
            <button
              type="button"
              className="btn-icon btn-secondary"
              aria-label="Export CSV"
              onClick={exportCsv}
              title="Export CSV"
            >
              📥
            </button>
            <Link
              to="/tasks/new"
              className="btn-icon btn-primary"
              aria-label="New task"
              title="New task"
            >
              +
            </Link>
          </div>
        </div>
        <div className="page-header-actions-desktop">
          <button type="button" className="btn btn-secondary" onClick={exportCsv}>
            Export CSV
          </button>
          <Link to="/tasks/new" className="btn btn-primary">New task</Link>
        </div>
      </div>

      {filtersOpen && (
        <div
          className="filters-popup-overlay"
          role="dialog"
          aria-modal="true"
          aria-labelledby="filters-popup-title"
          onClick={() => setFiltersOpen(false)}
        >
          <div className="filters-popup" onClick={(e) => e.stopPropagation()}>
            <FiltersPopupForm
              initialSearch={debouncedSearch}
              initialStatus={statusFilter}
              initialPriority={priorityFilter}
              initialAssigned={assignedFilter}
              onApply={applyFiltersAndClose}
              onCancel={() => setFiltersOpen(false)}
            />
          </div>
        </div>
      )}

      <div className="card task-list-filters-inline" style={{ marginBottom: '1rem' }}>
        <form onSubmit={handleSearchSubmit} className="filters-form">
          <div className="form-group">
            <label htmlFor="task-search">Search</label>
            <DebouncedSearchInput
              id="task-search"
              appliedValue={debouncedSearch}
              onDebouncedChange={setDebouncedSearch}
              placeholder="Title, description, tags..."
            />
          </div>
          <div className="form-group">
            <label htmlFor="filter-status">Status</label>
            <select id="filter-status" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All</option>
              <option value="todo">Todo</option>
              <option value="in_progress">In progress</option>
              <option value="done">Done</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="filter-priority">Priority</label>
            <select id="filter-priority" value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)}>
              <option value="">All</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>
          <div className="form-group">
            <label htmlFor="filter-assigned">Assigned</label>
            <select id="filter-assigned" value={assignedFilter} onChange={(e) => setAssignedFilter(e.target.value)}>
              <option value="">All</option>
              <option value="me">Assigned to me</option>
            </select>
          </div>
        </form>
      </div>
      {isLoading ? (
        <div className="loading">Loading tasks...</div>
      ) : error ? (
        <div className="error-msg">{(error as Error).message}</div>
      ) : !taskList.length ? (
        <div className="empty-state">
          <p>No tasks yet.</p>
          <Link to="/tasks/new" className="btn btn-primary">Create your first task</Link>
        </div>
      ) : (
        <div className="card task-list-container">
          <TaskListVirtualized
            tasks={taskList}
            onLoadMore={onLoadMore}
            isLoadingMore={isFetchingNextPage}
          />
        </div>
      )}
    </>
  )
}
