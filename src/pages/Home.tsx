import {
  LayoutDashboard,
  ChartNoAxesCombined,
  PackageCheck,
  Warehouse,
  ArrowRight,
  Database,
} from 'lucide-react'
import { useProcessos } from '../contexts/ProcessosContext'

type HomeProps = {
  onMudarPagina?: (pagina: string) => void
}

function Home({ onMudarPagina }: HomeProps) {
  const { total } = useProcessos()

  const cards = [
    {
      titulo: 'Visão Executiva',
      desc: 'SLA consolidado, volume por planta e composição por modal.',
      pagina: 'Visão Geral',
      icone: LayoutDashboard,
    },
    {
      titulo: 'Pré-Embarque & Docs',
      desc: 'Disponibilidade, Pick Up, documentos, draft e conhecimento.',
      pagina: 'Indicadores',
      icone: ChartNoAxesCombined,
    },
    {
      titulo: 'Desembaraço Aduaneiro',
      desc: 'Chegada, presença, registro DI, desembaraço e DANFE.',
      pagina: 'Desembaraço',
      icone: PackageCheck,
    },
    {
      titulo: 'Containers & Armazenagem',
      desc: 'Devolução de containers, vencimento em recinto e lead time.',
      pagina: 'Armazenagem e Lead Time',
      icone: Warehouse,
    },
  ]

  return (
    <main className="relative flex min-h-screen w-full flex-col justify-between overflow-hidden bg-[#070F1C] px-6 py-8 text-white sm:px-12 lg:px-16">
      {/* Glow radial sutil padrão Gerdau */}
      <div className="pointer-events-none absolute -top-40 -right-40 h-[520px] w-[520px] rounded-full bg-[#F5B800]/10 blur-[120px]" />
      <div className="pointer-events-none absolute -bottom-40 -left-40 h-[480px] w-[480px] rounded-full bg-[#07519A]/25 blur-[120px]" />

      {/* Barra superior da Capa */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-3.5 rounded-full bg-white px-5 py-2 shadow-md">
          <img
            src="/images/pibernat_logo.svg"
            alt="Pibernat"
            className="h-6 w-auto object-contain"
          />
          <span className="h-5 w-px bg-slate-200" />
          <img
            src="/images/eurofarma_oficial.svg"
            alt="Eurofarma"
            className="h-5 w-auto object-contain"
          />
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-medium text-blue-100 backdrop-blur-xs">
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          Torre de Controle • Importação
        </div>
      </header>

      {/* Hero central */}
      <section className="relative z-10 my-auto max-w-3xl py-10">
        <div className="mb-4 flex items-center gap-3">
          <span className="h-0.5 w-8 bg-[#F5B800]" />
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#F5B800]">
            Gestão Estratégica de Importação &amp; SLA
          </span>
        </div>

        <h1 className="text-5xl leading-[1.05] font-extrabold tracking-tight sm:text-6xl">
          <span className="block text-white">Dashboard</span>
          <span className="block text-[#F5B800]">Eurofarma</span>
        </h1>

        <p className="mt-5 max-w-xl text-sm leading-relaxed text-blue-100/80 sm:text-base">
          Monitoramento operacional e executivo em tempo real integrado ao BigQuery,
          com controle de SLAs por modal, etapas aduaneiras, containers e armazenagem.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={() => onMudarPagina?.('Visão Geral')}
            className="inline-flex items-center gap-2.5 rounded-full bg-[#F5B800] px-7 py-3.5 text-sm font-bold text-[#08182E] shadow-lg shadow-[#F5B800]/20 transition hover:bg-[#eab308]"
          >
            Acessar Painel
            <ArrowRight size={16} />
          </button>

          <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2.5 text-xs text-blue-100">
            <Database size={14} className="text-[#F5B800]" />
            <span>
              <strong className="tabular-nums text-white">{total || '289'}</strong> processos monitorados
            </span>
          </div>
        </div>
      </section>

      {/* 4 Cards Glassmorphic na base (Padrão Gerdau) */}
      <section className="relative z-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => {
          const Icon = card.icone
          return (
            <button
              key={card.titulo}
              type="button"
              onClick={() => onMudarPagina?.(card.pagina)}
              className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0F1A2B]/80 p-5 text-left backdrop-blur-xs transition hover:-translate-y-0.5 hover:border-[#F5B800]/50 hover:bg-[#13223A]"
            >
              <div>
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#07519A]/40 text-[#F5B800]">
                  <Icon size={18} />
                </div>
                <h3 className="text-sm font-bold text-white">{card.titulo}</h3>
                <p className="mt-1 text-xs leading-relaxed text-blue-200/70">
                  {card.desc}
                </p>
              </div>
              <span className="mt-4 inline-flex items-center gap-1 text-[11px] font-semibold text-[#F5B800] opacity-80 transition group-hover:opacity-100">
                Abrir módulo <ArrowRight size={12} />
              </span>
            </button>
          )
        })}
      </section>
    </main>
  )
}

export default Home
