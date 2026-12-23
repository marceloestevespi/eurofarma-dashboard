import { useEffect } from 'react'
import {
  X,
  Building2,
  Ship,
  Plane,
  Truck,
  User,
  Calendar,
  MapPin,
  Package,
  Clock,
  FileText,
} from 'lucide-react'
import type { ProcessoComPrazo, ProcessoImportacao } from '../../types/controle'
import { formatarDataExibicao } from '../../utils/calcularStatus'

type ProcessoDetalhesModalProps = {
  processo: ProcessoComPrazo | null
  dataInicio?: keyof ProcessoImportacao
  dataFim?: keyof ProcessoImportacao
  onFechar: () => void
}

const coresStatus: Record<string, string> = {
  'Dentro do Prazo': 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  Atenção: 'bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30',
  Alerta: 'bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30',
  Atraso: 'bg-red-500/15 text-red-700 dark:text-red-300 border-red-500/30',
  Pendente: 'bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-500/30',
}

type EtapaGrupo = {
  titulo: string
  campos: { chave: keyof ProcessoImportacao; label: string }[]
}

const gruposTimeline: EtapaGrupo[] = [
  {
    titulo: '1. Pré-Embarque & Documentação',
    campos: [
      { chave: 'data_recebimento_pedido', label: 'Data da Solicitação' },
      { chave: 'data_previsao_disponibilidade', label: 'Previsão Disponibilidade' },
      { chave: 'data_recebimento_proforma', label: 'Recebimento Proforma' },
      { chave: 'data_conferencia_proforma', label: 'Conferência Proforma' },
      { chave: 'data_disponibilidade', label: 'Carga Disponível' },
      { chave: 'data_confirmacao_booking', label: 'Confirmação Booking' },
      { chave: 'data_efetiva_coleta', label: 'Pick Up (Coleta Efetiva)' },
      { chave: 'data_recebimento_documentos', label: 'Recebimento Documentos' },
      { chave: 'data_aprovacao_documentos', label: 'Aprovação Documentos' },
      { chave: 'data_recebimento_draft_conhecimento', label: 'Recebimento Draft BL/AWB' },
      { chave: 'data_aprovacao_draft_conhecimento', label: 'Aprovação Draft BL/AWB' },
    ],
  },
  {
    titulo: '2. Embarque & Licença (LI)',
    campos: [
      { chave: 'data_etd', label: 'Embarque Previsto (ETD)' },
      { chave: 'data_atd', label: 'Embarque Efetivo (ATD)' },
      { chave: 'data_recebimento_conhecimento_original', label: 'Receb. Conhecimento Original' },
      { chave: 'data_envio_id', label: 'Envio Instrução Desembaraço' },
      { chave: 'data_emissao_li', label: 'Emissão LI' },
      { chave: 'data_pagamento_gru', label: 'Pagamento GRU' },
      { chave: 'data_protocolo_li', label: 'Protocolo LI' },
      { chave: 'data_deferimento_li', label: 'Deferimento LI' },
    ],
  },
  {
    titulo: '3. Chegada, DI & DANFE',
    campos: [
      { chave: 'data_eta', label: 'Chegada Prevista (ETA)' },
      { chave: 'data_chegada_ata', label: 'Chegada da Carga (ATA)' },
      { chave: 'data_presenca', label: 'Presença de Carga' },
      { chave: 'data_registro_dta', label: 'Registro da DTA' },
      { chave: 'data_chegada_eadi', label: 'Chegada no EADI' },
      { chave: 'data_presenca_eadi', label: 'Presença no EADI' },
      { chave: 'data_registro_di', label: 'Registro DI / DUIMP' },
      { chave: 'data_desembaraco', label: 'Desembaraço Aduaneiro' },
      { chave: 'data_solicitacao_danfe', label: 'Solicitação DANFE' },
      { chave: 'data_emissao_danfe', label: 'Emissão DANFE' },
      { chave: 'data_recebimento_danfe', label: 'Recebimento DANFE' },
      { chave: 'data_liberacao_transporte', label: 'Liberação Transporte' },
    ],
  },
  {
    titulo: '4. Entrega, Armazenagem & Containers',
    campos: [
      { chave: 'data_entrada_recinto', label: 'Entrada no Recinto' },
      { chave: 'data_vencimento_armazenagem', label: 'Vencimento Armazenagem' },
      { chave: 'data_saida_recinto', label: 'Saída do Recinto' },
      { chave: 'data_chegada_destino', label: 'Chegada Destino' },
      { chave: 'data_entrega_fabrica', label: 'Entrega na Fábrica' },
      { chave: 'data_devolucao_container', label: 'Devolução Container' },
      { chave: 'data_emissao_nf', label: 'Emissão NFSe' },
      { chave: 'data_faturado', label: 'Faturado' },
      { chave: 'data_inicio_demurrage', label: 'Início Demurrage' },
    ],
  },
]

function IconeModal({ modal }: { modal: string }) {
  const m = modal.toLowerCase()
  if (m.includes('aér') || m.includes('aer')) return <Plane size={15} />
  if (m.includes('mar')) return <Ship size={15} />
  return <Truck size={15} />
}

export function ProcessoDetalhesModal({
  processo,
  dataInicio,
  dataFim,
  onFechar,
}: ProcessoDetalhesModalProps) {
  useEffect(() => {
    if (!processo) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onFechar()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [processo, onFechar])

  if (!processo) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
      onClick={onFechar}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-[#1E4A7D] dark:bg-[#0E294D]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabeçalho do Modal */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-[#07519A] px-6 py-4 text-white dark:border-[#1E4A7D] dark:bg-[#071B33]">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                Embarque EASY: {processo.embarque_easy || '-'}
              </span>
              {(processo.referencia_pibernat || processo.numero_processo) && (
                <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                  Pibernat: {processo.referencia_pibernat || processo.numero_processo}
                </span>
              )}
              {processo.referencia_cliente && (
                <span className="rounded-md bg-white/15 px-2 py-0.5 text-xs font-semibold text-white">
                  Ref: {processo.referencia_cliente}
                </span>
              )}
              <span
                className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                  coresStatus[processo.farol] ?? 'bg-white/15 text-white'
                }`}
              >
                {processo.farol}
              </span>
            </div>
            <h3 className="text-base font-bold text-white sm:text-lg">
              {processo.status}
            </h3>
          </div>

          <div className="flex items-center gap-4">
            <div className="rounded-xl bg-white/10 px-3.5 py-1.5 text-right">
              <span className="block text-[10px] uppercase tracking-wider text-blue-200">
                Prazo na Métrica
              </span>
              <span className="text-sm font-bold text-white">
                {Math.round(processo.dias)} dia(s) ({processo.horas}h)
              </span>
            </div>

            <button
              type="button"
              onClick={onFechar}
              title="Fechar detalhes (Esc)"
              className="rounded-lg bg-white/10 p-2 text-white transition hover:bg-white/20"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Corpo com rolagem */}
        <div className="space-y-6 overflow-y-auto p-6">
          {/* Dados Gerais */}
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#07519A] dark:text-[#60A5FA]">
              <FileText size={14} />
              Dados Gerais do Processo
            </h4>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <Building2 size={12} /> Importador
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.importador || 'Não informado'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <MapPin size={12} /> Planta
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.planta || 'Não informada'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <Package size={12} /> Exportador
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.exportador || processo.nome_exportador || 'Não informado'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <IconeModal modal={processo.modal} /> Modal / Categoria
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.modal} • {processo.categoria}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <User size={12} /> Responsável
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.responsavel || 'Não informado'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <User size={12} /> Resp. Abertura
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.responsavel_abertura || '-'}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <MapPin size={12} /> Recinto / Parametrização
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.recinto_alfandegado || '-'}
                  {processo.parametrizacao ? ` • ${processo.parametrizacao}` : ''}
                </p>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-[#1B4478] dark:bg-[#091F3D]">
                <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase text-slate-500 dark:text-blue-200/70">
                  <Clock size={12} /> Free Time / Demurrage
                </span>
                <p className="mt-1 text-xs font-semibold text-slate-800 dark:text-white">
                  {processo.free_time_demurrage !== null && processo.free_time_demurrage !== undefined
                    ? `${processo.free_time_demurrage} dia(s)`
                    : '-'}
                  {processo.valor_demurrage_usd ? ` • US$ ${processo.valor_demurrage_usd}` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Linha do Tempo Completa */}
          <div>
            <h4 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#07519A] dark:text-[#60A5FA]">
              <Calendar size={14} />
              Linha do Tempo Completa das Etapas
            </h4>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {gruposTimeline.map((grupo) => (
                <div
                  key={grupo.titulo}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-[#1B4478] dark:bg-[#091F3D]"
                >
                  <h5 className="mb-3 border-b border-slate-200 pb-2 text-xs font-bold text-[#07519A] dark:border-[#1B4478] dark:text-[#93C5FD]">
                    {grupo.titulo}
                  </h5>

                  <div className="space-y-2">
                    {grupo.campos.map((campo) => {
                      const valorBruto = processo[campo.chave] as string | null | undefined
                      const formatado = formatarDataExibicao(valorBruto)
                      const ehInicio = dataInicio === campo.chave
                      const ehFim = dataFim === campo.chave

                      return (
                        <div
                          key={String(campo.chave)}
                          className={`flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs ${
                            ehInicio || ehFim
                              ? 'border border-[#07519A]/30 bg-blue-50 dark:border-[#60A5FA]/40 dark:bg-[#133866]'
                              : ''
                          }`}
                        >
                          <div className="flex items-center gap-2">
                            <span
                              className={`h-2 w-2 rounded-full ${
                                formatado !== '-'
                                  ? 'bg-emerald-500'
                                  : 'bg-slate-300 dark:bg-slate-600'
                              }`}
                            />
                            <span className="font-medium text-slate-700 dark:text-slate-200">
                              {campo.label}
                            </span>
                            {ehInicio && (
                              <span className="rounded bg-[#07519A] px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Início
                              </span>
                            )}
                            {ehFim && (
                              <span className="rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                                Fim
                              </span>
                            )}
                          </div>

                          <span
                            className={`font-mono text-[11px] ${
                              formatado !== '-'
                                ? 'font-semibold text-slate-900 dark:text-white'
                                : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {formatado}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
