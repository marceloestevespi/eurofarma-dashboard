
import type { ConfiguracaoSla } from './metricas'

export type ProcessoImportacao = {

  // Novos campos da base EUROFARMA_PROCESSOS
  referencia_pibernat?: string | null
  embarque_easy?: string | null
  responsavel_abertura?: string | null
  status_embarque?: string | null
  nome_exportador?: string | null
  importador?: string | null
  recinto_alfandegado?: string | null
  parametrizacao?: string | null
  status_liberacao_carga?: string | null
  data_recebimento_danfe?: string | null
  data_chegada_destino?: string | null
  free_time_demurrage?: number | null


  status: string
  fase_pipefy?: string | null
  referencia_cliente: string
  numero_processo: string
  responsavel: string
  planta: string
  categoria: string
  exportador: string
  modal: string

  // Datas já utilizadas na página Prontidão
  data_recebimento_pedido: string | null
  data_previsao_disponibilidade?: string | null
  data_recebimento_proforma: string | null
  data_conferencia_proforma: string | null
  analise_proforma?: string | null
  data_disponibilidade: string | null
  data_confirmacao_booking?: string | null
  data_efetiva_coleta?: string | null

  // Indicadores da página Indicadores
  data_recebimento_documentos?: string | null
  data_recebimento_copia_documentos?: string | null
  data_aprovacao_documentos?: string | null
  data_recebimento_draft_conhecimento?: string | null
  data_aprovacao_draft_conhecimento?: string | null
  data_etd?: string | null
  data_atd?: string | null
  data_recebimento_conhecimento_original?: string | null
  data_protocolo_li?: string | null
  data_envio_id?: string | null
  data_emissao_li?: string | null
  data_pagamento_gru?: string | null
  data_deferimento_li?: string | null

  // Etapas de desembaraço e pós-chegada
  data_eta?: string | null
  data_chegada_ata?: string | null
  data_presenca?: string | null
  processo_com_dta?: boolean | null
  data_registro_dta?: string | null
  data_chegada_eadi?: string | null
  data_presenca_eadi?: string | null
  data_presenca_registro?: string | null
  data_registro_di?: string | null
  data_desembaraco?: string | null
  data_solicitacao_danfe?: string | null
  data_emissao_danfe?: string | null
  data_liberacao_transporte?: string | null
  data_saida_recinto?: string | null
  data_entrega_fabrica?: string | null

  // Logística e faturamento
  data_emissao_nf?: string | null
  data_faturado?: string | null

  // Gestão de containers e demurrage
  data_devolucao_container?: string | null
  data_inicio_demurrage?: string | null
  valor_demurrage_usd?: number | null
  valor_demurrage_brl?: number | null

  // Armazenagem
  data_entrada_recinto?: string | null
  data_vencimento_armazenagem?: string | null

  // Identifica processos com ou sem LI
  possui_li?: boolean | null
}

export type StatusPrazo =
  | 'Dentro do Prazo'
  | 'Atenção'
  | 'Alerta'
  | 'Atraso'
  | 'Pendente'

export type ProcessoComPrazo = ProcessoImportacao & {
  horas: number
  dias: number
  farol: StatusPrazo
}

export type ColunaTabela = {
  chave: keyof ProcessoComPrazo
  titulo: string
}

export type ConfiguracaoControle = {
  titulo: string
  dataInicio: keyof ProcessoImportacao
  dataFim: keyof ProcessoImportacao
  colunas: ColunaTabela[]
  slaPorModal: ConfiguracaoSla
  tipoPrazo?: string
}
