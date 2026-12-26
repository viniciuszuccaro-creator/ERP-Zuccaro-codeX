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
