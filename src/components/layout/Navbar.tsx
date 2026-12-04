import {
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

export function Navbar({ paginaAtiva }: NavbarProps) {
  const { total, origem, carregando, recarregar, atualizadoEm } = useProcessos()
  const { isDark, toggleTheme } = useTheme()

  const horaAtualizacao = atualizadoEm
    ? new Date(atualizadoEm).toLocaleTimeString('pt-BR', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : null

  return (
    <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-slate-200 bg-white px-6 shadow-2xs transition-colors duration-200 dark:border-[#163A66] dark:bg-[#08182E]">
      <div className="flex items-center gap-3">
        <img
          src={isDark ? '/images/eurofarma_oficial_white.svg' : '/images/eurofarma_oficial.svg'}
          alt="Eurofarma"
          className="h-5 w-auto object-contain"
        />
        <span className="h-4 w-px bg-slate-200 dark:bg-[#1E4A7D]" />
        <span className="text-xs font-bold uppercase tracking-wider text-[#07519A] dark:text-blue-200">
          {paginaAtiva}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {horaAtualizacao && (
          <span className="hidden text-[11px] text-slate-400 md:inline dark:text-blue-200/60">
            Atualizado às {horaAtualizacao}
          </span>
        )}

        <button
          onClick={toggleTheme}
          title={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          aria-label={isDark ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
          className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 dark:border-[#1E4A7D] dark:bg-[#0E294D] dark:text-blue-100 dark:hover:bg-[#14396B]"
        >
          {isDark ? <Sun size={14} className="text-[#F5B800]" /> : <Moon size={14} className="text-[#07519A]" />}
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
          title="Atualizar dados do BigQuery"
          className="flex items-center gap-1.5 rounded-lg bg-[#07519A] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#064585] disabled:opacity-50"
        >
          <RefreshCw size={13} className={carregando ? 'animate-spin' : ''} />
          <span className="hidden sm:inline">Atualizar Dados</span>
        </button>
      </div>
    </header>
  )
}
