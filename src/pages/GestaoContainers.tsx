import { useMemo } from 'react'
import { ControleOperacional } from '../components/dashboard/ControleOperacional'
import { mockGestaoContainersMetricas } from '../data/mockGestaoContainersMetricas'
import { calcularProcessos, calcularProcessosHistorico } from '../utils/calcularStatus'
import { useProcessos } from '../contexts/ProcessosContext'

import type {
  ColunaTabela,
  ConfiguracaoControle,
  ProcessoImportacao,
} from '../types/controle'

const colunasContainers: ColunaTabela[] = [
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

export function GestaoContainers() {
  const { getProcessosGestaoContainers } = useProcessos()
  const baseProcessos = getProcessosGestaoContainers()

  const paineis = useMemo(() => {
    return mockGestaoContainersMetricas
      .filter((metrica) => [1].includes(metrica.id))
      .map((metrica) => {
        let dadosFiltrados: ProcessoImportacao[] = baseProcessos

        if (metrica.id === 1) {
          dadosFiltrados = baseProcessos.filter(
            (processo) => processo.modal === 'Marítimo',
          )
        }
        if (metrica.id === 2) {
          dadosFiltrados = baseProcessos.filter(
            (processo) =>
              processo.modal === 'Marítimo' ||
              processo.modal === 'Rodoviário',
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
          colunas: colunasContainers,
          slaPorModal: metrica.slaPorModal,
          tipoPrazo: 'Dias úteis (seg-sex) • Marítimo',
        }
        return { id: metrica.id, titulo: metrica.titulo, abertos, concluidos, configuracao }
      })
  }, [baseProcessos])

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Gestão de Containers
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          Farol preventivo de devolução de containers marítimos após entrega na planta.
        </p>
      </div>

      {paineis.map((painel) => (
        <ControleOperacional
          key={painel.id}
          dados={painel.abertos}
          dadosHistorico={painel.concluidos}
          configuracao={painel.configuracao}
        />
      ))}
    </div>
  )
}
