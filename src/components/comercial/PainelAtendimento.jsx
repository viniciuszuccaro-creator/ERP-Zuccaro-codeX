import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarClock,
  Headset,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  Plus,
} from 'lucide-react';
import {
  apenasDigitosAtendimento,
  contatosDoTipo,
  contextoAtendimentoConfirmado,
  filtrarInteracoesNoContexto,
  formatarDataAtendimentoSegura,
  montarUrlHubAtendimento,
  montarUrlWhatsApp,
} from '@/components/comercial/centralPainelAtendimentoPolicy';

function AtalhoAtendimento({
  icone: Icone,
  label,
  onClick,
  disabled = false,
  cor = 'text-slate-700',
  rotulo,
  testId,
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      disabled={disabled}
      title={rotulo || label}
      className={`flex w-full flex-col items-center justify-center gap-1 rounded-md border border-sky-200/90 bg-white px-2 py-2 text-[10px] font-medium ${cor} hover:border-sky-400 hover:bg-sky-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50`}
    >
      <Icone className="h-4 w-4" aria-hidden="true" />
      <span className="text-center leading-tight">{label}</span>
    </button>
  );
}

/**
 * Painel lateral de Atendimento do Cliente 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true` e `podeInteragir !== true`),
 * exige confirmação de contexto canônico (grupo + empresa + cliente) e origem da lista
 * antes de exibir dados ou liberar ações.
 *
 * @param {object} [props]
 * @param {object|null} [props.negociacao]
 * @param {object|null} [props.cliente]
 * @param {Array<object>|{ items: Array<object>, groupId?: string, empresaId?: string, clienteId?: string }|null} [props.interacoes]
 * @param {{ groupId?: string, empresaId?: string, clienteId?: string }|null} [props.origemContexto]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeInteragir=false]
 * @param {boolean} [props.isLoading=false]
 * @param {(negociacao: object) => void} [props.onRegistrarInteracao]
 * @param {(negociacao: object) => void} [props.onAgendarFollowUp]
 * @param {(alvo: { url: string, termo: string, negociacao: object, cliente: object|null }) => void} [props.onAbrirHub]
 * @param {(url: string, numero: string) => void} [props.onAbrirWhatsApp]
 * @param {(numero: string) => void} [props.onLigar]
 * @param {(email: string) => void} [props.onEnviarEmail]
 */
export default function PainelAtendimento({
  negociacao = null,
  cliente = null,
  interacoes = null,
  origemContexto = null,
  empresaAtual = null,
  grupoAtual = null,
  permitido = false,
  podeInteragir = false,
  isLoading = false,
  onRegistrarInteracao,
  onAgendarFollowUp,
  onAbrirHub,
  onAbrirWhatsApp,
  onLigar,
  onEnviarEmail,
} = {}) {
  const [escolhaContato, setEscolhaContato] = useState(null);
  const [aviso, setAviso] = useState('');
  const [erro, setErro] = useState('');

  const empresaId = empresaAtual?.id || null;
  const groupId = grupoAtual?.id || null;
  const clienteId =
    negociacao?.cliente_id || negociacao?.registro?.cliente_id || null;
  const negociacaoChave =
    negociacao?.chave || negociacao?.id || negociacao?.numero || null;
  const contextoChave = `${groupId || ''}:${empresaId || ''}:${negociacaoChave || ''}:${clienteId || ''}`;

  useEffect(() => {
    setEscolhaContato(null);
    setAviso('');
    setErro('');
  }, [contextoChave]);

  const estadoContexto = useMemo(
    () =>
      contextoAtendimentoConfirmado({
        groupId,
        empresaId,
        clienteId,
        cliente,
        negociacao,
      }),
    [groupId, empresaId, clienteId, cliente, negociacao]
  );

  const listaInteracoes = useMemo(() => {
    if (permitido !== true || !estadoContexto.confirmado) return null;
    return filtrarInteracoesNoContexto(interacoes, {
      empresaId,
      groupId,
      clienteId,
      origemContexto,
    });
  }, [permitido, estadoContexto.confirmado, interacoes, empresaId, groupId, clienteId, origemContexto]);

  if (permitido !== true) {
    return (
      <section
        data-testid="painel-atendimento-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo CRM/Comercial.
      </section>
    );
  }

  if (!negociacao) {
    return (
      <section
        data-testid="painel-atendimento-sem-negociacao"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-3 text-[11px] text-slate-600"
      >
        Selecione uma negociação para ver o atendimento.
      </section>
    );
  }

  const registro = negociacao.registro || {};
  const contextoOk = estadoContexto.confirmado;
  const proximaAcaoTexto = contextoOk
    ? negociacao.proxima_acao || registro.proxima_acao || 'Nenhuma próxima ação registrada.'
    : '—';

  const emailPrincipal = contextoOk ? String(cliente?.email || '').trim() : '';

  const escolherOuExecutar = (campo, tipos, executar) => {
    if (!contextoOk) {
      setErro('Contexto incompleto ou não confirmado para este atendimento.');
      return;
    }
    setErro('');
    setAviso('');
    const opcoes = contatosDoTipo(cliente, tipos);
    if (opcoes.length > 1) {
      setEscolhaContato({ campo, opcoes, executar });
      return;
    }
    setEscolhaContato(null);
    executar(opcoes[0]?.valor);
  };

  const handleWhatsApp = (numero) => {
    if (!contextoOk) return;
    const url = montarUrlWhatsApp(numero, cliente);
    if (!url) {
      setErro('Cliente sem telefone cadastrado.');
      return;
    }
    const limpo = apenasDigitosAtendimento(
      numero || cliente?.whatsapp || cliente?.celular || cliente?.telefone
    );
    if (typeof onAbrirWhatsApp === 'function') {
      onAbrirWhatsApp(url, limpo);
    } else if (typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const handleLigar = (numero) => {
    if (!contextoOk) return;
    const limpo = apenasDigitosAtendimento(
      numero || cliente?.whatsapp || cliente?.celular || cliente?.telefone
    );
    if (!limpo) {
      setErro('Cliente sem telefone cadastrado.');
      return;
    }
    if (typeof onLigar === 'function') {
      onLigar(limpo);
    } else if (typeof window !== 'undefined') {
      window.location.href = `tel:${limpo}`;
    }
  };

  const handleEmail = (endereco) => {
    if (!contextoOk) return;
    const alvo = String(endereco || emailPrincipal || '').trim();
    if (!alvo) {
      setErro('Cliente sem e-mail cadastrado.');
      return;
    }
    if (typeof onEnviarEmail === 'function') {
      onEnviarEmail(alvo);
    } else if (typeof window !== 'undefined') {
      window.location.href = `mailto:${alvo}`;
    }
  };

  const handleHub = () => {
    if (!contextoOk) {
      setErro('Contexto incompleto ou não confirmado para abrir o Hub.');
      return;
    }
    setErro('');
    setAviso('');
    const { url, termo } = montarUrlHubAtendimento({ cliente, negociacao });
    if (typeof onAbrirHub === 'function') {
      onAbrirHub({ url, termo, negociacao, cliente });
    } else if (typeof window !== 'undefined') {
      window.location.href = url;
    }
  };

  const linhasResumo = [
    { label: 'Canal', valor: contextoOk ? negociacao.canal || '—' : '—' },
    { label: 'Responsável', valor: contextoOk ? negociacao.vendedor || '—' : '—' },
    { label: 'Próxima ação', valor: proximaAcaoTexto },
    {
      label: 'Última atualização',
      valor: contextoOk
        ? formatarDataAtendimentoSegura(registro.updated_date || negociacao.data)
        : '—',
    },
  ];

  return (
    <section
      data-testid="painel-atendimento"
      aria-label="Atendimento ao cliente"
      className="w-full space-y-2 rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
    >
      {!contextoOk && (
        <p
          role="status"
          data-testid="atendimento-contexto-pendente"
          className="rounded border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-800"
        >
          Contexto incompleto ou pendente de confirmação (grupo, empresa e cliente). Dados e
          ações bloqueados até confirmar a seleção vigente.
        </p>
      )}

      <div
        data-testid="atendimento-resumo"
        className="w-full rounded-md border border-sky-200/80 bg-white p-2"
      >
        <dl className="space-y-1 text-xs">
          {linhasResumo.map((linha) => (
            <div
              key={linha.label}
              className="flex items-center justify-between gap-2 border-b border-slate-100 py-0.5 last:border-b-0"
            >
              <dt className="text-slate-500">{linha.label}</dt>
              <dd className="truncate font-medium text-slate-800">{linha.valor}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="space-y-1.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Atalhos de atendimento
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          <AtalhoAtendimento
            testId="atendimento-btn-interacao"
            icone={Plus}
            label="Registrar interação"
            disabled={!contextoOk || podeInteragir !== true}
            rotulo={
              !contextoOk
                ? 'Aguardando confirmação do contexto'
                : podeInteragir === true
                  ? 'Registrar interação no CRM'
                  : 'Sem permissão para registrar interações'
            }
            onClick={() => {
              if (!contextoOk || podeInteragir !== true) {
                setErro('Sem permissão ou contexto não confirmado para registrar interações.');
                return;
              }
              onRegistrarInteracao?.(negociacao);
            }}
            cor="text-sky-800"
          />
          <AtalhoAtendimento
            testId="atendimento-btn-followup"
            icone={CalendarClock}
            label="Agendar follow-up"
            disabled={!contextoOk || podeInteragir !== true}
            rotulo={
              !contextoOk
                ? 'Aguardando confirmação do contexto'
                : podeInteragir === true
                  ? 'Agendar follow-up'
                  : 'Sem permissão para agendar follow-ups'
            }
            onClick={() => {
              if (!contextoOk || podeInteragir !== true) {
                setErro('Sem permissão ou contexto não confirmado para agendar follow-ups.');
                return;
              }
              onAgendarFollowUp?.(negociacao);
            }}
            cor="text-sky-700"
          />
          <AtalhoAtendimento
            testId="atendimento-btn-whatsapp"
            icone={MessageCircle}
            label="WhatsApp"
            disabled={!contextoOk}
            onClick={() => escolherOuExecutar('whatsapp', ['whatsapp'], handleWhatsApp)}
            cor="text-emerald-700"
          />
          <AtalhoAtendimento
            testId="atendimento-btn-hub"
            icone={Headset}
            label="Hub de atendimento"
            disabled={!contextoOk}
            onClick={handleHub}
            cor="text-sky-700"
          />
          <AtalhoAtendimento
            testId="atendimento-btn-ligar"
            icone={Phone}
            label="Ligar"
            disabled={!contextoOk}
            rotulo="Telefonia — abre o discador do dispositivo"
            onClick={() =>
              escolherOuExecutar('telefone', ['telefone', 'celular', 'fixo'], handleLigar)
            }
          />
          <AtalhoAtendimento
            testId="atendimento-btn-email"
            icone={Mail}
            label="E-mail"
            disabled={!contextoOk}
            onClick={() => escolherOuExecutar('email', ['e-mail', 'email'], handleEmail)}
          />
          <AtalhoAtendimento
            testId="atendimento-btn-proxima-acao"
            icone={MessageSquare}
            label="Próxima ação"
            disabled={!contextoOk}
            onClick={() => {
              if (!contextoOk) return;
              setErro('');
              setAviso(proximaAcaoTexto);
            }}
            cor="text-amber-700"
          />
        </div>
      </div>

      {erro && (
        <p role="alert" data-testid="atendimento-erro" className="text-[11px] text-red-600">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" data-testid="atendimento-aviso" className="text-[11px] text-sky-800">
          {aviso}
        </p>
      )}

      {contextoOk && escolhaContato && (
        <div
          data-testid="atendimento-escolha-contato"
          className="space-y-1 rounded-md border border-sky-300 bg-sky-50 p-2"
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-sky-800">
            Escolher {escolhaContato.campo === 'email' ? 'e-mail' : 'telefone'} do cliente
          </p>
          {escolhaContato.opcoes.map((opcao) => (
            <button
              key={opcao.id}
              type="button"
              data-testid={`atendimento-contato-${opcao.id}`}
              onClick={() => {
                escolhaContato.executar(opcao.valor);
                setEscolhaContato(null);
              }}
              className="w-full rounded border border-sky-200 bg-white px-2 py-1 text-left text-[11px] text-slate-700 hover:bg-sky-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {opcao.valor}
              {opcao.rotulo ? ` · ${opcao.rotulo}` : ''}
            </button>
          ))}
          <button
            type="button"
            data-testid="atendimento-cancelar-contato"
            onClick={() => setEscolhaContato(null)}
            className="text-[10px] text-slate-600 underline focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            Cancelar
          </button>
        </div>
      )}

      <div className="space-y-1.5 pt-1">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
          Últimas interações ({listaInteracoes === null ? '—' : listaInteracoes.length})
        </p>
        {!contextoOk ? (
          <p data-testid="atendimento-interacoes-bloqueadas" className="text-[11px] text-slate-500">
            Interações ocultas até confirmação do contexto vigente.
          </p>
        ) : isLoading ? (
          <p className="text-[11px] text-slate-500">Carregando interações…</p>
        ) : listaInteracoes === null ? (
          <p data-testid="atendimento-interacoes-indisponiveis" className="text-[11px] text-slate-500">
            Interações indisponíveis no momento.
          </p>
        ) : listaInteracoes.length === 0 ? (
          <p data-testid="atendimento-interacoes-vazias" className="text-[11px] text-slate-500">
            Nenhuma interação registrada para este cliente.
          </p>
        ) : (
          <ul data-testid="atendimento-interacoes-lista" className="space-y-1.5">
            {listaInteracoes.slice(0, 5).map((item, indice) => (
              <li
                key={item.id || `int-${indice}`}
                data-testid={`atendimento-interacao-${item.id || indice}`}
                className="rounded-md border border-sky-200/80 bg-white p-2 text-[11px]"
              >
                <p className="font-semibold text-slate-800">{item.titulo || 'Interação'}</p>
                <div className="mt-0.5 flex items-center justify-between gap-2 text-[10px] text-slate-500">
                  <span>{item.tipo || '—'}</span>
                  <span className="tabular-nums">
                    {formatarDataAtendimentoSegura(item.data_interacao)}
                  </span>
                </div>
                <p className="mt-0.5 text-[10px] text-slate-600">
                  Resultado: {item.resultado || '—'}
                </p>
              </li>
            ))}
          </ul>
        )}
      </div>

      {contextoOk && (
        <p className="text-[10px] leading-snug text-slate-500">
          {registro.observacoes_internas ||
            registro.observacoes ||
            'Sem resumo registrado nesta negociação.'}
        </p>
      )}
    </section>
  );
}
