type IndicadorProps = {
  titulo: string
  valor: number
  totalBase?: number
  cor?: string
  borda?: string
  barraCor?: string
  ativo?: boolean
  onClick?: () => void
}

export function Indicador({
  titulo,
  valor,
  totalBase,
  cor = 'text-[#07519A] dark:text-[#60A5FA]',
  borda = 'border-l-[#07519A]',
  barraCor = 'bg-[#07519A] dark:bg-[#60A5FA]',
  ativo = false,
  onClick,
}: IndicadorProps) {
  const percentual =
    totalBase && totalBase > 0 ? Math.round((valor / totalBase) * 100) : null

  const Tag = onClick ? 'button' : 'div'

  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`group flex w-full flex-col justify-between rounded-xl border border-l-4 ${borda} p-3.5 text-left transition-all duration-150 ${
        ativo
          ? 'border-[#07519A] bg-blue-50/90 shadow-xs ring-2 ring-[#07519A]/25 dark:border-[#60A5FA] dark:bg-[#133866] dark:ring-[#60A5FA]/30'
          : 'border-slate-200/90 bg-slate-50/60 hover:-translate-y-0.5 hover:shadow-xs dark:border-[#1B4478] dark:bg-[#091F3D]'
      } ${onClick ? 'cursor-pointer hover:border-[#07519A]/50 hover:bg-blue-50/50 dark:hover:border-[#60A5FA]/50 dark:hover:bg-[#133866]/80' : ''}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
          {titulo}
        </p>
        {percentual !== null && (
          <span className="rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-600 shadow-2xs dark:bg-[#0E294D] dark:text-blue-200">
            {percentual}%
          </span>
        )}
      </div>

      <p className={`mt-2 text-3xl font-extrabold tracking-tight tabular-nums ${cor}`}>
        {valor}
      </p>

      {percentual !== null && (
        <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-[#0E294D]">
          <div
            className={`h-full rounded-full transition-all duration-500 ${barraCor}`}
            style={{ width: `${percentual}%` }}
          />
        </div>
      )}
    </Tag>
  )
}
