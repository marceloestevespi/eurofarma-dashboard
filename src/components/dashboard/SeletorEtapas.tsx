type EtapaItem = {
  id: number
  titulo: string
  qtdAbertos: number
}

type SeletorEtapasProps = {
  etapas: EtapaItem[]
  etapaSelecionada: number | null
  onSelecionar: (id: number | null) => void
}

export function SeletorEtapas({
  etapas,
  etapaSelecionada,
  onSelecionar,
}: SeletorEtapasProps) {
  if (etapas.length <= 1) return null

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200/80 bg-white/80 p-2 shadow-2xs dark:border-[#1B4478] dark:bg-[#0E294D]/80">
      <button
        type="button"
        onClick={() => onSelecionar(null)}
        className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
          etapaSelecionada === null
            ? 'bg-[#07519A] text-white shadow-xs'
            : 'text-slate-600 hover:bg-blue-50 hover:text-[#07519A] dark:text-blue-100/80 dark:hover:bg-[#14396B] dark:hover:text-white'
        }`}
      >
        Todas as etapas ({etapas.length})
      </button>

      {etapas.map((etapa) => {
        const ativo = etapaSelecionada === etapa.id
        return (
          <button
            key={etapa.id}
            type="button"
            onClick={() => onSelecionar(ativo ? null : etapa.id)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              ativo
                ? 'bg-[#07519A] font-semibold text-white shadow-xs'
                : 'bg-slate-100/80 text-slate-700 hover:bg-blue-50 hover:text-[#07519A] dark:bg-[#091F3D] dark:text-blue-100/80 dark:hover:bg-[#14396B] dark:hover:text-white'
            }`}
          >
            <span>{etapa.titulo}</span>
            {etapa.qtdAbertos > 0 && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                  ativo
                    ? 'bg-white/20 text-white'
                    : 'bg-red-500/15 text-red-600 dark:bg-red-500/25 dark:text-red-300'
                }`}
              >
                {etapa.qtdAbertos}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
