// Corpo dos painéis do Cliente 360° — somente leitura das entidades dos módulos proprietários
import React from 'react';
import { Button } from '@/components/ui/button';
import { FILTRO_RELACIONADO, podeVerPainel } from './paineisConfig';
import usePermissions from '@/components/lib/usePermissions';
import PainelRegistros from './PainelRegistros';
import PainelResumo from './PainelResumo';
import PainelCliente from './PainelCliente';
import PainelAtendimento from './PainelAtendimento';
import PainelHistorico from './PainelHistorico';
import useTitulosFinanceiros from './usePainelFinanceiro';
import usePainelEstoque from './usePainelEstoque';
import usePainelEntregasCliente from './usePainelEntregasCliente';
import PainelRetornos from './PainelRetornos';
import PainelCopiloto from './PainelCopiloto';
import PainelMapaEntregas from './PainelMapaEntregas';
import PainelVendedor from './PainelVendedor';
import ComprovanteDigital from '@/components/expedicao/ComprovanteDigital';
import { useWindow } from '@/components/lib/useWindow';
import { brl, dataCurta } from '../negociacaoUtils';

export default function PainelCorpo({
  painel, negociacao, cliente, alertas = [], validacao, onSelecionarNegociacao, onIrParaPainel,
}) {
  const { openWindow } = useWindow();
  const { pedidoId, clienteId } = FILTRO_RELACIONADO(negociacao);
  const registro = negociacao?.registro || {};
  const { hasPermission, isLoading: carregandoPermissao } = usePermissions();
  const permitido = !carregandoPermissao && podeVerPainel(hasPermission, painel);
  const podeVerComprovante = !carregandoPermissao && hasPermission('Expedição', 'Entrega', 'ver');
  const financeiro = useTitulosFinanceiros({ clienteId, pedidoId, modo: 'cliente', ativo: permitido && painel === 'financeiro' });
  const pagamento = useTitulosFinanceiros({ clienteId, pedidoId, modo: 'pedido', ativo: permitido && painel === 'pagamento' });
  const estoque = usePainelEstoque({ itens: negociacao?.itens, ativo: permitido && painel === 'estoque' });
  const entregasCliente = usePainelEntregasCliente({ clienteId, pedidoId, ativo: permitido && painel === 'entregas' });
  if (!permitido) return <p className="text-xs text-muted-foreground">{carregandoPermissao ? 'Verificando permissões…' : 'Sem permissão para consultar este painel.'}</p>;

  switch (painel) {
    case 'copiloto':
      return (
        <PainelCopiloto
          negociacao={negociacao}
          validacao={validacao}
          alertas={alertas}
          onSelecionarNegociacao={onSelecionarNegociacao}
        />
      );
    case 'mapa':
      return <PainelMapaEntregas negociacao={negociacao} />;
    case 'cliente':
      return <PainelCliente cliente={cliente} />;
    case 'historico':
      return <PainelHistorico clienteId={clienteId} />;
    case 'retornos':
      return <PainelRetornos clienteId={clienteId} ativo={painel === 'retornos'} />;
    case 'financeiro': {
      const aviso = financeiro.estado === 'amostra'
        ? 'Amostra de títulos. Total do cliente indisponível.'
        : financeiro.isLoading ? 'Carregando títulos…' : 'Títulos financeiros indisponíveis.';
      return (
        <PainelResumo
          linhas={financeiro.totais ? [
            { label: 'Em aberto', valor: `${brl(financeiro.totais.aberto)} · ${financeiro.totais.abertos} título(s)` },
            { label: 'Recebido', valor: brl(financeiro.totais.recebido) },
            { label: 'Total do cliente', valor: brl(financeiro.totais.total) },
          ] : [{ label: 'Consulta financeira', valor: aviso }]}
          bloco={
            <PainelRegistros
              entity="ContaReceber"
              filter={{ cliente_id: clienteId }}
              registros={financeiro.titulos}
              carregando={financeiro.isLoading}
              vazio={financeiro.permitido
                ? (financeiro.totais ? 'Nenhum título financeiro para este cliente.' : aviso)
                : 'Sem permissão de leitura no módulo Financeiro.'}
              campos={[
                { key: 'descricao', destaque: true },
                { key: 'numero_parcela', label: 'Parcela' },
                { key: 'valor', label: 'Valor', tipo: 'moeda' },
                { key: 'data_vencimento', label: 'Vencimento', tipo: 'data' },
                { key: 'status', label: 'Situação', tipo: 'situacao' },
              ]}
            />
          }
          nota="Títulos reais do cliente no contexto de grupo/empresa ativo. Cobranças e baixas permanecem no módulo Financeiro."
        />
      );
    }
    case 'estoque':
      return (
        <PainelResumo
          linhas={[
            { label: 'Itens analisados', valor: String(estoque.totais.itens) },
            { label: 'Sem saldo suficiente', valor: `${estoque.totais.pendentes} item(ns)` },
            { label: 'Sem saldo', valor: `${estoque.totais.semSaldo} item(ns)` },
            { label: 'Necessidade estimada', valor: brl(estoque.totais.valor) },
          ]}
          bloco={
            <PainelRegistros
              entity="Produto"
              filter={{ id: { $in: (negociacao?.itens || []).map((item) => item.produto_id).filter(Boolean) } }}
              registros={estoque.itens}
              carregando={estoque.isLoading}
              vazio={estoque.permitido
                ? (estoque.temItens
                  ? 'Nenhum saldo localizado para os itens desta negociação.'
                  : 'Negociação sem itens de revenda com produto vinculado.')
                : 'Sem permissão de leitura no módulo Estoque.'}
              campos={[
                { key: 'descricao', destaque: true },
                { key: 'codigo', label: 'Código' },
                { key: 'necessario', label: 'Necessário' },
                { key: 'disponivel', label: 'Disponível' },
                { key: 'minimo', label: 'Mínimo' },
                { key: 'situacao', label: 'Saldo', tipo: 'situacao' },
              ]}
            />
          }
          nota="Saldos reais do cadastro único de produtos no contexto de grupo/empresa ativo. Reservas, transferências e ajustes permanecem no módulo Estoque e Almoxarifado."
        />
      );
    case 'producao':
      return (
        <PainelRegistros
          entity="OrdemProducao"
          filter={{ pedido_id: pedidoId || registro.pedido_id }}
          vazio="Nenhuma ordem de produção vinculada a este pedido."
          campos={[
            { key: 'numero_op', destaque: true },
            { key: 'status', label: 'Situação' },
            { key: 'data_previsao_conclusao', label: 'Previsão', tipo: 'data' },
          ]}
        />
      );
    case 'entregas':
      return (
        <PainelResumo
          linhas={[
            { label: 'Entregas hoje', valor: String(entregasCliente.totais.hoje) },
            { label: 'Em rota', valor: String(entregasCliente.totais.emRota) },
            { label: 'Prontas para expedir', valor: String(entregasCliente.totais.prontas) },
            { label: 'Atrasadas', valor: String(entregasCliente.totais.atrasadas) },
            { label: 'Rejeitadas', valor: String(entregasCliente.totais.rejeitadas) },
            { label: 'Reagendadas', valor: String(entregasCliente.totais.reagendadas) },
            { label: 'Com ocorrência', valor: String(entregasCliente.totais.comOcorrencia) },
            { label: 'Total do cliente', valor: String(entregasCliente.totais.total) },
          ]}
          bloco={
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500">
                {pedidoId ? 'Entregas do pedido' : 'Entregas do cliente'}
              </p>
              <PainelRegistros
                entity="Entrega"
                filter={pedidoId ? { pedido_id: pedidoId } : { cliente_id: clienteId }}
                registros={entregasCliente.entregas}
                carregando={entregasCliente.isLoading}
                vazio={entregasCliente.permitido
                  ? (pedidoId
                    ? 'Nenhuma entrega programada para este pedido.'
                    : 'Nenhuma entrega programada para este cliente.')
                  : 'Sem permissão de leitura no módulo Expedição.'}
                campos={[
                  { key: 'numero_pedido', destaque: true },
                  { key: 'status', label: 'Situação' },
                  { key: 'data_previsao', label: 'Previsão', tipo: 'data' },
                ]}
                renderAcao={(entrega) => (
                  <div className="flex flex-wrap gap-1 mt-1">
                    <button type="button" onClick={() => onIrParaPainel?.('mapa')} className="rounded-md border border-border px-2 py-0.5 text-xs text-primary">Ver no mapa</button>
                    {entrega.comprovante_entrega && (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!podeVerComprovante}
                        onClick={() => openWindow(ComprovanteDigital, { entrega, readOnly: true, windowMode: true }, { title: `Comprovante · ${entrega.numero_pedido || entrega.cliente_nome}`, width: 650, height: 700, uniqueKey: `comprovante-${entrega.id}` })}
                      >
                        Ver comprovante
                      </Button>
                    )}
                  </div>
                )}
              />
            </div>
          }
          nota="Entregas e comprovantes reais no contexto ativo. A Central consulta as evidências; confirmação e ajustes permanecem na Expedição e no App do Motorista."
        />
      );
    case 'vendedor':
      return <PainelVendedor onIrParaPainel={onIrParaPainel} />;
    case 'fiscal':
      return (
        <PainelRegistros
          entity="NotaFiscal"
          filter={{ pedido_id: pedidoId }}
          vazio="Nenhuma nota fiscal emitida para este pedido."
          campos={[
            { key: 'numero', destaque: true },
            { key: 'data_emissao', label: 'Emissão', tipo: 'data' },
            { key: 'valor_total', label: 'Valor', tipo: 'moeda' },
          ]}
        />
      );
    case 'pagamento': {
      const aviso = pagamento.estado === 'amostra'
        ? 'Amostra de parcelas. Totais indisponíveis.'
        : pagamento.isLoading ? 'Carregando parcelas…' : 'Parcelas indisponíveis.';
      const parcelas = pagamento.totais && pagamento.titulos.length
        ? `${pagamento.titulos.length}x`
        : (registro.numero_parcelas ? `${registro.numero_parcelas}x` : '—');
      return (
        <PainelResumo
          linhas={[
            { label: 'Forma de pagamento', valor: registro.forma_pagamento || negociacao?.condicao_pagamento },
            { label: 'Parcelas', valor: parcelas },
            { label: 'Total', valor: brl(negociacao?.totais?.total || 0) },
            { label: 'Recebido', valor: pagamento.totais ? brl(pagamento.totais.recebido) : aviso },
            { label: 'Em aberto', valor: pagamento.totais ? brl(pagamento.totais.aberto) : aviso },
            { label: 'Previsão de entrega', valor: dataCurta(registro.data_prevista_entrega) },
          ]}
          bloco={
            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-500">
                {pagamento.porPedido ? 'Parcelas do pedido' : 'Títulos do cliente'}
              </p>
              <PainelRegistros
                entity="ContaReceber"
                filter={pagamento.porPedido ? { pedido_id: pedidoId } : { cliente_id: clienteId }}
                registros={pagamento.titulos}
                carregando={pagamento.isLoading}
                vazio={pagamento.permitido
                  ? (pagamento.totais ? 'Nenhuma parcela registrada para esta negociação.' : aviso)
                  : 'Sem permissão de leitura no módulo Financeiro.'}
                campos={[
                  { key: 'descricao', destaque: true },
                  { key: 'numero_parcela', label: 'Parcela' },
                  { key: 'valor', label: 'Valor', tipo: 'moeda' },
                  { key: 'data_vencimento', label: 'Vencimento', tipo: 'data' },
                  { key: 'forma_recebimento', label: 'Forma' },
                  { key: 'status', label: 'Situação', tipo: 'situacao' },
                ]}
              />
            </div>
          }
          nota="Parcelas reais do pedido ou do cliente no contexto ativo. Links de pagamento e confirmação pelo provedor são tratados no módulo Financeiro."
        />
      );
    }
    case 'atendimento':
    default:
      return <PainelAtendimento negociacao={negociacao} cliente={cliente} />;
  }
}
