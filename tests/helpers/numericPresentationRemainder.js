import assert from 'node:assert/strict';

const reviewed = {
  'src/components/comercial/FechamentoFinanceiroTab.jsx': [
    ["            <Progress value={percentualFaturado} className=\"h-3\" aria-label=\"Percentual faturado\" />", "            <Progress value={percentualFaturado} className=\"h-3\" />", 1],
    ["                  {isHttpBackendMode ? faturamentoHttpIndisponivel : 'Para emitir NF-e, selecione empresa faturadora e confirme permissão fiscal no contexto atual.'}", "                  {isHttpBackendMode ? faturamentoHttpIndisponivel : 'Para emitir NF-e, selecione empresa faturadora e confirme permissao fiscal no contexto atual.'}", 1],
    ["              <Label htmlFor=\"fechamentofinancei-desconto\">Desconto (%)</Label>\n              <Input id=\"fechamentofinancei-desconto\"\n                type=\"number\" inputMode=\"decimal\"", "              <Label>Desconto (%)</Label>\n              <Input\n                type=\"number\"", 1],
    ["              <Label htmlFor=\"fechamentofinancei-desconto-r\">Desconto (R$)</Label>\n              <Input id=\"fechamentofinancei-desconto-r\"", "              <Label>Desconto (R$)</Label>\n              <Input", 1],
    ["                placeholder=\"Ex: Cliente especial, campanha promocional…\"\n                aria-label=\"Justificativa do Desconto\" />", "                placeholder=\"Ex: Cliente especial, campanha promocional...\"\n              />", 1],
    ["            <Label htmlFor=\"fechamentofinanceiro-forma-pagamento\">Forma de Pagamento</Label>", "            <Label>Forma de Pagamento</Label>", 1],
    ["              <SelectTrigger id=\"fechamentofinanceiro-forma-pagamento\">\n                <SelectValue placeholder=\"Selecione a forma de pagamento…\" />", "              <SelectTrigger>\n                <SelectValue placeholder=\"Selecione a forma de pagamento...\" />", 1],
    ["                <Label htmlFor=\"fechamentofinancei-numero-de-parcelas\">Número de Parcelas</Label>\n                <Input id=\"fechamentofinancei-numero-de-parcelas\"\n                  type=\"number\" inputMode=\"numeric\"", "                <Label>Número de Parcelas</Label>\n                <Input\n                  type=\"number\"", 1],
    ["                <Label htmlFor=\"fechamentofinancei-intervalo-dias\">Intervalo (dias)</Label>\n                <Input id=\"fechamentofinancei-intervalo-dias\"\n                  type=\"number\" inputMode=\"numeric\"", "                <Label>Intervalo (dias)</Label>\n                <Input\n                  type=\"number\"", 1],
    ["              placeholder=\"Ex: Mercadoria sujeita à substituição tributária, Nota Fiscal emitida nos termos da Lei…\"\n              aria-label=\"Observações da NF-e (Dados Adicionais)\"", "              placeholder=\"Ex: Mercadoria sujeita à substituição tributária, Nota Fiscal emitida nos termos da Lei...\"", 1],
    ["              <Label htmlFor=\"fechamentofinancei-cfop-padrao\">CFOP Padrão</Label>\n              <Input id=\"fechamentofinancei-cfop-padrao\"", "              <Label>CFOP Padrão</Label>\n              <Input", 1],
    ["              <Label htmlFor=\"fechamentofinancei-natureza-da-operacao\">Natureza da Operação</Label>\n              <Input id=\"fechamentofinancei-natureza-da-operacao\"", "              <Label>Natureza da Operação</Label>\n              <Input", 1],
    ["              placeholder=\"Observações que aparecerão no orçamento/pedido…\"\n              aria-label=\"Observações Públicas (visíveis ao cliente)\" />", "              placeholder=\"Observações que aparecerão no orçamento/pedido...\"\n            />", 1],
    ["              placeholder=\"Anotações internas que não aparecem para o cliente…\"\n              aria-label=\"Observações Internas (uso interno)\" />", "              placeholder=\"Anotações internas que não aparecem para o cliente...\"\n            />", 1],
  ],
  'src/components/comercial/LogisticaEntregaTab.jsx': [
    ["      toast.error(\"Sem permissão para criar etapa de entrega.\");", "      toast.error(\"Sem permissao para criar etapa de entrega.\");", 1],
    ["      toast.error(\"Sem permissão para remover etapa de entrega.\");", "      toast.error(\"Sem permissao para remover etapa de entrega.\");", 1],
    ["      toast.error(\"Configure o endereço de entrega primeiro\");", "      toast.error(\"Configure o endereco de entrega primeiro\");", 1],
    ["    toast.success(`Data sugerida: ${diasProducao} dias de produção + ${diasFrete} dias de frete`);", "    toast.success(`Data sugerida: ${diasProducao} dias de producao + ${diasFrete} dias de frete`);", 1],
    ["            <Label>Link do Google Maps (opcional para roteirização precisa)</Label>", "            <Label>Link do Google Maps (opcional para roteirizacao precisa)</Label>", 1],
    ["                placeholder=\"Cole o link do Google Maps aqui…\"", "                placeholder=\"Cole o link do Google Maps aqui...\"", 1],
    ["                <Button variant=\"outline\" size=\"icon\" onClick={() => window.open(formData.endereco_entrega_principal.mapa_url, \"_blank\", \"noopener,noreferrer\")} aria-label=\"Localização\">\n                  <MapPin className=\"w-4 h-4\"  aria-hidden />", "                <Button variant=\"outline\" size=\"icon\" onClick={() => window.open(formData.endereco_entrega_principal.mapa_url, \"_blank\", \"noopener,noreferrer\")}>\n                  <MapPin className=\"w-4 h-4\" />", 1],
    ["            <CardTitle className=\"text-base flex items-center gap-2\"><Truck className=\"w-5 h-5 text-orange-600\" />Informações de Frete</CardTitle>", "            <CardTitle className=\"text-base flex items-center gap-2\"><Truck className=\"w-5 h-5 text-orange-600\" />Informacoes de Frete</CardTitle>", 1],
    ["              <Label>Tipo de Logística *</Label>", "              <Label>Tipo de Logistica *</Label>", 1],
    ["               aria-label=\"Tipo de logística/frete\">", "              >", 1],
    ["              <Label htmlFor=\"logisticaentrega-valor-do-frete\">Valor do Frete</Label>\n              <Input id=\"logisticaentrega-valor-do-frete\" type=\"number\" inputMode=\"decimal\" step=\"0.01\" value={freteGratis ? 0 : (formData?.valor_frete || 0)} onChange={(e) => !freteGratis && setFormData(prev => ({ ...prev, valor_frete: parseFloat(e.target.value) || 0 }))} disabled={freteGratis} className={freteGratis ? \"bg-green-50 font-bold text-green-600\" : \"\"} />", "              <Label>Valor do Frete</Label>\n              <Input type=\"number\" step=\"0.01\" value={freteGratis ? 0 : (formData?.valor_frete || 0)} onChange={(e) => !freteGratis && setFormData(prev => ({ ...prev, valor_frete: parseFloat(e.target.value) || 0 }))} disabled={freteGratis} className={freteGratis ? \"bg-green-50 font-bold text-green-600\" : \"\"} />", 1],
    ["              <Input type=\"date\" aria-label=\"Data prevista de entrega\" value={formData?.data_prevista_entrega || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, data_prevista_entrega: e.target.value }))} />", "              <Input type=\"date\" value={formData?.data_prevista_entrega || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, data_prevista_entrega: e.target.value }))} />", 1],
    ["            <div><Label htmlFor=\"logisticaentrega-janela-de-entrega-inicio\">Janela de Entrega - Inicio</Label><Input id=\"logisticaentrega-janela-de-entrega-inicio\" type=\"time\" value={formData?.endereco_entrega_principal?.horario_inicio || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_inicio: e.target.value } }))} /></div>\n            <div><Label htmlFor=\"logisticaentrega-janela-de-entrega-fim\">Janela de Entrega - Fim</Label><Input id=\"logisticaentrega-janela-de-entrega-fim\" type=\"time\" value={formData?.endereco_entrega_principal?.horario_fim || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_fim: e.target.value } }))} /></div>", "            <div><Label>Janela de Entrega - Inicio</Label><Input type=\"time\" value={formData?.endereco_entrega_principal?.horario_inicio || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_inicio: e.target.value } }))} /></div>\n            <div><Label>Janela de Entrega - Fim</Label><Input type=\"time\" value={formData?.endereco_entrega_principal?.horario_fim || \"\"} onChange={(e) => setFormData(prev => ({ ...prev, endereco_entrega_principal: { ...(prev?.endereco_entrega_principal || {}), horario_fim: e.target.value } }))} /></div>", 1],
    ["            placeholder=\"Ex: Portaria 2, avisar com 30 min de antecedencia…\"\n            aria-label=\"Instruções de Entrega\"", "            placeholder=\"Ex: Portaria 2, avisar com 30 min de antecedencia...\"", 1],
  ],
  'src/components/integracoes/TesteTransportadoras.jsx': [
    ["        description: \"Seu perfil não permite executar testes de integrações.\",", "        description: \"Seu perfil nao permite executar testes de integracoes.\",", 1],
    ["      setResultado({ status: 'error', mensagem: 'Não foi possível concluir o teste de frete.' });", "      setResultado({ status: 'error', mensagem: 'Nao foi possivel concluir o teste de frete.' });", 1],
    ["        title: \"Erro na cotação de teste\",\n        description: \"Não foi possível concluir o teste de frete.\",", "        title: \"Erro na cotacao de teste\",\n        description: \"Nao foi possivel concluir o teste de frete.\",", 1],
    ["                type=\"number\" inputMode=\"decimal\"", "                type=\"number\"", 1],
  ],
  'src/components/producao/DocumentosProducao.jsx': [
    ["        <TabsList className=\"grid w-full grid-cols-3\" aria-label=\"Abas de documentos de produção\">", "        <TabsList className=\"grid w-full grid-cols-3\">", 1],
    ["              <table className=\"w-full border-2 border-black mb-6\" aria-label=\"Tabela Documentos Produção\">", "              <table className=\"w-full border-2 border-black mb-6\">", 1],
    ["                    <table className=\"w-full border-2 border-black\" aria-label=\"Tabela Documentos Produção (2)\">", "                    <table className=\"w-full border-2 border-black\">", 1],
    ["                <table className=\"w-full border-2 border-black\" aria-label=\"Tabela Documentos Produção (3)\">", "                <table className=\"w-full border-2 border-black\">", 1],
  ],
  'src/components/expedicao/RoteirizacaoInteligente.jsx': [
    ["              type=\"date\" aria-label=\"Selecionar data\"", "              type=\"date\"", 1],
    ["              aria-label=\"Selecionar motorista da rota\"\n", "", 1],
    ["              <option value=\"\">Selecione…</option>", "              <option value=\"\">Selecione...</option>", 2],
    ["              aria-label=\"Selecionar veículo da rota\"\n", "", 1],
    ["                toast.error(\"Contexto (grupo+empresa) ou permissão obrigatória para gerar rota com IA\");", "                toast.error(\"Contexto (grupo+empresa) ou permissao obrigatoria para gerar rota com IA\");", 1],
    ["            <table className=\"w-full\" aria-label=\"Tabela de roteirização inteligente\">", "            <table className=\"w-full\">", 1],
    ["                    <td colSpan={9} className=\"text-center p-6 text-slate-500\" role=\"status\" aria-live=\"polite\">", "                    <td colSpan={9} className=\"text-center p-6 text-slate-500\">", 1],
  ],
  'src/components/comercial/CentralCliente360Panel.jsx': [
    ["      {query.isLoading && <p className=\"text-xs text-slate-500\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando oportunidades do cliente…</p>}", "      {query.isLoading && <p className=\"text-xs text-slate-500\">Carregando oportunidades do cliente…</p>}", 1],
    ["        <p className=\"text-xs text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma oportunidade deste cliente no contexto atual.</p>", "        <p className=\"text-xs text-slate-500\">Nenhuma oportunidade deste cliente no contexto atual.</p>", 1],
    ["        <p className=\"text-xs text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhum registro neste contexto.</p>", "        <p className=\"text-xs text-slate-500\">Nenhum registro neste contexto.</p>", 1],
    ["    return <p className=\"text-sm text-slate-500 mb-4\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando Central 360…</p>;", "    return <p className=\"text-sm text-slate-500 mb-4\">Carregando Central 360…</p>;", 1],
  ],
};

export function numericPresentationRemainder(file, source) {
  for (const [current, previous, count] of reviewed[file] || []) {
    assert.equal(source.split(current).length, count + 1, current);
    source = source.replaceAll(current, () => previous);
  }
  return source;
}
