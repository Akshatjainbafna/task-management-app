import type { ApexOptions } from 'apexcharts'

export function getChartThemeOptions(isDark: boolean): Partial<ApexOptions> {
  const textColor = isDark ? '#dfe6e9' : '#2d3436'
  const labelColor = isDark ? '#b2bec3' : '#636e72'
  return {
    theme: { mode: isDark ? 'dark' : 'light' },
    chart: {
      background: 'transparent',
      foreColor: textColor,
    },
    tooltip: {
      theme: isDark ? 'dark' : 'light',
    },
    legend: {
      labels: {
        colors: textColor,
      },
    },
    xaxis: {
      labels: {
        style: {
          colors: labelColor,
        },
      },
      axisBorder: { color: isDark ? '#636e72' : '#dfe6e9' },
      axisTicks: { color: isDark ? '#636e72' : '#dfe6e9' },
    },
    yaxis: {
      labels: {
        style: {
          colors: labelColor,
        },
      },
      axisBorder: { color: isDark ? '#636e72' : '#dfe6e9' },
      crosshairs: { stroke: { color: labelColor } },
    },
    grid: {
      borderColor: isDark ? '#636e72' : '#dfe6e9',
      xaxis: { lines: { show: false } },
    },
    dataLabels: {
      style: {
        colors: [textColor],
      },
    },
  }
}
