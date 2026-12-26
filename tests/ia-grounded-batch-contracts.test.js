import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import ts from 'typescript';
import * as policies from '../src/components/lib/iaResponsePolicy.js';
import {iaResponseValidationRemainder} from './helpers/iaResponseValidationRemainder.js';

const entries = {
  product:['cadastros/ProdutoFormV22_Completo','c26ca71d17bf6867e58d364e0736df4e23ccf6701ed20a05dd798ff5ab94af3c','analisarDescricaoIA'],
  crm:['crm/FunilComercialInteligente','46605320887ab58b62dff04ea67ddb271e1147efef488a2bef902786fe89bf19','priorizarIAMutation'],
  production:['producao/FormularioOrdemProducao','48e3a21004e5ca4d9c91f509681193247fc617d31d94050225bbecbfd1da678b','handleGerarIA'],
  purchase:['compras/SolicitacoesCompraTab','aebd4dfc9c1fd5aaa78de56cba53cb10510cfe30c21d185e85d2defe25204b1a','sugerirComprasIA'],
  ncm:['estoque/ImportadorProdutosPlanilha','662fff9f0c0fbcb56de2da4e37a4c396484e4ec19cc247fac430e7f73b0464f3','sugerirNCMsIA'],
  delivery:['expedicao/RoteirizacaoInteligente','30c1fe08a8a41af00ef9cd6f3b0f2b3a57f591792b3f126571523754ec51fc98','gerarRotaIAMutation'],
  picking:['expedicao/SeparacaoConferenciaIA','565a41b245980e05df70d4acefe76eeae9572ee8adf84c9aae14d133ad205391','otimizarRotaMutation'],
};
const file=key=>'src/components/'+entries[key][0]+'.jsx';
const read=key=>fs.readFileSync(file(key),'utf8').replace(/\r\n/g,'\n');
const emit=source=>ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
const hash=source=>crypto.createHash('sha256').update(emit(source)).digest('hex');
// Reviewed interface and copy changes against 79e5a061; the current commands are exercised below.
const reviewedPresentation = {
  product: [
    [
      "    if (isHttpBackendMode) {\n      toast.error('Geração de imagem indisponivel ate a ativacao do Storage do ERP');\n      return;",
      "    if (isHttpBackendMode) {\n      toast.error('Geracao de imagem indisponivel ate a ativacao do Storage do ERP');\n      return;",
    ],
    [
      "    if (produto?.id ? !podeEditar : !podeCriar) {\n      toast.error('Seu perfil não permite salvar produtos');\n      return;",
      "    if (produto?.id ? !podeEditar : !podeCriar) {\n      toast.error('Seu perfil nao permite salvar produtos');\n      return;",
    ],
    [
      "        console.error('Erro ao verificar código duplicado:', error);\n        toast.error('Não foi possível validar o código do produto. Tente novamente.');\n        setAbaAtiva('dados-gerais');",
      "        console.error('Erro ao verificar código duplicado:', error);\n        toast.error('Nao foi possivel validar o codigo do produto. Tente novamente.');\n        setAbaAtiva('dados-gerais');",
    ],
    [
      "    if (!podeExcluir) {\n      toast.error('Seu perfil não permite excluir produtos');\n      return;",
      "    if (!podeExcluir) {\n      toast.error('Seu perfil nao permite excluir produtos');\n      return;",
    ],
    [
      "                data-sensitive\n                aria-label=\"Preencher manualmente\" />\n            </div>",
      "                data-sensitive\n              />\n            </div>",
    ],
    [
      "      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>\n        <TabsList className=\"grid grid-cols-7 w-full bg-slate-100\" aria-label=\"Abas do cadastro de produto\">\n          <TabsTrigger value=\"dados-gerais\">",
      "      <Tabs value={abaAtiva} onValueChange={setAbaAtiva}>\n        <TabsList className=\"grid grid-cols-7 w-full bg-slate-100\">\n          <TabsTrigger value=\"dados-gerais\">",
    ],
    [
      "                  >\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-setor-atividade-produto\" data-sensitive aria-label=\"Campo do produto: Selecione…\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
      "                  >\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-setor-atividade-produto\" data-sensitive>\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
    ],
    [
      "                  >\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-grupo-produto-produto\" data-sensitive aria-label=\"Campo do produto: Selecione…\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
      "                  >\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-grupo-produto-produto\" data-sensitive>\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
    ],
    [
      "                  >\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-marca-produto\" data-sensitive aria-label=\"Campo do produto: Selecione…\">\n                      <SelectValue placeholder=\"Selecione…\" />\n                    </SelectTrigger>",
      "                  >\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-marca-produto\" data-sensitive>\n                      <SelectValue placeholder=\"Selecione...\" />\n                    </SelectTrigger>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"produtoformv22-codigo-sku\">Código/SKU</Label>\n                  <Input id=\"produtoformv22-codigo-sku\"\n                    value={formData.codigo}",
      "                <div>\n                  <Label>Código/SKU</Label>\n                  <Input\n                    value={formData.codigo}",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"produtoformv22-id-tecnico\">ID técnico</Label>\n                    <Input id=\"produtoformv22-id-tecnico\"\n                      value={String(produto.id)}",
      "                  <div>\n                    <Label>ID técnico</Label>\n                    <Input\n                      value={String(produto.id)}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"produtoformv22-codigo-de-barras\">Código de Barras</Label>\n                  <Input id=\"produtoformv22-codigo-de-barras\"\n                    value={formData.codigo_barras}",
      "                <div>\n                  <Label>Código de Barras</Label>\n                  <Input\n                    value={formData.codigo_barras}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"produtoformv22-tipo-de-item\">Tipo de Item</Label>\n                  <Select value={formData.tipo_item} onValueChange={(v) => setFormData(prev => ({...prev, tipo_item: v}))}>\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-tipo-item-produto\" data-sensitive id=\"produtoformv22-tipo-de-item\">\n                      <SelectValue />",
      "                <div>\n                  <Label>Tipo de Item</Label>\n                  <Select value={formData.tipo_item} onValueChange={(v) => setFormData(prev => ({...prev, tipo_item: v}))}>\n                    <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-tipo-item-produto\" data-sensitive>\n                      <SelectValue />",
    ],
    [
      "              }}\n              aria-label=\"É uma Bitola de Aço?\" />\n          </div>",
      "              }}\n            />\n          </div>",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"produtoformv22-diametro-mm\">Diâmetro (mm) *</Label>\n                    <Input id=\"produtoformv22-diametro-mm\"\n                      type=\"number\" inputMode=\"decimal\"\n                      step=\"0.1\"",
      "                  <div>\n                    <Label>Diâmetro (mm) *</Label>\n                    <Input\n                      type=\"number\"\n                      step=\"0.1\"",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"produtoformv22-peso-teorico-kg-m\">Peso Teórico (kg/m) *</Label>\n                    <Input id=\"produtoformv22-peso-teorico-kg-m\"\n                      type=\"number\" inputMode=\"decimal\"\n                      step=\"0.001\"",
      "                  <div>\n                    <Label>Peso Teórico (kg/m) *</Label>\n                    <Input\n                      type=\"number\"\n                      step=\"0.001\"",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"produtoformv22-tipo-de-aco\">Tipo de Aço</Label>\n                    <Select value={formData.tipo_aco} onValueChange={(v) => setFormData(prev => ({...prev, tipo_aco: v}))}>\n                      <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-tipo-aco-produto\" data-sensitive id=\"produtoformv22-tipo-de-aco\">\n                        <SelectValue />",
      "                  <div>\n                    <Label>Tipo de Aço</Label>\n                    <Select value={formData.tipo_aco} onValueChange={(v) => setFormData(prev => ({...prev, tipo_aco: v}))}>\n                      <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-tipo-aco-produto\" data-sensitive>\n                        <SelectValue />",
    ],
    [
      "                  <div className=\"col-span-3\">\n                    <Label htmlFor=\"produtoformv22-comprimento-padrao-da-barra-metros\">Comprimento Padrão da Barra (metros)</Label>\n                    <Input id=\"produtoformv22-comprimento-padrao-da-barra-metros\"\n                      type=\"number\" inputMode=\"decimal\"\n                      step=\"0.1\"",
      "                  <div className=\"col-span-3\">\n                    <Label>Comprimento Padrão da Barra (metros)</Label>\n                    <Input\n                      type=\"number\"\n                      step=\"0.1\"",
    ],
    [
      "            <CardContent className=\"p-4\">\n              <Label htmlFor=\"produtoformv22-status\">Status</Label>\n              <Select value={formData.status} onValueChange={(v) => setFormData(prev => ({...prev, status: v}))}>\n                <SelectTrigger data-permission=\"Cadastros.Produto.alterarStatus\" data-action=\"selecionar-status-produto\" data-sensitive id=\"produtoformv22-status\">\n                  <SelectValue />",
      "            <CardContent className=\"p-4\">\n              <Label>Status</Label>\n              <Select value={formData.status} onValueChange={(v) => setFormData(prev => ({...prev, status: v}))}>\n                <SelectTrigger data-permission=\"Cadastros.Produto.alterarStatus\" data-action=\"selecionar-status-produto\" data-sensitive>\n                  <SelectValue />",
    ],
    [
      "              <div>\n                <Label htmlFor=\"produtoformv22-unidade-principal-relatorios\">Unidade Principal (Relatórios) *</Label>\n                <Select value={formData.unidade_principal} onValueChange={(v) => setFormData(prev => ({...prev, unidade_principal: v, unidade_medida: v }))}>\n                  <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-unidade-principal-produto\" data-sensitive id=\"produtoformv22-unidade-principal-relatorios\">\n                    <SelectValue />",
      "              <div>\n                <Label>Unidade Principal (Relatórios) *</Label>\n                <Select value={formData.unidade_principal} onValueChange={(v) => setFormData(prev => ({...prev, unidade_principal: v, unidade_medida: v }))}>\n                  <SelectTrigger data-permission=\"Cadastros.Produto.editar\" data-action=\"selecionar-unidade-principal-produto\" data-sensitive>\n                    <SelectValue />",
    ],
    [
      "        <TabsContent value=\"ecommerce\" className=\"space-y-6\">\n          <Suspense fallback={<div className=\"p-4 text-sm text-muted-foreground\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando conteúdo do produto...</div>}>\n            <ProdutoPimSection formData={formData} setFormData={setFormData} />",
      "        <TabsContent value=\"ecommerce\" className=\"space-y-6\">\n          <Suspense fallback={<div className=\"p-4 text-sm text-muted-foreground\">Carregando conteúdo do produto...</div>}>\n            <ProdutoPimSection formData={formData} setFormData={setFormData} />",
    ],
    [
      "                    data-sensitive\n                    aria-label=\"Exibir no Site\" />\n                </div>",
      "                    data-sensitive\n                  />\n                </div>",
    ],
    [
      "                    data-sensitive\n                    aria-label=\"Sincronizar Marketplace\" />\n                </div>",
      "                    data-sensitive\n                  />\n                </div>",
    ],
    [
      "                  onChange={(e) => setFormData(prev => ({...prev, descricao_seo: e.target.value}))}\n                  placeholder=\"Descrição detalhada para SEO…\"\n                  className=\"min-h-[100px]\"",
      "                  onChange={(e) => setFormData(prev => ({...prev, descricao_seo: e.target.value}))}\n                  placeholder=\"Descrição detalhada para SEO...\"\n                  className=\"min-h-[100px]\"",
    ],
    [
      "                  data-sensitive\n                  aria-label=\"Descrição SEO do produto\"\n                />",
      "                  data-sensitive\n                />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"produtoformv22-url-amigavel-slug\">URL Amigável (Slug)</Label>\n                  <Input id=\"produtoformv22-url-amigavel-slug\"\n                    value={formData.slug_site || ''}",
      "                <div>\n                  <Label>URL Amigável (Slug)</Label>\n                  <Input\n                    value={formData.slug_site || ''}",
    ],
  ],
  crm: [
    [
      "\n  if (isLoading) return <div className=\"p-6\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando funil...</div>;\n",
      "\n  if (isLoading) return <div className=\"p-6\">Carregando funil...</div>;\n",
    ],
  ],
  production: [
    [
      "      await base44.entities.AuditLog.create({\n        usuario: user?.full_name || user?.email || \"Usuário local\",\n        usuario_id: user?.id || null,",
      "      await base44.entities.AuditLog.create({\n        usuario: user?.full_name || user?.email || \"Usuario local\",\n        usuario_id: user?.id || null,",
    ],
    [
      "      if ((statusNorm.includes('conclu') || statusNorm.includes('pronta') || statusNorm.includes('exped')) && !canAprovarOP) {\n        await auditarOP({ acao: \"OP.bloqueada\", descricao: \"Tentativa de concluir/liberar OP sem aprovação.\", sucesso: false, dadosNovos: data });\n        throw new Error(\"Sem permissão para concluir ou liberar OP.\");\n      }",
      "      if ((statusNorm.includes('conclu') || statusNorm.includes('pronta') || statusNorm.includes('exped')) && !canAprovarOP) {\n        await auditarOP({ acao: \"OP.bloqueada\", descricao: \"Tentativa de concluir/liberar OP sem aprovacao.\", sucesso: false, dadosNovos: data });\n        throw new Error(\"Sem permissao para concluir ou liberar OP.\");\n      }",
    ],
    [
      "          <Tabs defaultValue=\"geral\" className=\"h-full\">\n            <TabsList aria-label=\"Abas da ordem de produção\">\n              <TabsTrigger value=\"geral\">Geral</TabsTrigger>",
      "          <Tabs defaultValue=\"geral\" className=\"h-full\">\n            <TabsList>\n              <TabsTrigger value=\"geral\">Geral</TabsTrigger>",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-numero\">Número OP</Label>\n                  <Input\n                    id=\"op-numero\"\n                    aria-label=\"Número da ordem de produção\"\n                    value={formData.numero_op}\n                    onChange={(e) => setFormData({ ...formData, numero_op: e.target.value })}\n                    placeholder=\"Gerado ao salvar…\"\n                  />",
      "                <div>\n                  <Label>Número OP</Label>\n                  <Input\n                    value={formData.numero_op}\n                    onChange={(e) => setFormData({ ...formData, numero_op: e.target.value })}\n                    placeholder=\"Gerado ao salvar\"\n                  />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-tipo-producao\">Tipo de Produção *</Label>\n                  <select\n                    id=\"op-tipo-producao\"\n                    aria-label=\"Tipo de produção\"\n                    value={formData.tipo_producao}",
      "                <div>\n                  <Label>Tipo de Produção *</Label>\n                  <select\n                    value={formData.tipo_producao}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-pedido-origem\">Pedido Origem</Label>\n                  <select\n                    id=\"op-pedido-origem\"\n                    aria-label=\"Pedido de origem da ordem de produção\"\n                    value={formData.pedido_id}",
      "                <div>\n                  <Label>Pedido Origem</Label>\n                  <select\n                    value={formData.pedido_id}",
    ],
    [
      "                  >\n                    <option value=\"\">Selecione…</option>\n                    {pedidos.map(p => (",
      "                  >\n                    <option value=\"\">Selecione...</option>\n                    {pedidos.map(p => (",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-cliente-nome\">Cliente</Label>\n                  <Input\n                    id=\"op-cliente-nome\"\n                    aria-label=\"Nome do cliente da ordem de produção\"\n                    autoComplete=\"organization\"\n                    value={formData.cliente_nome}\n                    onChange={(e) => setFormData({ ...formData, cliente_nome: e.target.value })}\n                    placeholder=\"Nome do cliente…\"\n                  />",
      "                <div>\n                  <Label>Cliente</Label>\n                  <Input\n                    value={formData.cliente_nome}\n                    onChange={(e) => setFormData({ ...formData, cliente_nome: e.target.value })}\n                    placeholder=\"Nome do cliente\"\n                  />",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-empresa-producao\">Empresa Produção</Label>\n                  <select\n                    id=\"op-empresa-producao\"\n                    aria-label=\"Empresa de produção\"\n                    value={formData.empresa_id}",
      "                <div>\n                  <Label>Empresa Produção</Label>\n                  <select\n                    value={formData.empresa_id}",
    ],
    [
      "                  >\n                    <option value=\"\">Selecione…</option>\n                    {empresas.map(emp => (",
      "                  >\n                    <option value=\"\">Selecione...</option>\n                    {empresas.map(emp => (",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-peso-total\">Peso Total (KG)</Label>\n                  <Input\n                    id=\"op-peso-total\"\n                    type=\"number\"\n                    inputMode=\"decimal\"\n                    aria-label=\"Peso total em quilogramas\"\n                    value={formData.peso_total_kg}",
      "                <div>\n                  <Label>Peso Total (KG)</Label>\n                  <Input\n                    type=\"number\"\n                    value={formData.peso_total_kg}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-prioridade\">Prioridade</Label>\n                  <select\n                    id=\"op-prioridade\"\n                    aria-label=\"Prioridade da ordem de produção\"\n                    value={formData.prioridade}",
      "                <div>\n                  <Label>Prioridade</Label>\n                  <select\n                    value={formData.prioridade}",
    ],
    [
      "                <div>\n                  <Label htmlFor=\"op-status\">Status</Label>\n                  <select\n                    id=\"op-status\"\n                    aria-label=\"Status da ordem de produção\"\n                    value={formData.status}",
      "                <div>\n                  <Label>Status</Label>\n                  <select\n                    value={formData.status}",
    ],
    [
      "                      if ((nextNorm.includes('conclu') || nextNorm.includes('pronta') || nextNorm.includes('exped')) && !canAprovarOP) {\n                        toast.error('Sem permissão para concluir ou liberar OP.');\n                        return;",
      "                      if ((nextNorm.includes('conclu') || nextNorm.includes('pronta') || nextNorm.includes('exped')) && !canAprovarOP) {\n                        toast.error('Sem permissao para concluir ou liberar OP.');\n                        return;",
    ],
    [
      "              <div>\n                <Label htmlFor=\"formularioordempro-observacoes\">Observações</Label>\n                <Textarea id=\"formularioordempro-observacoes\"\n                  value={formData.observacoes}",
      "              <div>\n                <Label>Observações</Label>\n                <Textarea\n                  value={formData.observacoes}",
    ],
    [
      "                  rows={4}\n                  placeholder=\"Observações sobre a ordem de produção…\"\n                />",
      "                  rows={4}\n                  placeholder=\"Observações sobre a ordem de produção...\"\n                />",
    ],
    [
      "                              <div className=\"w-32\">\n                                <Label htmlFor=\"formularioordempro-quantidade\" className=\"text-xs\">Quantidade</Label>\n                                <Input id=\"formularioordempro-quantidade\"\n                                  type=\"number\" inputMode=\"decimal\"\n                                  step=\"0.01\"",
      "                              <div className=\"w-32\">\n                                <Label className=\"text-xs\">Quantidade</Label>\n                                <Input\n                                  type=\"number\"\n                                  step=\"0.01\"",
    ],
  ],
  purchase: [
    [
      "    } catch (error) {\n      console.warn('Falha ao auditar solicitação de compra:', error);\n    }",
      "    } catch (error) {\n      console.warn('Falha ao auditar solicitacao de compra:', error);\n    }",
    ],
    [
      "        });\n        throw new Error(!contextoValido ? 'Selecione grupo ou empresa antes de criar solicitação.' : 'Sem permissão para criar solicitação.');\n      }",
      "        });\n        throw new Error(!contextoValido ? 'Selecione grupo ou empresa antes de criar solicitacao.' : 'Sem permissao para criar solicitacao.');\n      }",
    ],
    [
      "    onError: (error) => {\n      toast({ title: \"Solicitação não criada\", description: error?.message || \"Erro ao criar solicitação.\", variant: \"destructive\" });\n    },",
      "    onError: (error) => {\n      toast({ title: \"Solicitacao nao criada\", description: error?.message || \"Erro ao criar solicitacao.\", variant: \"destructive\" });\n    },",
    ],
    [
      "        });\n        throw new Error(!contextoValido ? 'Selecione grupo ou empresa antes de sugerir compras.' : 'Sem permissão para criar solicitacoes via IA.');\n      }",
      "        });\n        throw new Error(!contextoValido ? 'Selecione grupo ou empresa antes de sugerir compras.' : 'Sem permissao para criar solicitacoes via IA.');\n      }",
    ],
    [
      "    if (!contextoValido || !canCreateSolicitacao) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de criar' : 'Sem permissão para criar', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.criacao_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { produto_id: formData.produto_id, produto_descricao: formData.produto_descricao } });",
      "    if (!contextoValido || !canCreateSolicitacao) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de criar' : 'Sem permissao para criar', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.criacao_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { produto_id: formData.produto_id, produto_descricao: formData.produto_descricao } });",
    ],
    [
      "    if (!contextoValido || !canApproveSolicitacao) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de aprovar' : 'Sem permissão para aprovar', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.aprovacao_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { solicitacao_id: solicitacao.id, numero_solicitacao: solicitacao.numero_solicitacao } });",
      "    if (!contextoValido || !canApproveSolicitacao) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de aprovar' : 'Sem permissao para aprovar', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.aprovacao_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { solicitacao_id: solicitacao.id, numero_solicitacao: solicitacao.numero_solicitacao } });",
    ],
    [
      "    if (!contextoValido || !canRejectSolicitacao) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de rejeitar' : 'Sem permissão para rejeitar', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.rejeicao_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { solicitacao_id: solicitacao.id, numero_solicitacao: solicitacao.numero_solicitacao } });",
      "    if (!contextoValido || !canRejectSolicitacao) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de rejeitar' : 'Sem permissao para rejeitar', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.rejeicao_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { solicitacao_id: solicitacao.id, numero_solicitacao: solicitacao.numero_solicitacao } });",
    ],
    [
      "    if (!contextoValido || !canGerarOC) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de gerar OC' : 'Sem permissão para gerar OC', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.geracao_oc_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { solicitacao_id: solicitacao.id, numero_solicitacao: solicitacao.numero_solicitacao } });",
      "    if (!contextoValido || !canGerarOC) {\n      toast({ title: !contextoValido ? 'Selecione grupo ou empresa antes de gerar OC' : 'Sem permissao para gerar OC', variant: 'destructive' });\n      auditSolicitacaoCompra({ acao: 'SolicitacaoCompra.geracao_oc_bloqueada', sucesso: false, motivo: !contextoValido ? 'contexto_obrigatorio' : 'permissao_negada', dados: { solicitacao_id: solicitacao.id, numero_solicitacao: solicitacao.numero_solicitacao } });",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"solicitacoescomp-produto\">Produto *</Label>\n                    <Select",
      "                  <div>\n                    <Label>Produto *</Label>\n                    <Select",
    ],
    [
      "                        data-context-required=\"group-or-company\"\n                       id=\"solicitacoescomp-produto\">\n                        <SelectValue placeholder=\"Selecione…\" />\n                      </SelectTrigger>",
      "                        data-context-required=\"group-or-company\"\n                      >\n                        <SelectValue placeholder=\"Selecione...\" />\n                      </SelectTrigger>",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"solicitacoescompra-quantidade\">Quantidade *</Label>\n                      <Input id=\"solicitacoescompra-quantidade\"\n                        type=\"number\" inputMode=\"decimal\"\n                        step=\"0.01\"",
      "                    <div>\n                      <Label>Quantidade *</Label>\n                      <Input\n                        type=\"number\"\n                        step=\"0.01\"",
    ],
    [
      "                    <div>\n                      <Label htmlFor=\"solicitacoescompra-unidade\">Unidade</Label>\n                      <Input id=\"solicitacoescompra-unidade\"\n                        value={formData.unidade_medida}",
      "                    <div>\n                      <Label>Unidade</Label>\n                      <Input\n                        value={formData.unidade_medida}",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"solicitacoescomp-prioridade\">Prioridade</Label>\n                    <Select",
      "                  <div>\n                    <Label>Prioridade</Label>\n                    <Select",
    ],
    [
      "                        data-action=\"Compras.SolicitacaoCompra.prioridade\"\n                        data-context-required=\"group-or-company\" id=\"solicitacoescomp-prioridade\">\n                        <SelectValue />",
      "                        data-action=\"Compras.SolicitacaoCompra.prioridade\"\n                        data-context-required=\"group-or-company\"\n                      >\n                        <SelectValue />",
    ],
    [
      "                  <div>\n                    <Label htmlFor=\"solicitacoescompra-data-necessidade\">Data Necessidade</Label>\n                    <Input id=\"solicitacoescompra-data-necessidade\"\n                      type=\"date\"",
      "                  <div>\n                    <Label>Data Necessidade</Label>\n                    <Input\n                      type=\"date\"",
    ],
    [
      "                  <div className=\"col-span-2\">\n                    <Label htmlFor=\"solicitacoescompra-justificativa\">Justificativa *</Label>\n                    <Textarea id=\"solicitacoescompra-justificativa\"\n                      value={formData.justificativa}\n                      onChange={(e) => setFormData({ ...formData, justificativa: e.target.value })}\n                      placeholder=\"Explique o motivo da compra…\"\n                      required",
      "                  <div className=\"col-span-2\">\n                    <Label>Justificativa *</Label>\n                    <Textarea\n                      value={formData.justificativa}\n                      onChange={(e) => setFormData({ ...formData, justificativa: e.target.value })}\n                      placeholder=\"Explique o motivo da compra...\"\n                      required",
    ],
    [
      "              <AlertDescription className=\"flex items-center justify-between\">\n                <div className=\"text-blue-900 font-semibold\">{selectedSolicitacoes.length} solicitação(ões) selecionada(s)</div>\n                <div className=\"flex gap-2\">",
      "              <AlertDescription className=\"flex items-center justify-between\">\n                <div className=\"text-blue-900 font-semibold\">{selectedSolicitacoes.length} solicita\u0000e7\u0000e3o(ões) selecionada(s)</div>\n                <div className=\"flex gap-2\">",
    ],
    [
      "                          title=\"Aprovar\"\n                         aria-label=\"Aprovar\">\n                          <CheckCircle2 className=\"w-4 h-4 text-green-600\"  aria-hidden />\n                        </Button>",
      "                          title=\"Aprovar\"\n                        >\n                          <CheckCircle2 className=\"w-4 h-4 text-green-600\" />\n                        </Button>",
    ],
    [
      "                          title=\"Rejeitar\"\n                         aria-label=\"Rejeitar\">\n                          <XCircle className=\"w-4 h-4 text-red-600\"  aria-hidden />\n                        </Button>",
      "                          title=\"Rejeitar\"\n                        >\n                          <XCircle className=\"w-4 h-4 text-red-600\" />\n                        </Button>",
    ],
  ],
  ncm: [
    [
      "    if (!group_id) {\n      throw new Error('Grupo obrigatório para migração do ERP antigo.');\n    }",
      "    if (!group_id) {\n      throw new Error('Grupo obrigatorio para migracao do ERP antigo.');\n    }",
    ],
    [
      "    if (!String(codigoLegado || '').trim()) {\n      throw new Error('Código legado obrigatório para migração do ERP antigo.');\n    }",
      "    if (!String(codigoLegado || '').trim()) {\n      throw new Error('Codigo legado obrigatorio para migracao do ERP antigo.');\n    }",
    ],
    [
      "        tipo_auditoria: sucesso ? 'entidade' : 'seguranca',\n        descricao: motivo || 'Auditoria de importação de produtos por planilha.',\n        group_id: contextoGrupoId || dados.group_id || null,",
      "        tipo_auditoria: sucesso ? 'entidade' : 'seguranca',\n        descricao: motivo || 'Auditoria de importacao de produtos por planilha.',\n        group_id: contextoGrupoId || dados.group_id || null,",
    ],
    [
      "    } catch (error) {\n      console.warn('Falha ao auditar importação de produtos:', error);\n      throw new Error('Auditoria obrigatória falhou para importação de migração.');\n    }",
      "    } catch (error) {\n      console.warn('Falha ao auditar importacao de produtos:', error);\n      throw new Error('Auditoria obrigatoria falhou para importacao de migracao.');\n    }",
    ],
    [
      "      if (!canImportarProdutos) {\n        const motivo = 'Sem permissão para processar planilha de produtos.';\n        await auditImportadorProdutos({ acao: 'estoque.produtos.importacao_planilha.processamento_bloqueado', sucesso: false, motivo, dados: { arquivo: f.name } });",
      "      if (!canImportarProdutos) {\n        const motivo = 'Sem permissao para processar planilha de produtos.';\n        await auditImportadorProdutos({ acao: 'estoque.produtos.importacao_planilha.processamento_bloqueado', sucesso: false, motivo, dados: { arquivo: f.name } });",
    ],
    [
      "      } catch (error) {\n        reportProductImportFailure('Criação automática de unidades ignorada com segurança', error, {\n          arquivo: f.name,",
      "      } catch (error) {\n        reportProductImportFailure('Criacao automatica de unidades ignorada com seguranca', error, {\n          arquivo: f.name,",
    ],
    [
      "    if (!contextoGrupoId) {\n      setErro('Selecione um grupo de destino para migração.');\n      toast.error('Migracao exige group_id. Selecione o grupo.');",
      "    if (!contextoGrupoId) {\n      setErro('Selecione um grupo de destino para migracao.');\n      toast.error('Migracao exige group_id. Selecione o grupo.');",
    ],
    [
      "    if (!canImportarProdutos) {\n      const motivo = 'Sem permissão para importar produtos.';\n      await auditImportadorProdutos({ acao: 'estoque.produtos.importacao_planilha.bloqueada', sucesso: false, motivo });",
      "    if (!canImportarProdutos) {\n      const motivo = 'Sem permissao para importar produtos.';\n      await auditImportadorProdutos({ acao: 'estoque.produtos.importacao_planilha.bloqueada', sucesso: false, motivo });",
    ],
    [
      "    if (semLegadoPreview.length > 0) {\n      const motivo = `Código legado obrigatório: ${semLegadoPreview.length} linha(s) sem codigo.`;\n      await auditImportadorProdutos({ acao: 'estoque.produtos.importacao_planilha.bloqueada', sucesso: false, motivo });",
      "    if (semLegadoPreview.length > 0) {\n      const motivo = `Codigo legado obrigatorio: ${semLegadoPreview.length} linha(s) sem codigo.`;\n      await auditImportadorProdutos({ acao: 'estoque.produtos.importacao_planilha.bloqueada', sucesso: false, motivo });",
    ],
    [
      "    const confirmado = window.confirm([\n      'Staging de migração pronto. Confirma gravação reconciliada?',\n      'Arquivo: ' + (arquivo?.name || '-'),",
      "    const confirmado = window.confirm([\n      'Staging de migracao pronto. Confirma gravacao reconciliada?',\n      'Arquivo: ' + (arquivo?.name || '-'),",
    ],
    [
      "        sucesso: false,\n        motivo: 'Usuário cancelou a importação de produtos.',\n        dados: { produtos_alvo: produtosAlvoConfirmacao.length, qtd_atualizar: qtdAtualizar, qtd_substituir: qtdSubstituir, qtd_pular: qtdPular, reconciliacao: previewReconciliacao }",
      "        sucesso: false,\n        motivo: 'Usuario cancelou a importacao de produtos.',\n        dados: { produtos_alvo: produtosAlvoConfirmacao.length, qtd_atualizar: qtdAtualizar, qtd_substituir: qtdSubstituir, qtd_pular: qtdPular, reconciliacao: previewReconciliacao }",
    ],
    [
      "                ? 'Selecione grupo ou empresa antes de processar a planilha.'\n                : 'Seu perfil não possui permissão para importar produtos.'}\n            </AlertDescription>",
      "                ? 'Selecione grupo ou empresa antes de processar a planilha.'\n                : 'Seu perfil nao possui permissao para importar produtos.'}\n            </AlertDescription>",
    ],
    [
      "          <div className=\"space-y-1\">\n            <Label htmlFor=\"importadorprodut-grupo-opcional\">Grupo (opcional)</Label>\n            <Select value={grupoId} onValueChange={(v) => { setGrupoId(v); setEmpresaId(''); }}>\n              <SelectTrigger data-permission=\"Estoque.Produtos.importar\" data-action=\"Estoque.Produtos.importar.selecionar-grupo\" id=\"importadorprodut-grupo-opcional\">\n                <SelectValue placeholder=\"Selecione o grupo (opcional)\" />",
      "          <div className=\"space-y-1\">\n            <Label>Grupo (opcional)</Label>\n            <Select value={grupoId} onValueChange={(v) => { setGrupoId(v); setEmpresaId(''); }}>\n              <SelectTrigger data-permission=\"Estoque.Produtos.importar\" data-action=\"Estoque.Produtos.importar.selecionar-grupo\">\n                <SelectValue placeholder=\"Selecione o grupo (opcional)\" />",
    ],
    [
      "          <div className=\"space-y-1\">\n            <Label htmlFor=\"importadorprodut-empresa-de-destino\">Empresa de destino</Label>\n            <Select value={empresaId} onValueChange={setEmpresaId} disabled={!!grupoId}>\n              <SelectTrigger data-permission=\"Estoque.Produtos.importar\" data-action=\"Estoque.Produtos.importar.selecionar-empresa\" id=\"importadorprodut-empresa-de-destino\">\n                <SelectValue placeholder=\"Selecione a empresa\" />",
      "          <div className=\"space-y-1\">\n            <Label>Empresa de destino</Label>\n            <Select value={empresaId} onValueChange={setEmpresaId} disabled={!!grupoId}>\n              <SelectTrigger data-permission=\"Estoque.Produtos.importar\" data-action=\"Estoque.Produtos.importar.selecionar-empresa\">\n                <SelectValue placeholder=\"Selecione a empresa\" />",
    ],
    [
      "            data-context-required=\"group-or-company\"\n            aria-label=\"Planilha de produtos para importação\"\n          />",
      "            data-context-required=\"group-or-company\"\n          />",
    ],
    [
      "              <div className=\"max-h-64 overflow-auto border rounded\">\n                <Table aria-label=\"Tabela de importação de produtos\">\n                  <TableHeader>",
      "              <div className=\"max-h-64 overflow-auto border rounded\">\n                <Table>\n                  <TableHeader>",
    ],
    [
      "                <div className=\"flex items-center gap-3\">\n                  <Label htmlFor=\"importadorprodut-estrategia-global\" className=\"text-sm font-semibold\">Estratégia Global:</Label>\n                  <Select value={estrategiaDuplicidadeGlobal} onValueChange={(v) => {",
      "                <div className=\"flex items-center gap-3\">\n                  <Label className=\"text-sm font-semibold\">Estratégia Global:</Label>\n                  <Select value={estrategiaDuplicidadeGlobal} onValueChange={(v) => {",
    ],
    [
      "                  }}>\n                    <SelectTrigger className=\"w-64\" id=\"importadorprodut-estrategia-global\">\n                      <SelectValue placeholder=\"Escolha o que fazer\" />",
      "                  }}>\n                    <SelectTrigger className=\"w-64\">\n                      <SelectValue placeholder=\"Escolha o que fazer\" />",
    ],
    [
      "              <div className=\"max-h-56 overflow-auto border rounded\">\n                <Table aria-label=\"Tabela de importação de produtos (2)\">\n                  <TableHeader>",
      "              <div className=\"max-h-56 overflow-auto border rounded\">\n                <Table>\n                  <TableHeader>",
    ],
    [
      "                            <Select value={escolha} onValueChange={(v) => setEscolhasDuplicidades(prev => ({ ...prev, [key]: v }))}>\n                              <SelectTrigger className=\"w-40\" aria-label=\"Mapeamento da planilha: Escolha\">\n                                <SelectValue placeholder=\"Escolha\" />",
      "                            <Select value={escolha} onValueChange={(v) => setEscolhasDuplicidades(prev => ({ ...prev, [key]: v }))}>\n                              <SelectTrigger className=\"w-40\">\n                                <SelectValue placeholder=\"Escolha\" />",
    ],
    [
      "                <div className=\"max-h-56 overflow-auto border rounded\">\n                  <Table aria-label=\"Tabela de importação de produtos (3)\">\n                    <TableHeader>",
      "                <div className=\"max-h-56 overflow-auto border rounded\">\n                  <Table>\n                    <TableHeader>",
    ],
  ],
  delivery: [
    [
      "            <input\n              type=\"date\" aria-label=\"Selecionar data\"\n              value={dataRota}",
      "            <input\n              type=\"date\"\n              value={dataRota}",
    ],
    [
      "              className=\"border rounded-md px-3 py-2 text-sm\"\n              aria-label=\"Selecionar motorista da rota\"\n              data-permission=\"Expedicao.Rotas.criar\"",
      "              className=\"border rounded-md px-3 py-2 text-sm\"\n              data-permission=\"Expedicao.Rotas.criar\"",
    ],
    [
      "            >\n              <option value=\"\">Selecione…</option>\n              {motoristas.map((m) => (",
      "            >\n              <option value=\"\">Selecione...</option>\n              {motoristas.map((m) => (",
    ],
    [
      "              className=\"border rounded-md px-3 py-2 text-sm\"\n              aria-label=\"Selecionar veículo da rota\"\n              data-permission=\"Expedicao.Rotas.criar\"",
      "              className=\"border rounded-md px-3 py-2 text-sm\"\n              data-permission=\"Expedicao.Rotas.criar\"",
    ],
    [
      "            >\n              <option value=\"\">Selecione…</option>\n              {veiculos.map((v) => (",
      "            >\n              <option value=\"\">Selecione...</option>\n              {veiculos.map((v) => (",
    ],
    [
      "                auditIA({ acao: \"RoteirizacaoIA.gerar.bloqueado\", sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\" });\n                toast.error(\"Contexto (grupo+empresa) ou permissão obrigatória para gerar rota com IA\");\n                return;",
      "                auditIA({ acao: \"RoteirizacaoIA.gerar.bloqueado\", sucesso: false, motivo: !contextoValido ? \"contexto_obrigatorio\" : \"permissao_negada\" });\n                toast.error(\"Contexto (grupo+empresa) ou permissao obrigatoria para gerar rota com IA\");\n                return;",
    ],
    [
      "         <div className=\"overflow-x-auto\">\n            <table className=\"w-full\" aria-label=\"Tabela de roteirização inteligente\">\n              <thead className=\"bg-slate-50\">",
      "         <div className=\"overflow-x-auto\">\n            <table className=\"w-full\">\n              <thead className=\"bg-slate-50\">",
    ],
    [
      "                  <tr>\n                    <td colSpan={9} className=\"text-center p-6 text-slate-500\" role=\"status\" aria-live=\"polite\">\n                      Nenhuma rota gerada ainda",
      "                  <tr>\n                    <td colSpan={9} className=\"text-center p-6 text-slate-500\">\n                      Nenhuma rota gerada ainda",
    ],
  ],
  picking: [
    [
      "      await base44.entities.AuditLog.create({\n        usuario: user?.full_name || user?.email || \"Usuário\",\n        usuario_id: user?.id,",
      "      await base44.entities.AuditLog.create({\n        usuario: user?.full_name || user?.email || \"Usuario\",\n        usuario_id: user?.id,",
    ],
    [
      "    } catch (auditError) {\n      console.warn(\"Falha ao auditar separação/conferência IA:\", auditError);\n    }",
      "    } catch (auditError) {\n      console.warn(\"Falha ao auditar separacao/conferencia IA:\", auditError);\n    }",
    ],
    [
      "          acao: \"SeparacaoConferenciaIA.validacao_bloqueada\",\n          descricao: \"Tentativa de validar item por IA sem contexto ou permissão.\",\n          sucesso: false,",
      "          acao: \"SeparacaoConferenciaIA.validacao_bloqueada\",\n          descricao: \"Tentativa de validar item por IA sem contexto ou permissao.\",\n          sucesso: false,",
    ],
    [
      "        });\n        throw new Error(\"Contexto e permissão são obrigatórios para validar por IA.\");\n      }",
      "        });\n        throw new Error(\"Contexto e permissao sao obrigatorios para validar por IA.\");\n      }",
    ],
    [
      "      const resultado = await base44.integrations.Core.InvokeLLM({\n        prompt: `Analise a separação do item de forma objetiva e segura.\n",
      "      const resultado = await base44.integrations.Core.InvokeLLM({\n        prompt: `Analise a separacao do item de forma objetiva e segura.\n",
    ],
    [
      "Peso Esperado: ${Number(item.peso_total_kg || 0)} kg\nPeso Conferido: ${item.peso_conferido == null ? 'não medido' : Number(item.peso_conferido) + ' kg'}\n\nIdentifique divergências e sugira ações operacionais:\n1. Há divergência de quantidade?\n2. Há divergência de peso significativa acima de 5%? Se o peso não foi medido, não assuma divergência.\n3. Existem produtos similares seguros se o item estiver em falta?",
      "Peso Esperado: ${Number(item.peso_total_kg || 0)} kg\nPeso Conferido: ${item.peso_conferido == null ? 'nao medido' : Number(item.peso_conferido) + ' kg'}\n\nIdentifique divergencias e sugira acoes operacionais:\n1. Ha divergencia de quantidade?\n2. Ha divergencia de peso significativa acima de 5%? Se o peso nao foi medido, nao assuma divergencia.\n3. Existem produtos similares seguros se o item estiver em falta?",
    ],
    [
      "      acao: \"SeparacaoConferenciaIA.validar_item\",\n      descricao: \"Item validado pela IA durante separação/conferência.\",\n      dadosNovos: { item, resultado }",
      "      acao: \"SeparacaoConferenciaIA.validar_item\",\n      descricao: \"Item validado pela IA durante separacao/conferencia.\",\n      dadosNovos: { item, resultado }",
    ],
    [
      "          acao: \"SeparacaoConferenciaIA.rota_bloqueada\",\n          descricao: \"Tentativa de otimizar rota de picking sem contexto ou permissão.\",\n          sucesso: false,",
      "          acao: \"SeparacaoConferenciaIA.rota_bloqueada\",\n          descricao: \"Tentativa de otimizar rota de picking sem contexto ou permissao.\",\n          sucesso: false,",
    ],
    [
      "        });\n        throw new Error(\"Contexto e permissão são obrigatórios para otimizar rota.\");\n      }",
      "        });\n        throw new Error(\"Contexto e permissao sao obrigatorios para otimizar rota.\");\n      }",
    ],
    [
      "      return validarRotaPickingIA(await base44.integrations.Core.InvokeLLM({\n        prompt: `Otimize a rota de picking para separação de ${itens.length} itens.\n",
      "      return validarRotaPickingIA(await base44.integrations.Core.InvokeLLM({\n        prompt: `Otimize a rota de picking para separacao de ${itens.length} itens.\n",
    ],
    [
      "          produto: sanitizeText(i.produto_descricao || i.descricao),\n          localizacao: sanitizeText(i.localizacao || \"Não definida\")\n        })))}",
      "          produto: sanitizeText(i.produto_descricao || i.descricao),\n          localizacao: sanitizeText(i.localizacao || \"Nao definida\")\n        })))}",
    ],
    [
      "        }\n      }), itens.map(i => ({ produto: sanitizeText(i.produto_descricao || i.descricao), localizacao: sanitizeText(i.localizacao || \"Não definida\") })));\n    },",
      "        }\n      }), itens.map(i => ({ produto: sanitizeText(i.produto_descricao || i.descricao), localizacao: sanitizeText(i.localizacao || \"Nao definida\") })));\n    },",
    ],
    [
      "    mutationFn: async () => {\n      if (!pedido) throw new Error(\"Pedido não encontrado para separação.\");\n      if (!contextoValido) {",
      "    mutationFn: async () => {\n      if (!pedido) throw new Error(\"Pedido nao encontrado para separacao.\");\n      if (!contextoValido) {",
    ],
    [
      "          acao: \"SeparacaoConferenciaIA.finalizar_bloqueado\",\n          descricao: \"Tentativa de finalizar separação IA sem contexto grupo/empresa.\",\n          sucesso: false,",
      "          acao: \"SeparacaoConferenciaIA.finalizar_bloqueado\",\n          descricao: \"Tentativa de finalizar separacao IA sem contexto grupo/empresa.\",\n          sucesso: false,",
    ],
    [
      "        });\n        throw new Error(\"Contexto multiempresa obrigatório para finalizar separação.\");\n      }",
      "        });\n        throw new Error(\"Contexto multiempresa obrigatorio para finalizar separacao.\");\n      }",
    ],
    [
      "          acao: \"SeparacaoConferenciaIA.finalizar_bloqueado\",\n          descricao: \"Tentativa de finalizar separação IA sem permissão.\",\n          sucesso: false,",
      "          acao: \"SeparacaoConferenciaIA.finalizar_bloqueado\",\n          descricao: \"Tentativa de finalizar separacao IA sem permissao.\",\n          sucesso: false,",
    ],
    [
      "        });\n        throw new Error(\"Sem permissão para finalizar separação/conferência.\");\n      }\n      if (!window.confirm(\"Confirma finalizar a separação/conferência IA deste pedido?\")) {\n        await auditarSeparacaoIA({\n          acao: \"SeparacaoConferenciaIA.finalizar_cancelado\",\n          descricao: \"Usuário cancelou a finalização da separação IA.\",\n          sucesso: false,",
      "        });\n        throw new Error(\"Sem permissao para finalizar separacao/conferencia.\");\n      }\n      if (!window.confirm(\"Confirma finalizar a separacao/conferencia IA deste pedido?\")) {\n        await auditarSeparacaoIA({\n          acao: \"SeparacaoConferenciaIA.finalizar_cancelado\",\n          descricao: \"Usuario cancelou a finalizacao da separacao IA.\",\n          sucesso: false,",
    ],
    [
      "      if (entregasCarregando || (entregas.length > 1 && !entregaAtiva)) {\n        throw new Error(\"Selecione a entrega para finalizar a conferência deste pedido.\");\n      }\n      if (entregas.length > 100) {\n        throw new Error(\"Entregas excedem o limite de consulta; conferência bloqueada.\");\n      }",
      "      if (entregasCarregando || (entregas.length > 1 && !entregaAtiva)) {\n        throw new Error(\"Selecione a entrega para finalizar a conferencia deste pedido.\");\n      }\n      if (entregas.length > 100) {\n        throw new Error(\"Entregas excedem o limite de consulta; conferencia bloqueada.\");\n      }",
    ],
    [
      "        divergencias_resumo: temDivergencia\n          ? `${Math.max(conclusion.qty.divergencias.length, separacao.divergencias.length)} divergência(s) detectada(s).`\n          : \"\",",
      "        divergencias_resumo: temDivergencia\n          ? `${Math.max(conclusion.qty.divergencias.length, separacao.divergencias.length)} divergencia(s) detectada(s).`\n          : \"\",",
    ],
    [
      "          acao: \"SeparacaoConferenciaIA.finalizar.retry\",\n          descricao: \"Separação IA reusou registro existente (idempotência).\",\n          sucesso: true,",
      "          acao: \"SeparacaoConferenciaIA.finalizar.retry\",\n          descricao: \"Separacao IA reusou registro existente (idempotencia).\",\n          sucesso: true,",
    ],
    [
      "              usuario_id: user?.id,\n              observacao: \"Separação/conferência IA concluída sem divergências.\",\n              _legado_side_effect: _legado_side_effect || SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT,",
      "              usuario_id: user?.id,\n              observacao: \"Separacao/conferencia IA concluida sem divergencias.\",\n              _legado_side_effect: _legado_side_effect || SEPARACAO_PEDIDO_LEGADO_SIDE_EFFECT,",
    ],
    [
      "              usuario_id: user?.id,\n              observacao: \"Separação/conferência IA concluída com divergências.\",\n            },",
      "              usuario_id: user?.id,\n              observacao: \"Separacao/conferencia IA concluida com divergencias.\",\n            },",
    ],
    [
      "        acao: \"SeparacaoConferenciaIA.finalizar\",\n        descricao: \"Separação/conferência IA finalizada e pedido atualizado.\",\n        dadosAnteriores: existente || pedido,",
      "        acao: \"SeparacaoConferenciaIA.finalizar\",\n        descricao: \"Separacao/conferencia IA finalizada e pedido atualizado.\",\n        dadosAnteriores: existente || pedido,",
    ],
    [
      "      queryClient.invalidateQueries({ queryKey: [\"separacoes\"] });\n      toast({ title: \"Separação concluída\", description: `${separacao.itens_separados.length} itens separados` });\n      onClose?.();",
      "      queryClient.invalidateQueries({ queryKey: [\"separacoes\"] });\n      toast({ title: \"Separacao concluida\", description: `${separacao.itens_separados.length} itens separados` });\n      onClose?.();",
    ],
    [
      "      if (error?.message !== \"Finalizacao cancelada pelo usuario.\") {\n        toast({ title: \"Erro ao finalizar separação\", description: error?.message, variant: \"destructive\" });\n      }",
      "      if (error?.message !== \"Finalizacao cancelada pelo usuario.\") {\n        toast({ title: \"Erro ao finalizar separacao\", description: error?.message, variant: \"destructive\" });\n      }",
    ],
    [
      "        acao: \"SeparacaoConferenciaIA.scan_bloqueado\",\n        descricao: \"Tentativa de escanear item sem contexto ou permissão.\",\n        sucesso: false,",
      "        acao: \"SeparacaoConferenciaIA.scan_bloqueado\",\n        descricao: \"Tentativa de escanear item sem contexto ou permissao.\",\n        sucesso: false,",
    ],
    [
      "      });\n      toast({ title: \"Operação bloqueada\", description: \"Selecione contexto válido e confirme permissão.\", variant: \"destructive\" });\n      return;",
      "      });\n      toast({ title: \"Operacao bloqueada\", description: \"Selecione contexto valido e confirme permissao.\", variant: \"destructive\" });\n      return;",
    ],
    [
      "          acao: \"SeparacaoConferenciaIA.item_fora_pedido\",\n          descricao: \"Código escaneado não pertence ao pedido.\",\n          sucesso: false,",
      "          acao: \"SeparacaoConferenciaIA.item_fora_pedido\",\n          descricao: \"Codigo escaneado nao pertence ao pedido.\",\n          sucesso: false,",
    ],
    [
      "        toast({\n          title: \"Item não esta no pedido\",\n          description: \"Código não encontrado neste pedido\",\n          variant: \"destructive\"",
      "        toast({\n          title: \"Item nao esta no pedido\",\n          description: \"Codigo nao encontrado neste pedido\",\n          variant: \"destructive\"",
    ],
    [
      "        acao: \"SeparacaoConferenciaIA.codigo_nao_encontrado\",\n        descricao: \"Código de barras não localizado em produtos do contexto.\",\n        sucesso: false,",
      "        acao: \"SeparacaoConferenciaIA.codigo_nao_encontrado\",\n        descricao: \"Codigo de barras nao localizado em produtos do contexto.\",\n        sucesso: false,",
    ],
    [
      "      });\n      toast({ title: \"Código não encontrado\", description: \"Produto não cadastrado\", variant: \"destructive\" });\n    }",
      "      });\n      toast({ title: \"Codigo nao encontrado\", description: \"Produto nao cadastrado\", variant: \"destructive\" });\n    }",
    ],
    [
      "          <CardContent className=\"p-4 text-sm text-yellow-800\">\n            Selecione um contexto grupo/empresa e confirme permissão para usar separação e conferência com IA.\n          </CardContent>",
      "          <CardContent className=\"p-4 text-sm text-yellow-800\">\n            Selecione um contexto grupo/empresa e confirme permissao para usar separacao e conferencia com IA.\n          </CardContent>",
    ],
    [
      "              <div>\n                <CardTitle className=\"text-2xl\">Separação e Conferência IA</CardTitle>\n                <CardDescription className=\"text-sky-100\">",
      "              <div>\n                <CardTitle className=\"text-2xl\">Separacao e Conferencia IA</CardTitle>\n                <CardDescription className=\"text-sky-100\">",
    ],
    [
      "                <SelectTrigger id=\"separacao-ia-pedido\" data-testid=\"separacao-ia-pedido-select\">\n                  <SelectValue placeholder=\"Escolha um pedido elegível…\" />\n                </SelectTrigger>",
      "                <SelectTrigger id=\"separacao-ia-pedido\" data-testid=\"separacao-ia-pedido-select\">\n                  <SelectValue placeholder=\"Escolha um pedido elegível...\" />\n                </SelectTrigger>",
    ],
    [
      "              {pedidosElegiveis.length === 0 && (\n                <p className=\"text-xs text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhum pedido elegível no contexto atual.</p>\n              )}",
      "              {pedidosElegiveis.length === 0 && (\n                <p className=\"text-xs text-slate-500\">Nenhum pedido elegível no contexto atual.</p>\n              )}",
    ],
    [
      "              onChange={(event) => setEntregaSelecionadaId(event.target.value)}\n              data-context-required=\"true\" aria-label=\"Entrega a conferir\">\n              <option value=\"\">Selecione a entrega</option>",
      "              onChange={(event) => setEntregaSelecionadaId(event.target.value)}\n              data-context-required=\"true\">\n              <option value=\"\">Selecione a entrega</option>",
    ],
    [
      "              <Scan className=\"w-5 h-5\" />\n              Scanner de Código de Barras\n            </CardTitle>",
      "              <Scan className=\"w-5 h-5\" />\n              Scanner de Codigo de Barras\n            </CardTitle>",
    ],
    [
      "              <Input\n                placeholder=\"Escaneie ou digite o codigo…\"\n                value={codigoBarras}",
      "              <Input\n                placeholder=\"Escaneie ou digite o codigo...\"\n                value={codigoBarras}",
    ],
    [
      "                className=\"text-lg\"\n                autoFocus aria-label=\"Escaneie ou digite o codigo…\" />\n              <Button",
      "                className=\"text-lg\"\n                autoFocus\n              />\n              <Button",
    ],
    [
      "            {separacao.itens_separados.length === 0 ? (\n              <div className=\"text-center py-8 text-slate-500\" role=\"status\" aria-live=\"polite\">\n                Nenhum item separado ainda. Use o scanner acima.",
      "            {separacao.itens_separados.length === 0 ? (\n              <div className=\"text-center py-8 text-slate-500\">\n                Nenhum item separado ainda. Use o scanner acima.",
    ],
    [
      "            <CheckCircle className=\"w-4 h-4 mr-2\" />\n            Finalizar Separação\n          </Button>",
      "            <CheckCircle className=\"w-4 h-4 mr-2\" />\n            Finalizar Separacao\n          </Button>",
    ],
  ],
};

for(const [key,[,expected]]of Object.entries(entries))test(`${key}: all stage46 executable code retained outside the exact validator and source-ID hunks`,()=>{
  let source = read(key);
  for (const [current, previous] of reviewedPresentation[key]) {
    assert.equal(source.split(current).length, 2, current);
    source = source.replace(current, () => previous);
  }
  assert.equal(hash(iaResponseValidationRemainder(file(key),source)),expected);
});
test('all preexisting shared validators retain their stage46 executable code',()=>{
  const source=fs.readFileSync('src/components/lib/iaResponsePolicy.js','utf8').replace(/\r\n/g,'\n');
  const marker='\nconst productionPlanSchema =';assert.equal(source.split(marker).length,2);
  assert.equal(hash(source.split(marker)[0]),'aff0a9632d458daef4412591402db40a82298eb67ae4ec2e208711ccbc30d367');
});
function actual(key){
  const tree=ts.createSourceFile(file(key),read(key),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);let found;
  function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(tree)===entries[key][2]){assert.ok(found===undefined);found=node.initializer;}ts.forEachChild(node,visit);}
  visit(tree);assert.ok(found);
  if(ts.isCallExpression(found))found=found.arguments[0].properties.find(node=>node.name?.getText(tree)==='mutationFn').initializer;
  return{tree,fn:found};
}
function bind(key,deps){const {tree,fn}=actual(key);return new Function(...Object.keys(deps),`return (${fn.getText(tree)});`)(...Object.values(deps));}
const plan=()=>({sequenciamento_sugerido:'Synthetic sequence',otimizacao_corte:'Synthetic suggestion',tempo_previsto_horas:2,gargalos:['Synthetic risk']});
const purchase=()=>({sugestoes:[{produto_codigo:'SYNTHETIC',quantidade_sugerida:2,justificativa:'Synthetic',prioridade:'Alta'}]});
const ncm=()=>({sugestoes:[{chave:'company-a:SKU',ncm_sugerido:'12345678',confianca:80}]});
const delivery=()=>({sequencia_otimizada:['delivery-a','delivery-b'],distancia_total_km:2,tempo_total_minutos:3,custo_estimado:4,economia_vs_manual:{observacao:'Synthetic extension'}});
const picking=()=>({rota_otimizada:[{ordem:1,produto:'Synthetic A',localizacao:'A1',distancia_estimada_m:2},{ordem:2,produto:'Synthetic B',localizacao:'B1'}],distancia_total_m:2,tempo_estimado_min:3});
const products=[{codigo:'SYNTHETIC'}],ncmItems=[{chave:'company-a:SKU'}],deliveries=[{id:'delivery-a'},{id:'delivery-b'}],pickItems=[{produto:'Synthetic A',localizacao:'A1'},{produto:'Synthetic B',localizacao:'B1'}];
const cases=[
  ['production',policies.validarPlanoProducaoIA,plan],
  ['purchase',value=>policies.validarSugestoesCompraIA(value,products),purchase],
  ['ncm',value=>policies.validarSugestoesNcmIA(value,ncmItems),ncm],
  ['delivery',value=>policies.validarRoteirizacaoEntregaIA(value,deliveries),delivery],
  ['picking',value=>policies.validarRotaPickingIA(value,pickItems),picking],
];
for(const [name,validate,valid]of cases){
  test(`${name}: real validator accepts object/JSON and preserves extensions without converting values`,()=>{
    const data={...valid(),synthetic_extension:{retained:true}};assert.deepEqual(validate(data),data);assert.deepEqual(validate(JSON.stringify(data)),data);
  });
  test(`${name}: rejects malformed, oversized and non-record responses`,()=>{
    for(const bad of [null,undefined,[],true,123,'invalid','{', 'x'.repeat(1000001)])assert.throws(()=>validate(bad));
  });
}
test('production rejects nonfinite time, invalid arrays and missing consumed text',()=>{
  for(const bad of [{}, {...plan(),sequenciamento_sugerido:5},{...plan(),otimizacao_corte:''},{...plan(),tempo_previsto_horas:-1},{...plan(),tempo_previsto_horas:Infinity},{...plan(),gargalos:[{}]}])assert.throws(()=>policies.validarPlanoProducaoIA(bad));
});
test('purchase references only uniquely identified sent products with positive numeric quantities',()=>{
  const validate=policies.validarSugestoesCompraIA;
  for(const change of [{produto_codigo:'outside'},{produto_codigo:1},{quantidade_sugerida:0},{quantidade_sugerida:-1},{quantidade_sugerida:'2'},{quantidade_sugerida:NaN},{prioridade:'Inventada'}])assert.throws(()=>validate({sugestoes:[{...purchase().sugestoes[0],...change}]},products));
  assert.throws(()=>validate({sugestoes:[...purchase().sugestoes,...purchase().sugestoes]},products));
  assert.throws(()=>validate(purchase(),[...products,...products]));
  assert.deepEqual(validate({sugestoes:[]},products),{sugestoes:[]});
});
test('NCM validates only shape and exact company-qualified key, never fiscal correctness',()=>{
  const validate=policies.validarSugestoesNcmIA;
  for(const change of [{chave:'company-b:SKU'},{chave:'SKU'},{ncm_sugerido:'12.34.56.78'},{ncm_sugerido:'123456789'},{ncm_sugerido:12345678},{confianca:101}])assert.throws(()=>validate({sugestoes:[{...ncm().sugestoes[0],...change}]},ncmItems));
  assert.throws(()=>validate(ncm(),[...ncmItems,...ncmItems]));
  assert.throws(()=>validate({sugestoes:[...ncm().sugestoes,...ncm().sugestoes]},ncmItems));
});
test('delivery sequence must be a complete literal source permutation; absent/empty retains existing local fallback',()=>{
  const validate=policies.validarRoteirizacaoEntregaIA;
  for(const ids of [['delivery-a'],['delivery-a','delivery-a'],['delivery-a','outside'],['delivery-a','delivery-b','outside']])assert.throws(()=>validate({...delivery(),sequencia_otimizada:ids},deliveries));
  assert.throws(()=>validate({...delivery(),sequencia_otimizada:['1']},[{id:1}]));
  assert.throws(()=>validate(delivery(),[{id:'delivery-a'},{id:'delivery-a'}]));
  assert.deepEqual(validate({sequencia_otimizada:[]},deliveries),{sequencia_otimizada:[]});
  assert.deepEqual(validate({},deliveries),{});
  for(const change of [{distancia_total_km:-1},{tempo_total_minutos:NaN},{custo_estimado:Infinity},{economia_vs_manual:[]}])assert.throws(()=>validate({...delivery(),...change},deliveries));
});
test('picking requires unambiguous product/location pairs and a complete order without invented items',()=>{
  const validate=policies.validarRotaPickingIA;
  for(const routes of [[],[picking().rota_otimizada[0]],[picking().rota_otimizada[0],picking().rota_otimizada[0]],[{...picking().rota_otimizada[0],produto:'outside'},picking().rota_otimizada[1]],[{...picking().rota_otimizada[0],ordem:3},picking().rota_otimizada[1]],[{...picking().rota_otimizada[0],localizacao:'B1'},picking().rota_otimizada[1]]])assert.throws(()=>validate({...picking(),rota_otimizada:routes},pickItems));
  assert.throws(()=>validate(picking(),[pickItems[0],pickItems[0]]));
  assert.throws(()=>validate({...picking(),distancia_total_m:'2'},pickItems));
});
function environment(response){
  const events=[],calls=[];
  const toast=Object.assign(value=>events.push(['toast',value]),{info:value=>events.push(['info',value]),success:value=>events.push(['success',value]),error:value=>events.push(['error',value])});
  return{events,calls,deps:{...policies,toast,base44:{integrations:{Core:{InvokeLLM:async input=>{calls.push(input);return response;}}}}}};
}
test('actual product consumer rejects invalid confidence before either suggestion state and resets busy flag',async()=>{
  for(const response of [{confianca:80}, {confianca:Infinity},'bad']){
    const h=environment(response),suggestions=[],busy=[];
    await bind('product',{...h.deps,setProcessandoIA:value=>busy.push(value),setIaSugestao:value=>suggestions.push(value),setSugestoesIA:value=>suggestions.push(value)})('Synthetic product');
    assert.equal(suggestions.length,response.confianca===80?2:0);assert.deepEqual(busy,[true,false]);
  }
});
test('actual OP consumer cannot change form or report success after invalid suggestions; permissions still block first',async()=>{
  for(const [response,allowed]of [[plan(),true],[{gargalos:['bad']},true],[plan(),false]]){
    const h=environment(response),forms=[],audit=[];
    await bind('production',{...h.deps,contextoValido:true,canUseIA:allowed,pedidos:[{id:'synthetic-order'}],formData:{pedido_id:'synthetic-order',observacoes:'Retained'},setFormData:update=>forms.push(update({observacoes:'Retained'})),auditarOP:async value=>audit.push(value)})();
    assert.equal(forms.length,allowed&&response.sequenciamento_sugerido?1:0);
    assert.equal(h.calls.length,allowed?1:0);if(!forms.length)assert.equal(h.events.filter(([kind])=>kind==='success').length,0);
    assert.ok(audit.length>0);
  }
});
test('actual CRM consumer rejects ungrounded or ambiguous titles before success',async()=>{
  for(const opportunities of [[{titulo:'Synthetic lead'}],[{titulo:'Other'}],[{titulo:'Synthetic lead'},{titulo:'Synthetic lead'}]]){
    const h=environment({oportunidades_priorizadas:[{titulo:'Synthetic lead',score_ia:80,motivo_priorizacao:'Synthetic'}]});
    const action=bind('crm',{...h.deps,oportunidades:opportunities});
    if(opportunities.length===1&&opportunities[0].titulo==='Synthetic lead')await action();else{await assert.rejects(action);assert.equal(h.events.filter(([kind])=>kind==='success').length,0);}
  }
});
test('actual purchase consumer validates every suggestion before its first write, retaining authorization and scoped calls',async()=>{
  for(const [response,allowed]of [[purchase(),true],[{sugestoes:[purchase().sugestoes[0],{...purchase().sugestoes[0],produto_codigo:'outside'}]},true],[purchase(),false]]){
    const h=environment(response),writes=[],audit=[];
    const action=bind('purchase',{...h.deps,contextoValido:true,canCreateSolicitacao:allowed,groupId:'synthetic-group',empresaId:'synthetic-company',filterInContext:async()=>[{id:'synthetic-product',codigo:'SYNTHETIC',status:'Ativo',estoque_minimo:2}],createInContext:async(entity,data)=>{writes.push({entity,data});return{id:'synthetic-request'};},auditSolicitacaoCompra:async value=>audit.push(value)});
    if(allowed&&response.sugestoes.length===1){await action();assert.equal(writes.length,1);assert.equal(writes[0].entity,'SolicitacaoCompra');}else{await assert.rejects(action);assert.equal(writes.length,0);}
    assert.equal(h.calls.length,allowed?1:0);
  }
});
test('actual NCM consumer rejects foreign company key before replacing draft suggestions, without importing',async()=>{
  for(const key of ['company-a:SKU','company-b:SKU']){
    const h=environment({sugestoes:[{chave:key,ncm_sugerido:'12345678'}]}),updates=[],busy=[];
    await bind('ncm',{...h.deps,setSuggesting:value=>busy.push(value),getProdutosAlvo:()=>[{empresa_id:'company-a',codigo:'SKU'}],invalidNCMKeys:new Set(['company-a:SKU']),makeKey:(company,code)=>`${company}:${code}`,setNcmSuggestions:value=>updates.push(value)})();
    assert.equal(h.calls.length,1);assert.equal(updates.length,key==='company-a:SKU'?1:0);assert.deepEqual(busy,[true,false]);
  }
});
test('actual picking mutation rejects fabricated or ambiguous items before its success consumer; denied context never calls IA',async()=>{
  for(const [response,allowed]of [[picking(),true],[{...picking(),rota_otimizada:[]},true],[picking(),false]]){
    const h=environment(response),audit=[];
    const action=bind('picking',{...h.deps,contextoValido:allowed,canUseSeparacaoIA:true,sanitizeText:value=>String(value||'').trim(),auditarSeparacaoIA:async value=>audit.push(value)});
    const items=pickItems.map(item=>({produto_descricao:item.produto,localizacao:item.localizacao}));
    if(allowed&&response.rota_otimizada.length)assert.deepEqual(await action(items),response);else await assert.rejects(()=>action(items));
    assert.equal(h.calls.length,allowed?1:0);
  }
});
test('actual delivery handler sends literal IDs and discards invalid AI references into its existing audited local fallback',async()=>{
  for(const ids of [['delivery-b','delivery-a'],['outside','delivery-a']]){
    const h=environment({...delivery(),sequencia_otimizada:ids}),writes=[],audit=[];
    const source=deliveries.map(item=>({...item,endereco_entrega_completo:{logradouro:'Synthetic',numero:'1'}}));
    const result=await bind('delivery',{...h.deps,contextoValido:true,canGenerateRoteirizacao:true,entregas:source,motoristas:[{id:'synthetic-driver'}],veiculos:[{id:'synthetic-vehicle'}],empresaAtual:{},dataRota:'2026-01-01',groupId:'synthetic-group',empresaId:'synthetic-company',user:{id:'synthetic-actor'},auditIA:async value=>audit.push(value),resolveCoordenadas:()=>({latitude:1,longitude:2}),otimizarRotaAvancada:()=>({pontos:source,distancia_total_km:2,tempo_estimado_minutos:3,algoritmo:'synthetic-local',alertas:[]}),createInContext:async(entity,data)=>{writes.push({entity,data});return{id:'synthetic-route'};},updateInContext:async(entity,id,data)=>writes.push({entity,id,data}),stampEntregaAtribuicaoRota:({sequencia})=>({sequencia})})({entregasIds:deliveries.map(item=>item.id),motoristaId:'synthetic-driver',veiculoId:'synthetic-vehicle'});
    assert.equal(result.id,'synthetic-route');assert.equal(writes.length,3);
    assert.equal(writes[0].data.group_id,'synthetic-group');assert.equal(writes[0].data.empresa_id,'synthetic-company');
    assert.deepEqual(writes[0].data.entregas_ids,ids[0]==='outside'?['delivery-a','delivery-b']:ids);
    assert.equal(writes[0].data.otimizacao_ia.llm_fallback,ids[0]==='outside');
    for(const id of deliveries.map(item=>item.id))assert.ok(h.calls[0].prompt.includes(`"entrega_id":"${id}"`));
    if(ids[0]==='outside')assert.ok(audit.some(item=>item.acao==='RoteirizacaoIA.llm.fallback'&&item.sucesso===false));
  }
});
test('exact consumer normalizer rejects missing/duplicated validator, changed grounding, or missing sent IDs',()=>{
  const path=file('delivery'),source=read('delivery');
  assert.throws(()=>iaResponseValidationRemainder(path,source.replace('validarRoteirizacaoEntregaIA(await','unvalidated(await')));
  assert.throws(()=>iaResponseValidationRemainder(path,source.replace('}), entregasSelecionadas);','}), entregas);')));
  assert.throws(()=>iaResponseValidationRemainder(path,source.replace('  entrega_id: e.id,\n','')));
  assert.throws(()=>iaResponseValidationRemainder(path,source+'\nvalidarRoteirizacaoEntregaIA(await base44.integrations.Core.InvokeLLM({}), entregasSelecionadas);'));
});

test('actual delivery lookup preserves literal IDs even when number and string have identical text',()=>{
  const tree=ts.createSourceFile(file('delivery'),read('delivery'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);let initializer;
  function visit(node){if(ts.isVariableDeclaration(node)&&node.name.getText(tree)==='entregasOrdenadas'){assert.ok(initializer===undefined);initializer=node.initializer;}ts.forEachChild(node,visit);}
  visit(tree);assert.ok(initializer);
  const source=[{id:1,marker:'numeric'},{id:'1',marker:'text'}],ids=['1',1];
  const validated=policies.validarRoteirizacaoEntregaIA({sequencia_otimizada:ids},source);
  const result=new Function('sequenciaIds','entregasSelecionadas',`return ${initializer.getText(tree)};`)(validated.sequencia_otimizada,source);
  assert.deepEqual(result.map(item=>item.marker),['text','numeric']);
});
