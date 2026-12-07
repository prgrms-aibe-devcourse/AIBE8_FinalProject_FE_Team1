// 뉴스 파일을 열었을 때 처음 보이는 "위장 코드" (와이어프레임 P-02a, UI-14).
// 옆에서 화면을 봐도 평범한 React 대시보드 컴포넌트를 고치는 중으로 보이게 한다.
// Z 키를 누르고 있는 동안만 이 코드 대신 뉴스 배열이 보인다 (useRevealKey.ts)
// 폴더 구조 테마(#70)가 생기면 테마마다 다른 위장 코드를 고르게 된다

// 파일 이름으로 위장 코드를 만든다. 예) 'ai.tsx' → AiDashboard 컴포넌트
export function toDisguiseCode(fileName: string): string {
  const baseName = fileName.replace(/\.[^.]+$/, '')
  const componentName = `${toPascalCase(baseName)}Dashboard`

  return `import { useEffect, useState } from 'react'
import { fetchMetrics, type Metric } from '../api/metrics'
import { MetricCard } from '../components/MetricCard'
import { Spinner } from '../components/Spinner'

const REFRESH_INTERVAL_MS = 30_000

export default function ${componentName}() {
  const [metrics, setMetrics] = useState<Metric[]>([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const load = () =>
      fetchMetrics('${baseName}')
        .then(setMetrics)
        .finally(() => setIsLoading(false))

    load()
    const timer = setInterval(load, REFRESH_INTERVAL_MS)
    return () => clearInterval(timer)
  }, [])

  if (isLoading) {
    return <Spinner />
  }

  const total = metrics.reduce((sum, metric) => sum + metric.value, 0)
  const sortedMetrics = [...metrics].sort((a, b) => b.value - a.value)

  return (
    <section className="dashboard">
      <header className="dashboard__header">
        <h2>${toPascalCase(baseName)} overview</h2>
        <span className="dashboard__total">{total.toLocaleString()}</span>
      </header>
      <div className="dashboard__grid">
        {sortedMetrics.map((metric) => (
          <MetricCard key={metric.id} metric={metric} total={total} />
        ))}
      </div>
    </section>
  )
}
`
}

// 'bigtech' → 'Bigtech', 'tech-blog' → 'TechBlog'
function toPascalCase(name: string): string {
  return name
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join('')
}
