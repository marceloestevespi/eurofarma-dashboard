import {
  House,
  ChartNoAxesCombined,
  PackageCheck,
  Truck,
  Container,
  Warehouse,
  Database,
  RefreshCw,
  Sun,
  Moon,
} from 'lucide-react'
import { useProcessos } from '../../contexts/ProcessosContext'
import { useTheme } from '../../contexts/ThemeContext'

type NavbarProps = {
  paginaAtiva: string
  onMudarPagina: (pagina: string) => void
}

export function Navbar({
  paginaAtiva,
  onMudarPagina,
}: NavbarProps) {
  const { total, origem, carregando, recarregar } = useProcessos()
  const { isDark, toggleTheme } = useTheme()

  const itens = [
    { nome: 'Home', rotulo: 'Torre de Controle', icone: House },
    { nome: 'Indicadores', rotulo: '1. Pré-Embarque', icone: ChartNoAxesCombined },
    { nome: 'Desembaraço', rotulo: '2. Desembaraço', icone: PackageCheck },
    { nome: 'Logística e Entregas', rotulo: '3. Entregas', icone: Truck },
    { nome: 'Gestão de Containers', rotulo: '4. Containers', icone: Container },
    { nome: 'Armazenagem e Lead Time', rotulo: '5. Armazenagem', icone: Warehouse },
  ]

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs transition-colors duration-200 dark:border-[#163A66] dark:bg-[#05152B]">
      {/* Linha 1: Logos oficiais + Controles */}
      <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-4 px-6 py-2.5">
        <div className="flex items-center gap-4">
          <button
            onClick={() => onMudarPagina('Home')}
            className="flex items-center gap-4 rounded-lg py-0.5 transition opacity-95 hover:opacity-100"
            title="Ir para Home"
          >
            <img
              src={isDark ? '/images/pibernat_logo_white.svg' : '/images/pibernat_logo.svg'}
              alt="Pibernat Logística"
              className="h-7 w-auto object-contain"
            />
            <span className="h-5 w-px bg-slate-300 dark:bg-[#1E4A7D]" />
            <img
              src={isDark ? '/images/eurofarma_oficial_white.svg' : '/images/eurofarma_oficial.svg'}
              alt="Eurofarma"
              className="h-6 w-auto object-contain"
            />
          </button>

          <span className="hidden rounded-md bg-blue-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#07519A] lg:inline-block dark:bg-[#0E294D] dark:text-[#93C5FD]">
            Torre Preventiva • Importação
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-2.5">
          <button
            onClick={toggleTheme}
            title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
            className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#1E4A7D] dark:bg-[#0E294D] dark:text-blue-100 dark:hover:bg-[#14396B]"
          >
            {isDark ? <Sun size={14} className="text-amber-300" /> : <Moon size={14} className="text-[#07519A]" />}
            <span className="hidden sm:inline">{isDark ? 'Claro' : 'Escuro'}</span>
          </button>

          <div
            title={`Fonte de dados: ${
              origem === 'bigquery'
                ? 'BigQuery (EUROFARMA_PROCESSOS em tempo real)'
                : origem === 'cache'
                ? 'BigQuery (Cache local rápido)'
                : 'Dados mockados locais'
            }`}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 dark:border-[#1E4A7D] dark:bg-[#0E294D] dark:text-blue-100"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                origem === 'bigquery' || origem === 'cache'
                  ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]'
                  : 'bg-amber-400'
              }`}
            />
            <Database size={13} className="text-[#07519A] dark:text-[#60A5FA]" />
            <span className="font-medium tabular-nums">
              {origem === 'mock' ? 'Modo Mock' : `${total} processos`}
            </span>
          </div>

          <button
            onClick={() => recarregar()}
            disabled={carregando}
            title="Recarregar dados do BigQuery"
            className="flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 transition hover:bg-slate-100 hover:text-[#07519A] disabled:opacity-50 dark:border-[#1E4A7D] dark:bg-[#0E294D] dark:text-blue-100 dark:hover:bg-[#14396B] dark:hover:text-white"
          >
            <RefreshCw size={14} className={carregando ? 'animate-spin text-[#07519A] dark:text-[#60A5FA]' : ''} />
          </button>
        </div>
      </div>

      {/* Linha 2: Abas de navegação no superior */}
      <div className="border-t border-slate-100 bg-slate-50/70 dark:border-[#123057] dark:bg-[#081C38]/80">
        <nav className="mx-auto flex max-w-[1600px] flex-wrap items-center gap-1.5 px-6 py-1.5">
          {itens.map((item) => {
            const Icon = item.icone
            const ativo = paginaAtiva === item.nome

            return (
              <button
                key={item.nome}
                onClick={() => onMudarPagina(item.nome)}
                className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap transition sm:text-sm ${
                  ativo
                    ? 'bg-[#07519A] font-semibold text-white shadow-xs'
                    : 'text-slate-600 hover:bg-blue-50 hover:text-[#07519A] dark:text-blue-100/80 dark:hover:bg-[#0E294D] dark:hover:text-white'
                }`}
              >
                <Icon size={14} />
                {item.rotulo}
              </button>
            )
          })}
        </nav>
      </div>
    </header>
  )
}
