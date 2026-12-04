import { useMemo, useState } from 'react'
import { ControleOperacional } from '../components/dashboard/ControleOperacional'
import { ResumoExecutivoPagina, type FiltroResumoPagina } from '../components/dashboard/ResumoExecutivoPagina'
import { SeletorEtapas } from '../components/dashboard/SeletorEtapas'
import { mockDesembaracoMetricas } from '../data/mockDesembaracoMetricas'
import { calcularProcessos, calcularProcessosHistorico } from '../utils/calcularStatus'
import { useProcessos } from '../contexts/ProcessosContext'

import type {
  ColunaTabela,
  ConfiguracaoControle,
  ProcessoImportacao,
} from '../types/controle'

const colunasDesembaraco: ColunaTabela[] = [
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

export function Desembaraco() {
  const { getProcessosDesembaraco } = useProcessos()
  const baseProcessos = getProcessosDesembaraco()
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
    return mockDesembaracoMetricas
      .filter((metrica) => [2, 3, 4, 5, 6, 7, 8, 9].includes(metrica.id))
      .map((metrica) => {
        let dadosFiltrados: ProcessoImportacao[] = baseProcessos

        if (metrica.id === 10) {
          dadosFiltrados = baseProcessos.filter(
            (processo) => processo.possui_li === false,
          )
        }
        if (metrica.id === 11) {
          dadosFiltrados = baseProcessos.filter(
            (processo) => processo.possui_li === true,
          )
        }

        const abertos = calcularProcessos(
          dadosFiltrados,
          metrica.dataInicio,
          metrica.dataFim,
          metrica.slaPorModal,
          metrica.calendarioPorModal,
        )
        const concluidos = calcularProcessosHistorico(
          dadosFiltrados,
          metrica.dataInicio,
          metrica.dataFim,
          metrica.slaPorModal,
          metrica.calendarioPorModal,
        )
        const configuracao: ConfiguracaoControle = {
          titulo: metrica.titulo,
          dataInicio: metrica.dataInicio,
          dataFim: metrica.dataFim,
          colunas: colunasDesembaraco,
          slaPorModal: metrica.slaPorModal,
          tipoPrazo:
            metrica.unidadePrazoPorModal.Aéreo === 'dias corridos'
              ? 'Dias corridos'
              : 'Dias úteis (seg-sex)',
        }
        return { id: metrica.id, titulo: metrica.titulo, abertos, concluidos, configuracao }
      })
  }, [baseProcessos])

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
          Desembaraço
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          Acompanhamento dos prazos de chegada, desembaraço aduaneiro
          e liberação dos processos de importação.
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
