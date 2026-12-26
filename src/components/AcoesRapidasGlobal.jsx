import React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Plus, Building2, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useWindow } from '@/components/lib/useWindow';
import { Badge } from '@/components/ui/badge';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';
import ModuleMap from '@/components/lib/ModuleMap';
import CadastroClienteCompleto from '@/components/cadastros/CadastroClienteCompleto';
import CadastroFornecedorCompleto from '@/components/cadastros/CadastroFornecedorCompleto';
import ProdutoFormV22_Completo from '@/components/cadastros/ProdutoFormV22_Completo';
import TabelaPrecoFormCompleto from '@/components/cadastros/TabelaPrecoFormCompleto';
import ContaReceberForm from '@/components/financeiro/ContaReceberForm';
import ContaPagarForm from '@/components/financeiro/ContaPagarForm';
import OportunidadeForm from '@/components/crm/OportunidadeForm';
import EventoForm from '@/components/agenda/EventoForm';
import { toast } from 'sonner';
export default function AcoesRapidasGlobal() {
  const [menuOpen, setMenuOpen] = React.useState(false);
  const navigate = useNavigate();
  const { openWindow } = useWindow();
  const { empresaAtual, grupoAtual, estaNoGrupo, createInContext } = useContextoVisual();
  const { hasPermission, isLoading: loadingPerms, user } = usePermissions();

  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const contextoValido = Boolean(groupId || empresaId);
  const podeExecutarAcao = (qa) => {
    if (loadingPerms || !user) return false;
    try {
      return hasPermission(qa.module || qa.modulo || '', null, qa.perm || 'criar');
    } catch {
      return false;
    }
  };
  const requireContexto = (label, fn) => () => {
    if (!contextoValido) {
      toast.error(`Selecione grupo ou empresa para ${label}.`);
      return;
    }
    fn();
  };

  const actionHandlers = {
    novoCliente: requireContexto('criar cliente', () => openWindow(
      CadastroClienteCompleto,
      { windowMode: true },
      { title: '🧑 Novo Cliente', width: 1100, height: 650 },
    )),
    novoProduto: () => openWindow(ProdutoFormV22_Completo, { windowMode: true }, { title: '📦 Novo Produto', width: 1200, height: 700 }),
    novoFornecedor: () => openWindow(CadastroFornecedorCompleto, { windowMode: true }, { title: '🏢 Novo Fornecedor', width: 1100, height: 650 }),
    novaTabelaPreco: () => openWindow(TabelaPrecoFormCompleto, { windowMode: true }, { title: '💰 Nova Tabela', width: 1200, height: 700 }),
    novaContaReceber: () => openWindow(ContaReceberForm, {
      windowMode: true,
      onSubmit: async (data) => {
        try {
          await createInContext('ContaReceber', data);
          toast.success('✅ Conta criada!');
        } catch (error) {
          toast.error('Erro ao criar conta');
        }
      }
    }, { title: '💰 Nova Conta a Receber', width: 900, height: 600 }),
    novaContaPagar: () => openWindow(ContaPagarForm, {
      windowMode: true,
      onSubmit: async (data) => {
        try {
          await createInContext('ContaPagar', data);
          toast.success('✅ Conta criada!');
        } catch (error) {
          toast.error('Erro ao criar conta');
        }
      }
    }, { title: '💸 Nova Conta a Pagar', width: 900, height: 600 }),
    novaOportunidade: () => openWindow(OportunidadeForm, {
      windowMode: true,
      onSubmit: async (data) => {
        try {
          await createInContext('Oportunidade', { ...data, quantidade_interacoes: 0, dias_sem_contato: 0 });
          toast.success('✅ Oportunidade criada!');
        } catch (error) {
          toast.error('Erro ao criar oportunidade');
        }
      }
    }, { title: '🎯 Nova Oportunidade', width: 1000, height: 650 }),
    novoEvento: () => openWindow(EventoForm, {
      windowMode: true,
      onSubmit: async (data) => {
        try {
          const dataInicio = `${data.data_inicio}T${data.hora_inicio || '00:00'}:00`;
          const dataFim = `${data.data_fim}T${data.hora_fim || '23:59'}:00`;
          await createInContext('Evento', {
            ...data,
            data_inicio: dataInicio,
            data_fim: dataFim,
            responsavel: user?.full_name || 'Usuário',
            responsavel_id: user?.id
          });
          toast.success('✅ Evento criado!');
        } catch (error) {
          toast.error('Erro ao criar evento');
        }
      }
    }, { title: '📅 Novo Evento', width: 1000, height: 650 }),
    novaNFe: () => navigate(createPageUrl('Fiscal') + '?action=nova-nfe'),
  };

  const colorMap = {
    novoCliente: 'text-green-600',
    novoProduto: 'text-purple-600',
    novoFornecedor: 'text-cyan-600',
    novaTabelaPreco: 'text-emerald-600',
    novaContaReceber: 'text-green-600',
    novaContaPagar: 'text-red-600',
    novaOportunidade: 'text-purple-600',
    novoEvento: 'text-blue-600',
    novaNFe: 'text-indigo-600',
  };

  const acoes = ModuleMap.quickActions
    .filter(podeExecutarAcao)
    .map((qa) => ({
      key: qa.key,
      label: qa.label,
      icon: qa.icon,
      action: actionHandlers[qa.key],
      cor: colorMap[qa.key] || 'text-slate-600',
    }))
    .filter((acao) => typeof acao.action === 'function');

  return (
    <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          className="bg-blue-600 hover:bg-blue-700 shadow-md"
          data-action="acoes-rapidas-novo"
          data-context-required="group-or-company"
          aria-label="Ações rápidas — Novo registro"
        >
          <Plus className="w-4 h-4 mr-2" />
          Novo
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64" data-acoes-rapidas-clientes-state={kpiState}>
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Ações Rápidas</span>
          {empresaAtual && (
            <Badge variant="outline" className="text-xs">
              <Building2 className="w-3 h-3 mr-1" />
              {estaNoGrupo ? 'Grupo' : empresaAtual.nome_fantasia?.substring(0, 10) || 'Empresa'}
            </Badge>
          )}
        </DropdownMenuLabel>
        {podeNovoPedido && (kpiState === 'error' || kpiState === 'loading') && (
          <p
            className="px-2 py-1 text-xs text-slate-600 flex items-center gap-1.5"
            role="status"
            data-acoes-rapidas-status={kpiState}
          >
            {kpiState === 'loading' && <Loader2 className="w-3 h-3 animate-spin text-sky-600 shrink-0" aria-hidden />}
            <span>
              {kpiState === 'loading'
                ? 'Carregando clientes…'
                : 'Clientes indisponíveis (erro de carga ≠ zero).'}
            </span>
          </p>
        )}
        <DropdownMenuSeparator />
        {acoes.map((acao) => {
          const Icon = acao.icon;
          return (
            <DropdownMenuItem
              key={acao.key}
              onClick={acao.action}
              className="cursor-pointer"
              data-action={acao.key}
              data-context-required="group-or-company"
            >
              <Icon className={`w-4 h-4 mr-2 ${acao.cor}`} />
              <span>{acao.label}</span>
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
