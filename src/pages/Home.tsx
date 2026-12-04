import { useMemo } from 'react'
import {
  ChartNoAxesCombined,
  PackageCheck,
  Truck,
  Container,
  Warehouse,
  ArrowRight,
  Activity,
  CheckCircle2,
  Building2,
  Layers,
} from 'lucide-react'
import { useProcessos } from '../contexts/ProcessosContext'
import {
  calcularProcessos,
  calcularVencimentoArmazenagem,
  isProcessoFinalizadoOuCancelado,
} from '../utils/calcularStatus'
import { mockMetricas } from '../data/mockMetricas'
import { mockDesembaracoMetricas } from '../data/mockDesembaracoMetricas'
import { mockLogisticaMetricas } from '../data/mockLogisticaMetricas'
import { mockGestaoContainersMetricas } from '../data/mockGestaoContainersMetricas'
import { mockArmazenagemLeadTimeMetricas } from '../data/mockArmazenagemLeadTimeMetricas'

type HomeProps = {
  onMudarPagina?: (pagina: string) => void
}

function Home({ onMudarPagina }: HomeProps) {
  const { processos } = useProcessos()

  const kpis = useMemo(() => {
    const total = processos.length
    const concluidos = processos.filter((p) =>
      isProcessoFinalizadoOuCancelado(p.status),
    ).length
    const ativos = Math.max(0, total - concluidos)
    const plantas = new Set(
      processos.map((p) => p.planta?.trim()).filter((p) => p && p !== 'Não informada'),
    ).size

    const abertosIndicadores = mockMetricas
      .filter((m) => [0, 1, 2, 3].includes(m.id))
      .reduce(
        (acc, m) =>
          acc +
          calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal)
            .length,
        0,
      )

    const abertosDesembaraco = mockDesembaracoMetricas
      .filter((m) => [2, 3, 4, 5, 6, 7, 8, 9].includes(m.id))
      .reduce(
        (acc, m) =>
          acc +
          calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal)
            .length,
        0,
      )

    const abertosLogistica = mockLogisticaMetricas
      .filter((m) => [1].includes(m.id))
      .reduce(
        (acc, m) =>
          acc +
          calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal)
            .length,
        0,
      )

    const maritimos = processos.filter((p) => p.modal === 'Marítimo')
    const abertosContainers = mockGestaoContainersMetricas
      .filter((m) => [1].includes(m.id))
      .reduce(
        (acc, m) =>
          acc +
          calcularProcessos(maritimos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal)
            .length,
        0,
      )

    const abertosArmazenagem = mockArmazenagemLeadTimeMetricas.reduce((acc, m) => {
      if (m.titulo === 'VENCIMENTO DE ARMAZENAGEM') {
        return acc + calcularVencimentoArmazenagem(processos, m.slaPorModal).length
      }
      return (
        acc +
        calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal)
          .length
      )
    }, 0)

    return {
      total,
      concluidos,
      ativos,
      plantas,
      abertosIndicadores,
      abertosDesembaraco,
      abertosLogistica,
      abertosContainers,
      abertosArmazenagem,
    }
  }, [processos])

  const atalhos = [
    {
      nome: 'Indicadores',
      desc: 'Pré-embarque e documentos',
      icone: ChartNoAxesCombined,
      abertos: kpis.abertosIndicadores,
    },
    {
      nome: 'Desembaraço',
      desc: 'Chegada, DI, DANFE e liberação',
      icone: PackageCheck,
      abertos: kpis.abertosDesembaraco,
    },
    {
      nome: 'Logística e Entregas',
      desc: 'Trânsito internacional e rotas',
      icone: Truck,
      abertos: kpis.abertosLogistica,
    },
    {
      nome: 'Gestão de Containers',
      desc: 'Devolução de equipamentos',
      icone: Container,
      abertos: kpis.abertosContainers,
    },
    {
      nome: 'Armazenagem e Lead Time',
      desc: 'Recinto e tempo total',
      icone: Warehouse,
      abertos: kpis.abertosArmazenagem,
    },
  ]

  return (
    <main className="relative flex min-h-[calc(100vh-96px)] w-full overflow-hidden bg-white transition-colors duration-200 dark:bg-[#081C38]">
      {/* Painel azul Pibernat */}
      <section
        className="
          relative z-10 flex w-[68%] flex-col justify-between
          bg-gradient-to-br from-[#07519A] via-[#064585] to-[#042F5C]
          px-[7%] py-10
          rounded-br-[32%_100%]
          shadow-[12px_5px_24px_rgba(7,81,154,0.28)]
          max-md:w-full
          max-md:rounded-br-[45%_20%]
          max-md:px-6
          max-md:py-8
        "
      >
        <div className="my-auto space-y-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#BFDBFE]">
            Pibernat Logística • Torre de Controle Eurofarma
          </div>

          <h1 className="flex flex-col text-[clamp(36px,4.6vw,58px)] font-extrabold leading-[1.05] tracking-[-1.5px] text-white">
            <span>Dashboard</span>
            <span className="text-[#91A9E6]">Importação</span>
          </h1>

          <p className="max-w-lg text-sm leading-relaxed text-blue-100/90">
            Farol operacional em tempo real com monitoramento de SLAs por modal,
            etapas aduaneiras, devolução de containers e vencimento de armazenagem.
          </p>

          {/* Resumo ao vivo da Torre de Controle (clicável) */}
          <div className="grid max-w-2xl grid-cols-2 gap-2.5 sm:grid-cols-4">
            <button
              type="button"
              onClick={() => onMudarPagina?.('Desembaraço')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                <Layers size={12} /> Total Base
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-white">
                {kpis.total || '—'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onMudarPagina?.('Desembaraço')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                <Activity size={12} /> Em Andamento
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-white">
                {kpis.total ? kpis.ativos : '—'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onMudarPagina?.('Indicadores')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-200">
                <CheckCircle2 size={12} /> Concluídos
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-white">
                {kpis.total ? kpis.concluidos : '—'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onMudarPagina?.('Armazenagem e Lead Time')}
              className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
            >
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-blue-200">
                <Building2 size={12} /> Plantas
              </div>
              <div className="mt-1 text-xl font-extrabold tabular-nums text-white">
                {kpis.total ? kpis.plantas : '—'}
              </div>
            </button>
          </div>

          {onMudarPagina && (
            <div className="grid max-w-2xl grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2 lg:grid-cols-3">
              {atalhos.map((item) => {
                const Icon = item.icone
                return (
                  <button
                    key={item.nome}
                    onClick={() => onMudarPagina(item.nome)}
                    className="group flex flex-col justify-between gap-2 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/20"
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <div className="flex items-center gap-2 overflow-hidden">
                        <Icon size={15} className="shrink-0 text-[#91A9E6]" />
                        <span className="truncate text-xs font-semibold text-white">
                          {item.nome}
                        </span>
                      </div>
                      <ArrowRight size={13} className="shrink-0 text-white/60 transition group-hover:translate-x-0.5 group-hover:text-white" />
                    </div>

                    <div className="flex w-full items-center justify-between gap-2">
                      <span className="truncate text-[10px] text-blue-100/75">
                        {item.desc}
                      </span>
                      {kpis.total > 0 && (
                        <span
                          className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-bold tabular-nums ${
                            item.abertos > 0
                              ? 'bg-amber-400/25 text-amber-200'
                              : 'bg-emerald-400/25 text-emerald-200'
                          }`}
                        >
                          {item.abertos > 0 ? `${item.abertos} abertos` : 'Em dia'}
                        </span>
                      )}
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </div>

        <p className="mt-6 text-xs font-semibold tracking-wide text-blue-100/80">
          BI de Gerenciamento | Importação • Integrado em tempo real com BigQuery
        </p>
      </section>

      {/* Logos oficiais Eurofarma e Pibernat */}
      <section className="flex flex-1 flex-col items-center justify-center gap-10 px-6 max-md:hidden">
        <div className="flex flex-col items-center gap-10 rounded-3xl border border-slate-200/80 bg-white px-12 py-12 shadow-xl shadow-blue-950/10">
          <img
            src="/images/eurofarma_oficial.svg"
            alt="Eurofarma"
            className="block h-auto w-64 object-contain"
          />
          <div className="h-px w-48 bg-slate-200" />
          <img
            src="/images/pibernat_logo.svg"
            alt="Pibernat"
            className="block h-auto w-64 object-contain"
          />
        </div>
      </section>
    </main>
  )
}

export default Home
