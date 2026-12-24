import React from 'react';
import { ShieldCheck, AlertCircle, Clock, CheckCircle2, XCircle } from 'lucide-react';

/**
 * Separa pedidos por status de aprovação respeitando Grupo/Empresa.
 * Registros de outro grupo/empresa nunca entram nas contagens.
 */
export function classificarPedidosAprovacao(pedidos, { groupId, empresaId } = {}) {
  const lista = Array.isArray(pedidos) ? pedidos : [];
  const noEscopo = lista.filter((p) => {
    if (!p) return false;
    if (groupId && (p.group_id ?? p.groupId) !== groupId) return false;
    if (empresaId && (p.empresa_id ?? p.empresaId) !== empresaId) return false;
    return true;
  });
  return {
    pendentes: noEscopo.filter((p) => p.status_aprovacao === 'pendente'),
    aprovados: noEscopo.filter((p) => p.status_aprovacao === 'aprovado'),
    negados: noEscopo.filter((p) => p.status_aprovacao === 'negado'),
  };
}

const BTN = 'inline-flex items-center rounded-md px-3 py-2 text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed';

function KpiCard({ testId, label, value, tone, Icon }) {
  return (
    <div className="rounded-lg border border-white/40 bg-white/60 shadow backdrop-blur-md p-4 flex items-center justify-between">
      <div>
        <p className={`text-sm text-${tone}-700`}>{label}</p>
        <p data-testid={testId} className={`text-2xl font-bold text-${tone}-900`}>{value}</p>
      </div>
      <Icon className={`w-8 h-8 text-${tone}-400`} />
    </div>
  );
}

/**
 * Permissões são fail-closed: sem `podeAprovar`/`podeNotificar` explícitos
 * (ou enquanto carregam) as ações ficam desabilitadas.
 */
export default function PedidosAprovacaoStats({
  pendentes = [],
  aprovados = [],
  negados = [],
  podeAprovar = false,
  podeNotificar = false,
  onGerenciarAprovacoes,
  onNotifyWhatsApp,
  onNotifyEmail,
}) {
  if (pendentes.length === 0 && aprovados.length === 0 && negados.length === 0) return null;

  return (
    <>
      {pendentes.length > 0 && (
        <div role="alert" className="rounded-lg border border-orange-300 bg-orange-50 p-4 flex items-center justify-between">
          <div>
            <p className="font-semibold text-orange-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5" />
              <span data-testid="aprovacao-pendentes-alerta">{pendentes.length}</span> pedido(s) aguardando aprovação
            </p>
            <p className="text-xs text-orange-700 mt-1">Pedidos com descontos ou outras pendências financeiras aguardam sua análise.</p>
          </div>
          <button
            type="button"
            data-testid="btn-gerenciar-aprovacoes"
            disabled={!podeAprovar}
            onClick={podeAprovar ? onGerenciarAprovacoes : undefined}
            className={`${BTN} bg-orange-600 text-white`}
          >
            <ShieldCheck className="w-4 h-4 mr-2" />Gerenciar Aprovações
          </button>
        </div>
      )}

      {pendentes.length > 0 && (
        <div className="rounded-lg border border-white/40 bg-white/60 shadow backdrop-blur-md p-4 flex items-center justify-between">
          <div className="text-sm text-slate-700">
            Há <span className="font-semibold">{pendentes.length}</span> pedido(s) aguardando aprovação.
          </div>
          <div className="flex items-center gap-2">
            <button type="button" data-testid="btn-central-aprovacoes" disabled={!podeAprovar}
              onClick={podeAprovar ? onGerenciarAprovacoes : undefined} className={`${BTN} bg-orange-600 text-white`}>
              Central de Aprovações
            </button>
            <button type="button" data-testid="btn-notificar-whatsapp" disabled={!podeNotificar}
              onClick={podeNotificar ? onNotifyWhatsApp : undefined} className={`${BTN} border border-slate-300`}>
              Notificar WhatsApp
            </button>
            <button type="button" data-testid="btn-notificar-email" disabled={!podeNotificar}
              onClick={podeNotificar ? onNotifyEmail : undefined} className={`${BTN} border border-slate-300`}>
              Notificar Email
            </button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <KpiCard testId="kpi-aprovacao-pendentes" label="Pendentes Aprovação" value={pendentes.length} tone="orange" Icon={Clock} />
        <KpiCard testId="kpi-aprovacao-aprovados" label="Descontos Aprovados" value={aprovados.length} tone="green" Icon={CheckCircle2} />
        <KpiCard testId="kpi-aprovacao-negados" label="Descontos Negados" value={negados.length} tone="red" Icon={XCircle} />
      </div>
    </>
  );
}
