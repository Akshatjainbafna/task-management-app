import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { analyticsApi } from '../api/analytics'
import Chart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { useTheme } from '../contexts/ThemeContext'
import { getChartThemeOptions } from '../lib/chartTheme'
import { useToast } from '../contexts/ToastContext'

export default function Dashboard() {
  const { theme } = useTheme()
  const toast = useToast()
  const isDark = theme === 'dark'
  const chartTheme = getChartThemeOptions(isDark)

  const { data, isLoading, error } = useQuery({ queryKey: ['analytics-overview'], queryFn: () => analyticsApi.overview() })

  useEffect(() => {
    if (error) toast.error((error as Error).message)
  }, [error, toast])

  if (isLoading) return <div className="loading">Loading dashboard...</div>
  if (error) return <div className="error-msg">{(error as Error).message}</div>

  const statusOptions: ApexOptions = {
    ...chartTheme,
    chart: { ...chartTheme.chart, type: 'donut' },
    labels: Object.keys(data?.by_status || {}).map((s) => s.replace('_', ' ')),
    legend: { ...chartTheme.legend, position: 'bottom' },
  }
  const statusSeries = Object.values(data?.by_status || {})

  const priorityOptions: ApexOptions = {
    ...chartTheme,
    chart: { ...chartTheme.chart, type: 'bar' },
    plotOptions: { bar: { horizontal: true } },
    xaxis: { ...chartTheme.xaxis, categories: Object.keys(data?.by_priority || {}).map((p) => p) },
  }
  const prioritySeries = [{ name: 'Tasks', data: Object.values(data?.by_priority || {}) }]

  return (
    <>
      <h2 style={{ marginBottom: '1rem' }}>Dashboard</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card">
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total tasks</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{data?.total_tasks ?? 0}</div>
        </div>
        {Object.entries(data?.by_status || {}).map(([status, count]) => (
          <div key={status} className="card">
            <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>{status.replace('_', ' ')}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{count}</div>
          </div>
        ))}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Tasks by status</h3>
          {statusSeries.length > 0 ? (
            <Chart options={statusOptions} series={statusSeries} type="donut" height={220} />
          ) : (
            <p className="empty-state">No data</p>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Tasks by priority</h3>
          {prioritySeries[0].data.length > 0 ? (
            <Chart options={priorityOptions} series={prioritySeries} type="bar" height={220} />
          ) : (
            <p className="empty-state">No data</p>
          )}
        </div>
      </div>
      <p style={{ marginTop: '1.5rem' }}>
        <Link to="/tasks" className="btn btn-primary">View all tasks</Link>
      </p>
    </>
  )
}
