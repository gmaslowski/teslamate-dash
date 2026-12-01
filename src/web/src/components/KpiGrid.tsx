import { useEffect, useState } from 'react'
import { api, type StandbyDrain, type Summary, type Window } from '../api'
import { fmtInt, kmToUnit } from '../format'
import { loc } from '../localization'

type Props = {
  summary: Summary | null
  units: 'km' | 'mi'
  label: string
  carId: number | null
  win: Window
}

function Sparkline({ values, color }: { values: number[]; color: string }) {
  const w = 70
  const h = 26
  if (!values.length) return <svg width={w} height={h} />
  const max = Math.max(...values, 1)
  const min = Math.min(...values, 0)
  const span = max - min || 1
  const pts = values
    .map((v, i) => `${(i / (values.length - 1)) * w},${h - 4 - ((v - min) / span) * (h - 8)}`)
    .join(' ')
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      <polyline points={pts} stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Delta({ value, invert }: { value: number | undefined; invert?: boolean }) {
  if (value === undefined || value === 0 || !isFinite(value)) return <div style={{ fontSize: 11 }}>&nbsp;</div>
  const up = value > 0
  const good = invert ? !up : up
  return (
    <div style={{ fontSize: 11, color: good ? '#3ecf8e' : 'var(--muted-2)', fontFamily: "'JetBrains Mono',monospace" }}>
      {up ? '▲' : '▼'} {fmtInt(Math.abs(value))}
    </div>
  )
}

function StandbyPanel({ standby, loading }: { standby: StandbyDrain | null; loading: boolean }) {
  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)', fontSize: 12 }}>
        {loc('loading')}
      </div>
    )
  }
  if (!standby) {
    return (
      <div style={{ textAlign: 'center', padding: '36px 0', color: 'var(--muted)', fontSize: 12 }}>
        —
      </div>
    )
  }

  const homeDraw = standby.home_sleep_hours > 0 ? Math.round((standby.home_sleep_kwh / standby.home_sleep_hours) * 1000) : 0
  const awayDraw = standby.away_sentry_hours > 0 ? Math.round((standby.away_sentry_kwh / standby.away_sentry_hours) * 1000) : 0
  const homePct = standby.parked_hours > 0 ? Math.round((standby.home_sleep_hours / standby.parked_hours) * 100) : 0

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr 1fr',
          gap: 10,
          background: 'var(--card)',
          border: '1px solid var(--border)',
          borderRadius: 14,
          padding: '12px 14px',
        }}
      >
        <div>
          <div style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {loc('totalStandbyLoss')}
          </div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 19, fontWeight: 600, color: '#ffb74d', marginTop: 4 }}>
            {standby.total_kwh} <span style={{ fontSize: 11, color: 'var(--muted)' }}>kWh</span>
          </div>
          {standby.total_cost > 0 && (
            <div style={{ fontSize: 10.5, color: 'var(--muted-2)', marginTop: 2 }}>
              {standby.total_cost.toFixed(2)} {loc('estimatedCost')}
            </div>
          )}
        </div>

        <div>
          <div style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {loc('totalParkedTime')}
          </div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 19, fontWeight: 600, color: 'var(--text-strong)', marginTop: 4 }}>
            {fmtInt(Math.round(standby.parked_hours))} <span style={{ fontSize: 11, color: 'var(--muted)' }}>hrs</span>
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--muted-2)', marginTop: 2 }}>
            {standby.sessions_count} {loc('parkSessions')}
          </div>
        </div>

        <div>
          <div style={{ fontSize: 9.5, fontWeight: 600, color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            {loc('avgDrainRate')}
          </div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 19, fontWeight: 600, color: standby.avg_watts < 25 ? '#3ecf8e' : '#ffb74d', marginTop: 4 }}>
            {standby.avg_watts} <span style={{ fontSize: 11, color: 'var(--muted)' }}>W</span>
          </div>
          <div style={{ fontSize: 10.5, color: '#3ecf8e', marginTop: 2 }}>
            {homePct}% {loc('asleepAtHome')}
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-strong)' }}>{loc('homeSleep')}</span>
            <span style={{ fontSize: 9.5, padding: '2px 6px', borderRadius: 4, background: 'rgba(62, 207, 142, 0.12)', color: '#3ecf8e', fontWeight: 600 }}>
              ~{homeDraw} W
            </span>
          </div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 18, fontWeight: 600, color: '#3ecf8e' }}>
            {standby.home_sleep_kwh} <span style={{ fontSize: 11, color: 'var(--muted)' }}>kWh</span>
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--muted-2)', marginTop: 4 }}>
            {fmtInt(Math.round(standby.home_sleep_hours))} hrs
            {standby.home_rate > 0 ? ` · ${standby.home_sleep_cost.toFixed(2)} (@ ${standby.home_rate.toFixed(3)}/kWh)` : ''}
          </div>
        </div>

        <div style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: '12px 14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-strong)' }}>{loc('awaySentry')}</span>
            <span style={{ fontSize: 9.5, padding: '2px 6px', borderRadius: 4, background: 'rgba(95, 127, 214, 0.15)', color: '#5f7fd6', fontWeight: 600 }}>
              ~{awayDraw} W
            </span>
          </div>
          <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 18, fontWeight: 600, color: '#5f7fd6' }}>
            {standby.away_sentry_kwh} <span style={{ fontSize: 11, color: 'var(--muted)' }}>kWh</span>
          </div>
          <div style={{ fontSize: 10.5, color: 'var(--muted-2)', marginTop: 4 }}>
            {fmtInt(Math.round(standby.away_sentry_hours))} hrs
            {standby.away_rate > 0 ? ` · ${standby.away_sentry_cost.toFixed(2)} (@ ${standby.away_rate.toFixed(3)}/kWh)` : ''}
          </div>
        </div>
      </div>
    </div>
  )
}

export default function KpiGrid({ summary, units, label, carId, win }: Props) {
  const [view, setView] = useState<'overview' | 'standby'>('overview')
  const [standby, setStandby] = useState<StandbyDrain | null>(null)
  const [loadingStandby, setLoadingStandby] = useState(false)

  useEffect(() => {
    if (view !== 'standby') return
    let stale = false
    setLoadingStandby(true)
    api.standby(carId, win)
      .then((res) => {
        if (!stale) setStandby(res)
      })
      .catch(() => {})
      .finally(() => {
        if (!stale) setLoadingStandby(false)
      })
    return () => {
      stale = true
    }
  }, [view, carId, win])

  const s = summary
  const effFactor = units === 'mi' ? 1.60934 : 1
  const cards = [
    {
      name: loc('distance'),
      value: s ? fmtInt(kmToUnit(s.distance_km, units)) : '—',
      unit: units,
      delta: s?.deltas ? kmToUnit(s.deltas.distance_km, units) : undefined,
      invert: false,
      spark: s?.sparklines.distance ?? [],
      color: '#5f7fd6',
    },
    {
      name: loc('drives'),
      value: s ? fmtInt(s.drives) : '—',
      unit: '',
      delta: s?.deltas?.drives,
      invert: false,
      spark: s?.sparklines.drives ?? [],
      color: '#5f7fd6',
    },
    {
      name: loc('energy'),
      value: s ? fmtInt(s.energy_kwh) : '—',
      unit: 'kWh',
      delta: s?.deltas?.energy_kwh,
      invert: false,
      spark: s?.sparklines.energy ?? [],
      color: '#3ecf8e',
    },
    {
      name: loc('efficiency'),
      value: s ? fmtInt(s.efficiency_wh_km * effFactor) : '—',
      unit: `Wh/${units}`,
      delta: s?.deltas ? s.deltas.efficiency_wh_km * effFactor : undefined,
      invert: true,
      spark: s?.sparklines.efficiency ?? [],
      color: '#5f7fd6',
    },
  ]

  return (
    <div style={{ flex: '0 0 auto', padding: '18px 20px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 8 }}>
        <div style={{ display: 'flex', gap: 2, background: 'var(--chip)', padding: '2px 3px', borderRadius: 8, border: '1px solid var(--border)' }}>
          <button
            onClick={() => setView('overview')}
            style={{
              padding: '3px 8px',
              fontSize: 10.5,
              fontWeight: 600,
              borderRadius: 6,
              border: 'none',
              background: view === 'overview' ? 'var(--card)' : 'transparent',
              color: view === 'overview' ? 'var(--text-strong)' : 'var(--muted)',
              cursor: 'pointer',
            }}
          >
            {loc('overview')}
          </button>
          <button
            onClick={() => setView('standby')}
            style={{
              padding: '3px 8px',
              fontSize: 10.5,
              fontWeight: 600,
              borderRadius: 6,
              border: 'none',
              background: view === 'standby' ? 'var(--card)' : 'transparent',
              color: view === 'standby' ? 'var(--text-strong)' : 'var(--muted)',
              cursor: 'pointer',
            }}
          >
            {loc('standby')}
          </button>
        </div>
        <div style={{ fontSize: 10.5, fontFamily: "'JetBrains Mono',monospace", color: 'var(--muted-3)', background: 'var(--chip)', border: '1px solid var(--border)', borderRadius: 6, padding: '3px 8px' }}>
          {label}
        </div>
      </div>

      {view === 'overview' ? (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 11 }}>
          {cards.map((c) => (
            <div key={c.name} style={{ background: 'var(--card)', border: '1px solid var(--border)', borderRadius: 14, padding: '14px 14px 12px' }}>
              <div style={{ fontSize: 10.5, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--muted)', marginBottom: 8 }}>{c.name}</div>
              <div style={{ fontFamily: "'JetBrains Mono',monospace", fontSize: 23, fontWeight: 600, color: 'var(--text-strong)', letterSpacing: '-0.01em' }}>
                {c.value}
                {c.unit && <span style={{ fontSize: 12, color: 'var(--muted)', marginLeft: 4 }}>{c.unit}</span>}
              </div>
              <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 9 }}>
                <Delta value={c.delta} invert={c.invert} />
                <Sparkline values={c.spark} color={c.color} />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <StandbyPanel standby={standby} loading={loadingStandby} />
      )}
    </div>
  )
}
