import { useMemo, useState } from 'react'
import { ControleOperacional } from '../components/dashboard/ControleOperacional'
import { SeletorEtapas } from '../components/dashboard/SeletorEtapas'
import { mockArmazenagemLeadTimeMetricas } from '../data/mockArmazenagemLeadTimeMetricas'
import { calcularProcessos, calcularProcessosHistorico, calcularVencimentoArmazenagem } from '../utils/calcularStatus'
import { useProcessos } from '../contexts/ProcessosContext'

import type {
  ColunaTabela,
  ConfiguracaoControle,
  ProcessoImportacao,
} from '../types/controle'

const colunasArmazenagemLeadTime: ColunaTabela[] = [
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

export function ArmazenagemLeadTime() {
  const { getProcessosArmazenagem } = useProcessos()
  const baseProcessos = getProcessosArmazenagem()
  const [etapaSelecionada, setEtapaSelecionada] = useState<number | null>(null)

  const paineis = useMemo(() => {
    return mockArmazenagemLeadTimeMetricas.map((metrica) => {
      const dadosFiltrados: ProcessoImportacao[] = baseProcessos

      const abertos =
        metrica.titulo === 'VENCIMENTO DE ARMAZENAGEM'
          ? calcularVencimentoArmazenagem(dadosFiltrados, metrica.slaPorModal)
          : calcularProcessos(
              dadosFiltrados,
              metrica.dataInicio,
              metrica.dataFim,
              metrica.slaPorModal,
              metrica.calendarioPorModal,
            )

      const concluidos =
        metrica.titulo === 'VENCIMENTO DE ARMAZENAGEM'
          ? []
          : calcularProcessosHistorico(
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
        colunas: colunasArmazenagemLeadTime,
        slaPorModal: metrica.slaPorModal,
        tipoPrazo: 'Dias corridos',
      }

      return {
        id: metrica.id,
        titulo: metrica.titulo,
        abertos,
        concluidos,
        temHistorico: metrica.titulo !== 'VENCIMENTO DE ARMAZENAGEM',
        configuracao,
      }
    })
  }, [baseProcessos])

  const paineisVisiveis =
    etapaSelecionada !== null
      ? paineis.filter((p) => p.id === etapaSelecionada)
      : paineis

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Armazenagem e Lead Time
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          Farol preventivo de armazenagem nos recintos alfandegados e lead time em aberto.
        </p>
      </div>

      <SeletorEtapas
        etapas={paineis.map((p) => ({
          id: p.id,
          titulo: p.titulo,
          qtdAbertos: p.abertos.length,
        }))}
        etapaSelecionada={etapaSelecionada}
        onSelecionar={setEtapaSelecionada}
      />

      {paineisVisiveis.map((painel) => (
        <div key={painel.id} className="space-y-2">
          {painel.titulo === 'VENCIMENTO DE ARMAZENAGEM' && (
            <p className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs font-medium text-[#07519A] dark:border-[#1E4A7D] dark:bg-[#091F3D] dark:text-blue-200">
              <strong>Regra aplicada:</strong> Monitora apenas processos ativos com data de vencimento de armazenagem preenchida e sem saída do recinto registrada.
            </p>
          )}

          <ControleOperacional
            dados={painel.abertos}
            dadosHistorico={painel.temHistorico ? painel.concluidos : undefined}
            configuracao={painel.configuracao}
          />
        </div>
      ))}
    </div>
  )
}
