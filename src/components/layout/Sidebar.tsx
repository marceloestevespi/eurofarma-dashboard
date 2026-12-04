import {
  LayoutDashboard,
  ChartNoAxesCombined,
  PackageCheck,
  Truck,
  Container,
  Warehouse,
  ArrowLeft,
} from 'lucide-react'
import { useMemo } from 'react'
import { useProcessos } from '../../contexts/ProcessosContext'
import {
  calcularProcessos,
  calcularVencimentoArmazenagem,
} from '../../utils/calcularStatus'
import { mockMetricas } from '../../data/mockMetricas'
import { mockDesembaracoMetricas } from '../../data/mockDesembaracoMetricas'
import { mockLogisticaMetricas } from '../../data/mockLogisticaMetricas'
import { mockGestaoContainersMetricas } from '../../data/mockGestaoContainersMetricas'
import { mockArmazenagemLeadTimeMetricas } from '../../data/mockArmazenagemLeadTimeMetricas'

type SidebarProps = {
  paginaAtiva: string
  onMudarPagina: (pagina: string) => void
}

export function Sidebar({ paginaAtiva, onMudarPagina }: SidebarProps) {
  const { processos } = useProcessos()

  const contagens = useMemo(() => {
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
      Indicadores: abertosIndicadores,
      Desembaraço: abertosDesembaraco,
      'Logística e Entregas': abertosLogistica,
      'Gestão de Containers': abertosContainers,
      'Armazenagem e Lead Time': abertosArmazenagem,
    } as Record<string, number>
  }, [processos])

  const secoes = [
    {
      titulo: 'INÍCIO',
      itens: [{ nome: 'Visão Geral', icone: LayoutDashboard }],
    },
    {
      titulo: 'PRÉ-EMBARQUE',
      itens: [{ nome: 'Indicadores', icone: ChartNoAxesCombined }],
    },
    {
      titulo: 'ADUANA & LOGÍSTICA',
      itens: [
        { nome: 'Desembaraço', icone: PackageCheck },
        { nome: 'Logística e Entregas', icone: Truck },
      ],
    },
    {
      titulo: 'TERMINAIS & PRAZOS',
      itens: [
        { nome: 'Gestão de Containers', icone: Container },
        { nome: 'Armazenagem e Lead Time', icone: Warehouse },
      ],
    },
  ]

  return (
    <aside className="flex w-60 shrink-0 flex-col border-r border-[#163A66] bg-[#08182E] text-white">
      {/* Dual Branding Stack (Padrão Gerdau) */}
      <div className="border-b border-white/10 px-5 py-4">
        <img
          src="/images/pibernat_logo_white.svg"
          alt="Pibernat"
          className="h-6 w-auto object-contain"
        />
        <div className="mt-2 flex items-center gap-2">
          <span className="text-[11px] font-bold tracking-wider text-[#F5B800]">
            EUROFARMA
          </span>
          <span className="text-[10px] text-white/40">|</span>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/80">
            IMPORTAÇÃO
          </span>
        </div>

        <button
          type="button"
          onClick={() => onMudarPagina('Home')}
          className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-blue-100 transition hover:border-white/30 hover:bg-white/10 hover:text-white"
        >
          <ArrowLeft size={13} />
          Voltar para a Capa
        </button>
      </div>

      {/* Navegação agrupada */}
      <nav className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {secoes.map((secao) => (
          <div key={secao.titulo}>
            <p className="mb-1.5 px-3 text-[10px] font-bold uppercase tracking-widest text-blue-300/50">
              {secao.titulo}
            </p>
            <div className="space-y-1">
              {secao.itens.map((item) => {
                const Icon = item.icone
                const ativo = paginaAtiva === item.nome
                const badge = contagens[item.nome]

                return (
                  <button
                    key={item.nome}
                    type="button"
                    onClick={() => onMudarPagina(item.nome)}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition ${
                      ativo
                        ? 'bg-[#F5B800] font-bold text-[#08182E] shadow-xs'
                        : 'text-blue-100/80 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon size={15} className="shrink-0" />
                      <span className="truncate">{item.nome}</span>
                    </span>

                    {typeof badge === 'number' && badge > 0 && (
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums ${
                          ativo
                            ? 'bg-[#08182E]/15 text-[#08182E]'
                            : 'bg-amber-400/20 text-amber-300'
                        }`}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Rodapé */}
      <div className="border-t border-white/10 px-5 py-3 text-[10px] text-blue-200/50">
        Torre de Controle • BigQuery Live
      </div>
    </aside>
  )
}
