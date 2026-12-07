import { useState } from 'react'
import { Layout } from './components/layout/Layout'
import Home from './pages/Home'
import { Resumo } from './pages/Resumo'
import { FasePipePage } from './pages/FasePipePage'
import { FASES_PIPEFY, type NomeFasePipefy } from './data/pipefyFases'
import { ProcessosProvider } from './contexts/ProcessosContext'
import { ThemeProvider } from './contexts/ThemeContext'

const nomesFases = new Set<string>(FASES_PIPEFY.map((f) => f.nome))

function App() {
  const [paginaAtiva, setPaginaAtiva] = useState('Home')

  return (
    <ThemeProvider>
      <ProcessosProvider>
        <Layout paginaAtiva={paginaAtiva} onMudarPagina={setPaginaAtiva}>
          {paginaAtiva === 'Home' && <Home onMudarPagina={setPaginaAtiva} />}
          {paginaAtiva === 'Resumo' && <Resumo onMudarPagina={setPaginaAtiva} />}
          {nomesFases.has(paginaAtiva) && (
            <FasePipePage
              key={paginaAtiva}
              nomeFase={paginaAtiva as NomeFasePipefy}
            />
          )}
        </Layout>
      </ProcessosProvider>
    </ThemeProvider>
  )
}

export default App
