import { useMemo } from 'react'
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LabelList,
} from 'recharts'
import {
  ArrowRight,
  Layers,
  Activity,
  CheckCircle2,
  AlertTriangle,
  Building2,
} from 'lucide-react'
import { useProcessos } from '../contexts/ProcessosContext'
import { useTheme } from '../contexts/ThemeContext'
import {
  calcularProcessos,
  calcularProcessosHistorico,
  calcularVencimentoArmazenagem,
  isProcessoFinalizadoOuCancelado,
} from '../utils/calcularStatus'
import { mockMetricas } from '../data/mockMetricas'
import { mockDesembaracoMetricas } from '../data/mockDesembaracoMetricas'
import { mockLogisticaMetricas } from '../data/mockLogisticaMetricas'
import { mockGestaoContainersMetricas } from '../data/mockGestaoContainersMetricas'
import { mockArmazenagemLeadTimeMetricas } from '../data/mockArmazenagemLeadTimeMetricas'

type VisaoGeralProps = {
  onMudarPagina: (pagina: string) => void
}

const CORES_MODAIS: Record<string, string> = {
  Aéreo: '#0284C7',
  Marítimo: '#009E60',
  Rodoviário: '#F5B800',
  'Não informado': '#64748B',
}

export function VisaoGeral({ onMudarPagina }: VisaoGeralProps) {
  const { processos } = useProcessos()
  const { isDark } = useTheme()

  const resumo = useMemo(() => {
    const total = processos.length
    const concluidos = processos.filter((p) =>
      isProcessoFinalizadoOuCancelado(p.status),
    ).length
    const ativos = Math.max(0, total - concluidos)

    // Soma pendências em aberto e SLA concluído em todas as frentes
    const todasMetricas = [
      ...mockMetricas
        .filter((m) => [0, 1, 2, 3].includes(m.id))
        .map((m) => ({
          abertos: calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
          concluidos: calcularProcessosHistorico(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
        })),
      ...mockDesembaracoMetricas
        .filter((m) => [2, 3, 4, 5, 6, 7, 8, 9].includes(m.id))
        .map((m) => ({
          abertos: calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
          concluidos: calcularProcessosHistorico(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
        })),
      ...mockLogisticaMetricas
        .filter((m) => [1].includes(m.id))
        .map((m) => ({
          abertos: calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
          concluidos: calcularProcessosHistorico(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
        })),
      ...mockGestaoContainersMetricas
        .filter((m) => [1].includes(m.id))
        .map((m) => {
          const mar = processos.filter((p) => p.modal === 'Marítimo')
          return {
            abertos: calcularProcessos(mar, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
            concluidos: calcularProcessosHistorico(mar, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
          }
        }),
      ...mockArmazenagemLeadTimeMetricas.map((m) => ({
        abertos:
          m.titulo === 'VENCIMENTO DE ARMAZENAGEM'
            ? calcularVencimentoArmazenagem(processos, m.slaPorModal)
            : calcularProcessos(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
        concluidos:
          m.titulo === 'VENCIMENTO DE ARMAZENAGEM'
            ? []
            : calcularProcessosHistorico(processos, m.dataInicio, m.dataFim, m.slaPorModal, m.calendarioPorModal),
      })),
    ]

    const totalAbertos = todasMetricas.reduce((acc, item) => acc + item.abertos.length, 0)
    const atrasosAbertos = todasMetricas.reduce(
      (acc, item) => acc + item.abertos.filter((p) => p.farol === 'Atraso').length,
      0,
    )
    const totalEtapasConcluidas = todasMetricas.reduce(
      (acc, item) => acc + item.concluidos.length,
      0,
    )
    const totalEtapasNoPrazo = todasMetricas.reduce(
      (acc, item) =>
        acc + item.concluidos.filter((p) => p.farol === 'Dentro do Prazo').length,
      0,
    )
    const slaGeral =
      totalEtapasConcluidas > 0
        ? Math.round((totalEtapasNoPrazo / totalEtapasConcluidas) * 100)
        : 0

    // Plantas
    const mapaPlantas = new Map<
      string,
      { nome: string; curto: string; total: number; ativos: number; concluidos: number; aereo: number; maritimo: number }
    >()
    for (const p of processos) {
      const nome = p.planta?.trim()
      if (!nome || nome === 'Não informada') continue
      const curto = nome.replace(/\(\d+-\d+\)/g, '').trim()
      const atual = mapaPlantas.get(nome) ?? {
        nome,
        curto,
        total: 0,
        ativos: 0,
        concluidos: 0,
        aereo: 0,
        maritimo: 0,
      }
      atual.total += 1
      if (isProcessoFinalizadoOuCancelado(p.status)) {
        atual.concluidos += 1
      } else {
        atual.ativos += 1
      }
      if (p.modal === 'Aéreo') atual.aereo += 1
      if (p.modal === 'Marítimo') atual.maritimo += 1
      mapaPlantas.set(nome, atual)
    }

    const plantasOrdenadas = [...mapaPlantas.values()].sort((a, b) => b.total - a.total)

    // Modais
    const mapaModais = new Map<string, number>()
    for (const p of processos) {
      const m = p.modal?.trim() || 'Não informado'
      mapaModais.set(m, (mapaModais.get(m) ?? 0) + 1)
    }
    const modais = [...mapaModais.entries()]
      .map(([name, value]) => ({
        name,
        value,
        pct: total > 0 ? Math.round((value / total) * 100) : 0,
        cor: CORES_MODAIS[name] ?? '#60A5FA',
      }))
      .sort((a, b) => b.value - a.value)

    return {
      total,
      ativos,
      concluidos,
      totalAbertos,
      atrasosAbertos,
      slaGeral,
      plantasCount: plantasOrdenadas.length,
      plantasOrdenadas,
      modais,
    }
  }, [processos])

  return (
    <div className="space-y-6">
      {/* Executive Hero Banner (Padrão Gerdau) */}
      <section className="relative overflow-hidden rounded-2xl border border-[#1B4478] bg-gradient-to-r from-[#0D2444] via-[#0A1C36] to-[#081529] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-2.5">
            <div className="inline-flex items-center gap-3 rounded-full bg-white px-3.5 py-1.5 shadow-xs">
              <img src="/images/pibernat_logo.svg" alt="Pibernat" className="h-4 w-auto" />
              <span className="h-3.5 w-px bg-slate-200" />
              <img src="/images/eurofarma_oficial.svg" alt="Eurofarma" className="h-3.5 w-auto" />
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Torre de Controle • Importação Eurofarma
            </h1>
            <p className="text-xs font-medium text-blue-200/80 sm:text-sm">
              {resumo.total} Processos Monitorados • {resumo.plantasCount} Plantas Atendidas • Base BigQuery em Tempo Real
            </p>
          </div>

          <div className="rounded-2xl border border-white/15 bg-white/10 px-6 py-4 text-right backdrop-blur-xs">
            <span className="block text-[11px] font-bold uppercase tracking-widest text-[#F5B800]">
              SLA Geral Consolidado
            </span>
            <span className="mt-1 block text-3xl font-extrabold tabular-nums text-white sm:text-4xl">
              {resumo.slaGeral}%
            </span>
            <span className="mt-0.5 block text-[11px] text-blue-200/80">
              {resumo.totalAbertos} pendências em aberto no farol
            </span>
          </div>
        </div>
      </section>

      {/* 4-Column KPI Row */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onMudarPagina('Indicadores')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0F1A2B] dark:hover:border-[#60A5FA]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Total de Processos
            </span>
            <Layers size={16} className="text-[#07519A] dark:text-[#60A5FA]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-slate-900 dark:text-white">
            {resumo.total}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-blue-200/65">
            Base única EUROFARMA_PROCESSOS
          </p>
        </button>

        <button
          type="button"
          onClick={() => onMudarPagina('Desembaraço')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0F1A2B] dark:hover:border-[#60A5FA]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Em Andamento
            </span>
            <Activity size={16} className="text-[#0284C7]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#0284C7] dark:text-[#38BDF8]">
            {resumo.ativos}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-blue-200/65">
            Processos ativos em operação
          </p>
        </button>

        <button
          type="button"
          onClick={() => onMudarPagina('Indicadores')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0F1A2B] dark:hover:border-[#60A5FA]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Importações Concluídas
            </span>
            <CheckCircle2 size={16} className="text-[#009E60]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#009E60] dark:text-emerald-400">
            {resumo.concluidos}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-blue-200/65">
            {resumo.total > 0 ? Math.round((resumo.concluidos / resumo.total) * 100) : 0}% da carteira finalizada
          </p>
        </button>

        <button
          type="button"
          onClick={() => onMudarPagina('Desembaraço')}
          className="rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-xs transition hover:-translate-y-0.5 hover:border-[#07519A]/40 dark:border-[#1B4478] dark:bg-[#0F1A2B] dark:hover:border-[#60A5FA]/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-blue-200/75">
              Pendências no Farol
            </span>
            <AlertTriangle size={16} className="text-[#E11D48]" />
          </div>
          <p className="mt-2 text-3xl font-extrabold tabular-nums text-[#E11D48] dark:text-rose-400">
            {resumo.totalAbertos}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-blue-200/65">
            {resumo.atrasosAbertos} em atraso crítico
          </p>
        </button>
      </div>

      {/* Asymmetric 2-Column Chart Split (Padrão Gerdau) */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Left (~66%): Horizontal Stacked Bar Chart por Planta */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-2 dark:border-[#1B4478] dark:bg-[#0F1A2B]">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">
                Volume de Processos por Planta
              </h2>
              <p className="text-xs text-slate-500 dark:text-blue-200/70">
                Em andamento vs. concluídos por unidade Eurofarma / Momenta
              </p>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={resumo.plantasOrdenadas}
                layout="vertical"
                margin={{ top: 4, right: 40, left: 10, bottom: 4 }}
              >
                <XAxis type="number" hide />
                <YAxis
                  type="category"
                  dataKey="curto"
                  width={155}
                  tick={{
                    fill: isDark ? '#CBD5E1' : '#334155',
                    fontSize: 11,
                    fontWeight: 600,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: isDark ? '#08182E' : '#FFFFFF',
                    border: isDark ? '1px solid #1E4A7D' : '1px solid #CBD5E1',
                    borderRadius: '8px',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="ativos" name="Em Andamento" stackId="a" fill="#0284C7" radius={[0, 0, 0, 0]} />
                <Bar dataKey="concluidos" name="Concluídos" stackId="a" fill="#009E60" radius={[0, 6, 6, 0]}>
                  <LabelList
                    dataKey="total"
                    position="right"
                    fill={isDark ? '#E2E8F0' : '#0F172A'}
                    fontSize={11}
                    fontWeight={700}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right (~33%): Donut Chart por Modal */}
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs dark:border-[#1B4478] dark:bg-[#0F1A2B]">
          <h2 className="mb-1 text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-white">
            Composição por Modal
          </h2>
          <p className="mb-3 text-xs text-slate-500 dark:text-blue-200/70">
            Distribuição total da carteira
          </p>

          <div className="relative h-[160px] w-full">
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-blue-200/60">
                TOTAL
              </span>
              <span className="text-xl font-extrabold tabular-nums text-slate-900 dark:text-white">
                {resumo.total}
              </span>
            </div>

            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={resumo.modais}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={68}
                  paddingAngle={2}
                >
                  {resumo.modais.map((m) => (
                    <Cell key={m.name} fill={m.cor} stroke="none" />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value, name) => [`${value ?? 0} processo(s)`, String(name ?? '')]}
                  contentStyle={{
                    background: isDark ? '#08182E' : '#FFFFFF',
                    border: isDark ? '1px solid #1E4A7D' : '1px solid #CBD5E1',
                    borderRadius: '8px',
                    color: isDark ? '#F8FAFC' : '#0F172A',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 space-y-2">
            {resumo.modais.map((m) => (
              <div key={m.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-blue-100">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ background: m.cor }} />
                    {m.name}
                  </span>
                  <span className="font-bold tabular-nums text-slate-800 dark:text-white">
                    {m.value} ({m.pct}%)
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-[#08182E]">
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${m.pct}%`, background: m.cor }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4-Column Plantas Summary Cards (Padrão AC Cards da Gerdau) */}
      <div>
        <h2 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-blue-200">
          <Building2 size={14} className="text-[#07519A] dark:text-[#F5B800]" />
          Resumo por Planta
        </h2>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {resumo.plantasOrdenadas.slice(0, 4).map((planta) => (
            <div
              key={planta.nome}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-[#1B4478] dark:bg-[#0F1A2B]"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[#07519A]/10 px-2 py-0.5 text-[10px] font-bold uppercase text-[#07519A] dark:bg-[#F5B800]/15 dark:text-[#F5B800]">
                    Planta
                  </span>
                  <span className="text-xs font-bold tabular-nums text-slate-500 dark:text-blue-200/70">
                    {planta.total} proc.
                  </span>
                </div>

                <h3
                  title={planta.nome}
                  className="mt-2 truncate text-sm font-bold text-slate-900 dark:text-white"
                >
                  {planta.curto}
                </h3>

                <div className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs dark:border-white/10">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-blue-200/70">Em andamento</span>
                    <span className="font-bold tabular-nums text-[#0284C7] dark:text-[#38BDF8]">{planta.ativos}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-blue-200/70">Concluídos</span>
                    <span className="font-bold tabular-nums text-[#009E60] dark:text-emerald-400">{planta.concluidos}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-blue-200/70">Modal Aéreo / Marítimo</span>
                    <span className="font-semibold tabular-nums text-slate-700 dark:text-blue-100">
                      {planta.aereo} / {planta.maritimo}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-slate-100 pt-3 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => onMudarPagina('Indicadores')}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#0284C7]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#0284C7] transition hover:bg-[#0284C7]/20 dark:text-[#38BDF8]"
                >
                  Indicadores <ArrowRight size={11} />
                </button>
                <button
                  type="button"
                  onClick={() => onMudarPagina('Desembaraço')}
                  className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-[#009E60]/10 px-2.5 py-1.5 text-[11px] font-semibold text-[#009E60] transition hover:bg-[#009E60]/20 dark:text-emerald-400"
                >
                  Desembaraço <ArrowRight size={11} />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
