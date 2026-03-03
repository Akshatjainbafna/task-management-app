import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import Chart from 'react-apexcharts'
import type { ApexOptions } from 'apexcharts'
import { analyticsApi, type OverviewResponse, type PerformanceResponse, type TrendsResponse } from '../api/analytics'
import { useTheme } from '../contexts/ThemeContext'
import { getChartThemeOptions } from '../lib/chartTheme'
import { useToast } from '../contexts/ToastContext'

export default function Analytics() {
  const { theme } = useTheme()
  const toast = useToast()
  const isDark = theme === 'dark'
  const chartTheme = getChartThemeOptions(isDark)

  const { data: overview, isLoading: overviewLoading, error: overviewError } = useQuery({
    queryKey: ['analytics-overview'],
    queryFn: () => analyticsApi.overview(),
  })
  const { data: performance } = useQuery({
    queryKey: ['analytics-performance'],
    queryFn: () => analyticsApi.performance(),
  })
  const { data: trends } = useQuery({
    queryKey: ['analytics-trends'],
    queryFn: () => analyticsApi.trends(30),
  })

  const ov = overview as OverviewResponse | undefined
  const perf = performance as PerformanceResponse | undefined
  const tr = trends as TrendsResponse | undefined

  useEffect(() => {
    if (overviewError) toast.error((overviewError as Error).message)
  }, [overviewError, toast])

  if (overviewLoading) return <div className="loading">Loading analytics...</div>
  if (overviewError) return <div className="error-msg">{(overviewError as Error).message}</div>

  const statusOptions: ApexOptions = {
    ...chartTheme,
    chart: { ...chartTheme.chart, type: 'donut' },
    labels: Object.keys(ov?.by_status || {}).map((s) => s.replace('_', ' ')),
    legend: { ...chartTheme.legend, position: 'bottom' },
  }
  const statusSeries = Object.values(ov?.by_status || {})

  const priorityOptions: ApexOptions = {
    ...chartTheme,
    chart: { ...chartTheme.chart, type: 'bar' },
    plotOptions: { bar: { horizontal: true } },
    xaxis: { ...chartTheme.xaxis, categories: Object.keys(ov?.by_priority || {}) },
  }
  const prioritySeries = [{ name: 'Tasks', data: Object.values(ov?.by_priority || {}) as number[] }]

  const trendOptions: ApexOptions = {
    ...chartTheme,
    chart: { ...chartTheme.chart, type: 'area' },
    xaxis: { ...chartTheme.xaxis, categories: (tr?.tasks_by_day || []).map((d: { date: string }) => d.date) },
    stroke: { curve: 'smooth' },
  }
  const trendSeries = [{ name: 'Tasks created', data: (tr?.tasks_by_day || []).map((d: { count: number }) => d.count) }]

  return (
    <>
      <h2>Analytics</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
        <div className="card">
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Total tasks</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{ov?.total_tasks ?? 0}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Tasks created (you)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{perf?.tasks_created ?? 0}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Tasks completed (you)</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{perf?.tasks_completed ?? 0}</div>
        </div>
        <div className="card">
          <div style={{ fontSize: '0.875rem', color: 'var(--text-muted)' }}>Completion rate</div>
          <div style={{ fontSize: '1.5rem', fontWeight: 600 }}>{perf?.completion_rate ?? 0}%</div>
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.5rem' }}>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Tasks by status</h3>
          {statusSeries.length > 0 ? (
            <Chart options={statusOptions} series={statusSeries} type="donut" height={240} />
          ) : (
            <p className="empty-state">No data</p>
          )}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: '1rem' }}>Tasks by priority</h3>
          {prioritySeries[0].data.length > 0 ? (
            <Chart options={priorityOptions} series={prioritySeries} type="bar" height={240} />
          ) : (
            <p className="empty-state">No data</p>
          )}
        </div>
      </div>
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <h3 style={{ marginBottom: '1rem' }}>Task trends (last 30 days)</h3>
        {trendSeries[0].data.length > 0 ? (
          <Chart options={trendOptions} series={trendSeries} type="area" height={280} />
        ) : (
          <p className="empty-state">No data</p>
        )}
      </div>
    </>
  )
}
