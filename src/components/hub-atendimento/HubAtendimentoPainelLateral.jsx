// Painel contextual lateral do Hub de Atendimento (recuperado do Base44: HubAtendimentoPainelLateral.jsx).
// Fail-closed em RBAC, escopo canônico (grupo/empresa) e validação numérica estrita.
import React, { useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

const TABS = [
  { id: 'info', label: 'Info' },
  { id: 'respostas', label: 'Rápidas' },
  { id: 'acoes', label: 'Ações' },
  { id: 'ia', label: 'IA' },
  { id: 'transferir', label: 'Transferir' },
];

function extrairConsistente(candidatos) {
  const valores = candidatos
    .filter((v) => v !== null && v !== undefined && String(v).trim() !== '')
    .map((v) => String(v));
  if (valores.length === 0) return { ok: false, valor: null };
  const primeiro = valores[0];
  if (valores.some((v) => v !== primeiro)) return { ok: false, valor: null };
  return { ok: true, valor: primeiro };
}

function conversaPertenceAoEscopo(conversa, { empresaId, groupId }) {
  if (!conversa || typeof conversa !== 'object' || !conversa.id || !empresaId || !groupId) {
    return false;
  }
  const reg = conversa.registro && typeof conversa.registro === 'object' ? conversa.registro : null;
  const emp = extrairConsistente([
    conversa.empresa_id,
    conversa.empresaId,
    reg?.empresa_id,
    reg?.empresaId,
  ]);
  const grp = extrairConsistente([
    conversa.group_id,
    conversa.groupId,
    conversa.grupo_id,
    conversa.grupoId,
    reg?.group_id,
    reg?.groupId,
    reg?.grupo_id,
    reg?.grupoId,
  ]);
  return emp.ok && emp.valor === String(empresaId) && grp.ok && grp.valor === String(groupId);
}

function parseContagemNaoNegativa(valor) {
  if (typeof valor === 'number') {
    return Number.isSafeInteger(valor) && valor >= 0 ? valor : null;
  }
  if (typeof valor === 'string') {
    const trimmed = valor.trim();
    if (!/^\d+$/.test(trimmed)) return null;
    const num = Number(trimmed);
    return Number.isSafeInteger(num) && num >= 0 ? num : null;
  }
  return null;
}

function formatarInteiro(valor) {
  const num = parseContagemNaoNegativa(valor);
  return num === null ? '—' : String(num);
}

function classeSentimento(sentimento) {
  if (sentimento === 'Positivo') return 'bg-emerald-600 text-white';
  if (sentimento === 'Negativo') return 'bg-red-600 text-white';
  return 'bg-slate-600 text-white';
}

/**
 * Painel lateral contextual do Hub de Atendimento.
 *
 * @param {object} [props]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeEditar=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {object|null} [props.conversaSelecionada]
 * @param {string} [props.painelLateralConteudo='info']
 * @param {(tab: string) => void} [props.setPainelLateralConteudo]
 * @param {Array<{ id?: string, titulo?: string, texto: string }>} [props.respostasRapidas]
 * @param {(texto: string, ctx: object) => void} [props.onSelecionarResposta]
 * @param {(payload: object) => Promise<any>|any} [props.onTransferirHumano]
 * @param {(payload: object) => Promise<any>|any} [props.onAbrirAcao]
 * @param {string|null} [props.sugestaoIA]
 */
export default function HubAtendimentoPainelLateral({
  permitido = false,
  podeEditar = false,
  empresaAtual = null,
  grupoAtual = null,
  conversaSelecionada = null,
  painelLateralConteudo = 'info',
  setPainelLateralConteudo,
  respostasRapidas = [],
  onSelecionarResposta,
  onTransferirHumano,
  onAbrirAcao,
  sugestaoIA = null,
}) {
  const [abaLocal, setAbaLocal] = useState(painelLateralConteudo || 'info');
  const [motivoTransferencia, setMotivoTransferencia] = useState('');
  const [transferindo, setTransferindo] = useState(false);
  const [erroAcao, setErroAcao] = useState(null);
  const mountedRef = useRef(true);
  const transferLockRef = useRef(false);
  const contextoSeqRef = useRef(0);

  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const conversaId = conversaSelecionada?.id ? String(conversaSelecionada.id) : null;
  const contextoChave = `${groupId || ''}:${empresaId || ''}:${conversaId || ''}`;

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    contextoSeqRef.current += 1;
    transferLockRef.current = false;
    setMotivoTransferencia('');
    setErroAcao(null);
    setTransferindo(false);
  }, [contextoChave]);

  useEffect(() => {
    if (painelLateralConteudo) {
      setAbaLocal(painelLateralConteudo);
    }
  }, [painelLateralConteudo]);

  if (permitido !== true) {
    return (
      <Card data-testid="hub-lateral-bloqueado" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Acesso restrito ao painel contextual do Hub de Atendimento.
        </CardContent>
      </Card>
    );
  }

  if (!empresaId || !groupId) {
    return (
      <Card data-testid="hub-lateral-contexto-incompleto" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Selecione grupo e empresa vigentes para visualizar o painel contextual.
        </CardContent>
      </Card>
    );
  }

  if (!conversaSelecionada) {
    return (
      <Card data-testid="hub-lateral-sem-conversa" className="border-sky-200">
        <CardContent className="p-4 text-center text-xs text-slate-500" role="status">
          Selecione uma conversa para abrir o painel contextual.
        </CardContent>
      </Card>
    );
  }

  if (!conversaPertenceAoEscopo(conversaSelecionada, { empresaId, groupId })) {
    return (
      <Card data-testid="hub-lateral-escopo-divergente" className="border-red-200 bg-red-50">
        <CardContent className="p-3 text-xs text-red-800" role="alert">
          Conversa fora do grupo e empresa vigentes.
        </CardContent>
      </Card>
    );
  }

  const c = conversaSelecionada;
  const abaAtiva = TABS.some((t) => t.id === abaLocal) ? abaLocal : 'info';
  const selecionarAba = (tabId) => {
    setErroAcao(null);
    setAbaLocal(tabId);
    if (typeof setPainelLateralConteudo === 'function') {
      setPainelLateralConteudo(tabId);
    }
  };

  const ctxBase = {
    conversa_id: String(c.id),
    cliente_id: c.cliente_id ? String(c.cliente_id) : null,
    empresa_id: empresaId,
    group_id: groupId,
  };

  const handleTransferir = async () => {
    if (
      podeEditar !== true ||
      transferLockRef.current ||
      typeof onTransferirHumano !== 'function' ||
      !conversaPertenceAoEscopo(c, { empresaId, groupId })
    ) {
      return;
    }
    const seqCaptura = contextoSeqRef.current;
    const motivoCaptura = motivoTransferencia.trim() || 'Solicitação do operador';
    transferLockRef.current = true;
    setTransferindo(true);
    setErroAcao(null);
    try {
      await onTransferirHumano({
        ...ctxBase,
        motivo: motivoCaptura,
      });
      if (mountedRef.current && seqCaptura === contextoSeqRef.current) {
        setMotivoTransferencia('');
        selecionarAba('info');
      }
    } catch (err) {
      if (mountedRef.current && seqCaptura === contextoSeqRef.current) {
        setErroAcao(err instanceof Error ? err.message : 'Falha ao transferir conversa.');
      }
    } finally {
      if (mountedRef.current && seqCaptura === contextoSeqRef.current) {
        transferLockRef.current = false;
        setTransferindo(false);
      }
    }
  };

  return (
    <Card data-testid="hub-atendimento-painel-lateral" className="flex w-full flex-col border-sky-200 lg:col-span-1">
      <CardHeader className="border-b border-sky-200 bg-sky-50/50 p-2 lg:p-3">
        <div role="tablist" aria-label="Abas do painel contextual" className="flex flex-wrap gap-1">
          {TABS.map((tab) => {
            const selecionada = abaAtiva === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selecionada}
                data-testid={`hub-lateral-tab-${tab.id}`}
                onClick={() => selecionarAba(tab.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                  selecionada
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'border border-sky-200 bg-white text-slate-700 hover:bg-sky-50'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </CardHeader>

      <CardContent className="max-h-[420px] flex-1 overflow-y-auto p-3 lg:max-h-[600px] lg:p-4">
        {erroAcao && (
          <p data-testid="hub-lateral-erro" role="alert" className="mb-3 rounded border border-red-200 bg-red-50 px-2.5 py-1.5 text-xs text-red-800">
            {erroAcao}
          </p>
        )}

        {abaAtiva === 'info' && (
          <div data-testid="hub-lateral-painel-info" className="space-y-4">
            <div>
              <h3 className="mb-2 text-sm font-semibold text-slate-900">Dados do Cliente</h3>
              <div className="space-y-2 text-xs">
                <div>
                  <span className="text-slate-500">Email:</span>
                  <p data-testid="hub-lateral-email" className="font-medium text-slate-800">{c.cliente_email || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Telefone:</span>
                  <p data-testid="hub-lateral-telefone" className="font-medium text-slate-800">{c.cliente_telefone || '—'}</p>
                </div>
                <div>
                  <span className="text-slate-500">Canal Origem:</span>
                  <p data-testid="hub-lateral-canal" className="font-medium text-slate-800">{c.canal_id_externo || '—'}</p>
                </div>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-3">
              <h3 className="mb-2 text-sm font-semibold text-slate-900">Métricas</h3>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-600">Total Mensagens:</span>
                  <span data-testid="hub-lateral-total-msgs" className="font-bold tabular-nums">{formatarInteiro(c.total_mensagens)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Bot:</span>
                  <span data-testid="hub-lateral-bot-msgs" className="font-bold tabular-nums text-purple-600">{formatarInteiro(c.mensagens_bot)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-600">Cliente:</span>
                  <span data-testid="hub-lateral-cli-msgs" className="font-bold tabular-nums text-sky-700">{formatarInteiro(c.mensagens_cliente)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Sentimento:</span>
                  <Badge data-testid="hub-lateral-sentimento" className={classeSentimento(c.sentimento_geral)}>
                    {c.sentimento_geral || 'Neutro'}
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        )}

        {abaAtiva === 'respostas' && (
          <div data-testid="hub-lateral-painel-respostas" className="space-y-2">
            {!Array.isArray(respostasRapidas) || respostasRapidas.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhuma resposta rápida configurada.</p>
            ) : (
              respostasRapidas.map((item, idx) => (
                <button
                  key={item.id || String(idx)}
                  type="button"
                  data-testid={`hub-lateral-resposta-${item.id || idx}`}
                  disabled={podeEditar !== true || typeof onSelecionarResposta !== 'function'}
                  onClick={() => {
                    if (podeEditar === true && typeof onSelecionarResposta === 'function') {
                      onSelecionarResposta(item.texto, ctxBase);
                    }
                  }}
                  className="w-full rounded-md border border-sky-200 bg-white p-2.5 text-left text-xs hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {item.titulo && <p className="font-semibold text-sky-700">{item.titulo}</p>}
                  <p className="text-slate-700">{item.texto}</p>
                </button>
              ))
            )}
          </div>
        )}

        {abaAtiva === 'acoes' && (
          <div data-testid="hub-lateral-painel-acoes" className="space-y-2">
            {[
              { id: 'criar_pedido', label: 'Criar Pedido' },
              { id: 'gerar_boleto', label: 'Gerar Boleto' },
              { id: 'consultar_entrega', label: 'Consultar Entrega' },
            ].map((acao) => (
              <button
                key={acao.id}
                type="button"
                data-testid={`hub-lateral-acao-${acao.id}`}
                disabled={podeEditar !== true || typeof onAbrirAcao !== 'function'}
                onClick={() => {
                  if (podeEditar === true && typeof onAbrirAcao === 'function') {
                    onAbrirAcao({ tipo: acao.id, ...ctxBase });
                  }
                }}
                className="w-full rounded-md border border-sky-200 bg-white px-3 py-2 text-left text-xs font-medium text-sky-700 hover:bg-sky-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {acao.label}
              </button>
            ))}
          </div>
        )}

        {abaAtiva === 'ia' && (
          <div data-testid="hub-lateral-painel-ia" className="space-y-2 text-xs">
            <p className="font-semibold text-slate-800">Sugestão do Copiloto (somente leitura)</p>
            <p data-testid="hub-lateral-ia-texto" className="rounded-md border border-sky-200 bg-sky-50/40 p-2.5 text-slate-700">
              {sugestaoIA || 'Nenhuma sugestão disponível para esta conversa.'}
            </p>
          </div>
        )}

        {abaAtiva === 'transferir' && (
          <div data-testid="hub-lateral-painel-transferir" className="space-y-3 text-xs">
            <label className="block space-y-1">
              <span className="font-medium text-slate-700">Motivo da transferência</span>
              <input
                type="text"
                data-testid="hub-lateral-motivo-transferencia"
                value={motivoTransferencia}
                disabled={podeEditar !== true || transferindo}
                onChange={(e) => setMotivoTransferencia(e.target.value)}
                placeholder="Descreva o contexto para o atendente..."
                className="flex h-9 w-full rounded-md border border-sky-200 bg-white px-3 py-1 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
              />
            </label>
            <button
              type="button"
              data-testid="hub-lateral-btn-transferir"
              disabled={podeEditar !== true || transferindo || typeof onTransferirHumano !== 'function'}
              onClick={handleTransferir}
              className="inline-flex h-8 w-full items-center justify-center rounded-md bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {transferindo ? 'Transferindo…' : 'Confirmar transferência'}
            </button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
