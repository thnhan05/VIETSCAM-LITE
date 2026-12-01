import { ReactNode } from 'react'

interface PhoneSimulatorProps {
  children: ReactNode
}

export default function PhoneSimulator({ children }: PhoneSimulatorProps) {
  return (
    <div className="phone-frame">
      <div className="relative w-[290px] h-[600px] rounded-[46px] bg-slate-900 p-[4px] shadow-2xl shadow-indigo-950/15">
        <div className="pointer-events-none absolute inset-[1px] rounded-[45px] border border-white/20" />
        <div className="pointer-events-none absolute inset-x-[18px] top-[10px] h-[22px] rounded-full bg-white/10 blur-md" />

        <div className="relative h-full w-full overflow-hidden rounded-[42px] bg-gradient-to-b from-slate-700 via-slate-800 to-slate-900 p-[6px]">
          {/* Hardware buttons on side */}
          <div className="absolute -left-[3px] top-[116px] h-[34px] w-[3px] rounded-l-sm bg-slate-400" />
          <div className="absolute -left-[3px] top-[172px] h-[58px] w-[3px] rounded-l-sm bg-slate-400" />
          <div className="absolute -left-[3px] top-[240px] h-[58px] w-[3px] rounded-l-sm bg-slate-400" />
          <div className="absolute -right-[3px] top-[182px] h-[78px] w-[3px] rounded-r-sm bg-slate-400" />

          {/* Screen area */}
          <div className="relative h-full w-full overflow-hidden rounded-[36px] border border-slate-300/40 bg-white shadow-inner">
            {/* Dynamic Island / Camera Notch */}
            <div className="absolute left-1/2 top-[7px] z-30 h-[30px] w-[116px] -translate-x-1/2 rounded-[18px] bg-slate-950 shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
              <div className="absolute left-[16px] top-1/2 h-[9px] w-[9px] -translate-y-1/2 rounded-full bg-zinc-900 ring-1 ring-white/10" />
              <div className="absolute left-[32px] top-1/2 h-[6px] w-[6px] -translate-y-1/2 rounded-full bg-zinc-800 ring-1 ring-white/10" />
              <div className="absolute right-[16px] top-1/2 h-[7px] w-[36px] -translate-y-1/2 rounded-full bg-zinc-900" />
            </div>

            {/* Inner Content */}
            <div className="relative h-full w-full overflow-hidden rounded-[36px]">
              {children}
            </div>

            {/* Home indicator pill */}
            <div className="absolute bottom-1.5 left-0 right-0 z-30 flex justify-center pointer-events-none">
              <div className="h-[4px] w-[118px] rounded-full bg-slate-400/80" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
