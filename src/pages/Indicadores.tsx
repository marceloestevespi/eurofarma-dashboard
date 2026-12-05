import { useMemo, useState } from 'react'
import { ControleOperacional } from '../components/dashboard/ControleOperacional'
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
  const [etapaSelecionada, setEtapaSelecionada] = useState<number | null>(null)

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

  const paineisVisiveis =
    etapaSelecionada !== null
      ? paineis.filter((p) => p.id === etapaSelecionada)
      : paineis

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Indicadores Operacionais
        </h1>

        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          Farol preventivo das etapas de pré-embarque e documentação (processos em aberto).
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
