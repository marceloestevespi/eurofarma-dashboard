import { useEffect, useMemo, useState } from 'react'
import { ArrowUpDown, ChevronLeft, ChevronRight, Download, FileSpreadsheet } from 'lucide-react'
import type {
  ProcessoComPrazo,
  ProcessoImportacao,
  ColunaTabela,
} from '../../types/controle'
import { formatarDataExibicao } from '../../utils/calcularStatus'

import * as XLSX from 'xlsx'

type TabelaProcessosProps = {
  dados: ProcessoComPrazo[]
  colunas: ColunaTabela[]
  dataInicio?: keyof ProcessoImportacao
  dataFim?: keyof ProcessoImportacao
  tituloExportacao?: string
  onSelecionarProcesso?: (processo: ProcessoComPrazo) => void
}

export const rotulosDatas: Partial<Record<keyof ProcessoImportacao, string>> = {
  data_recebimento_pedido: 'Data Solicitação',
  data_previsao_disponibilidade: 'Prev. Disponibilidade',
  data_recebimento_proforma: 'Receb. Proforma',
  data_conferencia_proforma: 'Conf. Proforma',
  data_disponibilidade: 'Disponibilidade',
  data_confirmacao_booking: 'Conf. Booking',
  data_efetiva_coleta: 'Pick Up',
  data_recebimento_documentos: 'Receb. Docs',
  data_aprovacao_documentos: 'Aprov. Docs',
  data_recebimento_draft_conhecimento: 'Receb. Draft',
  data_aprovacao_draft_conhecimento: 'Aprov. Draft',
  data_etd: 'Embarque Prev. (ETD)',
  data_atd: 'Embarque (ATD)',
  data_recebimento_conhecimento_original: 'Receb. Original',
  data_protocolo_li: 'Protocolo LI',
  data_envio_id: 'Envio ID',
  data_emissao_li: 'Emissão LI',
  data_pagamento_gru: 'Pgto GRU',
  data_deferimento_li: 'Deferimento LI',
  data_eta: 'Chegada Prev. (ETA)',
  data_chegada_ata: 'Chegada (ATA)',
  data_presenca: 'Presença Carga',
  data_registro_dta: 'Registro DTA',
  data_chegada_eadi: 'Chegada EADI',
  data_presenca_eadi: 'Presença EADI',
  data_presenca_registro: 'Presença (Carga/EADI)',
  data_registro_di: 'Registro DI',
  data_desembaraco: 'Desembaraço',
  data_solicitacao_danfe: 'Solic. DANFE',
  data_emissao_danfe: 'Emissão DANFE',
  data_recebimento_danfe: 'Receb. DANFE',
  data_liberacao_transporte: 'Lib. Transporte',
  data_saida_recinto: 'Saída Recinto',
  data_chegada_destino: 'Chegada Destino',
  data_entrega_fabrica: 'Entrega Fábrica',
  data_emissao_nf: 'Emissão NF',
  data_faturado: 'Faturado',
  data_devolucao_container: 'Dev. Container',
  data_inicio_demurrage: 'Início Demurrage',
  data_entrada_recinto: 'Entrada Recinto',
  data_vencimento_armazenagem: 'Venc. Armazenagem',
}

const coresStatus: Record<string, string> = {
  'Dentro do Prazo': 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  Atenção: 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  Alerta: 'bg-orange-500/15 text-orange-700 dark:text-orange-300',
  Atraso: 'bg-red-500/15 text-red-700 dark:text-red-300',
  Pendente: 'bg-slate-500/15 text-slate-600 dark:text-slate-300',
}

const ITENS_POR_PAGINA = 12

export function TabelaProcessos({
  dados,
  colunas,
  dataInicio,
  dataFim,
  tituloExportacao = 'processos',
  onSelecionarProcesso,
}: TabelaProcessosProps) {
  const [ordenarPor, setOrdenarPor] = useState<keyof ProcessoComPrazo | null>('dias')
  const [direcao, setDirecao] = useState<'asc' | 'desc'>('desc')
  const [pagina, setPagina] = useState(1)

  useEffect(() => {
    setPagina(1)
  }, [dados])

  // Monta visão enxuta sem barra de rolagem horizontal, incluindo Embarque EASY / Ref. ISI e datas de referência.
  const colunasVisiveis = useMemo<ColunaTabela[]>(() => {
    const lista: ColunaTabela[] = [
      { chave: 'referencia_cliente', titulo: 'Ref. Cliente' },
      { chave: 'embarque_easy', titulo: 'Embarque EASY' },
      { chave: 'status', titulo: 'Status' },
      { chave: 'planta', titulo: 'Planta' },
      { chave: 'exportador', titulo: 'Exportador' },
      { chave: 'modal', titulo: 'Modal' },
    ]

    if (dataInicio) {
      lista.push({
        chave: dataInicio,
        titulo: rotulosDatas[dataInicio] ?? String(dataInicio),
      })
    }
    if (dataFim && dataFim !== dataInicio) {
      lista.push({
        chave: dataFim,
        titulo: rotulosDatas[dataFim] ?? String(dataFim),
      })
    }

    // Preserva colunas extras específicas se existirem fora do padrão
    const jaIncluidas = new Set(lista.map((c) => c.chave))
    for (const c of colunas) {
      if (
        c.chave !== 'horas' &&
        c.chave !== 'categoria' &&
        c.chave !== 'responsavel' &&
        c.chave !== 'dias' &&
        c.chave !== 'farol' &&
        !jaIncluidas.has(c.chave)
      ) {
        lista.push(c)
        jaIncluidas.add(c.chave)
      }
    }

    lista.push({ chave: 'dias', titulo: 'Dias' })
    lista.push({ chave: 'farol', titulo: 'Farol' })
    return lista
  }, [colunas, dataInicio, dataFim])

  const dadosOrdenados = useMemo(() => {
    if (!ordenarPor) return dados
    return [...dados].sort((a, b) => {
      const va = a[ordenarPor]
      const vb = b[ordenarPor]
      if (va === vb) return 0
      if (va === null || va === undefined || va === '') return 1
      if (vb === null || vb === undefined || vb === '') return -1

      const comp =
        typeof va === 'number' && typeof vb === 'number'
          ? va - vb
          : String(va).localeCompare(String(vb), 'pt-BR')

      return direcao === 'asc' ? comp : -comp
    })
  }, [dados, ordenarPor, direcao])

  const totalPaginas = Math.max(1, Math.ceil(dadosOrdenados.length / ITENS_POR_PAGINA))
  const paginaAtual = Math.min(pagina, totalPaginas)
  const dadosPaginados = useMemo(() => {
    const inicio = (paginaAtual - 1) * ITENS_POR_PAGINA
    return dadosOrdenados.slice(inicio, inicio + ITENS_POR_PAGINA)
  }, [dadosOrdenados, paginaAtual])

  function alternarOrdenacao(chave: keyof ProcessoComPrazo) {
    if (ordenarPor === chave) {
      setDirecao((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setOrdenarPor(chave)
      setDirecao('desc')
    }
  }

  function exportarCsv() {
    const cabecalho = colunasVisiveis.map((c) => `"${c.titulo}"`).join(';')
    const linhas = dadosOrdenados.map((processo) =>
      colunasVisiveis
        .map((coluna) => {
          const valor = processo[coluna.chave]
          const ehData = String(coluna.chave).startsWith('data_')
          let texto = ''
          if (coluna.chave === 'dias' && valor !== null && valor !== undefined) {
            texto = String(Math.round(Number(valor)))
          } else if (ehData) {
            texto = formatarDataExibicao(valor as string | null | undefined)
          } else if (valor !== null && valor !== undefined) {
            texto = String(valor)
          }
          return `"${texto.replace(/"/g, '""')}"`
        })
        .join(';'),
    )
    const csv = '\uFEFF' + [cabecalho, ...linhas].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${tituloExportacao.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }


  function exportarExcel() {
    const dadosExcel = dadosOrdenados.map((processo) => {
      const linha: Record<string, string | number> = {}

      colunasVisiveis.forEach((coluna) => {
        const valor = processo[coluna.chave]
        const ehData = String(coluna.chave).startsWith('data_')

        let texto: string | number = ''

        if (coluna.chave === 'dias' && valor !== null && valor !== undefined) {
          texto = Math.round(Number(valor))
        } else if (ehData) {
          texto = formatarDataExibicao(valor as string | null | undefined)
        } else if (valor !== null && valor !== undefined) {
          texto = String(valor)
        }

        linha[coluna.titulo] = texto
      })

      return linha
    })

    const planilha = XLSX.utils.json_to_sheet(dadosExcel)

    planilha['!cols'] = colunasVisiveis.map((coluna) => ({
      wch: Math.max(coluna.titulo.length + 4, 18),
    }))

    const workbook = XLSX.utils.book_new()

    XLSX.utils.book_append_sheet(workbook, planilha, 'Processos')

    const nomeArquivo = tituloExportacao
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')

    XLSX.writeFile(workbook, `${nomeArquivo}.xlsx`)
  }


  const colunasTruncadas = new Set<keyof ProcessoComPrazo>([
    'status',
    'responsavel',
    'planta',
    'exportador',
    'etapa_resumo' as keyof ProcessoComPrazo,
  ])

  return (
    <div className="mt-5 border-t border-slate-200 pt-4 dark:border-[#1B4478]">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-blue-200/80">
        <span>
          Exibindo <strong className="text-slate-700 dark:text-white">{dadosOrdenados.length}</strong> registro(s)
          {onSelecionarProcesso && dadosOrdenados.length > 0 && (
            <span className="ml-2 hidden text-[11px] text-slate-400 sm:inline dark:text-blue-300/70">
              • Clique em uma linha para abrir todos os detalhes
            </span>
          )}
        </span>

        <div className="flex items-center gap-2">
          {totalPaginas > 1 && (
            <div className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 dark:border-[#1E4A7D] dark:bg-[#091F3D]">
              <button
                type="button"
                disabled={paginaAtual <= 1}
                onClick={() => setPagina((p) => Math.max(1, p - 1))}
                className="rounded p-0.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30 dark:text-blue-100 dark:hover:bg-[#14396B]"
                title="Página anterior"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-1.5 text-[11px] font-semibold text-slate-700 dark:text-blue-100">
                {paginaAtual} / {totalPaginas}
              </span>
              <button
                type="button"
                disabled={paginaAtual >= totalPaginas}
                onClick={() => setPagina((p) => Math.min(totalPaginas, p + 1))}
                className="rounded p-0.5 text-slate-600 hover:bg-slate-200 disabled:opacity-30 dark:text-blue-100 dark:hover:bg-[#14396B]"
                title="Próxima página"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          )}

          {dadosOrdenados.length > 0 && (
            <>
              <button
                type="button"
                onClick={exportarCsv}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-[#07519A] dark:border-[#1E4A7D] dark:bg-[#091F3D] dark:text-blue-100 dark:hover:bg-[#14396B]"
              >
                <Download size={13} />
                Exportar CSV
              </button>

              <button
                type="button"
                onClick={exportarExcel}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 hover:text-[#07519A] dark:border-[#1E4A7D] dark:bg-[#091F3D] dark:text-blue-100 dark:hover:bg-[#14396B]"
              >
                <FileSpreadsheet size={13} />
                Exportar Excel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Visão única enxuta sem barra de rolagem horizontal */}
      <div className="overflow-hidden rounded-lg border border-slate-200 dark:border-[#1B4478]">
        <table className="w-full table-auto border-collapse text-left text-[11px]">
          <thead>
            <tr>
              {colunasVisiveis.map((coluna) => (
                <th
                  key={coluna.chave}
                  onClick={() => alternarOrdenacao(coluna.chave)}
                  title="Clique para ordenar"
                  className="cursor-pointer border-b border-slate-200 bg-[#07519A] px-2.5 py-2.5 font-semibold text-white select-none hover:bg-[#064585] dark:border-[#1E4A7D] dark:bg-[#07519A] dark:text-white dark:hover:bg-[#0A62BA]"
                >
                  <span className="inline-flex items-center gap-1">
                    {coluna.titulo}
                    <ArrowUpDown size={10} className={ordenarPor === coluna.chave ? 'opacity-100' : 'opacity-40'} />
                  </span>
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-100 dark:divide-[#1B4478]">
            {dadosPaginados.map((processo, index) => (
              <tr
                key={`${processo.numero_processo}-${processo.referencia_cliente}-${index}`}
                onClick={() => onSelecionarProcesso?.(processo)}
                className={`bg-white text-slate-700 transition hover:bg-blue-50/70 dark:bg-[#0E294D] dark:text-blue-50 dark:hover:bg-[#14396B] ${onSelecionarProcesso ? 'cursor-pointer' : ''
                  }`}
              >
                {colunasVisiveis.map((coluna) => {
                  const valor = processo[coluna.chave]
                  const ehStatus = coluna.chave === 'farol'
                  const ehData = String(coluna.chave).startsWith('data_')
                  const truncar = colunasTruncadas.has(coluna.chave)

                  let valorExibido: string | number = '-'
                  if (coluna.chave === 'dias' && valor !== null && valor !== undefined) {
                    valorExibido = Math.round(Number(valor))
                  } else if (coluna.chave === 'numero_processo') {
                    valorExibido =
                      processo.referencia_pibernat?.trim() ||
                      processo.numero_processo ||
                      '-'
                  } else if (ehData) {
                    valorExibido = formatarDataExibicao(
                      valor as string | null | undefined,
                    )
                  } else if (valor !== null && valor !== undefined && String(valor).trim() !== '') {
                    valorExibido = String(valor)
                  }

                  const tituloCelula =
                    coluna.chave === 'dias'
                      ? `${processo.horas} horas (${processo.dias} dias)`
                      : String(valorExibido)

                  return (
                    <td
                      key={coluna.chave}
                      title={tituloCelula}
                      className={`px-2.5 py-2 ${
                        truncar ? 'max-w-[155px] truncate' : 'whitespace-nowrap'
                      } ${
                        coluna.chave === 'embarque_easy' || coluna.chave === 'numero_processo'
                          ? 'font-semibold text-[#07519A] dark:text-[#93C5FD]'
                          : ''
                        }`}
                    >
                      {ehStatus ? (
                        <span
                          className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${coresStatus[String(valor)] ??
                            'bg-slate-500/15 text-slate-500'
                            }`}
                        >
                          {String(valor ?? '-')}
                        </span>
                      ) : (
                        valorExibido
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}

            {dadosPaginados.length === 0 && (
              <tr>
                <td
                  colSpan={colunasVisiveis.length}
                  className="bg-white py-10 text-center text-slate-400 dark:bg-[#0E294D] dark:text-blue-200/60"
                >
                  Nenhum processo encontrado.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}
