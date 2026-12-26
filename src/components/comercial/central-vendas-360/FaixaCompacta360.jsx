// Faixa compacta da Central 360° — atendimento, bot, entregas do dia e aprovações, cada um em janela própria
import React from 'react';
import { Bot, MessageCircle, ShieldCheck, Truck } from 'lucide-react';
import { useWindow } from '@/components/lib/useWindow';
import usePermissions from '@/components/lib/usePermissions';
import CentralAprovacoesManager from '../CentralAprovacoesManager';
import ValidarPedidosExternos from '../ValidarPedidosExternos';
import useContadores360 from './useContadores360';
import AtalhoCompacto360 from './AtalhoCompacto360';

function abrirEmJanela(rota) {
  try {
    window.open(rota, `central360-${rota.replace(/[^\w]/g, '-')}`, 'width=1400,height=900,noopener');
  } catch {
    window.location.href = rota;
  }
}

export default function FaixaCompacta360({ pendentesExternos = 0 }) {
  const contadores = useContadores360();
  const { openWindow } = useWindow();
  const { hasPermission, isLoading: permissionsLoading } = usePermissions();

  const podeAtender = !permissionsLoading && (
    hasPermission('HubAtendimento', null, 'ver')
    || hasPermission('Chatbot', null, 'visualizar')
    || hasPermission('CRM', null, 'ver')
  );
  const podeEntregas = !permissionsLoading && hasPermission('Expedicao', null, 'ver');
  const podeAprovar = !permissionsLoading && (
    hasPermission('Comercial', 'Pedidos', 'aprovar')
    || hasPermission('Comercial', 'Pedidos', 'aprovar_desconto')
  );
  const podeValidarExternos = !permissionsLoading && hasPermission('Comercial', 'Pedidos', 'ver');

  const abrirAprovacoes = () => openWindow(
    CentralAprovacoesManager,
    { windowMode: true },
    { title: 'Central de Aprovações', width: 1240, height: 780 }
  );
  const abrirExternos = () => openWindow(
    ValidarPedidosExternos,
    { windowMode: true },
    { title: 'Pedidos externos — fila de validação', width: 1200, height: 700 }
  );

  const itens = [
    podeAtender && { id: 'atendimento', icon: MessageCircle, titulo: 'Atendimento', valor: contadores.atendimento, rotulo: 'Atendimento Unificado — conversas em andamento', onClick: () => abrirEmJanela('/HubAtendimento') },
    podeAtender && { id: 'bot', icon: Bot, titulo: 'Bot Vendas', valor: contadores.bot, rotulo: 'Bot de Vendas — exceções aguardando intervenção humana', onClick: () => abrirEmJanela('/HubAtendimento?status=Aguardando') },
    podeEntregas && { id: 'entregas', icon: Truck, titulo: 'Entregas do Dia', valor: contadores.entregas, rotulo: 'Entregas previstas para hoje — mapa e status', onClick: () => abrirEmJanela('/Expedicao') },
    podeAprovar && { id: 'aprovacoes', icon: ShieldCheck, titulo: 'Aprovações', valor: contadores.aprovacoes, rotulo: 'Fila de aprovações comerciais (desconto, limite e condição)', onClick: abrirAprovacoes },
    podeValidarExternos && { id: 'externos', icon: ShieldCheck, titulo: 'Pedidos externos', valor: pendentesExternos, rotulo: 'Fila de validação dos pedidos recebidos dos canais externos', onClick: abrirExternos },
  ].filter(Boolean);

  if (itens.length === 0) return null;

  return (
    <div className="flex flex-wrap items-center gap-1 px-2 py-1 border-b border-slate-100 bg-white">
      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 px-1">Atalhos</span>
      {itens.map(({ id, valor, ...item }, indice) => (
        <React.Fragment key={id}>
          {indice > 0 && <span className="h-4 w-px bg-slate-200" />}
          <AtalhoCompacto360 {...item} badge={valor > 99 ? '99+' : valor} />
        </React.Fragment>
      ))}
    </div>
  );
}
