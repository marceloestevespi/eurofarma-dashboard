import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  AlertTriangle,
  Clock,
  Sparkles,
  TrendingUp,
  X,
  Table2,
  Plane,
  Ship,
  Truck,
  Building2,
} from 'lucide-react'
import type { ColunaTabela, ProcessoComPrazo } from '../../types/controle'
import { TabelaProcessos } from './TabelaProcessos'
import { ProcessoDetalhesModal } from './ProcessoDetalhesModal'

export type ResumoMetricaItem = {
  titulo: string
  abertos: ProcessoComPrazo[]
  concluidos: ProcessoComPrazo[]
}

export type FiltroResumoPagina =
  | 'todos'
  | 'concluidos'
  | 'em_aberto'
  | 'planta_principal'
  | 'modal'
  | 'situacao'

type ProcessoComEtapa = ProcessoComPrazo & {
  etapa_resumo: string
}

type ResumoExecutivoPaginaProps = {
  metricas: ResumoMetricaItem[]
  filtroAtivo: FiltroResumoPagina
  onMudarFiltro: (
    filtro: FiltroResumoPagina,
    valorFiltro?: { planta?: string; modal?: string; situacao?: string },
  ) => void
}

function calcularMediana(valores: number[]): number | null {
  if (valores.length === 0) return null
  const ordenados = [...valores].sort((a, b) => a - b)
  const meio = Math.floor(ordenados.length / 2)
  if (ordenados.length % 2 === 0) {
    return (ordenados[meio - 1] + ordenados[meio]) / 2
  }
  return ordenados[meio]
}

const colunasConsolidado: ColunaTabela[] = [
  { chave: 'etapa_resumo' as keyof ProcessoComPrazo, titulo: 'Etapa / Métrica' },
  { chave: 'dias', titulo: 'Dias' },
  { chave: 'farol', titulo: 'Farol' },
]

function IconePorModal({ modal }: { modal: string }) {
  const m = modal.toLowerCase()
  if (m.includes('aér') || m.includes('aer')) return <Plane size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
  if (m.includes('mar')) return <Ship size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
  return <Truck size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
}

export function ResumoExecutivoPagina({
  metricas,
  filtroAtivo,
  onMudarFiltro,
}: ResumoExecutivoPaginaProps) {
  const [painelTabelaAberto, setPainelTabelaAberto] = useState<
    'em_aberto' | 'concluidos' | 'tempo' | 'planta_principal' | 'modal' | 'situacao' | null
  >(null)
  const [valorSelecionado, setValorSelecionado] = useState<{
    planta?: string
    modal?: string
    situacao?: string
  }>({})
  const [processoSelecionado, setProcessoSelecionado] =
    useState<ProcessoComPrazo | null>(null)

  const resumo = useMemo(() => {
    const abertosComEtapa: ProcessoComEtapa[] = metricas.flatMap((m) =>
      m.abertos.map((p) => ({ ...p, etapa_resumo: m.titulo })),
    )
    const concluidosComEtapa: ProcessoComEtapa[] = metricas.flatMap((m) =>
      m.concluidos.map((p) => ({ ...p, etapa_resumo: m.titulo })),
    )

    const totalAbertos = abertosComEtapa.length
    const atrasadosAbertos = abertosComEtapa.filter((p) => p.farol === 'Atraso').length
    const alertaAbertos = abertosComEtapa.filter(
      (p) => p.farol === 'Atenção' || p.farol === 'Alerta',
    ).length

    const totalConcluidos = concluidosComEtapa.length
    const noPrazoConcluidos = concluidosComEtapa.filter(
      (p) => p.farol === 'Dentro do Prazo',
    ).length
    const taxaSla =
      totalConcluidos > 0
        ? Math.round((noPrazoConcluidos / totalConcluidos) * 100)
        : null

    const diasValidos = concluidosComEtapa
      .map((p) => Number(p.dias))
      .filter((d) => !Number.isNaN(d) && d > 0 && d <= 365)
    const medianaDias = calcularMediana(diasValidos)
    const mediaDias =
      diasValidos.length > 0
        ? diasValidos.reduce((acc, d) => acc + d, 0) / diasValidos.length
        : null
    const tempoMedioTexto =
      mediaDias !== null
        ? mediaDias < 1
          ? `${Math.round(mediaDias * 24)}h`
          : `${mediaDias.toFixed(1)}d`
        : '—'
    const medianaTexto =
      medianaDias !== null
        ? medianaDias < 1
          ? `${Math.round(medianaDias * 24)}h`
          : `${medianaDias.toFixed(1)}d`
        : null

    // Desempenho por Modal (sobre concluídos, ou abertos se não houver concluídos)
    const baseModalAnalise =
      concluidosComEtapa.length > 0 ? concluidosComEtapa : abertosComEtapa
    const mapaModalStats = new Map<string, { total: number; noPrazo: number }>()
    for (const p of baseModalAnalise) {
      const m = p.modal?.trim()
      if (!m || m === 'Não informado') continue
      const atual = mapaModalStats.get(m) ?? { total: 0, noPrazo: 0 }
      atual.total += 1
      if (p.farol === 'Dentro do Prazo') atual.noPrazo += 1
      mapaModalStats.set(m, atual)
    }
    const desempenhoPorModal = [...mapaModalStats.entries()]
      .map(([modal, st]) => ({
        modal,
        total: st.total,
        noPrazo: st.noPrazo,
        pct: st.total > 0 ? Math.round((st.noPrazo / st.total) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total)

    // Desempenho por Planta (top 4)
    const mapaPlantas = new Map<string, { total: number; noPrazo: number }>()
    const baseAnalise =
      abertosComEtapa.length > 0 ? abertosComEtapa : concluidosComEtapa
    for (const p of baseAnalise) {
      const planta = p.planta?.trim()
      if (planta && planta !== 'Não informada') {
        const atual = mapaPlantas.get(planta) ?? { total: 0, noPrazo: 0 }
        atual.total += 1
        if (p.farol === 'Dentro do Prazo') atual.noPrazo += 1
        mapaPlantas.set(planta, atual)
      }
    }
    const topPlantas = [...mapaPlantas.entries()]
      .map(([nome, st]) => ({
        nome,
        nomeCurto: nome.replace(/\(\d+-\d+\)/g, '').trim(),
        total: st.total,
        noPrazo: st.noPrazo,
        pctVolume:
          baseAnalise.length > 0
            ? Math.round((st.total / baseAnalise.length) * 100)
            : 0,
      }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 4)

    const plantaDestaque = topPlantas[0]
      ? { nome: topPlantas[0].nome, qtd: topPlantas[0].total }
      : null

    // Etapa com mais pendências em aberto
    const etapaMaisCritica = [...metricas]
      .filter((m) => m.abertos.length > 0)
      .sort((a, b) => b.abertos.length - a.abertos.length)[0]

    const insights: { cor: 'emerald' | 'red' | 'blue'; texto: string }[] = []
    if (taxaSla !== null) {
      insights.push({
        cor: taxaSla >= 75 ? 'emerald' : 'blue',
        texto: `${taxaSla}% das ${totalConcluidos} entregas concluídas cumpriram o SLA.`,
      })
    }
    if (totalAbertos === 0) {
      insights.push({
        cor: 'emerald',
        texto: 'Nenhuma pendência em aberto agora — operação 100% em dia.',
      })
    } else if (etapaMaisCritica) {
      insights.push({
        cor: atrasadosAbertos > 0 ? 'red' : 'blue',
        texto: `Maior concentração em aberto: ${etapaMaisCritica.titulo} (${etapaMaisCritica.abertos.length}).`,
      })
    }
    if (topPlantas[0]) {
      insights.push({
        cor: 'blue',
        texto: `${topPlantas[0].nomeCurto} representa ${topPlantas[0].pctVolume}% do volume atual.`,
      })
    }

    return {
      abertosComEtapa,
      concluidosComEtapa,
      totalAbertos,
      atrasadosAbertos,
      alertaAbertos,
      totalConcluidos,
      taxaSla,
      tempoMedioTexto,
      medianaTexto,
      qtdTempoValido: diasValidos.length,
      plantaDestaque,
      desempenhoPorModal,
      topPlantas,
      insights,
    }
  }, [metricas])

  const dadosTabelaConsolidada = useMemo(() => {
    if (!painelTabelaAberto) return []
    if (painelTabelaAberto === 'em_aberto') return resumo.abertosComEtapa
    if (painelTabelaAberto === 'concluidos' || painelTabelaAberto === 'tempo') {
      return resumo.concluidosComEtapa
    }
    const base =
      resumo.abertosComEtapa.length > 0
        ? resumo.abertosComEtapa
        : resumo.concluidosComEtapa
    if (painelTabelaAberto === 'planta_principal') {
      const alvoPlanta = valorSelecionado.planta || resumo.plantaDestaque?.nome
      return alvoPlanta ? base.filter((p) => p.planta?.trim() === alvoPlanta) : []
    }
    if (painelTabelaAberto === 'modal' && valorSelecionado.modal) {
      return base.filter((p) => p.modal?.trim() === valorSelecionado.modal)
    }
    if (painelTabelaAberto === 'situacao' && valorSelecionado.situacao) {
      const mapa: Record<string, string> = {
        Prazo: 'Dentro do Prazo',
        Atencao: 'Atenção',
        Alerta: 'Alerta',
        Atraso: 'Atraso',
      }
      const labelFarol = mapa[valorSelecionado.situacao]
      return labelFarol ? base.filter((p) => p.farol === labelFarol) : []
    }
    return []
  }, [painelTabelaAberto, resumo, valorSelecionado])

  const tituloTabelaConsolidada =
    painelTabelaAberto === 'em_aberto'
      ? `Pendências em Aberto — Todas as ${metricas.length} etapas da página`
      : painelTabelaAberto === 'concluidos'
      ? `Concluídos (SLA) — Todas as ${metricas.length} etapas da página`
      : painelTabelaAberto === 'tempo'
      ? `Histórico de Tempo por Etapa (Média ${resumo.tempoMedioTexto} | Mediana ${resumo.medianaTexto ?? '-'})`
      : painelTabelaAberto === 'planta_principal'
      ? `Processos da Planta: ${valorSelecionado.planta || resumo.plantaDestaque?.nome || ''}`
      : painelTabelaAberto === 'modal'
      ? `Processos do Modal: ${valorSelecionado.modal ?? ''}`
      : painelTabelaAberto === 'situacao'
      ? `Processos por Situação: ${valorSelecionado.situacao ?? ''}`
      : ''

  function clicarCard(
    card: 'em_aberto' | 'concluidos' | 'tempo' | 'planta_principal',
    filtroAlvo: FiltroResumoPagina,
  ) {
    if (painelTabelaAberto === card && filtroAtivo === filtroAlvo) {
      setPainelTabelaAberto(null)
      setValorSelecionado({})
      onMudarFiltro('todos')
    } else {
      const plantaAlvo = filtroAlvo === 'planta_principal' ? resumo.plantaDestaque?.nome : undefined
      setPainelTabelaAberto(card)
      setValorSelecionado({ planta: plantaAlvo })
      onMudarFiltro(filtroAlvo, { planta: plantaAlvo })
    }
  }

  function clicarModal(modalNome: string) {
    if (painelTabelaAberto === 'modal' && valorSelecionado.modal === modalNome) {
      setPainelTabelaAberto(null)
      setValorSelecionado({})
      onMudarFiltro('todos')
    } else {
      setPainelTabelaAberto('modal')
      setValorSelecionado({ modal: modalNome })
      onMudarFiltro('modal', { modal: modalNome })
    }
  }

  function clicarPlanta(plantaNome: string) {
    if (painelTabelaAberto === 'planta_principal' && valorSelecionado.planta === plantaNome) {
      setPainelTabelaAberto(null)
      setValorSelecionado({})
      onMudarFiltro('todos')
    } else {
      setPainelTabelaAberto('planta_principal')
      setValorSelecionado({ planta: plantaNome })
      onMudarFiltro('planta_principal', { planta: plantaNome })
    }
  }

  function clicarSituacao(situacaoChave: string) {
    if (painelTabelaAberto === 'situacao' && valorSelecionado.situacao === situacaoChave) {
      setPainelTabelaAberto(null)
      setValorSelecionado({})
      onMudarFiltro('todos')
    } else {
      setPainelTabelaAberto('situacao')
      setValorSelecionado({ situacao: situacaoChave })
      onMudarFiltro('situacao', { situacao: situacaoChave })
    }
  }

  return (
    <div className="space-y-3.5">
      {/* Cabeçalho amigável + Legenda do Farol */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-blue-200/80">
        <span className="font-bold uppercase tracking-wider">
          Visão Consolidada ({metricas.length} {metricas.length === 1 ? 'etapa' : 'etapas'})
        </span>

        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          {[
            { chave: 'Prazo', label: 'No Prazo', dot: 'bg-emerald-500' },
            { chave: 'Atencao', label: 'Atenção', dot: 'bg-amber-500' },
            { chave: 'Alerta', label: 'Alerta', dot: 'bg-orange-500' },
            { chave: 'Atraso', label: 'Atraso', dot: 'bg-red-500' },
          ].map((item) => {
            const ativo =
              painelTabelaAberto === 'situacao' &&
              valorSelecionado.situacao === item.chave
            return (
              <button
                key={item.chave}
                type="button"
                onClick={() => clicarSituacao(item.chave)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 transition ${
                  ativo
                    ? 'border-[#07519A] bg-[#07519A] font-semibold text-white'
                    : 'border-slate-200 bg-white/80 hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]/50'
                }`}
              >
                <span className={`h-2 w-2 rounded-full ${item.dot}`} />
                {item.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Cards executivos interativos */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => clicarCard('concluidos', 'concluidos')}
          className={`rounded-2xl border p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 ${
            painelTabelaAberto === 'concluidos' || filtroAtivo === 'concluidos'
              ? 'border-[#07519A] bg-blue-50/80 ring-2 ring-[#07519A]/40 dark:border-[#60A5FA] dark:bg-[#133866] dark:ring-[#60A5FA]/40'
              : 'border-slate-200 bg-white hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              SLA Atingido (Todas Etapas)
            </span>
            <CheckCircle2 size={16} className="text-emerald-500" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {resumo.taxaSla !== null ? `${resumo.taxaSla}%` : '—'}
            </span>
            <span className="text-xs text-slate-500 dark:text-blue-200/70">
              ({resumo.totalConcluidos} registros)
            </span>
          </div>
          {resumo.taxaSla !== null && (
            <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#091F3D]">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                style={{ width: `${resumo.taxaSla}%` }}
              />
            </div>
          )}
          <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-[#07519A] dark:text-[#93C5FD]">
            <Table2 size={11} />
            {painelTabelaAberto === 'concluidos' ? 'Ocultar tabela consolidada' : 'Clique para abrir tabela'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => clicarCard('em_aberto', 'em_aberto')}
          className={`rounded-2xl border p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 ${
            painelTabelaAberto === 'em_aberto' || filtroAtivo === 'em_aberto'
              ? 'border-[#07519A] bg-blue-50/80 ring-2 ring-[#07519A]/40 dark:border-[#60A5FA] dark:bg-[#133866] dark:ring-[#60A5FA]/40'
              : 'border-slate-200 bg-white hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Pendências em Aberto (Total)
            </span>
            <AlertTriangle
              size={16}
              className={resumo.atrasadosAbertos > 0 ? 'text-red-500' : 'text-[#07519A] dark:text-[#60A5FA]'}
            />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {resumo.totalAbertos}
            </span>
            <span className="text-xs text-slate-500 dark:text-blue-200/70">
              {resumo.atrasadosAbertos > 0
                ? `${resumo.atrasadosAbertos} em atraso`
                : resumo.alertaAbertos > 0
                ? `${resumo.alertaAbertos} em alerta`
                : 'sem atrasos'}
            </span>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-[#07519A] dark:text-[#93C5FD]">
            <Table2 size={11} />
            {painelTabelaAberto === 'em_aberto' ? 'Ocultar tabela consolidada' : 'Clique para abrir tabela e filtrar'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => clicarCard('tempo', 'concluidos')}
          className={`rounded-2xl border p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 ${
            painelTabelaAberto === 'tempo'
              ? 'border-[#07519A] bg-blue-50/80 ring-2 ring-[#07519A]/40 dark:border-[#60A5FA] dark:bg-[#133866] dark:ring-[#60A5FA]/40'
              : 'border-slate-200 bg-white hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Tempo Médio da Etapa
            </span>
            <Clock size={16} className="text-[#07519A] dark:text-[#60A5FA]" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-extrabold tabular-nums text-slate-900 dark:text-white">
              {resumo.tempoMedioTexto}
            </span>
            <span className="text-xs text-slate-500 dark:text-blue-200/70">
              {resumo.medianaTexto ? `mediana ${resumo.medianaTexto}` : 'sem dados'}
            </span>
          </div>
          <span className="mt-3 inline-flex items-center gap-1 text-[10px] font-medium text-[#07519A] dark:text-[#93C5FD]">
            <Table2 size={11} />
            {painelTabelaAberto === 'tempo' ? 'Ocultar tabela consolidada' : `Base: ${resumo.qtdTempoValido} registro(s) válidos`}
          </span>
        </button>

        <button
          type="button"
          disabled={!resumo.plantaDestaque}
          onClick={() => clicarCard('planta_principal', 'planta_principal')}
          className={`rounded-2xl border p-4 text-left shadow-xs transition-all duration-150 hover:-translate-y-0.5 disabled:opacity-60 ${
            painelTabelaAberto === 'planta_principal' || filtroAtivo === 'planta_principal'
              ? 'border-[#07519A] bg-blue-50/80 ring-2 ring-[#07519A]/40 dark:border-[#60A5FA] dark:bg-[#133866] dark:ring-[#60A5FA]/40'
              : 'border-slate-200 bg-white hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0E294D] dark:hover:border-[#60A5FA]/50'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Planta Líder (Página)
            </span>
            <TrendingUp size={16} className="text-[#07519A] dark:text-[#60A5FA]" />
          </div>
          <div className="mt-2">
            <span
              title={resumo.plantaDestaque?.nome}
              className="block truncate text-sm font-bold text-slate-900 dark:text-white"
            >
              {resumo.plantaDestaque
                ? resumo.plantaDestaque.nome.replace(/\(\d+-\d+\)/g, '').trim()
                : '—'}
            </span>
            <span className="text-xs text-slate-500 dark:text-blue-200/70">
              {resumo.plantaDestaque
                ? `${resumo.plantaDestaque.qtd} registro(s)`
                : 'Sem registros'}
            </span>
          </div>
          <span className="mt-2 inline-flex items-center gap-1 text-[10px] font-medium text-[#07519A] dark:text-[#93C5FD]">
            <Table2 size={11} />
            {painelTabelaAberto === 'planta_principal' ? 'Ocultar tabela consolidada' : 'Clique para abrir e filtrar'}
          </span>
        </button>
      </div>

      {/* Painéis visuais de Insights: Desempenho por Modal + Distribuição por Planta */}
      {(resumo.desempenhoPorModal.length > 0 || resumo.topPlantas.length > 0) && (
        <div className="grid grid-cols-1 gap-3.5 lg:grid-cols-2">
          {/* Desempenho por Modal (clicável) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-blue-200">
                SLA por Modal
              </h3>
              <span className="text-[10px] text-slate-400 dark:text-blue-200/60">
                Clique para filtrar
              </span>
            </div>
            <div className="space-y-2">
              {resumo.desempenhoPorModal.map((item) => {
                const ativo =
                  painelTabelaAberto === 'modal' &&
                  valorSelecionado.modal === item.modal
                return (
                  <button
                    key={item.modal}
                    type="button"
                    onClick={() => clicarModal(item.modal)}
                    className={`block w-full space-y-1 rounded-xl p-2 text-left transition ${
                      ativo
                        ? 'bg-blue-50 ring-1 ring-[#07519A]/40 dark:bg-[#133866] dark:ring-[#60A5FA]/50'
                        : 'hover:bg-slate-50 dark:hover:bg-[#133866]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700 dark:text-white">
                        <IconePorModal modal={item.modal} />
                        {item.modal}
                      </span>
                      <span className="tabular-nums text-slate-500 dark:text-blue-200/80">
                        <strong className="text-slate-800 dark:text-white">{item.pct}%</strong> no prazo ({item.noPrazo}/{item.total})
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#091F3D]">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          item.pct >= 75
                            ? 'bg-emerald-500'
                            : item.pct >= 50
                            ? 'bg-amber-500'
                            : 'bg-red-500'
                        }`}
                        style={{ width: `${item.pct}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Volume por Planta (clicável) */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0E294D]">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-blue-200">
                <Building2 size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
                Distribuição por Planta
              </h3>
              <span className="text-[10px] text-slate-400 dark:text-blue-200/60">
                Clique para filtrar
              </span>
            </div>
            <div className="space-y-2">
              {resumo.topPlantas.map((planta) => {
                const ativo =
                  painelTabelaAberto === 'planta_principal' &&
                  valorSelecionado.planta === planta.nome
                return (
                  <button
                    key={planta.nome}
                    type="button"
                    onClick={() => clicarPlanta(planta.nome)}
                    className={`block w-full space-y-1 rounded-xl p-2 text-left transition ${
                      ativo
                        ? 'bg-blue-50 ring-1 ring-[#07519A]/40 dark:bg-[#133866] dark:ring-[#60A5FA]/50'
                        : 'hover:bg-slate-50 dark:hover:bg-[#133866]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span
                        title={planta.nome}
                        className="truncate font-semibold text-slate-700 dark:text-white"
                      >
                        {planta.nomeCurto}
                      </span>
                      <span className="shrink-0 tabular-nums text-slate-500 dark:text-blue-200/80">
                        <strong className="text-slate-800 dark:text-white">{planta.total}</strong> ({planta.pctVolume}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#091F3D]">
                      <div
                        className="h-full rounded-full bg-[#07519A] transition-all duration-500 dark:bg-[#60A5FA]"
                        style={{ width: `${planta.pctVolume}%` }}
                      />
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Faixa de Insights em Pílulas Amigáveis */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200/80 bg-blue-50/70 px-4 py-2.5 text-xs dark:border-[#1E4A7D] dark:bg-[#091F3D]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold uppercase tracking-wider text-[#07519A] dark:text-[#60A5FA]">
            <Sparkles size={14} />
            Insights:
          </span>
          {resumo.insights.map((item, idx) => (
            <span
              key={idx}
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${
                item.cor === 'emerald'
                  ? 'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300'
                  : item.cor === 'red'
                  ? 'bg-red-500/15 text-red-700 dark:text-red-300'
                  : 'bg-white text-[#07519A] shadow-2xs dark:bg-[#0E294D] dark:text-blue-100'
              }`}
            >
              {item.texto}
            </span>
          ))}
        </div>

        {(filtroAtivo !== 'todos' || painelTabelaAberto !== null) && (
          <button
            type="button"
            onClick={() => {
              setPainelTabelaAberto(null)
              onMudarFiltro('todos')
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#07519A] px-2.5 py-1 text-[11px] font-semibold text-white transition hover:bg-[#064585]"
          >
            <X size={12} />
            Limpar seleção
          </button>
        )}
      </div>

      {/* Tabela Consolidada ao clicar em qualquer card do resumo */}
      {painelTabelaAberto && (
        <div className="rounded-2xl border-2 border-[#07519A]/40 bg-white p-5 shadow-sm dark:border-[#60A5FA]/40 dark:bg-[#0E294D]">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="h-5 w-1.5 rounded-full bg-[#07519A] dark:bg-[#60A5FA]" />
              <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                {tituloTabelaConsolidada}
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setPainelTabelaAberto(null)}
              className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-[#1E4A7D] dark:text-blue-100 dark:hover:bg-[#14396B]"
            >
              Fechar tabela
            </button>
          </div>

          <TabelaProcessos
            dados={dadosTabelaConsolidada}
            colunas={colunasConsolidado}
            tituloExportacao={tituloTabelaConsolidada}
            onSelecionarProcesso={setProcessoSelecionado}
          />
        </div>
      )}

      <ProcessoDetalhesModal
        processo={processoSelecionado}
        onFechar={() => setProcessoSelecionado(null)}
      />
    </div>
  )
}
