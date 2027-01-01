import {portalNotificationRemainder} from './helpers/consolidation82Remainder.js';
import test from 'node:test';
import {portalIdentityRemainder} from './helpers/portalIdentityRemainder.js';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import ts from 'typescript';
import {QueryClient} from '@tanstack/react-query';

const hashes={
  'src/components/chatbot/ChatbotWidget.jsx':'799369856b23b2243ffc25888ff5595b34ee4f90d129b8a1803cacd710bc44e7',
  'src/components/chatbot/ChatbotWidgetAvancado.jsx':'9db0674af24a161ea3dc9f3a5178ab6f7a917e54b03440b0889a9065fdd56dd5',
  'src/pages/HubAtendimento.jsx':'dfa1b9181626e7446c0ad9c046192404483fd0c37fc82c0fc5573e667fc6cb6a',
  'src/components/portal/ChatCliente.jsx':'f4e04036c7135376e86e928770a98a4c3d8e1c08195e9641c95bd71a8869ceaf',
  'src/components/portal/ChatVendedor.jsx':'160258c0126beb1a158c129c3fac569ccc041d76804ff92cb656bc572ce18b86',
  'src/components/comercial/BadgeOrigemPedido.jsx':'734d90c115c16fd8092355bee7fe92431e1ff4f382cdc5ec2f018c33b1c96547',
};
// Retain the historical executable comparison outside the exact presentation edits.
const reviewedPresentation = {
  "src/components/chatbot/ChatbotWidget.jsx": [
    ["      \n      if (!contextoValido || !canUseChatbot) {\n        throw new Error('Contexto ou permissão insuficiente para usar o chatbot.');\n      }\n\n", "      \n      if (!contextoValido || !canUseChatbot) {\n        throw new Error('Contexto ou permissao insuficiente para usar o chatbot.');\n      }\n\n"],
    ["        data-permission=\"CRM.Atendimento.visualizar\"\n        data-context-required=\"group_id|empresa_id\"\n        aria-label=\"Abrir chat\"\n      >\n        <MessageCircle className=\"w-6 h-6\" />\n", "        data-permission=\"CRM.Atendimento.visualizar\"\n        data-context-required=\"group_id|empresa_id\"\n      >\n        <MessageCircle className=\"w-6 h-6\" />\n"],
    ["              onClick={() => setAberto(false)}\n              className=\"hover:bg-white/20 rounded p-1\"\n              aria-label=\"Fechar\"\n            >\n              <X className=\"w-5 h-5\" />\n", "              onClick={() => setAberto(false)}\n              className=\"hover:bg-white/20 rounded p-1\"\n            >\n              <X className=\"w-5 h-5\" />\n"],
    ["        <div className=\"bg-amber-50 border-b border-amber-200 p-2 text-sm text-amber-800 flex items-center gap-2\">\n          <AlertCircle className=\"w-4 h-4\" />\n          <span>Selecione grupo/empresa e confirme permissão de atendimento para usar o chatbot.</span>\n        </div>\n      )}\n", "        <div className=\"bg-amber-50 border-b border-amber-200 p-2 text-sm text-amber-800 flex items-center gap-2\">\n          <AlertCircle className=\"w-4 h-4\" />\n          <span>Selecione grupo/empresa e confirme permissao de atendimento para usar o chatbot.</span>\n        </div>\n      )}\n"],
    ["              <div className=\"flex items-center gap-2\">\n                <div className=\"animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600\"></div>\n                <span className=\"text-sm text-slate-600\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Processando...</span>\n              </div>\n            </div>\n", "              <div className=\"flex items-center gap-2\">\n                <div className=\"animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600\"></div>\n                <span className=\"text-sm text-slate-600\">Processando...</span>\n              </div>\n            </div>\n"],
    ["              onClick={() => setArquivoAnexo(null)}\n              className=\"text-red-600 hover:text-red-700\"\n              aria-label=\"Remover anexo\"\n            >\n              <X className=\"w-4 h-4\" />\n", "              onClick={() => setArquivoAnexo(null)}\n              className=\"text-red-600 hover:text-red-700\"\n            >\n              <X className=\"w-4 h-4\" />\n"],
    ["            onChange={handleAnexarArquivo}\n            accept=\"image/*,.pdf,.doc,.docx,.xls,.xlsx\"\n            aria-label=\"Anexar arquivo ao chat\"\n          />\n          <Button\n", "            onChange={handleAnexarArquivo}\n            accept=\"image/*,.pdf,.doc,.docx,.xls,.xlsx\"\n          />\n          <Button\n"],
    ["            data-permission=\"CRM.Atendimento.visualizar\"\n            data-context-required=\"group_id|empresa_id\"\n            aria-label=\"Anexar arquivo\"\n          >\n            <Paperclip className=\"w-4 h-4\"  aria-hidden />\n          </Button>\n\n", "            data-permission=\"CRM.Atendimento.visualizar\"\n            data-context-required=\"group_id|empresa_id\"\n          >\n            <Paperclip className=\"w-4 h-4\" />\n          </Button>\n\n"],
    ["            onChange={(e) => setMensagemAtual(e.target.value)}\n            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleEnviar()}\n            placeholder=\"Digite sua mensagem…\"\n            disabled={processando || !contextoValido || !canUseChatbot}\n            className=\"flex-1\"\n            data-action=\"digitar-mensagem-chatbot\"\n            data-permission=\"CRM.Atendimento.visualizar\" aria-label=\"Digite sua mensagem…\" />\n\n          {/* Botão enviar */}\n", "            onChange={(e) => setMensagemAtual(e.target.value)}\n            onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleEnviar()}\n            placeholder=\"Digite sua mensagem...\"\n            disabled={processando || !contextoValido || !canUseChatbot}\n            className=\"flex-1\"\n            data-action=\"digitar-mensagem-chatbot\"\n            data-permission=\"CRM.Atendimento.visualizar\"\n          />\n\n          {/* Botão enviar */}\n"],
  ],
  "src/components/chatbot/ChatbotWidgetAvancado.jsx": [
    ["              }}\n              className=\"hover:bg-white/20 rounded-lg p-2 transition-colors\"\n              aria-label=\"Fechar\"\n            >\n              <X className=\"w-5 h-5\" />\n", "              }}\n              className=\"hover:bg-white/20 rounded-lg p-2 transition-colors\"\n            >\n              <X className=\"w-5 h-5\" />\n"],
    ["        <div className=\"bg-amber-50 border-b border-amber-200 p-3 text-sm text-amber-800 flex items-center gap-2\">\n          <AlertCircle className=\"w-5 h-5 flex-shrink-0\" />\n          <span>Selecione grupo/empresa e confirme permissão de atendimento para usar o chatbot.</span>\n        </div>\n      )}\n", "        <div className=\"bg-amber-50 border-b border-amber-200 p-3 text-sm text-amber-800 flex items-center gap-2\">\n          <AlertCircle className=\"w-5 h-5 flex-shrink-0\" />\n          <span>Selecione grupo/empresa e confirme permissao de atendimento para usar o chatbot.</span>\n        </div>\n      )}\n"],
    ["                  <div className=\"flex items-center gap-2\">\n                    <div className=\"animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600\"></div>\n                    <span className=\"text-sm text-slate-600\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Processando com IA...</span>\n                  </div>\n                </div>\n", "                  <div className=\"flex items-center gap-2\">\n                    <div className=\"animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600\"></div>\n                    <span className=\"text-sm text-slate-600\">Processando com IA...</span>\n                  </div>\n                </div>\n"],
    ["                  onClick={() => setArquivoAnexo(null)}\n                  className=\"text-red-600 hover:text-red-700 p-1 hover:bg-red-100 rounded transition-colors\"\n                  aria-label=\"Remover anexo\"\n                >\n                  <X className=\"w-5 h-5\" />\n", "                  onClick={() => setArquivoAnexo(null)}\n                  className=\"text-red-600 hover:text-red-700 p-1 hover:bg-red-100 rounded transition-colors\"\n                >\n                  <X className=\"w-5 h-5\" />\n"],
    ["                onChange={handleAnexarArquivo}\n                accept=\"image/*,.pdf,.doc,.docx,.xls,.xlsx\"\n                aria-label=\"Anexar arquivo ao chat\"\n              />\n              <Button\n", "                onChange={handleAnexarArquivo}\n                accept=\"image/*,.pdf,.doc,.docx,.xls,.xlsx\"\n              />\n              <Button\n"],
    ["                data-permission=\"CRM.Atendimento.visualizar\"\n                data-context-required=\"group_id|empresa_id\"\n                aria-label=\"Anexar arquivo\"\n              >\n                <Paperclip className=\"w-5 h-5\"  aria-hidden />\n              </Button>\n\n", "                data-permission=\"CRM.Atendimento.visualizar\"\n                data-context-required=\"group_id|empresa_id\"\n              >\n                <Paperclip className=\"w-5 h-5\" />\n              </Button>\n\n"],
    ["                onChange={(e) => setMensagemAtual(e.target.value)}\n                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleEnviar()}\n                placeholder=\"Digite sua mensagem…\"\n                disabled={processando || !contextoValido || !canUseChatbot}\n                className=\"flex-1 border-2 focus:border-blue-500 transition-colors\"\n                data-action=\"digitar-mensagem-chatbot\"\n                data-permission=\"CRM.Atendimento.visualizar\" aria-label=\"Digite sua mensagem…\" />\n\n              {/* Botão enviar */}\n", "                onChange={(e) => setMensagemAtual(e.target.value)}\n                onKeyPress={(e) => e.key === 'Enter' && !e.shiftKey && handleEnviar()}\n                placeholder=\"Digite sua mensagem...\"\n                disabled={processando || !contextoValido || !canUseChatbot}\n                className=\"flex-1 border-2 focus:border-blue-500 transition-colors\"\n                data-action=\"digitar-mensagem-chatbot\"\n                data-permission=\"CRM.Atendimento.visualizar\"\n              />\n\n              {/* Botão enviar */}\n"],
  ],
  "src/pages/HubAtendimento.jsx": [
    ["      if (!conversaSelecionada) return;\n      if (!contextoValido || !podeEditarAtendimento) {\n        throw new Error('Selecione grupo/empresa e confirme permissão de atendimento antes de enviar mensagem.');\n      }\n\n", "      if (!conversaSelecionada) return;\n      if (!contextoValido || !podeEditarAtendimento) {\n        throw new Error('Selecione grupo/empresa e confirme permissao de atendimento antes de enviar mensagem.');\n      }\n\n"],
    ["      if (arquivo) {\n        if (!podeUsarAnexos) {\n          throw new Error('Seu perfil não tem permissão para anexar arquivos no atendimento.');\n        }\n        if (arquivo.size > MAX_ATTACHMENT_SIZE_BYTES) {\n", "      if (arquivo) {\n        if (!podeUsarAnexos) {\n          throw new Error('Seu perfil nao tem permissao para anexar arquivos no atendimento.');\n        }\n        if (arquivo.size > MAX_ATTACHMENT_SIZE_BYTES) {\n"],
    ["    mutationFn: async (conversaId) => {\n      if (!contextoValido || !podeEditarAtendimento) {\n        throw new Error('Selecione grupo/empresa e confirme permissão antes de assumir conversa.');\n      }\n      const atual = await carregarConversaParaAcao(conversaId);\n", "    mutationFn: async (conversaId) => {\n      if (!contextoValido || !podeEditarAtendimento) {\n        throw new Error('Selecione grupo/empresa e confirme permissao antes de assumir conversa.');\n      }\n      const atual = await carregarConversaParaAcao(conversaId);\n"],
    ["    mutationFn: async (conversaId) => {\n      if (!contextoValido || !podeEditarAtendimento) {\n        throw new Error('Selecione grupo/empresa e confirme permissão antes de resolver conversa.');\n      }\n      const atual = await carregarConversaParaAcao(conversaId);\n", "    mutationFn: async (conversaId) => {\n      if (!contextoValido || !podeEditarAtendimento) {\n        throw new Error('Selecione grupo/empresa e confirme permissao antes de resolver conversa.');\n      }\n      const atual = await carregarConversaParaAcao(conversaId);\n"],
    ["            <div className=\"flex flex-wrap items-center gap-2 lg:gap-3\">\n              <div className=\"flex-1 min-w-[180px] relative\">\n                <Search className=\"w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400\" aria-hidden />\n                <Input\n                  type=\"search\"\n                  autoComplete=\"off\"\n                  spellCheck={false}\n                  aria-label=\"Buscar atendimento por cliente ou assunto\"\n                  placeholder=\"Buscar cliente, assunto…\"\n                  value={buscaTexto}\n                  onChange={(e) => setBuscaTexto(e.target.value)}\n                  className=\"pl-9 w-full\"\n                  data-action=\"hub-atendimento-busca\"\n                />\n              </div>\n", "            <div className=\"flex flex-wrap items-center gap-2 lg:gap-3\">\n              <div className=\"flex-1 min-w-[180px] relative\">\n                <Search className=\"w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400\" />\n                <Input\n                  placeholder=\"Buscar cliente, assunto...\"\n                  value={buscaTexto}\n                  onChange={(e) => setBuscaTexto(e.target.value)}\n                  className=\"pl-9 w-full\"\n                />\n              </div>\n"],
    ["                onChange={(e) => setFiltroStatus(e.target.value)}\n                className=\"px-3 py-2 border rounded-md text-sm bg-white\"\n                aria-label=\"Filtrar status do atendimento\"\n              >\n                <option value=\"Todas\">Todos Status</option>\n", "                onChange={(e) => setFiltroStatus(e.target.value)}\n                className=\"px-3 py-2 border rounded-md text-sm bg-white\"\n              >\n                <option value=\"Todas\">Todos Status</option>\n"],
    ["                onChange={(e) => setFiltroCanal(e.target.value)}\n                className=\"px-3 py-2 border rounded-md text-sm bg-white\"\n                aria-label=\"Filtrar canal do atendimento\"\n              >\n                <option value=\"Todos\">Todos Canais</option>\n", "                onChange={(e) => setFiltroCanal(e.target.value)}\n                className=\"px-3 py-2 border rounded-md text-sm bg-white\"\n              >\n                <option value=\"Todos\">Todos Canais</option>\n"],
    ["                onChange={(e) => setFiltroPrioridade(e.target.value)}\n                className=\"px-3 py-2 border rounded-md text-sm bg-white\"\n                aria-label=\"Filtrar prioridade do atendimento\"\n              >\n                <option value=\"Todas\">Todas Prioridades</option>\n                <option value=\"Urgente\">Urgente</option>\n                <option value=\"Alta\">Alta</option>\n                <option value=\"Normal\">Normal</option>\n                <option value=\"Baixa\">Baixa</option>\n              </select>\n\n", "                onChange={(e) => setFiltroPrioridade(e.target.value)}\n                className=\"px-3 py-2 border rounded-md text-sm bg-white\"\n              >\n                <option value=\"Todas\">Todas Prioridades</option>\n                <option value=\"Urgente\">🔴 Urgente</option>\n                <option value=\"Alta\">🟠 Alta</option>\n                <option value=\"Normal\">🟢 Normal</option>\n                <option value=\"Baixa\">⚪ Baixa</option>\n              </select>\n\n"],
    ["              <div className=\"h-[500px] lg:h-[600px] overflow-y-auto\">\n                {isLoading ? (\n                  <div className=\"p-4 text-center text-slate-500\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando...</div>\n                ) : conversasFiltradas.length === 0 ? (\n                  <div className=\"p-4 text-center text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma conversa encontrada</div>\n                ) : (\n                  conversasFiltradas.map((conversa) => (\n", "              <div className=\"h-[500px] lg:h-[600px] overflow-y-auto\">\n                {isLoading ? (\n                  <div className=\"p-4 text-center text-slate-500\">Carregando...</div>\n                ) : conversasFiltradas.length === 0 ? (\n                  <div className=\"p-4 text-center text-slate-500\">Nenhuma conversa encontrada</div>\n                ) : (\n                  conversasFiltradas.map((conversa) => (\n"],
    ["                      <span className=\"flex-1 truncate\">{arquivoAnexo.name}</span>\n                      <button\n                        type=\"button\"\n                        onClick={() => setArquivoAnexo(null)}\n                        className=\"text-red-600 hover:text-red-700\"\n                        aria-label=\"Remover anexo\"\n                      >\n                        ×\n", "                      <span className=\"flex-1 truncate\">{arquivoAnexo.name}</span>\n                      <button\n                        onClick={() => setArquivoAnexo(null)}\n                        className=\"text-red-600 hover:text-red-700\"\n                      >\n                        ×\n"],
    ["                        const file = e.target.files?.[0];\n                        if (file && !podeUsarAnexos) {\n                          toast.error('Seu perfil não tem permissão para anexar arquivos.');\n                          e.target.value = '';\n                          return;\n", "                        const file = e.target.files?.[0];\n                        if (file && !podeUsarAnexos) {\n                          toast.error('Seu perfil nao tem permissao para anexar arquivos.');\n                          e.target.value = '';\n                          return;\n"],
    ["                      }}\n                      accept=\"image/*,.pdf,.doc,.docx,.xls,.xlsx\"\n                      aria-label=\"Anexar arquivo ao atendimento\"\n                    />\n                    <Button\n", "                      }}\n                      accept=\"image/*,.pdf,.doc,.docx,.xls,.xlsx\"\n                    />\n                    <Button\n"],
    ["                      disabled={!podeUsarAnexos || atendimentoBloqueado}\n                      title=\"Anexar arquivo\"\n                      aria-label=\"Anexar arquivo\"\n                      data-action=\"HubAtendimento.anexarArquivo\"\n                      data-permission=\"CRM.Atendimento.anexar\"\n", "                      disabled={!podeUsarAnexos || atendimentoBloqueado}\n                      title=\"Anexar arquivo\"\n                      data-action=\"HubAtendimento.anexarArquivo\"\n                      data-permission=\"CRM.Atendimento.anexar\"\n"],
    ["                      data-sensitive=\"true\"\n                    >\n                      <Paperclip className=\"w-4 h-4\" aria-hidden />\n                    </Button>\n                    \n                    <Input\n                      type=\"text\"\n                      autoComplete=\"off\"\n                      spellCheck={true}\n                      aria-label=\"Mensagem do atendente\"\n                      value={mensagemAtendente}\n                      onChange={(e) => setMensagemAtendente(e.target.value)}\n", "                      data-sensitive=\"true\"\n                    >\n                      <Paperclip className=\"w-4 h-4\" />\n                    </Button>\n                    \n                    <Input\n                      value={mensagemAtendente}\n                      onChange={(e) => setMensagemAtendente(e.target.value)}\n"],
    ["                        }\n                      }}\n                      placeholder=\"Digite sua mensagem… (Enter para enviar)\"\n                      disabled={enviarMensagemMutation.isPending || atendimentoBloqueado}\n                      className=\"flex-1\"\n                      data-action=\"hub-atendimento-mensagem\"\n                    />\n                    \n", "                        }\n                      }}\n                      placeholder=\"Digite sua mensagem... (Enter para enviar)\"\n                      disabled={enviarMensagemMutation.isPending || atendimentoBloqueado}\n                      className=\"flex-1\"\n                    />\n                    \n"],
    ["                      }}\n                      title=\"Respostas Rápidas\"\n                      aria-label=\"Abrir respostas rápidas\"\n                    >\n                      <MessageCircle className=\"w-4 h-4\" aria-hidden />\n                    </Button>\n                    \n", "                      }}\n                      title=\"Respostas Rápidas\"\n                    >\n                      <MessageCircle className=\"w-4 h-4\" />\n                    </Button>\n                    \n"],
    ["                      data-context-required=\"group-or-company\"\n                      data-sensitive=\"true\"\n                      aria-label=\"Enviar mensagem\"\n                    >\n                      <Send className=\"w-4 h-4\" aria-hidden />\n                    </Button>\n                  </div>\n", "                      data-context-required=\"group-or-company\"\n                      data-sensitive=\"true\"\n                    >\n                      <Send className=\"w-4 h-4\" />\n                    </Button>\n                  </div>\n"],
    ["            ) : (\n              <CardContent className=\"flex-1 flex items-center justify-center text-slate-400\">\n                <div className=\"text-center\" role=\"status\">\n                  <MessageCircle className=\"w-16 h-16 mx-auto mb-4 opacity-30\" aria-hidden />\n                  <p>Selecione uma conversa para iniciar o atendimento</p>\n                </div>\n", "            ) : (\n              <CardContent className=\"flex-1 flex items-center justify-center text-slate-400\">\n                <div className=\"text-center\">\n                  <MessageCircle className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n                  <p>Selecione uma conversa para iniciar o atendimento</p>\n                </div>\n"],
  ],
  "src/components/portal/ChatCliente.jsx": [
    ["          <div className=\"text-center py-12 text-slate-500\">\n            <MessageCircle className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n            <p className=\"font-semibold\" role=\"status\" aria-live=\"polite\">Nenhuma conversa iniciada</p>\n            <p className=\"text-sm mt-2\">Envie uma mensagem para iniciar o atendimento</p>\n          </div>\n", "          <div className=\"text-center py-12 text-slate-500\">\n            <MessageCircle className=\"w-16 h-16 mx-auto mb-4 opacity-30\" />\n            <p className=\"font-semibold\">Nenhuma conversa iniciada</p>\n            <p className=\"text-sm mt-2\">Envie uma mensagem para iniciar o atendimento</p>\n          </div>\n"],
    ["            value={mensagem}\n            onChange={(e) => setMensagem(e.target.value)}\n            placeholder=\"Digite sua mensagem…\"\n            disabled={enviarMensagemMutation.isPending}\n            className=\"flex-1\" aria-label=\"Digite sua mensagem…\" />\n          <Button\n            type=\"submit\"\n", "            value={mensagem}\n            onChange={(e) => setMensagem(e.target.value)}\n            placeholder=\"Digite sua mensagem...\"\n            disabled={enviarMensagemMutation.isPending}\n            className=\"flex-1\"\n          />\n          <Button\n            type=\"submit\"\n"],
  ],
  "src/components/portal/ChatVendedor.jsx": [
    ["  const enviarMensagemMutation = useMutation({\n    mutationFn: async (/** @type {string} */ mensagemTexto) => {\n      if (!isPortalClienteIdentificado(clienteId)) throw new Error('Cliente do portal não identificado.');\n      // 1. Criar interação de chat\n      const interacao = await base44.entities.ChatbotInteracao.create({\n", "  const enviarMensagemMutation = useMutation({\n    mutationFn: async (/** @type {string} */ mensagemTexto) => {\n      if (!isPortalClienteIdentificado(clienteId)) throw new Error('Cliente do portal nao identificado.');\n      // 1. Criar interação de chat\n      const interacao = await base44.entities.ChatbotInteracao.create({\n"],
    ["  const responderMutation = useMutation({\n    mutationFn: async (/** @type {{interacaoId: string, resposta: string}} */ { interacaoId, resposta }) => {\n      if (!isPortalClienteIdentificado(clienteId)) throw new Error('Cliente do portal não identificado.');\n      await base44.entities.ChatbotInteracao.update(interacaoId, {\n        resposta_agente: resposta,\n", "  const responderMutation = useMutation({\n    mutationFn: async (/** @type {{interacaoId: string, resposta: string}} */ { interacaoId, resposta }) => {\n      if (!isPortalClienteIdentificado(clienteId)) throw new Error('Cliente do portal nao identificado.');\n      await base44.entities.ChatbotInteracao.update(interacaoId, {\n        resposta_agente: resposta,\n"],
    ["  };\n\n  if (!isPortalClienteIdentificado(clienteId)) return <p role=\"status\">Cliente do portal não identificado. Operações indisponíveis.</p>;\n  if (isLoading) {\n    return (\n", "  };\n\n  if (!isPortalClienteIdentificado(clienteId)) return <p role=\"status\">Cliente do portal nao identificado. Operacoes indisponiveis.</p>;\n  if (isLoading) {\n    return (\n"],
    ["            value={mensagem}\n            onChange={(e) => setMensagem(e.target.value)}\n            placeholder=\"Digite sua mensagem…\"\n            className=\"flex-1\"\n            disabled={enviarMensagemMutation.isPending} aria-label=\"Digite sua mensagem…\" />\n          <Button\n            type=\"submit\"\n", "            value={mensagem}\n            onChange={(e) => setMensagem(e.target.value)}\n            placeholder=\"Digite sua mensagem...\"\n            className=\"flex-1\"\n            disabled={enviarMensagemMutation.isPending}\n          />\n          <Button\n            type=\"submit\"\n"],
  ],
};

const hubReadStateHunks = [
  ["      const tempos = todasConversas.map((conversa) => conversa.tempo_primeira_resposta_minutos)\n        .filter((tempo) => typeof tempo === 'number' && Number.isFinite(tempo) && tempo >= 0);\n      const resolvidasBot = todasConversas.filter((conversa) =>\n        conversa.tipo_atendimento === 'Bot' && conversa.resolvido === true).length;\n\n      return {\n        total: todasConversas.length,", "      return {\n        total: todasConversas.length,"],
  ["        tempoMedioResposta: tempos.length ? (tempos.reduce((total, tempo) => total + tempo, 0) / tempos.length).toFixed(1) : null,\n        taxaResolucaoBot: todasConversas.length ? Math.round(100 * resolvidasBot / todasConversas.length) : null", "        tempoMedioResposta: 2.5, // TODO: calcular real\n        taxaResolucaoBot: 78 // TODO: calcular real"],
  ["  const podeConsultarSla = contextoValido && podeAtenderTransbordo && podeVerTodasConversas;\n  const { data: botSla, isError: slaIndisponivel } = useQuery({\n    queryKey: ['bot-sla-24h', contextKey, podeConsultarSla],", "  const { data: botSla = { chats: 0, sla_ok: 0, sla_total: 0 } } = useQuery({\n    queryKey: ['bot-sla-24h', contextKey],"],
  ["      const agora = Date.now();\n      const desde = agora - 24 * 60 * 60 * 1000;\n      const interacoes = await filterInContext('ChatbotInteracao', {}, '-created_date', 500);\n      const recentes = interacoes.filter((interacao) => {\n        const data = Date.parse(interacao.created_date);\n        return data >= desde && data <= agora;\n      });\n      const tempos = recentes.map((interacao) => interacao.tempo_primeira_resposta_ms)\n        .filter((tempo) => typeof tempo === 'number' && Number.isFinite(tempo) && tempo >= 0);\n      return {\n        chats: recentes.length,\n        percentual: tempos.length ? Math.round(100 * tempos.filter((tempo) => tempo <= 60000).length / tempos.length) : null\n      };\n    },\n    enabled: podeConsultarSla,\n    staleTime: 60000,", "      const since = Date.now() - 24 * 60 * 60 * 1000;\n      const items = await filterInContext('ChatbotInteracao', {}, '-created_date', 500);\n      const within = (items || []).filter(i => new Date(i?.created_date || Date.now()).getTime() >= since);\n      const acc = within.reduce((a,i)=>{ const ms=Number(i?.tempo_primeira_resposta_ms||0); if(!isNaN(ms)){a.total++; if(ms<=60000) a.ok++;} return a; }, {ok:0,total:0});\n      return { chats: within.length, sla_ok: acc.ok, sla_total: acc.total };\n    },\n    enabled: contextoValido && podeAtenderTransbordo,\n    staleTime: 60000,"],
  ["{metricas.tempoMedioResposta === null ? \"—\" : `${metricas.tempoMedioResposta} min`}", "{metricas.tempoMedioResposta}min"],
  ["{metricas.taxaResolucaoBot === null ? \"—\" : `${metricas.taxaResolucaoBot}%`}", "{metricas.taxaResolucaoBot}%"],
  ["        {podeConsultarSla && (\n          <Card className=\"mt-4\">\n            <CardContent className=\"p-3 lg:p-4\">\n              {slaIndisponivel ? (\n                <p role=\"status\" className=\"text-sm text-slate-600\">SLA do chatbot indisponível.</p>\n              ) : botSla ? (\n                <div className=\"flex items-center gap-4 flex-wrap\">\n                  <div className=\"text-sm text-slate-600\">Conversas 24h:</div>\n                  <Badge variant=\"outline\" className=\"text-xs\">{botSla.chats}</Badge>\n                  <div className=\"text-sm text-slate-600 ml-4\">SLA 1ª resp ≤ 60s:</div>\n                  <Badge variant=\"outline\">{botSla.percentual === null ? \"—\" : `${botSla.percentual}%`}</Badge>\n                </div>\n              ) : (\n                <p role=\"status\" className=\"text-sm text-slate-600\">Carregando SLA do chatbot…</p>\n              )}\n            </CardContent>\n          </Card>\n        )}", "        <Card className=\"mt-4\">\n          <CardContent className=\"p-3 lg:p-4\">\n            <div className=\"flex items-center gap-4 flex-wrap\">\n              <div className=\"text-sm text-slate-600\">Conversas 24h:</div>\n              <Badge variant=\"outline\" className=\"text-xs\">{botSla.chats}</Badge>\n              <div className=\"text-sm text-slate-600 ml-4\">SLA 1ª resp ≤ 60s:</div>\n              <Badge className={(botSla.sla_total ? Math.round(100*(botSla.sla_ok/(botSla.sla_total||1))) : 0) >= 80 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>\n                {botSla.sla_total ? Math.round(100*(botSla.sla_ok/(botSla.sla_total||1))) : 0}%\n              </Badge>\n            </div>\n          </CardContent>\n        </Card>"],
  ["  const {\n    data: mensagens = [],\n    isPending: carregandoMensagens,\n    isError: erroMensagens,\n    isFetching: buscandoMensagens,\n    refetch: recarregarMensagens\n  } = useQuery({", "  const { data: mensagens = [] } = useQuery({"],
  ["                  {erroMensagens ? (\n                    <div className=\"space-y-2\">\n                      <p className=\"text-sm text-slate-600\" role=\"alert\">Não foi possível carregar as mensagens.</p>\n                      <Button type=\"button\" variant=\"outline\" disabled={buscandoMensagens} onClick={() => void recarregarMensagens()}>\n                        Recarregar mensagens\n                      </Button>\n                    </div>\n                  ) : carregandoMensagens ? (\n                    <p className=\"text-sm text-slate-600\" role=\"status\">Carregando mensagens…</p>\n                  ) : mensagens.length === 0 && (\n                    <p className=\"text-sm text-slate-600\" role=\"status\">Nenhuma mensagem nesta conversa.</p>\n                  )}\n                  {!erroMensagens && mensagens.map((msg) => {", "                  {mensagens.map((msg) => {"],
  ["  const podeUsarAnexos = podeEditarAtendimento || hasPermission('CRM', 'Atendimento', 'anexar');\n\n  // Buscar conversas\n  const { data: conversasConsultadas = [], isLoading, isError: conversasIndisponiveis } = useQuery({\n    queryKey: ['conversas-omnicanal', filtroStatus, filtroCanal, contextKey, user?.id, podeVerTodasConversas],\n    queryFn: async () => {\n      let filtros = {};\n", "  const podeUsarAnexos = podeEditarAtendimento || hasPermission('CRM', 'Atendimento', 'anexar');\n\n  // Buscar conversas\n  const { data: conversas = [], isLoading } = useQuery({\n    queryKey: ['conversas-omnicanal', filtroStatus, filtroCanal, contextKey, user?.id, podeVerTodasConversas],\n    queryFn: async () => {\n      let filtros = {};\n"],
  ["    refetchInterval: 5000 // Atualizar a cada 5 segundos\n  });\n\n  const conversas = conversasIndisponiveis ? [] : conversasConsultadas;\n  const conversaSelecionada = contextoValido && podeAtenderTransbordo && selecao?.contextKey === contextKey\n    ? conversas.find((conversa) => conversa.id === selecao.id) || null\n    : null;\n", "    refetchInterval: 5000 // Atualizar a cada 5 segundos\n  });\n\n  const conversaSelecionada = contextoValido && podeAtenderTransbordo && selecao?.contextKey === contextKey\n    ? conversas.find((conversa) => conversa.id === selecao.id) || null\n    : null;\n"],
  ["          <Card className=\"lg:col-span-1 flex flex-col\">\n            <CardHeader className=\"border-b p-3 lg:p-4\">\n              <CardTitle className=\"text-base lg:text-lg flex items-center justify-between\">\n                <span>{conversasIndisponiveis ? \"Conversas\" : `Conversas (${conversasFiltradas.length})`}</span>\n                <Badge variant=\"outline\" className=\"text-xs\">\n                  {metricas?.naoAtribuidas || 0} novas\n                </Badge>\n", "          <Card className=\"lg:col-span-1 flex flex-col\">\n            <CardHeader className=\"border-b p-3 lg:p-4\">\n              <CardTitle className=\"text-base lg:text-lg flex items-center justify-between\">\n                <span>Conversas ({conversasFiltradas.length})</span>\n                <Badge variant=\"outline\" className=\"text-xs\">\n                  {metricas?.naoAtribuidas || 0} novas\n                </Badge>\n"],
  ["              <div className=\"h-[500px] lg:h-[600px] overflow-y-auto\">\n                {isLoading ? (\n                  <div className=\"p-4 text-center text-slate-500\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando...</div>\n                ) : conversasIndisponiveis ? (\n                  <div className=\"p-4 text-center text-slate-600\" role=\"status\">Não foi possível consultar as conversas.</div>\n                ) : conversasFiltradas.length === 0 ? (\n                  <div className=\"p-4 text-center text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma conversa encontrada</div>\n                ) : (\n", "              <div className=\"h-[500px] lg:h-[600px] overflow-y-auto\">\n                {isLoading ? (\n                  <div className=\"p-4 text-center text-slate-500\" role=\"status\" aria-live=\"polite\" aria-busy=\"true\">Carregando...</div>\n                ) : conversasFiltradas.length === 0 ? (\n                  <div className=\"p-4 text-center text-slate-500\" role=\"status\" aria-live=\"polite\">Nenhuma conversa encontrada</div>\n                ) : (\n"],
];

for(const [file,hash] of Object.entries(hashes))test(`${file}: unchanged executable except two exact query-filter conversions`,()=>{
  let source = portalNotificationRemainder(file, fs.readFileSync(file, 'utf8'));
  if (file === 'src/pages/HubAtendimento.jsx') {
    // Alterações intencionais da consolidação do Chatbot no Hub (#1282).
    const chatbotHubHunks = [
      ["const ChatbotIntentsSimulator = React.lazy(() =>\n  import(\"@/pages/ChatbotAtendimento\").then((m) => ({ default: m.ChatbotIntentsSimulator }))\n);\n", ""],
      ["export default function HubAtendimento({ initialTab = \"atendimento\" } = {}) {\n  const [abaAtiva, setAbaAtiva] = useState(initialTab);\n", "export default function HubAtendimento() {\n  const [abaAtiva, setAbaAtiva] = useState(\"atendimento\");\n"],
      ["            <Button\n              variant={abaAtiva === \"bot-intents\" ? \"default\" : \"outline\"}\n              onClick={() => setAbaAtiva(\"bot-intents\")}\n              size=\"sm\"\n              className={abaAtiva === \"bot-intents\" ? \"bg-indigo-600\" : \"\"}\n            >\n              <Bot className=\"w-4 h-4 lg:mr-2\" />\n              <span className=\"hidden lg:inline\">Bot & Intents</span>\n            </Button>\n", ""],
      ["        {abaAtiva === \"bot-intents\" && (<Suspense fallback={<div className=\"h-40 rounded-md bg-slate-100 animate-pulse\" />}><ChatbotIntentsSimulator /></Suspense>)}\n", ""],
    ];
    for (const [current, prior] of [...hubReadStateHunks, ...chatbotHubHunks]) {
      assert.equal(source.split(current).length, 2);
      source = source.replace(current, () => prior);
    }
  }
  for (const [current, previous] of reviewedPresentation[file] ?? []) {
    assert.equal(source.split(current).length - 1, 1, `Exact attendance presentation change: ${file}`);
    source = source.replace(current, () => previous);
  }
  source = portalIdentityRemainder(file, source);
  if (file.endsWith('/HubAtendimento.jsx')) {
    for (const [current, previous] of [
  [
    "import { Link } from \"react-router-dom\";\nimport { createPageUrl } from \"@/utils\";\n",
    ""
  ],
  [
    "                    <Button asChild variant=\"outline\">\n                      <Link to={createPageUrl(\"Comercial\")}>Abrir Comercial para iniciar pedido</Link>\n                    </Button>\n",
    "                    <Suspense fallback={<div className=\"h-32 rounded-md bg-slate-100 animate-pulse\" />}><CriarPedidoChat \n                      conversa={conversaSelecionada}\n                      clienteId={conversaSelecionada.cliente_id}\n                      onPedidoCriado={(pedido) => {\n                        setMensagemAtendente(`✅ Pedido ${pedido.numero_pedido} criado com sucesso! Valor: R$ ${pedido.valor_total?.toLocaleString('pt-BR')}`);\n                        setPainelLateralConteudo('info');\n                      }}\n                    /></Suspense>\n"
  ],
  [
    "const GerarBoletoChat = React.lazy(() => import(\"@/components/chatbot/GerarBoletoChat\"));\n",
    "const CriarPedidoChat = React.lazy(() => import(\"@/components/chatbot/CriarPedidoChat\"));\nconst GerarBoletoChat = React.lazy(() => import(\"@/components/chatbot/GerarBoletoChat\"));\n"
  ]
]) {
      assert.equal(source.split(current).length - 1, 1);
      source = source.replace(current, () => previous);
    }
  }
  if(file.endsWith('/ChatVendedor.jsx')){
    const after="queryClient.invalidateQueries({ queryKey: ['chat-cliente', clienteId] });";
    assert.equal(source.split(after).length-1,2);
    source=source.split(after).join("queryClient.invalidateQueries(['chat-cliente', clienteId]);");
  }
  const emitted=ts.transpileModule(source,{compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,
    jsx:ts.JsxEmit.React,removeComments:true}}).outputText;
  assert.equal(crypto.createHash('sha256').update(emitted).digest('hex'),hash);
});

function compile(filename,source,checkJs=false){
  const options={allowJs:true,checkJs,noEmit:true,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ESNext,
    module:ts.ModuleKind.ESNext,moduleResolution:ts.ModuleResolutionKind.Bundler,skipLibCheck:true,
    baseUrl:process.cwd(),paths:{'@/*':['./src/*']}};
  const host=ts.createCompilerHost(options),read=host.readFile;
  host.readFile=file=>path.resolve(file)===filename?source:read(file);
  return ts.createProgram([filename],options,host).getSemanticDiagnostics()
    .filter(error=>error.file&&path.resolve(error.file.fileName)===filename);
}

test('widget and origin-badge props accept current object contracts and reject wrong flags and IDs',()=>{
  const filename=path.resolve('tests/synthetic-chat-props.tsx');
  const prefix=`import Widget from '../src/components/chatbot/ChatbotWidget';
import Advanced from '../src/components/chatbot/ChatbotWidgetAvancado';
import Origin from '../src/components/comercial/BadgeOrigemPedido';
const good=<><Widget canal="Site" exibirBotaoFlutuante/><Widget clienteId="synthetic" conversaId="synthetic-conversation" configuracoes={{synthetic:true}}/><Advanced clienteId="synthetic" habilitarAvaliacao={false} tema="light"/><Origin origemPedido="Chatbot" showLock={false}/></>;
`;
  const invalid=['<Widget clienteId={1}/>','<Widget canal={1}/>','<Widget exibirBotaoFlutuante="invalid"/>',
    '<Advanced habilitarAvaliacao="invalid"/>','<Origin origemPedido="Chatbot" showLock="invalid"/>','<Origin/>'];
  const source=prefix+invalid.map((jsx,i)=>`const invalid${i}=${jsx};`).join('\n');
  const errors=compile(filename,source),firstNegative=prefix.split('\n').length-1;
  assert.equal(errors.length,invalid.length);
  assert.deepEqual(errors.map(error=>error.file.getLineAndCharacterOfPosition(error.start).line),invalid.map((_,i)=>firstNegative+i));
  assert.ok(errors.every(error=>[2322,2741].includes(error.code)));
});

function mutation(file,name){
  const ast=ts.createSourceFile(file,fs.readFileSync(file,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JSX);
  let result;
  function visit(node){
    if(ts.isVariableDeclaration(node)&&node.name.getText(ast)===name){
      assert.equal(result,undefined);
      assert.ok(ts.isCallExpression(node.initializer));
      const config=node.initializer.arguments[0];
      const get=key=>config.properties.find(p=>p.name?.getText(ast)===key)?.initializer;
      result={ast,fn:get('mutationFn'),success:get('onSuccess')};
    }
    ts.forEachChild(node,visit);
  }
  visit(ast);assert.ok(result);return result;
}

test('six actual mutation parameter declarations prevent void inference without relaxing payload types',()=>{
  const cases=[
    ['src/components/chatbot/ChatbotWidget.jsx','enviarMensagemMutation',"{mensagem:'synthetic',arquivo:null}","{mensagem:123}"],
    ['src/components/chatbot/ChatbotWidgetAvancado.jsx','enviarMensagemMutation',"{mensagem:'synthetic',arquivo:new File([],'synthetic.txt')}","{mensagem:'synthetic',arquivo:'invalid'}"],
    ['src/pages/HubAtendimento.jsx','enviarMensagemMutation',"{mensagem:'synthetic'}","{arquivo:null}"],
    ['src/components/portal/ChatCliente.jsx','enviarMensagemMutation',"'synthetic'","123"],
    ['src/components/portal/ChatVendedor.jsx','enviarMensagemMutation',"'synthetic'","{}"],
    ['src/components/portal/ChatVendedor.jsx','responderMutation',"{interacaoId:'synthetic',resposta:'synthetic'}","{interacaoId:123,resposta:'synthetic'}"],
  ];
  const filename=path.resolve('tests/synthetic-chat-mutations.js');
  let source="import {useMutation} from '@tanstack/react-query';\n";
  for(const [i,[file,name,good]] of cases.entries()){
    const {ast,fn}=mutation(file,name);
    assert.equal(fn.parameters.length,1);
    source+=`const command${i}=useMutation({mutationFn:async (${fn.parameters[0].getFullText(ast)})=>{}});\ncommand${i}.mutate(${good});\n`;
  }
  const firstNegative=source.split('\n').length-1;
  for(const [i,[,,,bad]] of cases.entries())source+=`command${i}.mutate(${bad});\n`;
  const errors=compile(filename,source,true);
  assert.equal(errors.length,cases.length,JSON.stringify(errors.map(e=>ts.flattenDiagnosticMessageText(e.messageText,'\n'))));
  assert.deepEqual(errors.map(error=>error.file.getLineAndCharacterOfPosition(error.start).line),cases.map((_,i)=>firstNegative+i));
  assert.ok(errors.every(error=>[2322,2345].includes(error.code)));
});

test('actual chat success callbacks invalidate the producer key and not other clients or entities with QueryClient v5',async()=>{
  const file='src/components/portal/ChatVendedor.jsx';
  for(const name of ['enviarMensagemMutation','responderMutation']){
    const {ast,success}=mutation(file,name),client=new QueryClient();
    const clienteId='synthetic-a',keys=[['chat-cliente',clienteId],['chat-cliente','synthetic-b'],['cliente',clienteId],['chamados',clienteId]];
    for(const key of keys)client.setQueryData(key,{synthetic:true});
    const producer=[];
    function visit(node){
      if(ts.isPropertyAssignment(node)&&node.name.getText(ast)==='queryKey'&&ts.isArrayLiteralExpression(node.initializer)
        &&node.initializer.elements[0]?.getText(ast)==="'chat-cliente'")producer.push(node.initializer.getText(ast));
      ts.forEachChild(node,visit);
    }
    visit(ast);
    assert.ok(producer.length>=1);
    assert.ok(producer.every(key=>key===producer[0]));
    assert.deepEqual(new Function('clienteId',`return ${producer[0]};`)(clienteId),keys[0]);
    let cleared=0,notified=0;
    const callback=new Function('queryClient','clienteId','setMensagem','toast',`return (${success.getText(ast)});`)
      (client,clienteId,value=>{assert.equal(value,'');cleared++;},{success:()=>notified++});
    await callback();
    assert.equal(client.getQueryState(keys[0]).isInvalidated,true);
    for(const key of keys.slice(1))assert.equal(client.getQueryState(key).isInvalidated,false);
    assert.equal(cleared,name==='enviarMensagemMutation'?1:0);
    assert.equal(notified,cleared);
    client.clear();
  }
});

test('pedido no atendimento encaminha ao fluxo comercial', () => {
  const engine = fs.readFileSync('src/components/chatbot/IntentEngine.jsx', 'utf8');
  const intent = engine.slice(engine.indexOf("case 'criar_pedido':"), engine.indexOf("case 'emitir_boleto':"));
  assert.match(intent, /Comercial 360.*Novo Orçamento/);
  assert.doesNotMatch(intent, /Pedido\.create/);
});

test('Hub rejeita gravar a mensagem quando o destino muda durante o upload', async () => {
  const { ast, fn } = mutation('src/pages/HubAtendimento.jsx', 'enviarMensagemMutation');
  const envioAtivo = { current: 'contexto-a' };
  const dependencias = {
    conversaSelecionada: { id: 'conversa-a' },
    contextoValido: true, podeEditarAtendimento: true, podeUsarAnexos: true,
    destinoEnvio: 'contexto-a', envioAtivo, MAX_ATTACHMENT_SIZE_BYTES: 1024,
    sanitizeAttachmentText: (valor) => valor,
    base44: { integrations: { Core: { UploadFile: async () => {
      envioAtivo.current = 'contexto-b';
      return { file_url: 'synthetic-attachment' };
    } } } },
    createInContext: () => assert.fail('Não deve gravar no contexto alterado'),
  };
  const enviar = new Function(...Object.keys(dependencias), `return (${fn.getText(ast)})`)(...Object.values(dependencias));
  await assert.rejects(enviar({ mensagem: 'teste', arquivo: { size: 1, name: 'teste.txt' } }), /mudou durante o envio/);
});

test('Hub de atendimento descarta conversas em cache quando a leitura falha', () => {
  const file = 'src/pages/HubAtendimento.jsx';
  const source = fs.readFileSync(file, 'utf8');
  const expression = source.match(/const conversas = (.+);/)[1];
  const visible = new Function('conversasIndisponiveis', 'conversasConsultadas', `return ${expression}`);
  const cached = [{ id: 'cached' }];
  assert.deepEqual(visible(true, cached), []);
  assert.equal(visible(false, cached), cached);
  assert.ok(source.indexOf('Não foi possível consultar as conversas.') < source.indexOf('Nenhuma conversa encontrada'));
});

test('ChatVendedor scopes its notification to the matched customer and reports an independent failure', async () => {
  const file = 'src/components/portal/ChatVendedor.jsx';
  const { ast, fn } = mutation(file, 'enviarMensagemMutation');
  const clienteId = 'customer-one';
  const cliente = { id: clienteId, nome: 'Synthetic', group_id: 'g1', empresa_id: 'e1', vendedor_responsavel_id: 'seller' };
  for (const [record, fail, shouldNotify] of [
    [cliente, false, true],
    [cliente, true, true],
    [{ ...cliente, id: 'another-customer' }, false, false],
    [{ ...cliente, group_id: null }, false, false],
    [{ ...cliente, empresa_id: ' ' }, false, false],
  ]) {
    const messages = [], notifications = [];
    const base44 = { entities: {
      ChatbotInteracao: { create: async data => messages.push(data) },
      Notificacao: { create: async data => {
        notifications.push(data);
        if (fail) throw new Error('synthetic notification failure');
        return { id: 'receipt' };
      } },
    } };
    const run = new Function('isPortalClienteIdentificado', 'clienteId', 'cliente', 'base44', 'user',
      `return (${fn.getText(ast)});`)(Boolean, clienteId, record, base44, { id: 'actor' });
    assert.deepEqual(await run('message'), { vendedorNotificado: shouldNotify && !fail });
    assert.equal(messages.length, 1);
    assert.equal(notifications.length, Number(shouldNotify));
    if (shouldNotify) {
      const { group_id, empresa_id, usuario_id } = notifications[0];
      assert.deepEqual([group_id, empresa_id, usuario_id], ['g1', 'e1', 'seller']);
    }
  }
  assert.match(fs.readFileSync('src/pages/PortalCliente.jsx', 'utf8'), /<ChatVendedor clienteId=\{cliente\.id\} \/>/);
});

test('Hub calcula indicadores com dados visíveis e mantém zero como tempo válido', async () => {
  const source = fs.readFileSync('src/pages/HubAtendimento.jsx', 'utf8');
  const query = source.match(/queryKey: \['metricas-atendimento'[^\n]*\n\s*queryFn: async \(\) => \{([\s\S]*?)\n    \},/);
  assert.ok(query);
  const rows = [
    { atendente_id: 'atual', tempo_primeira_resposta_minutos: 0, tipo_atendimento: 'Bot', resolvido: true },
    { tempo_primeira_resposta_minutos: 4 },
    { atendente_id: 'outro', tempo_primeira_resposta_minutos: 100 },
  ];
  const run = new Function('filterInContext', 'podeVerTodasConversas', 'user', `return (async () => {${query[1]}})();`);
  const metricas = await run(async () => rows, false, { id: 'atual' });
  assert.deepEqual([metricas.total, metricas.tempoMedioResposta, metricas.taxaResolucaoBot], [2, '2.0', 50]);
  const vazio = await run(async () => [], false, { id: 'atual' });
  assert.deepEqual([vazio.tempoMedioResposta, vazio.taxaResolucaoBot], [null, null]);
  assert.match(source, /const podeConsultarSla = contextoValido && podeAtenderTransbordo && podeVerTodasConversas/);
});
