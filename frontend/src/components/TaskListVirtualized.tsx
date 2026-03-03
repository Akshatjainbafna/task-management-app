import { memo, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { List, AutoSizer, ListRowProps } from 'react-virtualized'
import type { Task } from '../api/tasks'

const ROW_HEIGHT = 72
const LOAD_MORE_THRESHOLD = 100

interface TaskListVirtualizedProps {
  tasks: Task[]
  onLoadMore?: () => void
  isLoadingMore?: boolean
}

function TaskListVirtualizedInner({ tasks, onLoadMore, isLoadingMore }: TaskListVirtualizedProps) {
  const rowCount = tasks.length

  const onScroll = useCallback(
    ({ scrollTop, scrollHeight, clientHeight }: { scrollTop: number; scrollHeight: number; clientHeight: number }) => {
      if (!onLoadMore) return
      const distanceFromBottom = scrollHeight - scrollTop - clientHeight
      if (distanceFromBottom < LOAD_MORE_THRESHOLD) onLoadMore()
    },
    [onLoadMore]
  )

  const rowRenderer = useCallback(
    ({ key, index, style }: ListRowProps) => {
      const task = tasks[index]
      if (!task) return null
      return (
        <div key={key} style={style} className="task-list-row">
          <div className="task-list-row-inner">
            <div>
              <Link to={`/tasks/${task.id}`} style={{ fontWeight: 600 }}>
                {task.title}
              </Link>
              <div style={{ marginTop: '0.25rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>
                <span className={`badge badge-${task.status}`}>{task.status}</span>
                <span className={`badge badge-${task.priority}`} style={{ marginLeft: '0.5rem' }}>{task.priority}</span>
                {task.due_date && <span style={{ marginLeft: '0.5rem' }}>Due: {new Date(task.due_date).toLocaleDateString()}</span>}
              </div>
            </div>
            <Link to={`/tasks/${task.id}/edit`} className="btn btn-secondary btn-sm">Edit</Link>
          </div>
        </div>
      )
    },
    [tasks]
  )

  return (
    <div className="task-list-virtualized">
      <AutoSizer>
        {({ width, height }) => (
          <List
            width={width}
            height={height}
            rowCount={rowCount}
            rowHeight={ROW_HEIGHT}
            rowRenderer={rowRenderer}
            overscanRowCount={5}
            onScroll={onScroll}
          />
        )}
      </AutoSizer>
      {isLoadingMore && (
        <p style={{ marginTop: '0.5rem', fontSize: '0.875rem', color: 'var(--text-muted)' }}>Loading more...</p>
      )}
    </div>
  )
}

export const TaskListVirtualized = memo(TaskListVirtualizedInner)
