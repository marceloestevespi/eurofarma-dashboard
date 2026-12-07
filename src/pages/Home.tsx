import { useMemo } from 'react'
import {
  ArrowRight,
  Activity,
  CheckCircle2,
  Building2,
  Layers,
  LayoutDashboard,
} from 'lucide-react'
import { useProcessos } from '../contexts/ProcessosContext'
import { isProcessoFinalizadoOuCancelado } from '../utils/calcularStatus'
import { FASES_PIPEFY, calcularPaineisFase } from '../data/pipefyFases'

type HomeProps = {
  onMudarPagina?: (pagina: string) => void
}

function Home({ onMudarPagina }: HomeProps) {
  const { processos } = useProcessos()

  const resumo = useMemo(() => {
    const total = processos.length
    const concluidos = processos.filter((p) =>
      isProcessoFinalizadoOuCancelado(p.status),
    ).length
    const ativos = Math.max(0, total - concluidos)
    const plantas = new Set(
      processos.map((p) => p.planta?.trim()).filter((p) => p && p !== 'Não informada'),
    ).size

    const fases = FASES_PIPEFY.map((fase) => {
      const paineis = calcularPaineisFase(fase, processos)
      const abertos = paineis.reduce((acc, p) => acc + p.abertos.length, 0)
      return {
        nome: fase.nome,
        desc: fase.descricao,
        icone: fase.icone,
        abertos,
      }
    })

    const totalAbertos = fases.reduce((acc, f) => acc + f.abertos, 0)

    return { total, concluidos, ativos, plantas, fases, totalAbertos }
  }, [processos])

  return (
    <main className="relative flex min-h-[calc(100vh-96px)] w-full overflow-hidden bg-white transition-colors duration-200 dark:bg-[#081C38]">
      {/* Painel azul Pibernat (Capa) */}
      <section
        className="
          relative z-10 flex w-[64%] flex-col justify-between
          bg-gradient-to-br from-[#07519A] via-[#064585] to-[#042F5C]
          px-[6%] py-10
          rounded-br-[32%_100%]
          shadow-[12px_5px_24px_rgba(7,81,154,0.28)]
          max-lg:w-full
          max-lg:rounded-br-[45%_16%]
          max-lg:px-6
          max-lg:py-8
        "
      >
        <div className="my-auto space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#BFDBFE]">
            Pibernat Logística • Torre Preventiva Eurofarma
          </div>

          <h1 className="flex flex-col text-[clamp(36px,4.5vw,56px)] font-extrabold leading-[1.05] tracking-[-1.5px] text-white">
            <span>Dashboard</span>
            <span className="text-[#91A9E6]">Importação</span>
          </h1>

          <p className="max-w-lg text-sm leading-relaxed text-blue-100/90">
            Torre preventiva organizada pelas mesmas fases do Pipefy, com foco no que
            está em aberto e pendente de preenchimento em cada etapa da importação.
          </p>

          {/* Resumo ao vivo */}
          <div className="grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onMudarPagina?.('Resumo')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                <Layers size={12} /> Total Base
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                {resumo.total}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onMudarPagina?.('Resumo')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                <Activity size={12} /> Em Andamento
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                {resumo.ativos}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onMudarPagina?.('Resumo')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                <CheckCircle2 size={12} /> Concluídos
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                {resumo.concluidos}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onMudarPagina?.('Resumo')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                <Building2 size={12} /> Plantas
              </div>
              <div className="mt-1 text-2xl font-bold tabular-nums text-white">
                {resumo.plantas}
              </div>
            </button>
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={() => onMudarPagina?.('Resumo')}
              className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#07519A] shadow-md transition hover:-translate-y-0.5 hover:bg-blue-50"
            >
              <LayoutDashboard size={16} />
              Ver Resumo das Fases
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <div className="mt-6 flex items-center gap-5 pt-4 text-xs text-blue-200/70">
          <img
            src="/images/pibernat_logo_white.svg"
            alt="Pibernat Logística"
            className="h-6 w-auto opacity-90"
          />
          <span className="h-4 w-px bg-white/20" />
          <img
            src="/images/eurofarma_oficial_white.svg"
            alt="Eurofarma"
            className="h-5 w-auto opacity-90"
          />
        </div>
      </section>

      {/* Painel direito: Acesso rápido às 7 fases do Pipefy */}
      <section className="flex w-[36%] flex-col justify-center bg-white px-7 py-8 transition-colors duration-200 dark:bg-[#081C38] max-lg:w-full">
        <div className="mx-auto w-full max-w-md space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-blue-200/60">
              Fases do Pipefy ({resumo.fases.length})
            </h2>
            <span className="text-xs font-semibold text-[#07519A] dark:text-[#60A5FA]">
              {resumo.totalAbertos} pendências
            </span>
          </div>

          <div className="space-y-2">
            {resumo.fases.map((fase) => {
              const Icon = fase.icone
              return (
                <button
                  key={fase.nome}
                  type="button"
                  onClick={() => onMudarPagina?.(fase.nome)}
                  className="group flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 px-3.5 py-2.5 text-left transition hover:-translate-y-0.5 hover:border-[#07519A]/40 hover:bg-blue-50/60 dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA] dark:hover:bg-[#14396B]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#07519A]/10 text-[#07519A] dark:bg-[#14396B] dark:text-[#60A5FA]">
                      <Icon size={16} />
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-slate-800 dark:text-white">
                        {fase.nome}
                      </div>
                      <div className="truncate text-[11px] text-slate-500 dark:text-blue-200/70">
                        {fase.desc}
                      </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        fase.abertos > 0
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {fase.abertos > 0 ? `${fase.abertos} abertos` : 'Em dia'}
                    </span>
                    <ArrowRight
                      size={14}
                      className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-[#07519A] dark:group-hover:text-white"
                    />
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </section>
    </main>
  )
}

export default Home
