import { useEffect, useMemo, useRef, useState } from 'react'
import { RefreshCw, Search } from 'lucide-react'

import { Indicador } from './Indicador'
import { GraficoStatus } from './GraficoStatus'
import { TabelaProcessos, rotulosDatas } from './TabelaProcessos'
import { ProcessoDetalhesModal } from './ProcessoDetalhesModal'

import type {
  ProcessoComPrazo,
  ConfiguracaoControle,
} from '../../types/controle'

type ControleOperacionalProps = {
  dados: ProcessoComPrazo[]
  dadosHistorico?: ProcessoComPrazo[]
  configuracao: ConfiguracaoControle
  modoExterno?: 'aberto' | 'historico' | null
  plantaExterna?: string
  modalExterno?: string
  situacaoExterna?: string
}

function normalizarTexto(valor: string | null | undefined): string {
  return valor?.trim() ?? ''
}

export function ControleOperacional({
  dados,
  dadosHistorico,
  configuracao,
  modoExterno = null,
  plantaExterna = '',
  modalExterno = '',
  situacaoExterna = '',
}: ControleOperacionalProps) {
  const usuarioAlterouModo = useRef(false)
  const [modoVisualizacao, setModoVisualizacao] = useState<'aberto' | 'historico'>(() =>
    modoExterno ?? (dados.length === 0 && (dadosHistorico?.length ?? 0) > 0 ? 'historico' : 'aberto'),
  )

  useEffect(() => {
    if (modoExterno) {
      usuarioAlterouModo.current = false
      setModoVisualizacao(modoExterno)
    } else if (!usuarioAlterouModo.current) {
      if (dados.length === 0 && (dadosHistorico?.length ?? 0) > 0) {
        setModoVisualizacao('historico')
      } else if (dados.length > 0) {
        setModoVisualizacao('aberto')
      }
    }
  }, [modoExterno, dados.length, dadosHistorico?.length])

  const [busca, setBusca] = useState('')
  const [planta, setPlanta] = useState(plantaExterna)
  const [modal, setModal] = useState(modalExterno)
  const [categoria, setCategoria] = useState('')
  const [responsavel, setResponsavel] = useState('')
  const [situacaoPrazo, setSituacaoPrazo] = useState(situacaoExterna)
  const [processoSelecionado, setProcessoSelecionado] = useState<ProcessoComPrazo | null>(null)

  useEffect(() => {
    setPlanta(plantaExterna)
  }, [plantaExterna])

  useEffect(() => {
    setModal(modalExterno)
  }, [modalExterno])

  useEffect(() => {
    setSituacaoPrazo(situacaoExterna)
  }, [situacaoExterna])

  const baseAtiva =
    modoVisualizacao === 'historico' && dadosHistorico ? dadosHistorico : dados

  const dadosSemSituacao = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    return baseAtiva.filter(
      (processo) =>
        (!termo ||
          normalizarTexto(processo.referencia_cliente).toLowerCase().includes(termo) ||
          normalizarTexto(processo.numero_processo).toLowerCase().includes(termo) ||
          normalizarTexto(processo.exportador).toLowerCase().includes(termo) ||
          normalizarTexto(processo.responsavel).toLowerCase().includes(termo)) &&
        (!planta || normalizarTexto(processo.planta) === planta) &&
        (!modal || normalizarTexto(processo.modal) === modal) &&
        (!categoria || normalizarTexto(processo.categoria) === categoria) &&
        (!responsavel || normalizarTexto(processo.responsavel) === responsavel),
    )
  }, [baseAtiva, busca, planta, modal, categoria, responsavel])

  const dadosFiltrados = useMemo(() => {
    return dadosSemSituacao.filter(
      (processo) =>
        !situacaoPrazo ||
        (situacaoPrazo === 'Prazo' && processo.farol === 'Dentro do Prazo') ||
        (situacaoPrazo === 'Atencao' && processo.farol === 'Atenção') ||
        (situacaoPrazo === 'Alerta' && processo.farol === 'Alerta') ||
        (situacaoPrazo === 'Atraso' && processo.farol === 'Atraso') ||
        (situacaoPrazo === 'Pendente' && processo.farol === 'Pendente'),
    )
  }, [dadosSemSituacao, situacaoPrazo])

  const quantidade = (status: string) =>
    dadosSemSituacao.filter((item) => item.farol === status).length

  function limparFiltros() {
    setBusca('')
    setPlanta('')
    setModal('')
    setCategoria('')
    setResponsavel('')
    setSituacaoPrazo('')
  }

  function alternarSituacao(novaSituacao: string) {
    setSituacaoPrazo((prev) => (prev === novaSituacao ? '' : novaSituacao))
  }

  function selecionarModo(novoModo: 'aberto' | 'historico') {
    usuarioAlterouModo.current = true
    setModoVisualizacao(novoModo)
    setSituacaoPrazo('')
  }

  const opcoes = {
    planta: [...new Set(baseAtiva.map((item) => normalizarTexto(item.planta)).filter(Boolean))],
    modal: [...new Set(baseAtiva.map((item) => normalizarTexto(item.modal)).filter(Boolean))],
    categoria: [...new Set(baseAtiva.map((item) => normalizarTexto(item.categoria)).filter(Boolean))],
    responsavel: [...new Set(baseAtiva.map((item) => normalizarTexto(item.responsavel)).filter(Boolean))],
  }

  const classesSelect =
    'w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none transition focus:border-[#07519A] dark:border-[#1E4A7D] dark:bg-[#091F3D] dark:text-blue-50 dark:focus:border-[#60A5FA]'

  const labelInicio = rotulosDatas[configuracao.dataInicio] ?? String(configuracao.dataInicio)
  const labelFim = rotulosDatas[configuracao.dataFim] ?? String(configuracao.dataFim)

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-colors duration-200 dark:border-[#1B4478] dark:bg-[#0E294D]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3.5 dark:border-[#1B4478]">
        <div className="flex items-center gap-3">
          <span className="h-6 w-1.5 rounded-full bg-[#07519A] dark:bg-[#60A5FA]" />
          <div>
            <h2 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg dark:text-white">
              {configuracao.titulo}
            </h2>
            <p className="text-[11px] font-medium text-slate-500 dark:text-blue-200/75">
              Referência: {labelInicio} → {labelFim}
              {configuracao.tipoPrazo ? ` • Prazo: ${configuracao.tipoPrazo}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {dadosHistorico && (
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-[#1E4A7D] dark:bg-[#091F3D]">
              <button
                type="button"
                onClick={() => selecionarModo('historico')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  modoVisualizacao === 'historico'
                    ? 'bg-[#07519A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                Concluídos ({dadosHistorico.length})
              </button>
              <button
                type="button"
                onClick={() => selecionarModo('aberto')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                  modoVisualizacao === 'aberto'
                    ? 'bg-[#07519A] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
                }`}
              >
                <span>Em Aberto ({dados.length})</span>
                {dados.length > 0 && modoVisualizacao !== 'aberto' && (
                  <span className="h-2 w-2 rounded-full bg-amber-500" />
                )}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Filtros locais em barra unificada */}
      <div className="mb-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-2.5 dark:border-[#1B4478] dark:bg-[#091F3D]/70">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-7">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              placeholder="Buscar ref, processo..."
              className={classesSelect + ' bg-white pl-8 dark:bg-[#0E294D]'}
            />
          </div>

          <select
            className={classesSelect + ' bg-white dark:bg-[#0E294D]'}
            value={planta}
            onChange={(e) => setPlanta(e.target.value)}
          >
            <option value="">Todas as plantas</option>
            {opcoes.planta.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            className={classesSelect + ' bg-white dark:bg-[#0E294D]'}
            value={modal}
            onChange={(e) => setModal(e.target.value)}
          >
            <option value="">Todos os modais</option>
            {opcoes.modal.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            className={classesSelect + ' bg-white dark:bg-[#0E294D]'}
            value={categoria}
            onChange={(e) => setCategoria(e.target.value)}
          >
            <option value="">Todas as categorias</option>
            {opcoes.categoria.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            className={classesSelect + ' bg-white dark:bg-[#0E294D]'}
            value={responsavel}
            onChange={(e) => setResponsavel(e.target.value)}
          >
            <option value="">Todos os responsáveis</option>
            {opcoes.responsavel.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>

          <select
            className={classesSelect + ' bg-white dark:bg-[#0E294D]'}
            value={situacaoPrazo}
            onChange={(e) => setSituacaoPrazo(e.target.value)}
          >
            <option value="">Todas as situações</option>
            <option value="Prazo">Dentro do Prazo</option>
            <option value="Atencao">Atenção</option>
            <option value="Alerta">Alerta</option>
            <option value="Atraso">Atraso</option>
            <option value="Pendente">Pendente</option>
          </select>

          <button
            onClick={limparFiltros}
            title="Limpar todos os filtros"
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-100 hover:text-[#07519A] dark:border-[#1E4A7D] dark:bg-[#0E294D] dark:text-blue-100 dark:hover:bg-[#14396B]"
          >
            <RefreshCw size={14} />
            <span>Limpar</span>
          </button>
        </div>
      </div>

      {/* Indicadores clicáveis e gráfico */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:col-span-2">
          <Indicador
            titulo="Total de processos"
            valor={dadosSemSituacao.length}
            borda="border-l-[#07519A]"
            barraCor="bg-[#07519A] dark:bg-[#60A5FA]"
            ativo={situacaoPrazo === ''}
            onClick={() => setSituacaoPrazo('')}
          />

          <Indicador
            titulo="Dentro do Prazo"
            valor={quantidade('Dentro do Prazo')}
            totalBase={dadosSemSituacao.length}
            cor="text-emerald-600 dark:text-emerald-400"
            borda="border-l-emerald-500"
            barraCor="bg-emerald-500"
            ativo={situacaoPrazo === 'Prazo'}
            onClick={() => alternarSituacao('Prazo')}
          />

          <Indicador
            titulo="Atenção"
            valor={quantidade('Atenção')}
            totalBase={dadosSemSituacao.length}
            cor="text-amber-600 dark:text-amber-400"
            borda="border-l-amber-500"
            barraCor="bg-amber-500"
            ativo={situacaoPrazo === 'Atencao'}
            onClick={() => alternarSituacao('Atencao')}
          />

          <Indicador
            titulo="Alerta"
            valor={quantidade('Alerta')}
            totalBase={dadosSemSituacao.length}
            cor="text-orange-600 dark:text-orange-400"
            borda="border-l-orange-500"
            barraCor="bg-orange-500"
            ativo={situacaoPrazo === 'Alerta'}
            onClick={() => alternarSituacao('Alerta')}
          />

          <Indicador
            titulo="Atrasados"
            valor={quantidade('Atraso')}
            totalBase={dadosSemSituacao.length}
            cor="text-red-600 dark:text-red-400"
            borda="border-l-red-500"
            barraCor="bg-red-500"
            ativo={situacaoPrazo === 'Atraso'}
            onClick={() => alternarSituacao('Atraso')}
          />

          <Indicador
            titulo="Pendentes"
            valor={quantidade('Pendente')}
            totalBase={dadosSemSituacao.length}
            cor="text-slate-600 dark:text-slate-400"
            borda="border-l-slate-400"
            barraCor="bg-slate-400"
            ativo={situacaoPrazo === 'Pendente'}
            onClick={() => alternarSituacao('Pendente')}
          />
        </div>

        <GraficoStatus
          dados={dadosFiltrados}
          situacaoAtiva={situacaoPrazo}
          onSelecionarSituacao={alternarSituacao}
        />
      </div>

      <TabelaProcessos
        dados={dadosFiltrados}
        colunas={configuracao.colunas}
        dataInicio={configuracao.dataInicio}
        dataFim={configuracao.dataFim}
        tituloExportacao={configuracao.titulo}
        onSelecionarProcesso={setProcessoSelecionado}
      />

      <ProcessoDetalhesModal
        processo={processoSelecionado}
        dataInicio={configuracao.dataInicio}
        dataFim={configuracao.dataFim}
        onFechar={() => setProcessoSelecionado(null)}
      />
    </section>
  )
}
