import { useState } from 'react'

interface FiltersPopupFormProps {
  initialSearch: string
  initialStatus: string
  initialPriority: string
  initialAssigned: string
  onApply: (values: { search: string; status: string; priority: string; assigned: string }) => void
  onCancel: () => void
}

export default function FiltersPopupForm({
  initialSearch,
  initialStatus,
  initialPriority,
  initialAssigned,
  onApply,
  onCancel,
}: FiltersPopupFormProps) {
  const [search, setSearch] = useState(initialSearch)
  const [status, setStatus] = useState(initialStatus)
  const [priority, setPriority] = useState(initialPriority)
  const [assigned, setAssigned] = useState(initialAssigned)

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onApply({ search, status, priority, assigned })
  }

  return (
    <>
      <h3 id="filters-popup-title">Search & filters</h3>
      <form onSubmit={handleSubmit} className="filters-form">
        <div className="form-group">
          <label htmlFor="task-search-popup">Search</label>
          <input
            id="task-search-popup"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Title, description, tags..."
            autoComplete="off"
          />
        </div>
        <div className="form-group">
          <label htmlFor="filter-status-popup">Status</label>
          <select id="filter-status-popup" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All</option>
            <option value="todo">Todo</option>
            <option value="in_progress">In progress</option>
            <option value="done">Done</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="filter-priority-popup">Priority</label>
          <select id="filter-priority-popup" value={priority} onChange={(e) => setPriority(e.target.value)}>
            <option value="">All</option>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </div>
        <div className="form-group">
          <label htmlFor="filter-assigned-popup">Assigned</label>
          <select id="filter-assigned-popup" value={assigned} onChange={(e) => setAssigned(e.target.value)}>
            <option value="">All</option>
            <option value="me">Assigned to me</option>
          </select>
        </div>
        <div className="filters-popup-actions">
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            Apply
          </button>
        </div>
      </form>
    </>
  )
}
