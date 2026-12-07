import { useMemo, useState } from 'react'
import { ControleOperacional } from '../components/dashboard/ControleOperacional'
import { SeletorEtapas } from '../components/dashboard/SeletorEtapas'
import { useProcessos } from '../contexts/ProcessosContext'
import {
  FASES_PIPEFY,
  calcularPaineisFase,
  type NomeFasePipefy,
} from '../data/pipefyFases'

type FasePipePageProps = {
  nomeFase: NomeFasePipefy
}

export function FasePipePage({ nomeFase }: FasePipePageProps) {
  const { processos } = useProcessos()
  const [etapaSelecionada, setEtapaSelecionada] = useState<number | null>(null)

  const fase = useMemo(
    () => FASES_PIPEFY.find((f) => f.nome === nomeFase) ?? FASES_PIPEFY[0],
    [nomeFase],
  )

  const paineis = useMemo(
    () => calcularPaineisFase(fase, processos),
    [fase, processos],
  )

  const paineisVisiveis =
    etapaSelecionada !== null && paineis[etapaSelecionada]
      ? [paineis[etapaSelecionada]]
      : paineis

  return (
    <div className="space-y-6">
      <div className="border-l-4 border-[#07519A] pl-4 dark:border-[#60A5FA]">
        <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          {fase.nome}
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-blue-200/80">
          {fase.descricao}
        </p>
      </div>

      <SeletorEtapas
        etapas={paineis.map((p, idx) => ({
          id: idx,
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
