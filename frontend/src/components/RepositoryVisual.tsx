import type { RepositorySummary, ScanReport } from '../api'
import { readinessLabel, repositoryReadiness } from '../catalog'

type RepositoryVisualProps = {
  repository: RepositorySummary
  report?: ScanReport | null
  compact?: boolean
  className?: string
}

type VisualNode = { x: number; y: number; radius: number; hot: boolean; weight: number }

function hash(seed: string) {
  let result = 2166136261
  for (let index = 0; index < seed.length; index += 1) {
    result ^= seed.charCodeAt(index)
    result = Math.imul(result, 16777619)
  }
  return result >>> 0
}

function random(seed: number) {
  let value = seed >>> 0
  return () => {
    value += 0x6d2b79f5
    let output = value
    output = Math.imul(output ^ (output >>> 15), output | 1)
    output ^= output + Math.imul(output ^ (output >>> 7), output | 61)
    return ((output ^ (output >>> 14)) >>> 0) / 4294967296
  }
}

function nodesFor(repository: RepositorySummary, report?: ScanReport | null): VisualNode[] {
  const source = report?.architecture.nodes
  if (source?.length) {
    return [...source]
      .sort((left, right) => right.hotspot_score - left.hotspot_score || (right.inbound + right.outbound) - (left.inbound + left.outbound))
      .slice(0, 14)
      .map((node, index, nodes) => {
        const weight = node.inbound + node.outbound + 1
        const angle = (index / nodes.length) * Math.PI * 2 - Math.PI / 2
        const ring = 24 + Math.min(17, weight * 1.7)
        return { x: 80 + Math.cos(angle) * ring, y: 48 + Math.sin(angle) * ring * .74, radius: 2.5 + Math.min(5.4, Math.sqrt(weight) * .95), hot: node.hotspot_score >= 55, weight }
      })
  }

  const take = random(hash(`${repository.id}:${repository.last_scan_revision ?? repository.latest_revision ?? ''}`))
  const health = repository.last_scan_health ?? 54
  const count = 7 + Math.floor(take() * 6)
  return Array.from({ length: count }, (_, index) => {
    const angle = (index / count) * Math.PI * 2 + take() * .44
    const ring = 20 + take() * 28
    return { x: 80 + Math.cos(angle) * ring, y: 48 + Math.sin(angle) * ring * .72, radius: 2.4 + take() * 3.8, hot: index === 0 || (health < 70 && index % 3 === 0), weight: 1 + Math.round(take() * 6) }
  })
}

function primaryLanguage(report?: ScanReport | null) {
  return Object.entries(report?.languages ?? {}).sort((left, right) => right[1] - left[1])[0]?.[0]
}

/** A deterministic project illustration driven by real architecture when available. */
export function RepositoryVisual({ repository, report, compact = false, className = '' }: RepositoryVisualProps) {
  const nodes = nodesFor(repository, report)
  const readiness = repositoryReadiness(repository)
  const architectureBacked = Boolean(report?.architecture.nodes.length)
  const seed = hash(repository.id).toString(36)
  const health = repository.last_scan_health ?? 0
  const language = primaryLanguage(report)
  const healthLine = 65 - Math.max(0, Math.min(100, health)) * .3
  const label = `${repository.full_name} ${architectureBacked ? 'architecture-backed' : 'repository'} fingerprint, ${readinessLabel(readiness)} readiness${language ? `, ${language} primary language` : ''}`
  const core = nodes[0] ?? { x: 80, y: 48, radius: 4, hot: false, weight: 1 }
  const nodeLinks = nodes.slice(1).map((node, index) => ({ from: nodes[index % Math.max(1, nodes.length - 1)] ?? core, to: node }))

  return (
    <div className={`repository-visual ${compact ? 'compact' : ''} state-${readiness} ${architectureBacked ? 'architecture-backed' : 'catalog-backed'} ${className}`} aria-label={label} role="img">
      <svg viewBox="0 0 160 96" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={`visual-wash-${seed}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="currentColor" stopOpacity=".3" /><stop offset="1" stopColor="currentColor" stopOpacity="0" /></linearGradient>
          <linearGradient id={`visual-flow-${seed}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="currentColor" stopOpacity="0" /><stop offset=".5" stopColor="currentColor" stopOpacity=".78" /><stop offset="1" stopColor="currentColor" stopOpacity=".08" /></linearGradient>
        </defs>
        <rect className="visual-wash" x="1" y="1" width="158" height="94" rx="13" fill={`url(#visual-wash-${seed})`} />
        <path className="visual-gridline visual-gridline-one" d="M10 19H150M10 48H150M10 77H150" fill="none" stroke="currentColor" strokeOpacity=".07" strokeWidth=".7" />
        <ellipse className="visual-orbit orbit-one" cx={core.x} cy={core.y} rx="26" ry="14" fill="none" stroke="currentColor" strokeOpacity=".12" strokeWidth=".9" strokeDasharray="2 5" />
        <ellipse className="visual-orbit orbit-two" cx={core.x} cy={core.y} rx="39" ry="24" fill="none" stroke="currentColor" strokeOpacity=".08" strokeWidth=".8" />
        <path className="visual-contour contour-one" d="M6 71C34 46 42 83 73 60S119 31 154 46" fill="none" stroke="currentColor" strokeOpacity=".17" strokeWidth="1" />
        <path className="visual-contour contour-two" d="M-3 30C34 12 52 42 86 24S132 18 164 34" fill="none" stroke="currentColor" strokeOpacity=".1" strokeWidth="1" strokeDasharray="3 5" />
        {nodeLinks.map(({ from, to }, index) => { const bend = index % 2 ? -7 : 7; return <path className="visual-link" key={`${from.x}-${to.x}-${index}`} d={`M${from.x} ${from.y} Q${(from.x + to.x) / 2 + bend} ${(from.y + to.y) / 2 - bend} ${to.x} ${to.y}`} fill="none" stroke={`url(#visual-flow-${seed})`} strokeWidth={Math.min(1.8, .65 + to.weight * .1)} /> })}
        <path className="visual-health-line" d={`M7 ${healthLine + 12} C34 ${healthLine - 8}, 50 ${healthLine + 8}, 78 ${healthLine} S124 ${healthLine - 12}, 153 ${healthLine - 4}`} fill="none" stroke="currentColor" strokeOpacity=".82" strokeWidth="1.35" />
        {nodes.map((node, index) => <g className={`visual-node ${node.hot ? 'hot' : ''}`} key={`${node.x}-${node.y}-${index}`}><circle cx={node.x} cy={node.y} r={node.radius + (node.hot ? 2.3 : 1.2)} fill="currentColor" fillOpacity={node.hot ? '.12' : '.07'} /><circle cx={node.x} cy={node.y} r={node.radius} fill="currentColor" fillOpacity={node.hot ? '.94' : '.63'} /></g>)}
        <circle className="visual-core-halo" cx={core.x} cy={core.y} r="10.5" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="1" />
        <circle className="visual-core" cx={core.x} cy={core.y} r="5.2" fill="var(--surface-strong)" stroke="currentColor" strokeWidth="1.6" />
        <circle className="visual-core-beacon" cx={core.x} cy={core.y} r="2" fill="currentColor" />
        <path d={`M${core.x - 3.4} ${core.y}h1.8l1.45-3.1 2.05 6.2 1.5-3.1h3.4`} fill="none" stroke="currentColor" strokeWidth="1.45" strokeLinecap="round" strokeLinejoin="round" />
        <rect className="visual-state-bar" x="8" y="84" width={`${Math.max(12, health * 1.42)}`} height="2" rx="1" fill="currentColor" fillOpacity=".85" />
      </svg>
      {!compact && <span className="visual-caption" aria-hidden="true"><i>{architectureBacked ? 'ARCH' : 'SIGNAL'}</i><b>{language ?? `${health || '—'} health`}</b></span>}
      {repository.state === 'scanning' && <span className="visual-scan-pulse" aria-hidden="true" />}
    </div>
  )
}
