import { useMemo, useState } from 'react'
import { ControleOperacional } from '../components/dashboard/ControleOperacional'
import { ResumoExecutivoPagina, type FiltroResumoPagina } from '../components/dashboard/ResumoExecutivoPagina'
import { SeletorEtapas } from '../components/dashboard/SeletorEtapas'
import { mockMetricas } from '../data/mockMetricas'
import { calcularProcessos, calcularProcessosHistorico } from '../utils/calcularStatus'
import { useProcessos } from '../contexts/ProcessosContext'

import type {
  ColunaTabela,
  ConfiguracaoControle,
} from '../types/controle'

const colunasIndicadores: ColunaTabela[] = [
  { chave: 'status', titulo: 'Status' },
  { chave: 'referencia_cliente', titulo: 'Referência' },
  { chave: 'numero_processo', titulo: 'Processo' },
  { chave: 'responsavel', titulo: 'Responsável' },
  { chave: 'planta', titulo: 'Planta' },
  { chave: 'categoria', titulo: 'Categoria' },
  { chave: 'exportador', titulo: 'Exportador' },
  { chave: 'modal', titulo: 'Modal' },
  { chave: 'horas', titulo: 'Horas' },
  { chave: 'dias', titulo: 'Dias' },
  { chave: 'farol', titulo: 'Farol' },
]

export function Indicadores() {
  const { getProcessosIndicadores } = useProcessos()
  const listaProcessos = getProcessosIndicadores()
  const [filtroResumo, setFiltroResumo] = useState<FiltroResumoPagina>('todos')
  const [plantaFiltro, setPlantaFiltro] = useState('')
  const [modalFiltro, setModalFiltro] = useState('')
  const [situacaoFiltro, setSituacaoFiltro] = useState('')
  const [etapaSelecionada, setEtapaSelecionada] = useState<number | null>(null)

  function handleMudarFiltro(
    filtro: FiltroResumoPagina,
    valor?: { planta?: string; modal?: string; situacao?: string },
  ) {
    setFiltroResumo(filtro)
    setPlantaFiltro(filtro === 'planta_principal' && valor?.planta ? valor.planta : '')
    setModalFiltro(filtro === 'modal' && valor?.modal ? valor.modal : '')
    setSituacaoFiltro(filtro === 'situacao' && valor?.situacao ? valor.situacao : '')
  }

  const paineis = useMemo(() => {
    return mockMetricas
      .filter((metrica) => [0, 1, 2, 3].includes(metrica.id))
      .map((metrica) => {
        const abertos = calcularProcessos(
          listaProcessos,
          metrica.dataInicio,
          metrica.dataFim,
          metrica.slaPorModal,
          metrica.calendarioPorModal,
        )
        const concluidos = calcularProcessosHistorico(
          listaProcessos,
          metrica.dataInicio,
          metrica.dataFim,
          metrica.slaPorModal,
          metrica.calendarioPorModal,
        )
        const configuracao: ConfiguracaoControle = {
          titulo: metrica.titulo,
          dataInicio: metrica.dataInicio,
          dataFim: metrica.dataFim,
          colunas: colunasIndicadores,
          slaPorModal: metrica.slaPorModal,
          tipoPrazo:
            metrica.unidadePrazoPorModal.Marítimo === 'dias corridos' &&
            metrica.unidadePrazoPorModal.Aéreo === 'dias úteis'
              ? 'Aéreo/Rod: Dias úteis • Marítimo: Dias corridos'
              : metrica.unidadePrazoPorModal.Aéreo === 'dias corridos'
              ? 'Dias corridos'
              : 'Dias úteis (seg-sex)',
        }
        return { id: metrica.id, titulo: metrica.titulo, abertos, concluidos, configuracao }
      })
  }, [listaProcessos])

  const paineisPorFiltro =
    filtroResumo === 'em_aberto'
      ? paineis.filter((p) => p.abertos.length > 0)
      : paineis

  const paineisVisiveis =
    etapaSelecionada !== null
      ? paineisPorFiltro.filter((p) => p.id === etapaSelecionada)
      : paineisPorFiltro

  const modoExterno =
    filtroResumo === 'concluidos'
      ? 'historico'
      : filtroResumo === 'em_aberto'
      ? 'aberto'
      : null

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Indicadores Operacionais
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          Acompanhamento dos prazos e SLAs dos processos de importação.
        </p>
      </div>

      <ResumoExecutivoPagina
        metricas={paineis}
        filtroAtivo={filtroResumo}
        onMudarFiltro={handleMudarFiltro}
      />

      <SeletorEtapas
        etapas={paineisPorFiltro.map((p) => ({
          id: p.id,
          titulo: p.titulo,
          qtdAbertos: p.abertos.length,
        }))}
        etapaSelecionada={etapaSelecionada}
        onSelecionar={setEtapaSelecionada}
      />

      {paineisVisiveis.length === 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center text-sm font-medium text-emerald-800 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300">
          Nenhuma pendência em aberto nestas etapas — todos os processos já foram concluídos!
        </div>
      )}

      {paineisVisiveis.map((painel) => (
        <ControleOperacional
          key={painel.id}
          dados={painel.abertos}
          dadosHistorico={painel.concluidos}
          configuracao={painel.configuracao}
          modoExterno={modoExterno}
          plantaExterna={plantaFiltro}
          modalExterno={modalFiltro}
          situacaoExterna={situacaoFiltro}
        />
      ))}
    </div>
  )
}
