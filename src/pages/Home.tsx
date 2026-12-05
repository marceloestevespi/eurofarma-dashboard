import { useMemo, useState } from 'react'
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
  Search,
  AlertTriangle,
  Clock,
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
import { ProcessoDetalhesModal } from '../components/dashboard/ProcessoDetalhesModal'
import type { ProcessoComPrazo, ProcessoImportacao } from '../types/controle'

type HomeProps = {
  onMudarPagina?: (pagina: string) => void
}

type EtapaPipe = {
  id: string
  titulo: string
  dataInicio: keyof ProcessoImportacao
  dataFim: keyof ProcessoImportacao
  abertos: ProcessoComPrazo[]
  atrasados: number
}

type ColunaPipe = {
  pagina: string
  titulo: string
  subtitulo: string
  icone: typeof ChartNoAxesCombined
  etapas: EtapaPipe[]
  totalAbertos: number
  totalAtrasos: number
}

const pesoFarol: Record<string, number> = {
  Atraso: 4,
  Alerta: 3,
  Atenção: 2,
  'Dentro do Prazo': 1,
  Pendente: 0,
}

const corBadgeFarol: Record<string, string> = {
  Atraso: 'bg-red-500/15 text-red-600 border-red-500/30 dark:text-red-300',
  Alerta: 'bg-orange-500/15 text-orange-600 border-orange-500/30 dark:text-orange-300',
  Atenção: 'bg-amber-500/15 text-amber-700 border-amber-500/30 dark:text-amber-300',
  'Dentro do Prazo': 'bg-emerald-500/15 text-emerald-700 border-emerald-500/30 dark:text-emerald-300',
  Pendente: 'bg-slate-500/15 text-slate-600 border-slate-500/30 dark:text-slate-300',
}

function ordenarUrgencia(lista: ProcessoComPrazo[]): ProcessoComPrazo[] {
  return [...lista].sort((a, b) => {
    const diffFarol = (pesoFarol[b.farol] ?? 0) - (pesoFarol[a.farol] ?? 0)
    if (diffFarol !== 0) return diffFarol
    return (b.dias ?? 0) - (a.dias ?? 0)
  })
}

function Home({ onMudarPagina }: HomeProps) {
  const { processos } = useProcessos()
  const [modalFiltro, setModalFiltro] = useState<'Todos' | 'Aéreo' | 'Marítimo' | 'Rodoviário'>('Todos')
  const [busca, setBusca] = useState('')
  const [processoSelecionado, setProcessoSelecionado] = useState<{
    processo: ProcessoComPrazo
    dataInicio: keyof ProcessoImportacao
    dataFim: keyof ProcessoImportacao
  } | null>(null)

  const processosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return processos.filter((p) => {
      if (modalFiltro !== 'Todos' && p.modal !== modalFiltro) return false
      if (!termo) return true
      return (
        p.referencia_cliente?.toLowerCase().includes(termo) ||
        p.numero_processo?.toLowerCase().includes(termo) ||
        p.planta?.toLowerCase().includes(termo) ||
        p.exportador?.toLowerCase().includes(termo)
      )
    })
  }, [processos, modalFiltro, busca])

  const kpis = useMemo(() => {
    const total = processosFiltrados.length
    const concluidos = processosFiltrados.filter((p) =>
      isProcessoFinalizadoOuCancelado(p.status),
    ).length
    const ativos = Math.max(0, total - concluidos)
    const plantas = new Set(
      processosFiltrados.map((p) => p.planta?.trim()).filter((p) => p && p !== 'Não informada'),
    ).size

    return { total, concluidos, ativos, plantas }
  }, [processosFiltrados])

  const colunasPipe: ColunaPipe[] = useMemo(() => {
    const montarEtapa = (
      id: string,
      titulo: string,
      dataInicio: keyof ProcessoImportacao,
      dataFim: keyof ProcessoImportacao,
      lista: ProcessoComPrazo[],
    ): EtapaPipe => {
      const ordenados = ordenarUrgencia(lista)
      const atrasados = ordenados.filter((p) => p.farol === 'Atraso').length
      return { id, titulo, dataInicio, dataFim, abertos: ordenados, atrasados }
    }

    const etapasPre = mockMetricas
      .filter((m) => [0, 1, 2, 3].includes(m.id))
      .map((m) =>
        montarEtapa(
          `pre-${m.id}`,
          m.titulo,
          m.dataInicio,
          m.dataFim,
          calcularProcessos(
            processosFiltrados,
            m.dataInicio,
            m.dataFim,
            m.slaPorModal,
            m.calendarioPorModal,
          ),
        ),
      )

    const etapasDesembaraco = mockDesembaracoMetricas
      .filter((m) => [2, 3, 4, 5, 6, 7, 8, 9].includes(m.id))
      .map((m) =>
        montarEtapa(
          `des-${m.id}`,
          m.titulo,
          m.dataInicio,
          m.dataFim,
          calcularProcessos(
            processosFiltrados,
            m.dataInicio,
            m.dataFim,
            m.slaPorModal,
            m.calendarioPorModal,
          ),
        ),
      )

    const etapasEntregas = mockLogisticaMetricas
      .filter((m) => [1].includes(m.id))
      .map((m) =>
        montarEtapa(
          `ent-${m.id}`,
          m.titulo,
          m.dataInicio,
          m.dataFim,
          calcularProcessos(
            processosFiltrados,
            m.dataInicio,
            m.dataFim,
            m.slaPorModal,
            m.calendarioPorModal,
          ),
        ),
      )

    const maritimos = processosFiltrados.filter((p) => p.modal === 'Marítimo')
    const etapasContainers = mockGestaoContainersMetricas
      .filter((m) => [1].includes(m.id))
      .map((m) =>
        montarEtapa(
          `cnt-${m.id}`,
          m.titulo,
          m.dataInicio,
          m.dataFim,
          calcularProcessos(
            maritimos,
            m.dataInicio,
            m.dataFim,
            m.slaPorModal,
            m.calendarioPorModal,
          ),
        ),
      )

    const etapasArmazenagem = mockArmazenagemLeadTimeMetricas.map((m) => {
      const lista =
        m.titulo === 'VENCIMENTO DE ARMAZENAGEM'
          ? calcularVencimentoArmazenagem(processosFiltrados, m.slaPorModal)
          : calcularProcessos(
              processosFiltrados,
              m.dataInicio,
              m.dataFim,
              m.slaPorModal,
              m.calendarioPorModal,
            )
      return montarEtapa(`arm-${m.id}`, m.titulo, m.dataInicio, m.dataFim, lista)
    })

    const criarColuna = (
      pagina: string,
      titulo: string,
      subtitulo: string,
      icone: typeof ChartNoAxesCombined,
      etapas: EtapaPipe[],
    ): ColunaPipe => ({
      pagina,
      titulo,
      subtitulo,
      icone,
      etapas,
      totalAbertos: etapas.reduce((acc, e) => acc + e.abertos.length, 0),
      totalAtrasos: etapas.reduce((acc, e) => acc + e.atrasados, 0),
    })

    return [
      criarColuna('Indicadores', '1. Pré-Embarque', 'Coleta, docs e conhecimento', ChartNoAxesCombined, etapasPre),
      criarColuna('Desembaraço', '2. Desembaraço', 'Presença, DI, DANFE e CI', PackageCheck, etapasDesembaraco),
      criarColuna('Logística e Entregas', '3. Entregas', 'Trânsito e chegada na planta', Truck, etapasEntregas),
      criarColuna('Gestão de Containers', '4. Containers', 'Desova e devolução de vazio', Container, etapasContainers),
      criarColuna('Armazenagem e Lead Time', '5. Armazenagem', 'Recinto e lead time total', Warehouse, etapasArmazenagem),
    ]
  }, [processosFiltrados])

  const totalPendenciasTorre = useMemo(
    () => colunasPipe.reduce((acc, c) => acc + c.totalAbertos, 0),
    [colunasPipe],
  )

  return (
    <div className="space-y-6">
      {/* Cabeçalho da Torre de Controle */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
                Torre de Controle • Fluxo Operacional
              </h1>
              <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-bold text-[#07519A] dark:bg-[#14396B] dark:text-blue-200">
                Estilo Pipefy • Em Aberto
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
              Acompanhamento preventivo por fase do processo. Clique em qualquer card para ver detalhes ou abra a tabela completa da etapa.
            </p>
          </div>

          {/* Filtros rápidos da Torre */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={busca}
                onChange={(e) => setBusca(e.target.value)}
                placeholder="Buscar ref, EASY ou planta..."
                className="w-56 rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-8 text-xs text-slate-800 placeholder-slate-400 outline-none focus:border-[#07519A] dark:border-[#1E4A7D] dark:bg-[#081C38] dark:text-white dark:placeholder-blue-200/40"
              />
            </div>

            <div className="flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5 dark:border-[#1E4A7D] dark:bg-[#081C38]">
              {(['Todos', 'Aéreo', 'Marítimo', 'Rodoviário'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setModalFiltro(m)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium transition ${
                    modalFiltro === m
                      ? 'bg-[#07519A] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-[#07519A] dark:text-blue-100/75 dark:hover:text-white'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* 4 cards de resumo rápido */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
              <Layers size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
              Total Base
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {kpis.total}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
              <Activity size={13} className="text-amber-500" />
              Em Andamento
            </div>
            <div className="mt-1 flex items-baseline gap-2">
              <span className="text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
                {kpis.ativos}
              </span>
              <span className="text-[11px] font-medium text-amber-600 dark:text-amber-300">
                {totalPendenciasTorre} pendências nas etapas
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
              <CheckCircle2 size={13} className="text-emerald-500" />
              Concluídos
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {kpis.concluidos}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
            <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-blue-200/70">
              <Building2 size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
              Plantas Ativas
            </div>
            <div className="mt-1 text-2xl font-bold tabular-nums text-slate-900 dark:text-white">
              {kpis.plantas}
            </div>
          </div>
        </div>
      </div>

      {/* Colunas estilo Pipefy por fase da operação */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
        {colunasPipe.map((coluna) => {
          const Icon = coluna.icone
          return (
            <section
              key={coluna.pagina}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white/95 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]/95"
            >
              {/* Cabeçalho da coluna (Pipe) */}
              <div className="border-b border-slate-200/80 p-3.5 dark:border-[#1B4478]">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#07519A]/10 text-[#07519A] dark:bg-[#14396B] dark:text-[#60A5FA]">
                      <Icon size={16} />
                    </div>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                        {coluna.titulo}
                      </h2>
                      <p className="text-[11px] text-slate-500 dark:text-blue-200/70">
                        {coluna.subtitulo}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                        coluna.totalAbertos > 0
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {coluna.totalAbertos > 0 ? `${coluna.totalAbertos} abertos` : 'Em dia'}
                    </span>

                    {coluna.totalAtrasos > 0 && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-red-500/15 px-2 py-0.5 text-[11px] font-bold tabular-nums text-red-600 dark:text-red-300">
                        <AlertTriangle size={10} />
                        {coluna.totalAtrasos} atraso{coluna.totalAtrasos > 1 ? 's' : ''}
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onMudarPagina?.(coluna.pagina)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold text-[#07519A] transition hover:bg-blue-50 dark:text-[#93C5FD] dark:hover:bg-[#14396B]"
                  >
                    Tabela
                    <ArrowRight size={12} />
                  </button>
                </div>
              </div>

              {/* Cards das etapas dentro da coluna */}
              <div className="flex-1 space-y-3 p-3">
                {coluna.etapas.map((etapa) => {
                  const preview = etapa.abertos.slice(0, 3)
                  const restantes = Math.max(0, etapa.abertos.length - preview.length)

                  return (
                    <div
                      key={etapa.id}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 transition hover:border-[#07519A]/40 dark:border-[#1E4A7D] dark:bg-[#091F3D]"
                    >
                      <button
                        type="button"
                        onClick={() => onMudarPagina?.(coluna.pagina)}
                        className="flex w-full items-start justify-between gap-2 text-left"
                      >
                        <span className="text-xs font-bold leading-snug text-slate-800 hover:text-[#07519A] dark:text-white dark:hover:text-[#93C5FD]">
                          {etapa.titulo}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums ${
                            etapa.abertos.length > 0
                              ? etapa.atrasados > 0
                                ? 'bg-red-500/15 text-red-600 dark:text-red-300'
                                : 'bg-blue-500/15 text-[#07519A] dark:text-blue-300'
                              : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                          }`}
                        >
                          {etapa.abertos.length > 0 ? etapa.abertos.length : 'OK'}
                        </span>
                      </button>

                      {preview.length > 0 ? (
                        <div className="mt-2.5 space-y-1.5">
                          {preview.map((proc, idx) => (
                            <button
                              key={`${etapa.id}-${proc.numero_processo}-${idx}`}
                              type="button"
                              onClick={() =>
                                setProcessoSelecionado({
                                  processo: proc,
                                  dataInicio: etapa.dataInicio,
                                  dataFim: etapa.dataFim,
                                })
                              }
                              className="flex w-full flex-col gap-1 rounded-lg border border-slate-200/80 bg-white p-2 text-left transition hover:border-[#07519A] hover:shadow-2xs dark:border-[#163A66] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]"
                            >
                              <div className="flex items-center justify-between gap-1.5">
                                <span className="truncate text-[11px] font-bold text-slate-900 dark:text-white">
                                  {proc.referencia_cliente || proc.numero_processo}
                                </span>
                                <span
                                  className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-bold ${
                                    corBadgeFarol[proc.farol] || corBadgeFarol.Pendente
                                  }`}
                                >
                                  {proc.farol}
                                </span>
                              </div>

                              <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-blue-200/75">
                                <span className="truncate">{proc.numero_processo}</span>
                                <span className="inline-flex shrink-0 items-center gap-0.5 font-semibold tabular-nums">
                                  <Clock size={10} />
                                  {proc.dias}d
                                </span>
                              </div>

                              <div className="truncate text-[10px] text-slate-400 dark:text-blue-200/60">
                                {proc.planta} • {proc.modal}
                              </div>
                            </button>
                          ))}

                          {restantes > 0 && (
                            <button
                              type="button"
                              onClick={() => onMudarPagina?.(coluna.pagina)}
                              className="w-full pt-1 text-center text-[11px] font-semibold text-[#07519A] hover:underline dark:text-[#93C5FD]"
                            >
                              + {restantes} processo{restantes > 1 ? 's' : ''} na tabela →
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="mt-2 text-[11px] text-slate-400 dark:text-blue-200/50">
                          Sem pendências em aberto nesta etapa.
                        </p>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>

      {/* Modal de detalhes ao clicar em qualquer card do Pipefy */}
      <ProcessoDetalhesModal
        processo={processoSelecionado?.processo ?? null}
        dataInicio={processoSelecionado?.dataInicio}
        dataFim={processoSelecionado?.dataFim}
        onFechar={() => setProcessoSelecionado(null)}
      />
    </div>
  )
}

export default Home
