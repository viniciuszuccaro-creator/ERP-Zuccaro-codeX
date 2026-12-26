// Lista de conversas filtradas do Hub de Atendimento (recuperado do Base44: HubAtendimentoListaConversas.jsx).
// Fail-closed em RBAC, contexto canônico (grupo/empresa) e validação numérica/temporal estrita.
import React, { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bot, User } from 'lucide-react';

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

function formatarHoraSP(valor) {
  if (!valor) return '—';
  const str = String(valor).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (isoMatch) {
    const ano = Number(isoMatch[1]);
    const mes = Number(isoMatch[2]);
    const dia = Number(isoMatch[3]);
    const check = new Date(Date.UTC(ano, mes - 1, dia));
    if (
      check.getUTCFullYear() !== ano ||
      check.getUTCMonth() + 1 !== mes ||
      check.getUTCDate() !== dia
    ) {
      return '—';
    }
    if (isoMatch[4] !== undefined) {
      const hora = Number(isoMatch[4]);
      const min = Number(isoMatch[5]);
      const seg = isoMatch[6] !== undefined ? Number(isoMatch[6]) : 0;
      if (hora > 23 || min > 59 || seg > 59) return '—';
    }
  }
  const d = new Date(str);
  if (Number.isNaN(d.getTime())) return '—';
  return new Intl.DateTimeFormat('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'America/Sao_Paulo',
  }).format(d);
}

function classeBadgeCanal(canal) {
  if (canal === 'WhatsApp') return 'bg-emerald-600 text-white';
  if (canal === 'Instagram') return 'bg-pink-600 text-white';
  if (canal === 'Telegram') return 'bg-sky-600 text-white';
  return 'bg-slate-600 text-white';
}

/**
 * Lista de conversas filtradas do Hub de Atendimento.
 *
 * @param {object} [props]
 * @param {boolean} [props.permitido=false]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {Array<object>|null} [props.conversasFiltradas]
 * @param {Array<object>|null} [props.conversas]
 * @param {boolean} [props.isLoading=false]
 * @param {object|null} [props.conversaSelecionada]
 * @param {(conversa: object) => void} [props.setConversaSelecionada]
 * @param {(conversa: object) => void} [props.onSelecionarConversa]
 * @param {object|null} [props.metricas]
 */
export default function HubAtendimentoListaConversas({
  permitido = false,
  empresaAtual = null,
  grupoAtual = null,
  conversasFiltradas = undefined,
  conversas = undefined,
  isLoading = false,
  conversaSelecionada = null,
  setConversaSelecionada,
  onSelecionarConversa,
  metricas = null,
}) {
  const empresaId = empresaAtual?.id ? String(empresaAtual.id) : null;
  const groupId = grupoAtual?.id ? String(grupoAtual.id) : null;
  const fonteLista = conversasFiltradas !== undefined ? conversasFiltradas : conversas;

  const conversasEscopo = useMemo(() => {
    if (!Array.isArray(fonteLista) || !empresaId || !groupId) return null;
    return fonteLista.filter((c) => conversaPertenceAoEscopo(c, { empresaId, groupId }));
  }, [fonteLista, empresaId, groupId]);

  if (permitido !== true) {
    return (
      <Card data-testid="hub-lista-bloqueado" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Acesso restrito à lista de conversas do Hub de Atendimento.
        </CardContent>
      </Card>
    );
  }

  if (!empresaId || !groupId) {
    return (
      <Card data-testid="hub-lista-contexto-incompleto" className="border-amber-200 bg-amber-50">
        <CardContent className="p-3 text-xs text-amber-800" role="status">
          Selecione grupo e empresa vigentes para visualizar conversas.
        </CardContent>
      </Card>
    );
  }

  const naoAtribuidasNum = parseContagemNaoNegativa(metricas?.naoAtribuidas);
  const selecionar = onSelecionarConversa || setConversaSelecionada;

  return (
    <Card data-testid="hub-atendimento-lista" className="flex w-full flex-col border-sky-200 lg:col-span-1">
      <CardHeader className="border-b border-sky-200 bg-sky-50/50 p-3 lg:p-4">
        <CardTitle className="flex items-center justify-between text-base text-slate-800 lg:text-lg">
          <span data-testid="hub-lista-titulo">
            Conversas ({Array.isArray(conversasEscopo) ? conversasEscopo.length : '—'})
          </span>
          <Badge variant="outline" data-testid="hub-lista-novas" className="border-sky-200 bg-white text-xs tabular-nums">
            {naoAtribuidasNum === null ? '—' : `${naoAtribuidasNum} novas`}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        <div className="max-h-[500px] overflow-y-auto lg:max-h-[600px]">
          {isLoading ? (
            <div data-testid="hub-lista-carregando" className="p-4 text-center text-xs text-slate-500">
              Carregando...
            </div>
          ) : conversasEscopo === null ? (
            <div data-testid="hub-lista-indisponivel" className="p-4 text-center text-xs text-slate-500">
              Conversas indisponíveis no momento.
            </div>
          ) : conversasEscopo.length === 0 ? (
            <div data-testid="hub-lista-vazia" className="p-4 text-center text-xs text-slate-500">
              Nenhuma conversa encontrada no contexto vigente.
            </div>
          ) : (
            conversasEscopo.map((conversa) => {
              const selecionada = String(conversaSelecionada?.id || '') === String(conversa.id);
              return (
                <button
                  key={String(conversa.id)}
                  type="button"
                  aria-pressed={selecionada}
                  data-testid={`hub-conversa-item-${conversa.id}`}
                  disabled={typeof selecionar !== 'function'}
                  onClick={() => {
                    if (typeof selecionar === 'function' && conversaPertenceAoEscopo(conversa, { empresaId, groupId })) {
                      selecionar(conversa);
                    }
                  }}
                  className={`w-full border-b border-slate-100 p-4 text-left transition-colors hover:bg-sky-50/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                    selecionada ? 'border-l-4 border-l-sky-600 bg-sky-50' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-2">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {conversa.cliente_nome || 'Cliente Anônimo'}
                        </p>
                        {conversa.canal && (
                          <Badge className={`text-xs ${classeBadgeCanal(conversa.canal)}`}>
                            {conversa.canal}
                          </Badge>
                        )}
                      </div>
                      <p className="mb-2 truncate text-xs text-slate-600">
                        {conversa.intent_principal || 'Sem assunto'}
                      </p>
                      <div className="flex flex-wrap items-center gap-2">
                        {conversa.status && (
                          <Badge variant="outline" className="text-xs">
                            {conversa.status}
                          </Badge>
                        )}
                        {conversa.tipo_atendimento && (
                          <Badge variant="outline" className="text-xs">
                            {conversa.tipo_atendimento === 'Bot' ? (
                              <Bot className="mr-1 h-3 w-3" />
                            ) : (
                              <User className="mr-1 h-3 w-3" />
                            )}
                            {conversa.tipo_atendimento}
                          </Badge>
                        )}
                        {conversa.prioridade === 'Urgente' && (
                          <Badge className="bg-red-600 text-xs text-white">Urgente</Badge>
                        )}
                      </div>
                    </div>
                    <div className="shrink-0 text-xs tabular-nums text-slate-500">
                      {formatarHoraSP(conversa.data_ultima_mensagem)}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </CardContent>
    </Card>
  );
}
