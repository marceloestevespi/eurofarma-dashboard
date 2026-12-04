import { useState } from 'react'
import { Layout } from './components/layout/Layout'
import Home from './pages/Home'
import { VisaoGeral } from './pages/VisaoGeral'
import { Prontidao } from './pages/Prontidao'
import { Indicadores } from './pages/Indicadores'
import { Desembaraco } from './pages/Desembaraco'
import { Logistica } from './pages/Logistica'
import { GestaoContainers } from './pages/GestaoContainers'
import { ArmazenagemLeadTime } from './pages/ArmazenagemLeadTime'
import { ProcessosProvider } from './contexts/ProcessosContext'
import { ThemeProvider } from './contexts/ThemeContext'

function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('Home')

  return (
    <ThemeProvider>
      <ProcessosProvider>
        <Layout paginaAtiva={paginaAtiva} onMudarPagina={setPaginaAtiva}>
          {paginaAtiva === 'Home' && <Home onMudarPagina={setPaginaAtiva} />}
          {paginaAtiva === 'Visão Geral' && <VisaoGeral onMudarPagina={setPaginaAtiva} />}
          {paginaAtiva === 'Prontidão' && <Prontidao />}
          {paginaAtiva === 'Indicadores' && <Indicadores />}
          {paginaAtiva === 'Desembaraço' && <Desembaraco />}
          {paginaAtiva === 'Logística e Entregas' && <Logistica />}
          {paginaAtiva === 'Gestão de Containers' && <GestaoContainers />}
          {paginaAtiva === 'Armazenagem e Lead Time' && <ArmazenagemLeadTime />}
        </Layout>
      </ProcessosProvider>
    </ThemeProvider>
  )
}

export default App
