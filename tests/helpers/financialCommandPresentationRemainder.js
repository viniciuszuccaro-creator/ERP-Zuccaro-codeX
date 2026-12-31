import assert from 'node:assert/strict';
import {caixaPdvPresentationHunks} from './caixaPdvPresentationHunks.js';

const reviewedPresentation = {
  "caixa-central/OrdensLiquidacaoPendentes": [
    [
      "      const ordem = ordensLiquidacao.find(o => o.id === ordemId);\n      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error(\"Sem contexto ou permissão para liquidar.\");\n      ",
      "      const ordem = ordensLiquidacao.find(o => o.id === ordemId);\n      if (!contextoValido || !podeLiquidarOrdem(ordem)) throw new Error(\"Sem contexto ou permissao para liquidar.\");\n      ",
    ],
    [
      "          if (ordem.tipo_operacao === 'Recebimento') {\n            if (!podeReceber) throw new Error(\"Sem permissão para receber titulo.\");\n            await updateInContext('ContaReceber', titulo.titulo_id, {",
      "          if (ordem.tipo_operacao === 'Recebimento') {\n            if (!podeReceber) throw new Error(\"Sem permissao para receber titulo.\");\n            await updateInContext('ContaReceber', titulo.titulo_id, {",
    ],
    [
      "          } else if (ordem.tipo_operacao === 'Pagamento') {\n            if (!podePagar) throw new Error(\"Sem permissão para pagar titulo.\");\n            await updateInContext('ContaPagar', titulo.titulo_id, {",
      "          } else if (ordem.tipo_operacao === 'Pagamento') {\n            if (!podePagar) throw new Error(\"Sem permissao para pagar titulo.\");\n            await updateInContext('ContaPagar', titulo.titulo_id, {",
    ],
    [
      "\n    if (!window.confirm('Confirmar liquidação desta ordem e baixa dos títulos vinculados?')) {\n      await auditarOrdem({",
      "\n    if (!window.confirm('Confirmar liquidacao desta ordem e baixa dos titulos vinculados?')) {\n      await auditarOrdem({",
    ],
    [
      "          <div className=\"max-h-[500px] overflow-auto\">\n            <Table aria-label=\"Tabela Ordens Liquidação Pendentes\">\n              <TableHeader>",
      "          <div className=\"max-h-[500px] overflow-auto\">\n            <Table>\n              <TableHeader>",
    ],
    [
      "                          onClick={() => {\n                            if (!window.confirm('Cancelar esta ordem de liquidação?')) {\n                              auditarOrdem({ acao: 'Cancelamento', ordem, descricao: 'Usuario cancelou a confirmacao de cancelamento da ordem.', sucesso: false });",
      "                          onClick={() => {\n                            if (!window.confirm('Cancelar esta ordem de liquidacao?')) {\n                              auditarOrdem({ acao: 'Cancelamento', ordem, descricao: 'Usuario cancelou a confirmacao de cancelamento da ordem.', sucesso: false });",
    ],
    [
      "              <Clock className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n              <p role=\"status\" aria-live=\"polite\">Nenhuma ordem pendente de liquidação</p>\n            </div>",
      "              <Clock className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n              <p>Nenhuma ordem pendente de liquidação</p>\n            </div>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"ordensliquidacao-forma-de-pagamento\">Forma de Pagamento *</Label>\n                  <Select value={formaPagamentoLiquidacao} onValueChange={setFormaPagamentoLiquidacao} disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending}>\n                    <SelectTrigger id=\"ordensliquidacao-forma-de-pagamento\"><SelectValue placeholder=\"Selecione…\" /></SelectTrigger>\n                    <SelectContent>",
      "                <div>\n                  <Label>Forma de Pagamento *</Label>\n                  <Select value={formaPagamentoLiquidacao} onValueChange={setFormaPagamentoLiquidacao} disabled={!contextoValido || !podeLiquidar || liquidarOrdemMutation.isPending}>\n                    <SelectTrigger><SelectValue placeholder=\"Selecione...\" /></SelectTrigger>\n                    <SelectContent>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"ordensliquidacaope-observacoes\">Observações</Label>\n                  <Textarea id=\"ordensliquidacaope-observacoes\"\n                    value={observacoesLiquidacao}\n                    onChange={(e) => setObservacoesLiquidacao(e.target.value)}\n                    placeholder=\"Observações sobre a liquidação…\"\n                    rows={3}",
      "                <div>\n                  <Label>Observações</Label>\n                  <Textarea\n                    value={observacoesLiquidacao}\n                    onChange={(e) => setObservacoesLiquidacao(e.target.value)}\n                    placeholder=\"Observações sobre a liquidação...\"\n                    rows={3}",
    ],
  ],
  "CartoesACompensar": [
    [
      "    } catch (error) {\n      console.warn(\"Falha ao auditar cartão a compensar:\", error);\n    }",
      "    } catch (error) {\n      console.warn(\"Falha ao auditar cartao a compensar:\", error);\n    }",
    ],
    [
      "      if (!contextoValido || !canConciliarCartoes) {\n        throw new Error(\"Sem contexto ou permissão para conciliar cartão.\");\n      }\n      if (!cartao?.id || Number(cartao.valor_liquido || 0) <= 0) {\n        throw new Error(\"Cartão sem valor líquido válido para compensação.\");\n      }",
      "      if (!contextoValido || !canConciliarCartoes) {\n        throw new Error(\"Sem contexto ou permissao para conciliar cartao.\");\n      }\n      if (!cartao?.id || Number(cartao.valor_liquido || 0) <= 0) {\n        throw new Error(\"Cartao sem valor liquido valido para compensacao.\");\n      }",
    ],
    [
      "      queryClient.invalidateQueries({ queryKey: [\"movimento-cartao\"] });\n      toast.success(\"Cartão compensado com sucesso!\");\n    },\n    onError: (error) => {\n      toast.error(error.message || \"Falha ao conciliar cartão.\");\n    }",
      "      queryClient.invalidateQueries({ queryKey: [\"movimento-cartao\"] });\n      toast.success(\"Cartao compensado com sucesso!\");\n    },\n    onError: (error) => {\n      toast.error(error.message || \"Falha ao conciliar cartao.\");\n    }",
    ],
    [
      "      });\n      toast.error(\"Selecione grupo/empresa e confirme permissão para conciliar.\");\n      return;",
      "      });\n      toast.error(\"Selecione grupo/empresa e confirme permissao para conciliar.\");\n      return;",
    ],
    [
      "      });\n      toast.error(\"Cartão sem valor líquido válido para compensação.\");\n      return;\n    }\n    if (!window.confirm(`Confirmar compensação do cartão ${cartao.nsu || cartao.id} no valor de R$ ${Number(cartao.valor_liquido || 0).toFixed(2)}?`)) {\n      await auditarCartao({",
      "      });\n      toast.error(\"Cartao sem valor liquido valido para compensacao.\");\n      return;\n    }\n    if (!window.confirm(`Confirmar compensacao do cartao ${cartao.nsu || cartao.id} no valor de R$ ${Number(cartao.valor_liquido || 0).toFixed(2)}?`)) {\n      await auditarCartao({",
    ],
    [
      "\n  if (isLoading) return <div className=\"p-6\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando cartoes...</div>;\n",
      "\n  if (isLoading) return <div className=\"p-6\">Carregando cartoes...</div>;\n",
    ],
    [
      "          <AlertCircle className=\"h-5 w-5 text-amber-600\" />\n          <AlertDescription>Selecione grupo ou empresa e confirme permissão para visualizar cartões a compensar.</AlertDescription>\n        </Alert>",
      "          <AlertCircle className=\"h-5 w-5 text-amber-600\" />\n          <AlertDescription>Selecione grupo ou empresa e confirme permissao para visualizar cartoes a compensar.</AlertDescription>\n        </Alert>",
    ],
    [
      "              data-permission=\"Financeiro.Cartoes.visualizar\"\n             aria-label=\"Filtrar status dos cartões a compensar\">\n              <option value=\"todos\">Todos</option>",
      "              data-permission=\"Financeiro.Cartoes.visualizar\"\n            >\n              <option value=\"todos\">Todos</option>",
    ],
    [
      "          <div className=\"overflow-x-auto\">\n            <table className=\"w-full\" aria-label=\"Tabela de cartões a compensar\">\n              <thead className=\"bg-slate-50\">",
      "          <div className=\"overflow-x-auto\">\n            <table className=\"w-full\">\n              <thead className=\"bg-slate-50\">",
    ],
    [
      "                  <tr>\n                    <td colSpan={11} className=\"text-center p-6 text-slate-500\" role=\"status\" aria-live=\"polite\">\n                      Nenhum cartão encontrado\n                    </td>",
      "                  <tr>\n                    <td colSpan={11} className=\"text-center p-6 text-slate-500\">\n                      Nenhum cartao encontrado\n                    </td>",
    ],
  ],
  CaixaPDVCompleto: caixaPdvPresentationHunks,
  "DuplicarMesAnterior": [
    [
      "          <div>\n            <Label htmlFor=\"duplicarmesanter-empresa-opcional\">Empresa (Opcional)</Label>\n            <Select value={empresaSelecionada} onValueChange={setEmpresaSelecionada}>\n              <SelectTrigger id=\"duplicarmesanter-empresa-opcional\">\n                <SelectValue placeholder=\"Todas as empresas\" />",
      "          <div>\n            <Label>Empresa (Opcional)</Label>\n            <Select value={empresaSelecionada} onValueChange={setEmpresaSelecionada}>\n              <SelectTrigger>\n                <SelectValue placeholder=\"Todas as empresas\" />",
    ],
    [
      "            <div>\n              <Label htmlFor=\"duplicarmesanterio-mes-de-referencia-origem\">Mês de Referência (Origem)</Label>\n              <Input id=\"duplicarmesanterio-mes-de-referencia-origem\"\n                type=\"month\"",
      "            <div>\n              <Label>Mês de Referência (Origem)</Label>\n              <Input\n                type=\"month\"",
    ],
    [
      "            <div>\n              <Label htmlFor=\"duplicarmesanterio-mes-destino\">Mês Destino</Label>\n              <Input id=\"duplicarmesanterio-mes-destino\"\n                type=\"month\"",
      "            <div>\n              <Label>Mês Destino</Label>\n              <Input\n                type=\"month\"",
    ],
    [
      "            <div className=\"border rounded-lg overflow-hidden\">\n              <Table aria-label=\"Tabela de duplicação do mês anterior\">\n                <TableHeader>",
      "            <div className=\"border rounded-lg overflow-hidden\">\n              <Table>\n                <TableHeader>",
    ],
    [
      "                    <TableHead className=\"w-12\">\n                      <Checkbox aria-label=\"Selecionar todos\"\n                        checked={contasSelecionadas.length === contasMesAnterior.length}",
      "                    <TableHead className=\"w-12\">\n                      <Checkbox\n                        checked={contasSelecionadas.length === contasMesAnterior.length}",
    ],
  ],
  "SimularPagamentoModal": [
    [
        "import usePermissions from \"@/components/lib/usePermissions\";\nimport { pertenceAEmpresa, podeSimularBaixaReceber, tituloAdmiteSimulacao } from \"@/components/lib/financeiroTituloPolicy\";\nimport useCobrancaOperationVersion from \"./useCobrancaOperationVersion\";",
        "import usePermissions from \"@/components/lib/usePermissions\";\nimport { pertenceAEmpresa } from \"@/components/lib/financeiroTituloPolicy\";\nimport useCobrancaOperationVersion from \"./useCobrancaOperationVersion\";"
    ],
    [
        "  const { hasPermission, isLoading: permissoesCarregando } = usePermissions();\n  const contextoApto = Boolean(isOpen && user?.id && contextoValido && groupId && empresaId\n    && !contextoCarregando && !permissoesCarregando && podeSimularBaixaReceber(hasPermission)\n    && contaReceber?.id && pertenceAEmpresa(contaReceber, groupId, empresaId));\n  const podeEnviar = contextoApto && tituloAdmiteSimulacao(contaReceber);\n",
        "  const { hasPermission, isLoading: permissoesCarregando } = usePermissions();\n  const podeSimular = hasPermission(\"Financeiro\", \"ContaReceber\", \"simular_pagamento\")\n    || hasPermission(\"Financeiro\", \"Contas a Receber\", \"simular_pagamento\");\n  const podeBaixar = [\"baixar\", \"receber\", \"liquidar\"].some((acao) => hasPermission(\"Financeiro\", \"ContaReceber\", acao));\n  const contextoApto = Boolean(isOpen && user?.id && contextoValido && groupId && empresaId\n    && !contextoCarregando && !permissoesCarregando && podeSimular && podeBaixar\n    && contaReceber?.id && pertenceAEmpresa(contaReceber, groupId, empresaId));\n  const podeEnviar = contextoApto && contaReceber.status_cobranca === \"gerada_simulada\"\n    && [\"Pendente\", \"Atrasado\"].includes(contaReceber.status);\n"
    ],
    [
        "      if (tituloAtual?.id !== contaReceber.id || !pertenceAEmpresa(tituloAtual, groupId, empresaId)\n        || !tituloAdmiteSimulacao(tituloAtual)) {\n        throw new Error(\"O título já mudou, possui recebimento anterior ou está fora do contexto ativo.\");\n      }",
        "      if (tituloAtual?.id !== contaReceber.id || !pertenceAEmpresa(tituloAtual, groupId, empresaId)\n        || tituloAtual.status_cobranca !== \"gerada_simulada\" || ![\"Pendente\", \"Atrasado\"].includes(tituloAtual.status)) {\n        throw new Error(\"O título já mudou ou está fora do contexto ativo.\");\n      }"
    ],
    [
        "    forma_pagamento: formasSimuladas.has(contaReceber?.forma_cobranca) ? contaReceber.forma_cobranca : 'PIX',\n    valor_pago: Number(contaReceber?.valor ?? contaReceber?.valor_total ?? 0),\n    data_pagamento: new Date().toISOString().split('T')[0]",
        "    forma_pagamento: formasSimuladas.has(contaReceber?.forma_cobranca) ? contaReceber.forma_cobranca : 'PIX',\n    valor_pago: contaReceber?.valor || 0,\n    data_pagamento: new Date().toISOString().split('T')[0]"
    ],
    [
        "\n      const valorAtual = Number(tituloAtual.valor ?? tituloAtual.valor_total);\n      const valorJaRecebido = Number(tituloAtual.valor_recebido ?? 0);\n      const centavos = Math.round(valorAtual * 100);\n      if (!Number.isSafeInteger(centavos) || centavos <= 0\n        || valorAtual !== centavos / 100 || valor !== valorAtual || valorJaRecebido !== 0) {\n        throw new Error(\"A simulação exige o valor integral atualizado e um título sem recebimento anterior.\");\n      }\n\n      const simulacoesExistentes = await base44.entities.PagamentoOmnichannel.filter({",
        "\n      const simulacoesExistentes = await base44.entities.PagamentoOmnichannel.filter({"
    ],
    [
        "                  <strong>ℹ️ Modo Simulação:</strong> Esta ação simula um webhook do gateway de pagamento,\n                  criando o recebimento integral do título e os registros relacionados.\n                </AlertDescription>",
        "                  <strong>ℹ️ Modo Simulação:</strong> Esta ação simula um webhook do gateway de pagamento,\n                  criando todo o fluxo: PagamentoOmnichannel → Baixa CR → Ordem Caixa → Histórico Cliente\n                </AlertDescription>"
    ],
    [
        "                      value={dadosSimulacao.valor_pago}\n                      readOnly\n                    />",
        "                      value={dadosSimulacao.valor_pago}\n                      onChange={(e) => setDadosSimulacao({\n                        ...dadosSimulacao, \n                        valor_pago: parseFloat(e.target.value) || 0\n                      })}\n                    />"
    ],
    [
        "  const simularPagamentoMutation = useMutation({\n    scope: { id: JSON.stringify([\"simular-pagamento\", groupId, empresaId, contaReceber?.id]) },\n    mutationFn: async (/** @type {number} */ versao) => {",
        "  const simularPagamentoMutation = useMutation({\n    mutationFn: async (/** @type {number} */ versao) => {"
    ],
    [
        "\n      const simulacoesExistentes = await base44.entities.PagamentoOmnichannel.filter({\n        group_id: groupId,\n        empresa_id: empresaId,\n        conta_receber_id: tituloAtual.id,\n        origem_pagamento: \"Simulação Manual\",\n      }, \"-created_date\", 1);\n      verificarOperacao();\n      if (!Array.isArray(simulacoesExistentes)) {\n        throw new Error(\"Não foi possível verificar simulações anteriores.\");\n      }\n      if (simulacoesExistentes.length > 0) {\n        throw new Error(\"Já existe pagamento simulado para este título. Confira os registros antes de repetir.\");\n      }\n\n      // 1. Criar Pagamento Omnichannel",
        "\n      // 1. Criar Pagamento Omnichannel"
    ],
    [
        "import React, { useCallback, useState } from \"react\";\nimport { useMutation, useQueryClient } from \"@tanstack/react-query\";",
        "import React, { useState } from \"react\";\nimport { useMutation, useQueryClient } from \"@tanstack/react-query\";"
    ],
    [
        "import { Zap, CheckCircle2, X, CreditCard, QrCode } from \"lucide-react\";\nimport { useContextoVisual } from \"@/components/lib/useContextoVisual\";\nimport usePermissions from \"@/components/lib/usePermissions\";\nimport { pertenceAEmpresa } from \"@/components/lib/financeiroTituloPolicy\";\nimport useCobrancaOperationVersion from \"./useCobrancaOperationVersion\";\nimport { useUser } from \"@/components/lib/UserContext\";",
        "import { Zap, CheckCircle2, X, CreditCard, QrCode } from \"lucide-react\";\nimport { useUser } from \"@/components/lib/UserContext\";"
    ],
    [
        " */\nconst formasSimuladas = new Set([\"PIX\", \"Boleto\", \"Cartão Crédito\", \"Cartão Débito\"]);\n\nexport default function SimularPagamentoModal({ isOpen, onClose, contaReceber }) {\n  const { user } = useUser();\n  const contexto = useContextoVisual();\n  const { groupId, empresaId } = contexto.contextoCanonico;\n  return <SimulacaoNoContexto key={JSON.stringify([user?.id, groupId, empresaId, contaReceber?.id])}\n    {...{ isOpen, onClose, contaReceber, contexto, user }} />;\n}\n\nfunction SimulacaoNoContexto({ isOpen, onClose, contaReceber, contexto, user }) {\n  const { contextoCanonico, contextoValido, isLoading: contextoCarregando, getInContext } = contexto;\n  const { groupId, empresaId } = contextoCanonico;\n  const { hasPermission, isLoading: permissoesCarregando } = usePermissions();\n  const podeSimular = hasPermission(\"Financeiro\", \"ContaReceber\", \"simular_pagamento\")\n    || hasPermission(\"Financeiro\", \"Contas a Receber\", \"simular_pagamento\");\n  const podeBaixar = [\"baixar\", \"receber\", \"liquidar\"].some((acao) => hasPermission(\"Financeiro\", \"ContaReceber\", acao));\n  const contextoApto = Boolean(isOpen && user?.id && contextoValido && groupId && empresaId\n    && !contextoCarregando && !permissoesCarregando && podeSimular && podeBaixar\n    && contaReceber?.id && pertenceAEmpresa(contaReceber, groupId, empresaId));\n  const podeEnviar = contextoApto && contaReceber.status_cobranca === \"gerada_simulada\"\n    && [\"Pendente\", \"Atrasado\"].includes(contaReceber.status);\n\n  const queryClient = useQueryClient();",
        " */\nexport default function SimularPagamentoModal({ isOpen, onClose, contaReceber }) {\n  const { user } = useUser();\n  const queryClient = useQueryClient();"
    ],
    [
        "  const [dadosSimulacao, setDadosSimulacao] = useState({\n    forma_pagamento: formasSimuladas.has(contaReceber?.forma_cobranca) ? contaReceber.forma_cobranca : 'PIX',\n    valor_pago: contaReceber?.valor || 0,",
        "  const [dadosSimulacao, setDadosSimulacao] = useState({\n    forma_pagamento: contaReceber?.forma_cobranca || 'PIX',\n    valor_pago: contaReceber?.valor || 0,"
    ],
    [
        "\n  const limparResultado = useCallback(() => {\n    setPago(false);\n    setProcessando(false);\n  }, []);\n  const operacaoAtual = useCobrancaOperationVersion(\n    JSON.stringify([user?.id, groupId, empresaId, contaReceber?.id, contextoApto]),\n    limparResultado,\n  );\n\n  const simularPagamentoMutation = useMutation({\n    mutationFn: async (/** @type {number} */ versao) => {\n      const verificarOperacao = () => {\n        if (versao !== operacaoAtual.current) throw new Error(\"A sessão ou empresa mudou durante a simulação.\");\n      };\n      verificarOperacao();\n      if (!podeEnviar) throw new Error(\"Simulação indisponível para este título no contexto atual.\");\n      const valor = Number(dadosSimulacao.valor_pago);\n      const data = dadosSimulacao.data_pagamento;\n      const dataValidada = new Date(`${data}T00:00:00Z`);\n      if (!Number.isFinite(valor) || valor <= 0 || !formasSimuladas.has(dadosSimulacao.forma_pagamento)\n        || !/^\\d{4}-\\d{2}-\\d{2}$/.test(data) || !Number.isFinite(dataValidada.getTime())\n        || dataValidada.toISOString().slice(0, 10) !== data) {\n        throw new Error(\"Confira a forma, o valor e a data do pagamento.\");\n      }\n      setProcessando(true);\n      const tituloAtual = await getInContext(\"ContaReceber\", contaReceber.id);\n      verificarOperacao();\n      if (tituloAtual?.id !== contaReceber.id || !pertenceAEmpresa(tituloAtual, groupId, empresaId)\n        || tituloAtual.status_cobranca !== \"gerada_simulada\" || ![\"Pendente\", \"Atrasado\"].includes(tituloAtual.status)) {\n        throw new Error(\"O título já mudou ou está fora do contexto ativo.\");\n      }\n",
        "\n  const simularPagamentoMutation = useMutation({\n    mutationFn: async () => {\n      setProcessando(true);\n"
    ],
    [
        "      const pagamento = await base44.entities.PagamentoOmnichannel.create({\n        group_id: groupId,\n        empresa_id: empresaId,\n        origem_pagamento: \"Simulação Manual\",\n        id_cliente: tituloAtual.cliente_id,\n        cliente_nome: tituloAtual.cliente,\n        cliente_cpf_cnpj: tituloAtual.cliente_cpf_cnpj,\n        valor_bruto: valor,\n        valor_liquido: valor,\n        forma_pagamento: dadosSimulacao.forma_pagamento,\n        gateway_utilizado: tituloAtual.provedor_pagamento || 'Asaas',\n        status_transacao: \"Aprovado\",",
        "      const pagamento = await base44.entities.PagamentoOmnichannel.create({\n        group_id: contaReceber.group_id,\n        empresa_id: contaReceber.empresa_id,\n        origem_pagamento: \"Simulação Manual\",\n        id_cliente: contaReceber.cliente_id,\n        cliente_nome: contaReceber.cliente,\n        cliente_cpf_cnpj: contaReceber.cliente_cpf_cnpj,\n        valor_bruto: dadosSimulacao.valor_pago,\n        valor_liquido: dadosSimulacao.valor_pago,\n        forma_pagamento: dadosSimulacao.forma_pagamento,\n        gateway_utilizado: contaReceber.provedor_pagamento || 'Asaas',\n        status_transacao: \"Aprovado\","
    ],
    [
        "        id_transacao_gateway: `sim_${Date.now()}`,\n        conta_receber_id: tituloAtual.id,\n        webhook_recebido: true,",
        "        id_transacao_gateway: `sim_${Date.now()}`,\n        conta_receber_id: contaReceber.id,\n        webhook_recebido: true,"
    ],
    [
        "          payment: {\n            id: tituloAtual.id_cobranca_externa,\n            status: 'RECEIVED',\n            value: valor\n          }",
        "          payment: {\n            id: contaReceber.id_cobranca_externa,\n            status: 'RECEIVED',\n            value: dadosSimulacao.valor_pago\n          }"
    ],
    [
        "\n      verificarOperacao();\n      // 2. Baixar Conta a Receber\n      await base44.entities.ContaReceber.update(tituloAtual.id, {\n        group_id: groupId,\n        empresa_id: empresaId,\n        status: 'Recebido',\n        data_recebimento: dadosSimulacao.data_pagamento,\n        valor_recebido: valor,\n        forma_recebimento: dadosSimulacao.forma_pagamento,",
        "\n      // 2. Baixar Conta a Receber\n      await base44.entities.ContaReceber.update(contaReceber.id, {\n        status: 'Recebido',\n        data_recebimento: dadosSimulacao.data_pagamento,\n        valor_recebido: dadosSimulacao.valor_pago,\n        forma_recebimento: dadosSimulacao.forma_pagamento,"
    ],
    [
        "\n      verificarOperacao();\n      // 3. Criar Ordem de Liquidação para Caixa\n      await base44.entities.CaixaOrdemLiquidacao.create({\n        group_id: groupId,\n        empresa_id: empresaId,\n        tipo_operacao: 'Recebimento',\n        origem: 'Simulação Gateway',\n        valor_total: valor,\n        forma_pagamento_pretendida: dadosSimulacao.forma_pagamento,",
        "\n      // 3. Criar Ordem de Liquidação para Caixa\n      await base44.entities.CaixaOrdemLiquidacao.create({\n        group_id: contaReceber.group_id,\n        empresa_id: contaReceber.empresa_id,\n        tipo_operacao: 'Recebimento',\n        origem: 'Simulação Gateway',\n        valor_total: dadosSimulacao.valor_pago,\n        forma_pagamento_pretendida: dadosSimulacao.forma_pagamento,"
    ],
    [
        "        titulos_vinculados: [{\n          titulo_id: tituloAtual.id,\n          numero_titulo: tituloAtual.numero_documento || tituloAtual.descricao,\n          cliente_fornecedor_nome: tituloAtual.cliente,\n          valor_titulo: valor,\n          data_vencimento: tituloAtual.data_vencimento\n        }],",
        "        titulos_vinculados: [{\n          titulo_id: contaReceber.id,\n          numero_titulo: contaReceber.numero_documento || contaReceber.descricao,\n          cliente_fornecedor_nome: contaReceber.cliente,\n          valor_titulo: dadosSimulacao.valor_pago,\n          data_vencimento: contaReceber.data_vencimento\n        }],"
    ],
    [
        "\n      verificarOperacao();\n      // 4. Criar Histórico Cliente\n      if (tituloAtual.cliente_id) {\n        await base44.entities.HistoricoCliente.create({\n          group_id: groupId,\n          empresa_id: empresaId,\n          cliente_id: tituloAtual.cliente_id,\n          cliente_nome: tituloAtual.cliente,\n          modulo_origem: \"Financeiro\",\n          referencia_id: tituloAtual.id,\n          referencia_tipo: \"ContaReceber\",",
        "\n      // 4. Criar Histórico Cliente\n      if (contaReceber.cliente_id) {\n        await base44.entities.HistoricoCliente.create({\n          group_id: contaReceber.group_id,\n          empresa_id: contaReceber.empresa_id,\n          cliente_id: contaReceber.cliente_id,\n          cliente_nome: contaReceber.cliente,\n          modulo_origem: \"Financeiro\",\n          referencia_id: contaReceber.id,\n          referencia_tipo: \"ContaReceber\","
    ],
    [
        "          titulo_evento: `Recebimento via ${dadosSimulacao.forma_pagamento}`,\n          descricao_detalhada: `Simulação de pagamento - R$ ${valor.toFixed(2)}`,\n          usuario_responsavel: user?.full_name || \"Sistema\",\n          data_evento: dadosSimulacao.data_pagamento,\n          valor_relacionado: valor,\n          resolvido: true",
        "          titulo_evento: `Recebimento via ${dadosSimulacao.forma_pagamento}`,\n          descricao_detalhada: `Simulação de pagamento - R$ ${dadosSimulacao.valor_pago.toFixed(2)}`,\n          usuario_responsavel: user?.full_name || \"Sistema\",\n          data_evento: dadosSimulacao.data_pagamento,\n          valor_relacionado: dadosSimulacao.valor_pago,\n          resolvido: true"
    ],
    [
        "\n      verificarOperacao();\n      // 5. Log de Cobrança\n      await base44.entities.LogCobranca.create({\n        group_id: groupId,\n        empresa_id: empresaId,\n        conta_receber_id: tituloAtual.id,\n        tipo_operacao: \"webhook_pagamento\",\n        provedor: tituloAtual.provedor_pagamento || \"Simulação\",\n        data_hora: new Date().toISOString(),",
        "\n      // 5. Log de Cobrança\n      await base44.entities.LogCobranca.create({\n        group_id: contaReceber.group_id,\n        empresa_id: contaReceber.empresa_id,\n        conta_receber_id: contaReceber.id,\n        tipo_operacao: \"webhook_pagamento\",\n        provedor: contaReceber.provedor_pagamento || \"Simulação\",\n        data_hora: new Date().toISOString(),"
    ],
    [
        "        mensagem: \"Pagamento simulado manualmente\",\n        valor_operacao: valor,\n        usuario_nome: user?.full_name || \"Sistema\"",
        "        mensagem: \"Pagamento simulado manualmente\",\n        valor_operacao: dadosSimulacao.valor_pago,\n        usuario_nome: user?.full_name || \"Sistema\""
    ],
    [
        "    },\n    onSuccess: (_, versao) => {\n      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });",
        "    },\n    onSuccess: () => {\n      queryClient.invalidateQueries({ queryKey: ['contasReceber'] });"
    ],
    [
        "      queryClient.invalidateQueries({ queryKey: ['historico-cliente'] });\n      if (versao !== operacaoAtual.current) return;\n      setPago(true);",
        "      queryClient.invalidateQueries({ queryKey: ['historico-cliente'] });\n      setPago(true);"
    ],
    [
        "    },\n    onError: (error, versao) => {\n      if (versao !== operacaoAtual.current) return;\n      setProcessando(false);",
        "    },\n    onError: (error) => {\n      setProcessando(false);"
    ],
    [
        "        <CardContent className=\"space-y-6 pt-6\">\n          {(!contextoApto || (!pago && !podeEnviar)) ? (\n            <Alert><AlertDescription>Simulação indisponível para este título no contexto atual.</AlertDescription></Alert>\n          ) : !pago ? (\n            <>",
        "        <CardContent className=\"space-y-6 pt-6\">\n          {!pago ? (\n            <>"
    ],
    [
        "                <Button\n                  onClick={() => simularPagamentoMutation.mutate(operacaoAtual.current)}\n                  className=\"flex-1 bg-green-600 hover:bg-green-700\"\n                  disabled={processando || simularPagamentoMutation.isPending}\n                >",
        "                <Button\n                  onClick={() => simularPagamentoMutation.mutate()}\n                  className=\"flex-1 bg-green-600 hover:bg-green-700\"\n                  disabled={processando}\n                >"
    ],
    [
      "            </CardTitle>\n            <Button variant=\"ghost\" size=\"icon\" onClick={onClose} aria-label=\"Fechar simulação de pagamento\">\n              <X className=\"w-4 h-4\" aria-hidden />\n            </Button>",
      "            </CardTitle>\n            <Button variant=\"ghost\" size=\"icon\" onClick={onClose}>\n              <X className=\"w-4 h-4\" />\n            </Button>",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"simularpagamento-forma-de-pagamento\">Forma de Pagamento *</Label>\n                    <Select ",
      "                  <div>\n                    <Label>Forma de Pagamento *</Label>\n                    <Select ",
    ],
    [
      "                    >\n                      <SelectTrigger id=\"simularpagamento-forma-de-pagamento\">\n                        <SelectValue />",
      "                    >\n                      <SelectTrigger>\n                        <SelectValue />",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"simularpagamento-valor-pago\">Valor Pago *</Label>\n                    <Input id=\"simularpagamento-valor-pago\"\n                      type=\"number\" inputMode=\"decimal\"\n                      step=\"0.01\"",
      "                  <div>\n                    <Label>Valor Pago *</Label>\n                    <Input\n                      type=\"number\"\n                      step=\"0.01\"",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"simularpagamento-data-do-pagamento\">Data do Pagamento *</Label>\n                  <Input id=\"simularpagamento-data-do-pagamento\"\n                    type=\"date\"",
      "                <div>\n                  <Label>Data do Pagamento *</Label>\n                  <Input\n                    type=\"date\"",
    ],
  ],
};

export function financialCommandPresentationRemainder(name, source) {
  for (const [current, previous] of reviewedPresentation[name] || []) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  return source;
}
