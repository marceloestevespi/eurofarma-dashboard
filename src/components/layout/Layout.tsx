import type { ReactNode } from 'react'
import { Navbar } from './Navbar'

type LayoutProps = {
  paginaAtiva: string
  onMudarPagina: (pagina: string) => void
  children: ReactNode
}

export function Layout({
  paginaAtiva,
  onMudarPagina,
  children,
}: LayoutProps) {
  const isHome = paginaAtiva === 'Home'

  return (
    <div className="min-h-screen w-full bg-[#F1F5F9] text-slate-900 transition-colors duration-200 dark:bg-[#081C38] dark:text-slate-100">
      {/* Menu superior */}
      <Navbar paginaAtiva={paginaAtiva} onMudarPagina={onMudarPagina} />

      {/* Conteúdo da página */}
      <main className={isHome ? 'w-full' : 'mx-auto w-full max-w-[1600px] px-6 py-6'}>
        {children}
      </main>
    </div>
  )
}
