import type { ReactNode } from 'react'
import { Navbar } from './Navbar'
import { Sidebar } from './Sidebar'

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
  const isCapa = paginaAtiva === 'Home'

  if (isCapa) {
    return <div className="min-h-screen w-full">{children}</div>
  }

  return (
    <div className="flex min-h-screen w-full bg-[#F1F5F9] text-slate-900 transition-colors duration-200 dark:bg-[#070F1C] dark:text-slate-100">
      {/* Sidebar fixa à esquerda (Padrão Gerdau) */}
      <Sidebar paginaAtiva={paginaAtiva} onMudarPagina={onMudarPagina} />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Barra superior de utilidades */}
        <Navbar paginaAtiva={paginaAtiva} onMudarPagina={onMudarPagina} />

        {/* Conteúdo fluido */}
        <main className="mx-auto w-full max-w-[1600px] flex-1 px-6 py-6">
          {children}
        </main>
      </div>
    </div>
  )
}
