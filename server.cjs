const express = require('express');
const cors = require('cors');
const path = require('path');
const { BigQuery } = require('@google-cloud/bigquery');

const app = express();
const PORT = process.env.PORT || 8080;

app.use(cors());
app.use(express.json());

const bigqueryProjectId = process.env.BIGQUERY_PROJECT_ID || process.env.GOOGLE_CLOUD_PROJECT || 'qualidade-poc';
const bigqueryLocation = process.env.BIGQUERY_LOCATION || 'southamerica-east1';
const bigqueryDatasetTable = process.env.BIGQUERY_TABLE || 'warehouse-pibernat.SPA.EUROFARMA_PROCESSOS';

const bigquery = new BigQuery({ projectId: bigqueryProjectId });

let memoryCache = { data: null, timestamp: 0 };
const CACHE_TTL_MS = 3 * 60 * 1000;

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'eurofarma-dashboard',
    timestamp: new Date().toISOString(),
    bigqueryProject: bigqueryProjectId,
    table: bigqueryDatasetTable,
  });
});

app.get('/api/audit', async (req, res) => {
  const relatorio = {
    horario: new Date().toISOString(),
    configuracao: {
      billingProject: bigqueryProjectId,
      location: bigqueryLocation,
      tabelaPrincipal: bigqueryDatasetTable,
    },
    tentativaProcessosQualidadePoc: null,
    tentativaProcessosWarehousePibernat: null,
    tentativaCardsSemDeduplicacao: null,
    tentativaCardsComDeduplicacao: null,
    duplicatasEncontradasEmCards: [],
    tabelasEurofarmaExistentes: null,
    viewsEurofarmaExistentes: null,
    colunasEurofarmaProcessos: null,
  };

  try {
    const [rows] = await bigquery.query({
      query: `SELECT TO_JSON_STRING(t) AS row_json FROM \`${bigqueryDatasetTable}\` AS t LIMIT 3`,
      location: bigqueryLocation,
    });

    if (rows.length) {
      const parsed = rows.map(r => JSON.parse(r.row_json));
      const cols = Object.keys(parsed[0]);
      const exemplo = {};

      for (const col of cols) {
        exemplo[col] = parsed.find(p => p[col] !== null && p[col] !== '')?.[col] ?? null;
      }

      relatorio.colunasEurofarmaProcessos = {
        totalColunas: cols.length,
        colunas: cols,
        exemplo,
      };
    }
  } catch (err) {
    relatorio.colunasEurofarmaProcessos = { erro: err.message };
  }

  try {
    const [rows] = await bigquery.query({
      query: `
        SELECT table_name, table_type
        FROM \`warehouse-pibernat.SPA.INFORMATION_SCHEMA.TABLES\`
        WHERE table_name LIKE '%EUROFARMA%'
      `,
      location: bigqueryLocation,
    });
    relatorio.tabelasEurofarmaExistentes = rows;
  } catch (err) {
    relatorio.tabelasEurofarmaExistentes = { erro: err.message };
  }

  try {
    const [rows] = await bigquery.query({
      query: `
        SELECT table_name, view_definition
        FROM \`warehouse-pibernat.SPA.INFORMATION_SCHEMA.VIEWS\`
        WHERE table_name LIKE '%EUROFARMA%'
      `,
      location: bigqueryLocation,
    });
    relatorio.viewsEurofarmaExistentes = rows;
  } catch (err) {
    relatorio.viewsEurofarmaExistentes = { erro: err.message };
  }

  try {
    const [rows] = await bigquery.query({
      query: `SELECT COUNT(*) AS total FROM \`${bigqueryDatasetTable}\``,
      location: bigqueryLocation,
    });
    relatorio.tentativaProcessosQualidadePoc = {
      status: 'sucesso',
      total: rows[0].total,
    };
  } catch (err) {
    relatorio.tentativaProcessosQualidadePoc = {
      status: 'erro',
      erro: err.message,
    };
  }

  try {
    const bqWarehouse = new BigQuery({ projectId: 'warehouse-pibernat' });
    const [rows] = await bqWarehouse.query({
      query: `SELECT COUNT(*) AS total FROM \`${bigqueryDatasetTable}\``,
      location: bigqueryLocation,
    });
    relatorio.tentativaProcessosWarehousePibernat = {
      status: 'sucesso',
      total: rows[0].total,
    };
  } catch (err) {
    relatorio.tentativaProcessosWarehousePibernat = {
      status: 'erro',
      erro: err.message,
    };
  }

  try {
    const [rows] = await bigquery.query({
      query: `SELECT COUNT(*) AS total FROM \`warehouse-pibernat.SPA.EUROFARMA_CARDS\``,
      location: bigqueryLocation,
    });
    relatorio.tentativaCardsSemDeduplicacao = {
      status: 'sucesso',
      total: rows[0].total,
    };
  } catch (err) {
    relatorio.tentativaCardsSemDeduplicacao = {
      status: 'erro',
      erro: err.message,
    };
  }

  try {
    const [rows] = await bigquery.query({
      query: `
        SELECT refer_ncia_cliente, refer_ncia_card, COUNT(*) AS qtd
        FROM \`warehouse-pibernat.SPA.EUROFARMA_CARDS\`
        GROUP BY refer_ncia_cliente, refer_ncia_card
        HAVING COUNT(*) > 1
        ORDER BY qtd DESC
      `,
      location: bigqueryLocation,
    });

    relatorio.duplicatasEncontradasEmCards = rows;

    const [dedup] = await bigquery.query({
      query: `
        SELECT COUNT(*) AS total
        FROM (
          SELECT *
          FROM \`warehouse-pibernat.SPA.EUROFARMA_CARDS\` AS t
          QUALIFY
            NULLIF(TRIM(refer_ncia_card), '') IS NULL
            OR ROW_NUMBER() OVER (
              PARTITION BY TRIM(refer_ncia_cliente), TRIM(refer_ncia_card)
              ORDER BY TO_JSON_STRING(t)
            ) = 1
        )
      `,
      location: bigqueryLocation,
    });

    relatorio.tentativaCardsComDeduplicacao = {
      status: 'sucesso',
      total: dedup[0].total,
    };
  } catch (err) {
    relatorio.tentativaCardsComDeduplicacao = {
      status: 'erro',
      erro: err.message,
    };
  }

  res.json(relatorio);
});

app.get('/api/processos', async (req, res) => {
  const forceRefresh = req.query.refresh === 'true';
  const now = Date.now();

  if (!forceRefresh && memoryCache.data && now - memoryCache.timestamp < CACHE_TTL_MS) {
    return res.json({
      origem: 'cache',
      total: memoryCache.data.length,
      atualizadoEm: new Date(memoryCache.timestamp).toISOString(),
      dados: memoryCache.data,
    });
  }

  const queryProcessos = `
    WITH cards_agg AS (
      SELECT
        TRIM(refer_ncia_cliente) AS ref_cliente,
        NULLIF(TRIM(refer_ncia_pibernat_1), '') AS ref_pibernat,
        ANY_VALUE(NULLIF(TRIM(current_phase), '')) AS current_phase,
        ANY_VALUE(NULLIF(TRIM(embarque_easy), '')) AS embarque_easy,
        ANY_VALUE(NULLIF(TRIM(status_geral_do_processo), '')) AS status_geral_do_processo,
        ANY_VALUE(NULLIF(TRIM(confirma_o_de_cancelamento_de_processo), '')) AS confirma_cancelamento,
        LOGICAL_OR(UPPER(TRIM(COALESCE(processo_com_dta, ''))) IN ('SIM', 'S', 'TRUE', 'YES')) AS processo_com_dta,
        MAX(registro_da_dta) AS registro_da_dta,
        MAX(chegada_da_carga_no_eadi) AS chegada_da_carga_no_eadi,
        MAX(presen_a_da_carga_no_eadi) AS presen_a_da_carga_no_eadi,
        MAX(data_da_solicita_o) AS data_da_solicita_o,
        MAX(previs_o_de_disponibilidade_da_carga) AS previs_o_de_disponibilidade_da_carga,
        MAX(carga_dispon_vel_na_origem_1) AS carga_dispon_vel_na_origem_1,
        MAX(data_efetiva_de_coleta_1) AS data_efetiva_de_coleta_1,
        MAX(recebimento_de_proforma) AS recebimento_de_proforma,
        MAX(conferencia_de_proforma) AS conferencia_de_proforma,
        ANY_VALUE(NULLIF(TRIM(an_lise_de_proforma), '')) AS an_lise_de_proforma,
        MAX(data_de_confirma_o_booking_1) AS data_confirmacao_booking,
        MAX(data_estimada_de_embarque_1) AS data_etd,
        MAX(COALESCE(data_estimada_de_chegada_1, data_estimada_de_chegada)) AS data_eta,
        MAX(recebimento_de_c_pia_de_documentos_1) AS data_recebimento_documentos_cards,
        MAX(aprova_o_de_c_pia_de_documentos_1) AS data_aprovacao_documentos_cards,
        MAX(recebimento_draft_bl_1) AS data_recebimento_draft_cards,
        MAX(aprova_o_draft_bl_1) AS data_aprovacao_draft_cards,
        MAX(data_efetiva_de_embarque_1) AS data_atd_cards,
        MAX(data_de_envio_instru_o_de_embarque_1) AS data_envio_id_cards,
        MAX(data_de_chegada_da_carga) AS data_chegada_ata_cards,
        MAX(data_do_recebimento_danfe) AS data_do_recebimento_danfe_cards,
        MAX(faturado) AS faturado_cards
      FROM \`warehouse-pibernat.SPA.EUROFARMA_CARDS\`
      WHERE NULLIF(TRIM(refer_ncia_cliente), '') IS NOT NULL
        AND NULLIF(TRIM(refer_ncia_pibernat_1), '') IS NOT NULL
      GROUP BY TRIM(refer_ncia_cliente), NULLIF(TRIM(refer_ncia_pibernat_1), '')
    ),

    processos_base AS (
      SELECT
        COALESCE(t.STATUS_PROCESSO, 'Pendente') AS status,
        COALESCE(t.REFERENCIA_CLIENTE, '') AS referencia_cliente,
        COALESCE(NULLIF(TRIM(t.REFERENCIA_PIBERNAT), ''), NULLIF(TRIM(t.REFERENCIA_CLIENTE), ''), 'S/N') AS numero_processo,
        COALESCE(t.RESPONSAVEL, 'Não informado') AS responsavel,
        COALESCE(t.PLANTA_IMPORTADOR, 'Não informada') AS planta,
        COALESCE(t.CATEGORIA, 'Geral') AS categoria,
        COALESCE(NULLIF(t.EXPORTADOR, ''), NULLIF(t.NOME_EXPORTADOR, ''), 'Não informado') AS exportador,
        COALESCE(t.MODAL, 'Não informado') AS modal,
        CAST(NULL AS BOOL) AS possui_li,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(cards_agg.data_da_solicita_o, t.DATA_SOLICITACAO)) AS data_recebimento_pedido,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(cards_agg.recebimento_de_proforma, t.RECEBIMENTO_PROFORMA)) AS data_recebimento_proforma,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(cards_agg.conferencia_de_proforma, t.CONFERENCIA_PROFORMA)) AS data_conferencia_proforma,
        COALESCE(cards_agg.an_lise_de_proforma, NULLIF(TRIM(t.ANALISE_PROFORMA), ''), '') AS analise_proforma,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(cards_agg.previs_o_de_disponibilidade_da_carga, t.PREVISAO_DISPONIBILIDADE_CARGA)) AS data_previsao_disponibilidade,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(cards_agg.carga_dispon_vel_na_origem_1, t.CARGA_DISPONIVEL)) AS data_disponibilidade,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(t.DATA_CONFIRMACAO_BOOKING, cards_agg.data_confirmacao_booking)) AS data_confirmacao_booking,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(t.DOCUMENTOS_RECEBIDOS, cards_agg.data_recebimento_documentos_cards)) AS data_recebimento_documentos,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(t.RECEBIMENTO_COPIA_DOCUMENTOS, cards_agg.data_recebimento_documentos_cards)) AS data_recebimento_copia_documentos,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.APROVACAO_COPIA_DOCUMENTOS) AS data_aprovacao_documentos,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(cards_agg.data_efetiva_de_coleta_1, t.DATA_EFETIVA_COLETA)) AS data_efetiva_coleta,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.RECEBIMENTO_DRAFT_BL) AS data_recebimento_draft_conhecimento,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.APROVACAO_DRAFT_BL) AS data_aprovacao_draft_conhecimento,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_ESTIMADA_EMBARQUE) AS data_etd,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.CONHECIMENTO_EMBARQUE) AS data_recebimento_conhecimento_original,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_EFETIVA_EMBARQUE) AS data_atd,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.ENVIO_INSTRUCAO_DESEMBARACO) AS data_envio_id,
        CAST(NULL AS STRING) AS data_protocolo_li,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_REALIZADA_IM0068_DATA_EMISSAO_LI) AS data_emissao_li,
        CAST(t.PAGAMENTO_GRU AS STRING) AS data_pagamento_gru,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_REALIZADA_IM0079_DEFERIMENTO_LI) AS data_deferimento_li,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.ESTIMADA_CHEGADA) AS data_eta,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_CHEGADA_CARGA) AS data_chegada_ata,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.PRESENCA_CARGA) AS data_presenca,
        COALESCE(cards_agg.processo_com_dta, FALSE) AS processo_com_dta,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', cards_agg.registro_da_dta) AS data_registro_dta,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', cards_agg.chegada_da_carga_no_eadi) AS data_chegada_eadi,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', cards_agg.presen_a_da_carga_no_eadi) AS data_presenca_eadi,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', IF(COALESCE(cards_agg.processo_com_dta, FALSE), cards_agg.presen_a_da_carga_no_eadi, t.PRESENCA_CARGA)) AS data_presenca_registro,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_REGISTRO_DI) AS data_registro_di,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_DESEMBARACO) AS data_desembaraco,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_SOLICITACAO_DANFE) AS data_solicitacao_danfe,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_EMISSAO_DANFE) AS data_emissao_danfe,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(t.DATA_RECEBIMENTO_DANFE, cards_agg.data_do_recebimento_danfe_cards)) AS data_recebimento_danfe,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.LIBERACAO_CARGA) AS data_liberacao_transporte,
        COALESCE(t.STATUS_LIBERACAO_CARGA, '') AS status_liberacao_carga,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.SAIDA_RECINTO) AS data_saida_recinto,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.CHEGADA_DESTINO) AS data_chegada_destino,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_ENTREGA_PLANTA) AS data_entrega_fabrica,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DATA_EMISSAO_NFSE) AS data_emissao_nf,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.DEVOLUCAO_EQUIPAMENTO) AS data_devolucao_container,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', t.VENCIMENTO_ARMAZENAGEM) AS data_vencimento_armazenagem,
        t.FREE_TIME_DEMURRAGE AS free_time_demurrage,
        t.REFERENCIA_PIBERNAT AS referencia_pibernat,
        COALESCE(cards_agg.embarque_easy, '') AS embarque_easy,
        t.RESPONSAVEL_ABERTURA AS responsavel_abertura,
        t.STATUS_EMBARQUE AS status_embarque,
        t.NOME_EXPORTADOR AS nome_exportador,
        t.IMPORTADOR AS importador,
        t.RECINTO_ALFANDEGADO AS recinto_alfandegado,
        t.PARAMETRIZACAO AS parametrizacao,
        COALESCE(
          IF(UPPER(COALESCE(cards_agg.confirma_cancelamento, '')) = 'SIM', 'Processo cancelado', NULL),
          IF(REGEXP_CONTAINS(UPPER(COALESCE(cards_agg.status_geral_do_processo, '')), r'CANCELAD'), cards_agg.status_geral_do_processo, NULL),
          cards_agg.current_phase,
          ''
        ) AS fase_pipefy,
        FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', cards_agg.faturado_cards) AS data_faturado,
        CAST(NULL AS STRING) AS data_inicio_demurrage,
        CAST(NULL AS FLOAT64) AS valor_demurrage_usd,
        CAST(NULL AS STRING) AS data_entrada_recinto
      FROM \`${bigqueryDatasetTable}\` AS t
      LEFT JOIN cards_agg
        ON TRIM(t.REFERENCIA_CLIENTE) = cards_agg.ref_cliente
        AND NULLIF(TRIM(t.REFERENCIA_PIBERNAT), '') = cards_agg.ref_pibernat
      WHERE NULLIF(TRIM(t.REFERENCIA_PIBERNAT), '') IS NOT NULL
      QUALIFY ROW_NUMBER() OVER (
        PARTITION BY TRIM(t.REFERENCIA_CLIENTE), TRIM(t.REFERENCIA_PIBERNAT)
        ORDER BY TO_JSON_STRING(t)
      ) = 1
    )

    SELECT * FROM processos_base

    UNION ALL

    SELECT
      COALESCE(
        IF(UPPER(COALESCE(c.confirma_o_de_cancelamento_de_processo, '')) = 'SIM', 'Processo cancelado', NULL),
        NULLIF(TRIM(c.status_geral_do_processo), ''),
        NULLIF(TRIM(c.current_phase), ''),
        'Pendente'
      ) AS status,
      COALESCE(c.refer_ncia_cliente, '') AS referencia_cliente,
      COALESCE(NULLIF(TRIM(c.refer_ncia_pibernat_1), ''), NULLIF(TRIM(c.refer_ncia_card), ''), NULLIF(TRIM(c.refer_ncia_cliente), ''), 'S/N') AS numero_processo,
      COALESCE(c.respons_vel, 'Não informado') AS responsavel,
      COALESCE(c.planta_do_importador, 'Não informada') AS planta,
      COALESCE(c.categoria, 'Geral') AS categoria,
      COALESCE(NULLIF(c.exportador, ''), NULLIF(c.nome_do_exportador, ''), 'Não informado') AS exportador,
      COALESCE(c.modal, 'Não informado') AS modal,
      CAST(NULL AS BOOL) AS possui_li,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_da_solicita_o) AS data_recebimento_pedido,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.recebimento_de_proforma) AS data_recebimento_proforma,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.conferencia_de_proforma) AS data_conferencia_proforma,
      COALESCE(c.an_lise_de_proforma, '') AS analise_proforma,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.previs_o_de_disponibilidade_da_carga) AS data_previsao_disponibilidade,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.carga_dispon_vel_na_origem_1) AS data_disponibilidade,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_de_confirma_o_booking_1) AS data_confirmacao_booking,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.recebimento_de_c_pia_de_documentos_1) AS data_recebimento_documentos,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.recebimento_de_c_pia_de_documentos_1) AS data_recebimento_copia_documentos,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.aprova_o_de_c_pia_de_documentos_1) AS data_aprovacao_documentos,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_efetiva_de_coleta_1) AS data_efetiva_coleta,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.recebimento_draft_bl_1) AS data_recebimento_draft_conhecimento,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.aprova_o_draft_bl_1) AS data_aprovacao_draft_conhecimento,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_estimada_de_embarque_1) AS data_etd,
      CAST(NULL AS STRING) AS data_recebimento_conhecimento_original,
      CAST(NULL AS STRING) AS data_atd,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_de_envio_instru_o_de_embarque_1) AS data_envio_id,
      CAST(NULL AS STRING) AS data_protocolo_li,
      CAST(NULL AS STRING) AS data_emissao_li,
      CAST(NULL AS STRING) AS data_pagamento_gru,
      CAST(NULL AS STRING) AS data_deferimento_li,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', COALESCE(c.data_estimada_de_chegada_1, c.data_estimada_de_chegada)) AS data_eta,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_de_chegada_da_carga) AS data_chegada_ata,
      CAST(NULL AS STRING) AS data_presenca,
      FALSE AS processo_com_dta,
      CAST(NULL AS STRING) AS data_registro_dta,
      CAST(NULL AS STRING) AS data_chegada_eadi,
      CAST(NULL AS STRING) AS data_presenca_eadi,
      CAST(NULL AS STRING) AS data_presenca_registro,
      CAST(NULL AS STRING) AS data_registro_di,
      CAST(NULL AS STRING) AS data_desembaraco,
      CAST(NULL AS STRING) AS data_solicitacao_danfe,
      CAST(NULL AS STRING) AS data_emissao_danfe,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.data_do_recebimento_danfe) AS data_recebimento_danfe,
      CAST(NULL AS STRING) AS data_liberacao_transporte,
      '' AS status_liberacao_carga,
      CAST(NULL AS STRING) AS data_saida_recinto,
      CAST(NULL AS STRING) AS data_chegada_destino,
      CAST(NULL AS STRING) AS data_entrega_fabrica,
      CAST(NULL AS STRING) AS data_emissao_nf,
      CAST(NULL AS STRING) AS data_devolucao_container,
      CAST(NULL AS STRING) AS data_vencimento_armazenagem,
      CAST(NULL AS FLOAT64) AS free_time_demurrage,
      c.refer_ncia_pibernat_1 AS referencia_pibernat,
      COALESCE(NULLIF(TRIM(c.embarque_easy), ''), '') AS embarque_easy,
      CAST(NULL AS STRING) AS responsavel_abertura,
      c.status_de_embarque AS status_embarque,
      c.nome_do_exportador AS nome_exportador,
      CAST(NULL AS STRING) AS importador,
      CAST(NULL AS STRING) AS recinto_alfandegado,
      CAST(NULL AS STRING) AS parametrizacao,
      COALESCE(c.current_phase, '') AS fase_pipefy,
      FORMAT_TIMESTAMP('%Y-%m-%dT%H:%M:%S', c.faturado) AS data_faturado,
      CAST(NULL AS STRING) AS data_inicio_demurrage,
      CAST(NULL AS FLOAT64) AS valor_demurrage_usd,
      CAST(NULL AS STRING) AS data_entrada_recinto
          FROM \`warehouse-pibernat.SPA.EUROFARMA_CARDS\` AS c
    WHERE NULLIF(TRIM(c.refer_ncia_cliente), '') IS NOT NULL
      AND NOT EXISTS (
        SELECT 1
        FROM \`${bigqueryDatasetTable}\` AS t_cancel
        WHERE TRIM(t_cancel.REFERENCIA_CLIENTE) = TRIM(c.refer_ncia_cliente)
          AND LOWER(TRIM(COALESCE(t_cancel.STATUS_PROCESSO, ''))) = 'processo cancelado'
      )
      AND NOT EXISTS (
        SELECT 1
        FROM processos_base AS pb
        WHERE TRIM(pb.referencia_cliente) = TRIM(c.refer_ncia_cliente)
          AND NULLIF(TRIM(pb.referencia_pibernat), '') = NULLIF(TRIM(c.refer_ncia_pibernat_1), '')
      )
  `;

  try {
    const [rows] = await bigquery.query({
      query: queryProcessos,
      location: bigqueryLocation,
    });

    memoryCache = { data: rows, timestamp: Date.now() };

    res.json({
      origem: 'bigquery',
      tabela: bigqueryDatasetTable,
      total: rows.length,
      atualizadoEm: new Date(memoryCache.timestamp).toISOString(),
      dados: rows,
    });
  } catch (err) {
    console.error('Erro ao consultar BigQuery:', err);

    if (memoryCache.data) {
      return res.json({
        origem: 'cache_fallback_apos_erro',
        total: memoryCache.data.length,
        atualizadoEm: new Date(memoryCache.timestamp).toISOString(),
        aviso: 'Erro na consulta mais recente; exibindo cache anterior.',
        dados: memoryCache.data,
      });
    }

    res.status(500).json({
      erro: 'Falha ao consultar BigQuery',
      detalhes: err.message,
    });
  }
});

const distPath = path.join(__dirname, 'dist');
app.use(express.static(distPath));

app.use((req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

app.listen(PORT, () => {
  console.log(`[eurofarma-dashboard] Servidor rodando na porta ${PORT}`);
  console.log(`[eurofarma-dashboard] BigQuery: ${bigqueryDatasetTable} (${bigqueryLocation})`);
});