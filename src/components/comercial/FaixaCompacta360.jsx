// Faixa compacta da Central 360 (recuperado do Base44: FaixaCompacta360.jsx).
// Exibe atalhos para Atendimento, Bot, Entregas do Dia, Aprovações e Pedidos Externos
// com RBAC fail-closed, suporte a abertura em janela separada (2º monitor) e sem
// transformar contador indisponível (null/undefined) em zero.
import React from 'react';
import { Bot, ExternalLink, MessageCircle, ShieldCheck, Truck } from 'lucide-react';

function formatarValorBadge(valor) {
  if (valor === null || valor === undefined || !Number.isFinite(Number(valor))) return '—';
  const n = Number(valor);
  return n > 99 ? '99+' : String(n);
}

function BotaoFaixa({ icon: Icone, titulo, valor, cor, onClick, rotulo, testId }) {
  const temValor = typeof valor === 'number' && Number.isFinite(valor);
  return (
    <button
      type="button"
      data-testid={testId}
      onClick={onClick}
      title={rotulo}
      aria-label={rotulo}
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-sky-50 hover:text-sky-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
    >
      <Icone className={`w-3.5 h-3.5 ${cor}`} aria-hidden />
      <span className="hidden sm:inline">{titulo}</span>
      <span
        data-testid={`${testId}-badge`}
        className={`rounded-full px-1.5 text-[10px] font-bold ${
          temValor && valor > 0 ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-600'
        }`}
      >
        {formatarValorBadge(valor)}
      </span>
    </button>
  );
}

export default function FaixaCompacta360({
  contadores = {},
  permissoes = {},
  onAbrirAtendimento = null,
  onAbrirBot = null,
  onAbrirEntregas = null,
  onAbrirAprovacoes = null,
  onAbrirExternos = null,
}) {
  const p = {
    atender: false,
    entregas: false,
    aprovar: false,
    validarExternos: false,
    ...(permissoes || {}),
  };

  const itens = [
    p.atender && {
      key: 'atendimento',
      icon: MessageCircle,
      titulo: 'Atendimento',
      valor: contadores?.atendimento,
      cor: 'text-sky-600',
      onClick: onAbrirAtendimento,
      rotulo: 'Abrir Hub de Atendimento',
    },
    p.atender && {
      key: 'bot',
      icon: Bot,
      titulo: 'Bot',
      valor: contadores?.bot,
      cor: 'text-cyan-600',
      onClick: onAbrirBot,
      rotulo: 'Abrir Chatbot',
    },
    p.entregas && {
      key: 'entregas',
      icon: Truck,
      titulo: 'Entregas do Dia',
      valor: contadores?.entregasDia,
      cor: 'text-amber-600',
      onClick: onAbrirEntregas,
      rotulo: 'Abrir Entregas do Dia',
    },
    p.aprovar && {
      key: 'aprovacoes',
      icon: ShieldCheck,
      titulo: 'Aprovações',
      valor: contadores?.aprovacoes,
      cor: 'text-emerald-600',
      onClick: onAbrirAprovacoes,
      rotulo: 'Abrir Central de Aprovações',
    },
    p.validarExternos && {
      key: 'externos',
      icon: ExternalLink,
      titulo: 'Externos',
      valor: contadores?.externos,
      cor: 'text-sky-700',
      onClick: onAbrirExternos,
      rotulo: 'Validar Pedidos Externos',
    },
  ].filter(Boolean);

  if (!itens.length) return null;

  return (
    <div
      role="toolbar"
      aria-label="Indicadores rápidos da Central 360"
      data-testid="faixa-compacta-360"
      className="w-full flex flex-wrap items-center gap-1 rounded-lg border border-sky-200 bg-white px-2 py-1"
    >
      {itens.map((item) => (
        <BotaoFaixa
          key={item.key}
          testId={`faixa-btn-${item.key}`}
          icon={item.icon}
          titulo={item.titulo}
          valor={item.valor}
          cor={item.cor}
          onClick={item.onClick}
          rotulo={item.rotulo}
        />
      ))}
    </div>
  );
}
