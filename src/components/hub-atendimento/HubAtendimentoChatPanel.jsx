// Painel de chat do Hub de Atendimento (recuperado do Base44: hub-atendimento/HubAtendimentoChatPanel.jsx).
// Fail-closed em RBAC, escopo canônico (grupo/empresa/cliente/sessão/destinatário), aprovação da versão atual,
// revogação, falha de envio, resposta tardia e transferência para atendimento humano.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRightLeft, Bot, CheckCircle, MessageCircle, Paperclip, Send, User, UserPlus } from 'lucide-react';
import {
  filtrarMensagensConversa,
  validarAprovacaoRascunho,
  validarIdentidadeConversa,
} from '@/components/hub-atendimento/hubAtendimentoChatPolicy';

function formatarHoraSP(valor) {
  if (!valor) return '—';
  const d = new Date(String(valor));
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/**
 * Painel de chat do Hub de Atendimento com validação de contexto, destinatário e versão de rascunho.
 *
 * @param {object} [props]
 * @param {object|null} [props.conversaSelecionada]
 * @param {Array<object>} [props.mensagens=[]]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {string|null} [props.destinatarioEsperado]
 * @param {object|null} [props.aprovacaoRascunho]
 * @param {string} [props.mensagemAtendente='']
 * @param {(texto: string) => void} [props.onMensagemChange]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeEditar=false]
 * @param {boolean} [props.enviando=false]
 * @param {(payload: object) => Promise<{ error?: string }|void>} [props.onEnviarMensagem]
 * @param {(payload: object) => Promise<{ error?: string }|void>} [props.onTransferirHumano]
 * @param {(conversaId: string) => void} [props.onResolverConversa]
 * @param {(conversaId: string) => void} [props.onAssumirConversa]
 */
export default function HubAtendimentoChatPanel({
  conversaSelecionada = null,
  mensagens = [],
  empresaAtual = null,
  grupoAtual = null,
  destinatarioEsperado = null,
  aprovacaoRascunho = null,
  mensagemAtendente = '',
  onMensagemChange,
  permitido = false,
  podeEditar = false,
  enviando = false,
  onEnviarMensagem,
  onTransferirHumano,
  onResolverConversa,
  onAssumirConversa,
} = {}) {
  const [enviandoLocal, setEnviandoLocal] = useState(false);
  const [erroEnvio, setErroEnvio] = useState('');
  const [statusEnvio, setStatusEnvio] = useState('');
  const [transferidoContexto, setTransferidoContexto] = useState(null);
  const operacaoTokenRef = useRef(0);
  const envioAtivoTokenRef = useRef(null);
  const contextoAtivoRef = useRef('');

  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const conversaId = conversaSelecionada?.id ? String(conversaSelecionada.id) : '';
  const sessaoId = conversaSelecionada?.sessao_id || conversaSelecionada?.sessaoId || '';
  const clienteId = conversaSelecionada?.cliente_id || conversaSelecionada?.clienteId || '';
  const contextoChave = `${groupId || ''}:${empresaId || ''}:${conversaId}:${sessaoId}:${clienteId}:${destinatarioEsperado || ''}`;
  contextoAtivoRef.current = contextoChave;

  useEffect(() => {
    operacaoTokenRef.current += 1;
    envioAtivoTokenRef.current = null;
    setEnviandoLocal(false);
    setErroEnvio('');
    setStatusEnvio('');
    setTransferidoContexto(null);
  }, [contextoChave]);

  const identidade = useMemo(
    () =>
      validarIdentidadeConversa(conversaSelecionada, {
        empresaAtual,
        grupoAtual,
        destinatarioEsperado,
      }),
    [conversaSelecionada, empresaAtual, grupoAtual, destinatarioEsperado]
  );

  const aprovacao = useMemo(
    () =>
      validarAprovacaoRascunho(aprovacaoRascunho, {
        textoAtual: mensagemAtendente,
        conversa: conversaSelecionada,
        empresaAtual,
        grupoAtual,
        destinatarioEsperado,
      }),
    [aprovacaoRascunho, mensagemAtendente, conversaSelecionada, empresaAtual, grupoAtual, destinatarioEsperado]
  );

  const mensagensFiltradas = useMemo(
    () =>
      identidade.ok
        ? filtrarMensagensConversa(mensagens, {
            conversa: conversaSelecionada,
            empresaAtual,
            grupoAtual,
          })
        : [],
    [identidade.ok, mensagens, conversaSelecionada, empresaAtual, grupoAtual]
  );

  if (permitido !== true) {
    return (
      <section
        data-testid="hub-chat-bloqueado"
        className="w-full rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600"
      >
        Sem permissão de leitura no Hub de Atendimento.
      </section>
    );
  }

  if (!conversaSelecionada) {
    return (
      <section
        data-testid="hub-chat-vazio"
        className="w-full rounded-lg border border-sky-200 bg-sky-50/40 p-6 text-center text-xs text-slate-500"
      >
        <MessageCircle className="mx-auto mb-2 h-8 w-8 text-sky-400" />
        Selecione uma conversa para iniciar o atendimento.
      </section>
    );
  }

  if (!identidade.ok) {
    return (
      <section
        data-testid={`hub-chat-erro-${identidade.codigo}`}
        role="alert"
        className="w-full rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800"
      >
        {identidade.motivo}
      </section>
    );
  }

  const podeEnviar =
    podeEditar === true &&
    aprovacao.ok &&
    Boolean(mensagemAtendente.trim()) &&
    !enviando &&
    !enviandoLocal &&
    typeof onEnviarMensagem === 'function';

  const handleEnviar = async () => {
    if (!podeEnviar || envioAtivoTokenRef.current !== null) return;
    const meuToken = ++operacaoTokenRef.current;
    const meuContexto = contextoChave;
    envioAtivoTokenRef.current = meuToken;
    setEnviandoLocal(true);
    setErroEnvio('');
    setStatusEnvio('');
    try {
      const resp = await onEnviarMensagem({
        conversa_id: identidade.conversaId,
        sessao_id: identidade.sessaoId,
        cliente_id: identidade.clienteId,
        empresa_id: empresaId,
        group_id: groupId,
        destinatario: identidade.destinatario,
        mensagem: mensagemAtendente,
      });
      if (operacaoTokenRef.current !== meuToken || contextoAtivoRef.current !== meuContexto) {
        return;
      }
      if (resp && resp.error) throw new Error(resp.error);
      setStatusEnvio(`Enviado para ${identidade.destinatario}.`);
    } catch (erro) {
      if (operacaoTokenRef.current === meuToken && contextoAtivoRef.current === meuContexto) {
        setErroEnvio(erro?.message || 'Falha no envio da mensagem.');
      }
    } finally {
      if (envioAtivoTokenRef.current === meuToken) {
        envioAtivoTokenRef.current = null;
      }
      if (operacaoTokenRef.current === meuToken && contextoAtivoRef.current === meuContexto) {
        setEnviandoLocal(false);
      }
    }
  };

  const handleTransferir = async () => {
    if (podeEditar !== true || typeof onTransferirHumano !== 'function') return;
    const payload = {
      conversa_id: identidade.conversaId,
      sessao_id: identidade.sessaoId,
      cliente_id: identidade.clienteId,
      empresa_id: empresaId,
      group_id: groupId,
      destinatario: identidade.destinatario,
      rascunho_atual: mensagemAtendente,
    };
    await onTransferirHumano(payload);
    if (contextoAtivoRef.current === contextoChave) {
      setTransferidoContexto(payload);
    }
  };

  return (
    <section
      data-testid="hub-chat-panel"
      className="w-full flex flex-col rounded-lg border border-sky-200 bg-white overflow-hidden"
    >
      <header className="border-b border-sky-200 bg-sky-50/70 px-3 py-2 flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 data-testid="hub-chat-cliente" className="text-sm font-semibold text-slate-800 truncate">
            {conversaSelecionada.cliente_nome || 'Cliente Anônimo'} · {identidade.destinatario}
          </h3>
          <p data-testid="hub-chat-meta" className="text-[11px] text-slate-600">
            Sessão: {identidade.sessaoId} · Cliente ID: {identidade.clienteId} · Empresa: {empresaId}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          {typeof onAssumirConversa === 'function' && (
            <button
              type="button"
              data-testid="hub-btn-assumir"
              disabled={podeEditar !== true}
              onClick={() => onAssumirConversa(identidade.conversaId)}
              className="inline-flex items-center gap-1 rounded border border-emerald-600 bg-emerald-600 px-2 py-1 text-[11px] font-medium text-white disabled:opacity-50"
            >
              <UserPlus className="h-3.5 w-3.5" /> Assumir
            </button>
          )}
          <button
            type="button"
            data-testid="hub-btn-transferir"
            disabled={podeEditar !== true || typeof onTransferirHumano !== 'function'}
            onClick={handleTransferir}
            className="inline-flex items-center gap-1 rounded border border-sky-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-sky-50 disabled:opacity-50"
          >
            <ArrowRightLeft className="h-3.5 w-3.5" /> Transferir humano
          </button>
          {typeof onResolverConversa === 'function' && (
            <button
              type="button"
              data-testid="hub-btn-resolver"
              disabled={podeEditar !== true}
              onClick={() => onResolverConversa(identidade.conversaId)}
              className="inline-flex items-center gap-1 rounded border border-sky-200 bg-white px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              <CheckCircle className="h-3.5 w-3.5" /> Resolver
            </button>
          )}
        </div>
      </header>

      <div data-testid="hub-chat-mensagens" className="max-h-72 overflow-y-auto bg-slate-50 p-3 space-y-2">
        {mensagensFiltradas.map((msg, idx) => {
          const isCliente = msg.tipo_remetente === 'Cliente';
          return (
            <div key={msg.id || String(idx)} className={`flex ${isCliente ? 'justify-start' : 'justify-end'}`}>
              <div
                className={`max-w-[75%] rounded-lg px-3 py-2 text-xs ${
                  isCliente
                    ? 'border border-slate-200 bg-white text-slate-800'
                    : msg.tipo_remetente === 'Bot'
                      ? 'border border-purple-200 bg-purple-50 text-slate-800'
                      : 'bg-sky-600 text-white'
                }`}
              >
                <div className="mb-0.5 flex items-center gap-1 font-semibold">
                  {msg.tipo_remetente === 'Bot' ? <Bot className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
                  <span>{msg.remetente_nome || msg.tipo_remetente || 'Atendimento'}</span>
                </div>
                <p className="whitespace-pre-wrap">{msg.mensagem}</p>
                {msg.midia_url && (
                  <a href={msg.midia_url} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex items-center gap-1 underline">
                    <Paperclip className="h-3 w-3" /> Anexo
                  </a>
                )}
                <p className="mt-0.5 text-[10px] opacity-70">{formatarHoraSP(msg.data_envio)}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="border-t border-sky-200 bg-sky-50/30 p-3 space-y-2">
        {!aprovacao.ok && (
          <p data-testid={`hub-aprovacao-${aprovacao.codigo}`} role="alert" className="text-[11px] text-amber-800">
            {aprovacao.motivo}
          </p>
        )}
        {erroEnvio && (
          <p data-testid="hub-envio-erro" role="alert" className="text-[11px] font-medium text-red-700">
            {erroEnvio}
          </p>
        )}
        {statusEnvio && (
          <p data-testid="hub-envio-sucesso" role="status" className="text-[11px] font-medium text-emerald-700">
            {statusEnvio}
          </p>
        )}
        {transferidoContexto && (
          <p data-testid="hub-transferido-contexto" role="status" className="text-[11px] text-sky-800">
            Transferido com contexto para {transferidoContexto.cliente_id} ({transferidoContexto.destinatario}).
          </p>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            data-testid="hub-input-mensagem"
            value={mensagemAtendente}
            disabled={podeEditar !== true || enviando || enviandoLocal}
            onChange={(e) => onMensagemChange?.(e.target.value)}
            placeholder="Digite sua mensagem..."
            className="flex-1 rounded-md border border-sky-200 bg-white px-3 py-1.5 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />
          <button
            type="button"
            data-testid="hub-btn-enviar"
            disabled={!podeEnviar}
            onClick={handleEnviar}
            className="inline-flex items-center gap-1 rounded-md bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" /> Enviar
          </button>
        </div>
      </div>
    </section>
  );
}
