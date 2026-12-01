import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { ShieldCheck, ShieldAlert, ShieldX, Activity, Compass } from 'lucide-react'

interface ScoreGaugeProps {
  score: number
  label?: string
}

interface ParticleBurst {
  id: number
  color: string
}

const THRESHOLDS = [0.3, 0.5, 0.75]
const GRADIENT_STOPS = [
  { score: 0, color: '#10B981' }, // Luminous Emerald
  { score: 0.3, color: '#06B6D4' }, // Radiant Cyan
  { score: 0.5, color: '#818CF8' }, // Electric Indigo (Decision Boundary Theta=0.50)
  { score: 0.75, color: '#F59E0B' }, // Warning Amber
  { score: 1, color: '#F43F5E' }, // Neon Rose Threat
]

function hexToRgb(hex: string) {
  const normalized = hex.replace('#', '')
  const value = Number.parseInt(normalized, 16)
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  }
}

function interpolateColor(score: number): string {
  const safeScore = Math.max(0, Math.min(1, score))

  for (let index = 1; index < GRADIENT_STOPS.length; index += 1) {
    const start = GRADIENT_STOPS[index - 1]
    const end = GRADIENT_STOPS[index]

    if (safeScore <= end.score) {
      const range = end.score - start.score || 1
      const progress = (safeScore - start.score) / range
      const startRgb = hexToRgb(start.color)
      const endRgb = hexToRgb(end.color)

      const r = Math.round(startRgb.r + (endRgb.r - startRgb.r) * progress)
      const g = Math.round(startRgb.g + (endRgb.g - startRgb.g) * progress)
      const b = Math.round(startRgb.b + (endRgb.b - startRgb.b) * progress)

      return `rgb(${r}, ${g}, ${b})`
    }
  }

  return GRADIENT_STOPS[GRADIENT_STOPS.length - 1].color
}

function getLevelInfo(score: number) {
  if (score < 0.3) {
    return {
      text: 'AN TOÀN',
      badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-300 font-bold',
      description: 'Không phát hiện dấu hiệu đe dọa hoặc lừa đảo.',
      icon: <ShieldCheck className="w-5 h-5 text-emerald-600" />,
    }
  }
  if (score < 0.5) {
    return {
      text: 'THẬN TRỌNG',
      badgeClass: 'bg-sky-50 text-sky-700 border-sky-300 font-bold',
      description: 'Xuất hiện một số từ khóa tài chính hoặc thúc giục nhẹ.',
      icon: <Activity className="w-5 h-5 text-sky-600" />,
    }
  }
  if (score < 0.75) {
    return {
      text: 'NGUY CƠ LỪA ĐẢO',
      badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 font-bold animate-pulse',
      description: 'Phát hiện hành vi mạo danh cơ quan hoặc yêu cầu tiền.',
      icon: <ShieldAlert className="w-5 h-5 text-amber-600" />,
    }
  }
  return {
    text: 'CỰC KỲ NGUY HIỂM',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-300 font-bold animate-pulse',
    description: 'Thao túng tâm lý khẩn cấp, đòi OTP hoặc đe dọa bắt giữ!',
    icon: <ShieldX className="w-5 h-5 text-rose-600" />,
  }
}

export default function ScoreGauge({ score, label = 'Chỉ Số Rủi Ro Lừa Đảo (EMA P_t)' }: ScoreGaugeProps) {
  const clampedScore = Math.max(0, Math.min(1, score))
  const previousScoreRef = useRef(clampedScore)
  const burstIdRef = useRef(0)
  const [bursts, setBursts] = useState<ParticleBurst[]>([])
  const [isThresholdPulseActive, setIsThresholdPulseActive] = useState(false)

  const percentage = Math.round(clampedScore * 100)
  const color = useMemo(() => interpolateColor(clampedScore), [clampedScore])
  const level = useMemo(() => getLevelInfo(clampedScore), [clampedScore])

  // Gauge dimension constants
  const size = 220
  const strokeWidth = 14
  const radius = (size - strokeWidth) / 2
  // We use a semi-circle gauge arc (180 degrees)
  const arcLength = Math.PI * radius
  const offset = arcLength - clampedScore * arcLength
  const centerX = size / 2
  const centerY = size / 2

  useEffect(() => {
    const previousScore = previousScoreRef.current
    const crossedThreshold = THRESHOLDS.some(
      threshold =>
        (previousScore < threshold && clampedScore >= threshold) ||
        (previousScore > threshold && clampedScore <= threshold)
    )

    previousScoreRef.current = clampedScore

    if (!crossedThreshold) return

    const burst = {
      id: burstIdRef.current,
      color,
    }
    burstIdRef.current += 1

    setBursts(current => [...current, burst])
    setIsThresholdPulseActive(true)

    const pulseTimeout = window.setTimeout(() => {
      setIsThresholdPulseActive(false)
    }, 700)

    const cleanupTimeout = window.setTimeout(() => {
      setBursts(current => current.filter(item => item.id !== burst.id))
    }, 1300)

    return () => {
      window.clearTimeout(pulseTimeout)
      window.clearTimeout(cleanupTimeout)
    }
  }, [clampedScore, color])

  return (
    <div className="flex flex-col items-center select-none">
      {/* Top Header telemetry */}
      <div className="w-full flex items-center justify-between mb-2 pb-2 border-b border-slate-200 text-[11px] font-mono text-slate-500">
        <div className="flex items-center gap-1.5">
          <Compass className="w-3.5 h-3.5 text-indigo-600" />
          <span className="font-semibold text-slate-700">RADAR GIÁM SÁT BIÊN</span>
        </div>
        <div className="flex items-center gap-1">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-ping" />
          <span className="text-[10px] text-emerald-700 font-bold">LIVE ON-DEVICE</span>
        </div>
      </div>

      {/* Main Gauge Visual */}
      <div
        className={`score-gauge-shell relative my-2 ${isThresholdPulseActive ? 'score-gauge-threshold-pulse' : ''}`}
        style={
          {
            width: size,
            height: size * 0.72,
            '--gauge-color': color,
          } as CSSProperties
        }
      >
        {/* Glow backdrop aura */}
        <div
          className="absolute inset-x-6 top-4 bottom-0 rounded-full blur-2xl opacity-20 transition-all duration-700 pointer-events-none"
          style={{ backgroundColor: color }}
        />

        {bursts.map(burst => (
          <div
            key={burst.id}
            className="score-gauge-burst pointer-events-none absolute inset-0"
            style={{ '--burst-color': burst.color } as CSSProperties}
            aria-hidden="true"
          >
            {Array.from({ length: 12 }).map((_, index) => {
              const angle = (360 / 12) * index
              const distance = 40 + (index % 3) * 12
              return (
                <span
                  key={index}
                  className="score-gauge-particle absolute left-1/2 top-1/2"
                  style={
                    {
                      '--particle-angle': `${angle}deg`,
                      '--particle-distance': `${distance}px`,
                      animationDelay: `${index * 30}ms`,
                    } as CSSProperties
                  }
                />
              )
            })}
          </div>
        ))}

        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="score-gauge-svg overflow-visible"
        >
          <defs>
            <linearGradient id="scoreGaugeTrackGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#E2E8F0" />
              <stop offset="50%" stopColor="#CBD5E1" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>

            <linearGradient id="scoreGaugeActiveGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10B981" />
              <stop offset="35%" stopColor="#06B6D4" />
              <stop offset="65%" stopColor="#818CF8" />
              <stop offset="100%" stopColor="#F43F5E" />
            </linearGradient>

            <filter id="gaugeNeonGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="2" result="coloredBlur" />
              <feMerge>
                <feMergeNode in="coloredBlur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Background Outer Precision Track */}
          <circle
            cx={centerX}
            cy={centerY}
            r={radius + 8}
            fill="none"
            stroke="rgba(148, 163, 184, 0.3)"
            strokeWidth={1}
            strokeDasharray="2 4"
            transform={`rotate(-180, ${centerX}, ${centerY})`}
          />

          {/* Main Arc Track (180 degrees) */}
          <circle
            cx={centerX}
            cy={centerY}
            r={radius}
            fill="none"
            stroke="url(#scoreGaugeTrackGradient)"
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${arcLength * 2}`}
            transform={`rotate(-180, ${centerX}, ${centerY})`}
          />

          {/* Active Gradient Arc (Dynamic Offset) */}
          <circle
            cx={centerX}
            cy={centerY}
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={`${arcLength} ${arcLength * 2}`}
            strokeDashoffset={offset}
            transform={`rotate(-180, ${centerX}, ${centerY})`}
            filter="url(#gaugeNeonGlow)"
            className="transition-all duration-500 ease-out"
          />

          {/* Optimal Threshold Theta = 0.50 Marker */}
          {(() => {
            const angle = (-180 + 0.5 * 180) * (Math.PI / 180)
            const x1 = centerX + (radius - strokeWidth / 2 - 3) * Math.cos(angle)
            const y1 = centerY + (radius - strokeWidth / 2 - 3) * Math.sin(angle)
            const x2 = centerX + (radius + strokeWidth / 2 + 5) * Math.cos(angle)
            const y2 = centerY + (radius + strokeWidth / 2 + 5) * Math.sin(angle)
            return (
              <g>
                <line
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke="#F59E0B"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                />
              </g>
            )
          })()}

          {/* Major & Minor Ticks */}
          {[0, 0.25, 0.5, 0.75, 1].map(tick => {
            const angle = (-180 + tick * 180) * (Math.PI / 180)
            const outerR = radius + strokeWidth / 2 + 6
            const innerR = radius + strokeWidth / 2 + 1
            const x1 = centerX + innerR * Math.cos(angle)
            const y1 = centerY + innerR * Math.sin(angle)
            const x2 = centerX + outerR * Math.cos(angle)
            const y2 = centerY + outerR * Math.sin(angle)
            return (
              <line
                key={tick}
                x1={x1}
                y1={y1}
                x2={x2}
                y2={y2}
                stroke={tick === 0.5 ? '#4F46E5' : '#94A3B8'}
                strokeWidth={tick === 0.5 ? 2.5 : 1.2}
                strokeLinecap="round"
              />
            )
          })}
        </svg>

        {/* Central HUD Readout */}
        <div className="absolute inset-x-0 bottom-1 flex flex-col items-center justify-end text-center">
          <div className="mb-0.5 transform scale-95 transition-transform duration-300">
            {level.icon}
          </div>
          <div className="flex items-baseline justify-center">
            <span
              className="font-mono text-4xl font-extrabold tracking-tight tabular-nums transition-colors duration-300 text-slate-900"
              style={{ color }}
            >
              {percentage}
            </span>
            <span className="font-mono text-base font-semibold text-slate-500 ml-0.5">%</span>
          </div>
          <span
            className={`mt-1 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider border transition-all duration-300 ${level.badgeClass}`}
          >
            {level.text}
          </span>
        </div>
      </div>

      {/* Label and Explanatory subtext */}
      <div className="text-center mt-1">
        <p className="text-xs font-bold text-slate-800">{label}</p>
        <p className="text-[11px] text-slate-600 mt-0.5 max-w-[240px] leading-relaxed">
          {level.description}
        </p>
      </div>

      {/* Threshold Indicators bar */}
      <div className="mt-4 w-full pt-3 border-t border-slate-200 flex items-center justify-between px-1">
        {[
          { label: 'An Toàn', range: '<30%', color: '#10B981' },
          { label: 'Thận Trọng', range: '30-49%', color: '#06B6D4' },
          { label: 'Nguy Cơ (θ)', range: '50-74%', color: '#4F46E5' },
          { label: 'Báo Động', range: '≥75%', color: '#F43F5E' },
        ].map(item => (
          <div key={item.label} className="flex flex-col items-center">
            <div className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="text-[10px] font-semibold text-slate-700">{item.label}</span>
            </div>
            <span className="text-[9px] font-mono text-slate-400 font-medium">{item.range}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
