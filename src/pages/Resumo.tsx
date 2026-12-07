import { useMemo } from 'react'
import {
  ArrowRight,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Layers,
  Activity,
} from 'lucide-react'
import { useProcessos } from '../contexts/ProcessosContext'
import { isProcessoFinalizadoOuCancelado } from '../utils/calcularStatus'
import { FASES_PIPEFY, calcularPaineisFase } from '../data/pipefyFases'

type ResumoProps = {
  onMudarPagina: (pagina: string) => void
}

export function Resumo({ onMudarPagina }: ResumoProps) {
  const { processos } = useProcessos()

  const dados = useMemo(() => {
    const total = processos.length
    const concluidos = processos.filter((p) =>
      isProcessoFinalizadoOuCancelado(p.status),
    ).length
    const emAndamento = Math.max(0, total - concluidos)

    const fases = FASES_PIPEFY.map((fase) => {
      const paineis = calcularPaineisFase(fase, processos)
      const abertos = paineis.reduce((acc, p) => acc + p.abertos.length, 0)
      const atrasos = paineis.reduce(
        (acc, p) => acc + p.abertos.filter((x) => x.farol === 'Atraso').length,
        0,
      )
      const atencao = paineis.reduce(
        (acc, p) => acc + p.abertos.filter((x) => x.farol === 'Atenção' || x.farol === 'Alerta').length,
        0,
      )

      return {
        nome: fase.nome,
        descricao: fase.descricao,
        icone: fase.icone,
        etapas: paineis.map((p) => ({
          titulo: p.titulo,
          abertos: p.abertos.length,
          atrasos: p.abertos.filter((x) => x.farol === 'Atraso').length,
        })),
        abertos,
        atrasos,
        atencao,
      }
    })

    const totalPendencias = fases.reduce((acc, f) => acc + f.abertos, 0)
    const totalAtrasos = fases.reduce((acc, f) => acc + f.atrasos, 0)

    return { total, concluidos, emAndamento, totalPendencias, totalAtrasos, fases }
  }, [processos])

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Resumo da Torre Preventiva
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          Visão consolidada das pendências em aberto por fase do Pipefy. Clique em qualquer fase para abrir as tabelas operacionais.
        </p>
      </div>

      {/* Cards de resumo geral */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
            <Layers size={14} className="text-[#07519A] dark:text-[#60A5FA]" />
            Base Ativa / Total
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {dados.emAndamento} <span className="text-sm font-normal text-slate-400">/ {dados.total}</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
            <Clock size={14} className="text-amber-500" />
            Pendências em Aberto
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {dados.totalPendencias}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
            <AlertTriangle size={14} className="text-red-500" />
            Em Atraso
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
            {dados.totalAtrasos}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
          <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
            <CheckCircle2 size={14} className="text-emerald-500" />
            Encerrados / Cancelados
          </div>
          <div className="mt-2 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
            {dados.concluidos}
          </div>
        </div>
      </div>

      {/* Cards das 7 fases do Pipefy */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {dados.fases.map((fase) => {
          const Icon = fase.icone
          return (
            <button
              key={fase.nome}
              type="button"
              onClick={() => onMudarPagina(fase.nome)}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#07519A] dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#07519A]/10 text-[#07519A] dark:bg-[#14396B] dark:text-[#60A5FA]">
                      <Icon size={20} />
                    </div>
                    <div>
                      <h2 className="text-base font-bold text-slate-900 dark:text-white">
                        {fase.nome}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-blue-200/70">
                        {fase.descricao}
                      </p>
                    </div>
                  </div>

                  <ArrowRight
                    size={16}
                    className="mt-1 shrink-0 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#07519A] dark:group-hover:text-white"
                  />
                </div>

                {/* Badges de contagem */}
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold tabular-nums ${
                      fase.abertos > 0
                        ? 'bg-blue-500/15 text-[#07519A] dark:text-blue-300'
                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    }`}
                  >
                    <Activity size={12} />
                    {fase.abertos > 0 ? `${fase.abertos} em aberto` : 'Tudo em dia'}
                  </span>

                  {fase.atrasos > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2.5 py-0.5 text-xs font-bold tabular-nums text-red-600 dark:text-red-300">
                      <AlertTriangle size={12} />
                      {fase.atrasos} em atraso
                    </span>
                  )}

                  {fase.atencao > 0 && (
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-xs font-bold tabular-nums text-amber-700 dark:text-amber-300">
                      {fase.atencao} atenção
                    </span>
                  )}
                </div>
              </div>

              {/* Lista resumida das etapas da fase */}
              <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-3 dark:border-[#163A66]">
                {fase.etapas.map((etapa) => (
                  <div
                    key={etapa.titulo}
                    className="flex items-center justify-between gap-2 text-xs"
                  >
                    <span className="truncate text-slate-600 dark:text-blue-100/80">
                      {etapa.titulo}
                    </span>
                    <span className="shrink-0 font-semibold tabular-nums text-slate-800 dark:text-white">
                      {etapa.abertos}
                      {etapa.atrasos > 0 && (
                        <span className="ml-1 text-red-500 dark:text-red-400">
                          ({etapa.atrasos} atraso)
                        </span>
                      )}
                    </span>
                  </div>
                ))}
              </div>
            </button>
          )
        })}
      </div>
    </div>
  )
}
