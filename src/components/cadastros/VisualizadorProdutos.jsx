import React, { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import VisualizadorUniversalEntidadeV24 from './VisualizadorUniversalEntidadeV24';
import ProdutoFormV22_Completo from './ProdutoFormV22_Completo';
import { Building2, Info, Layers, Loader2, Package } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from '@/components/ui/use-toast';
import usePermissions from '@/components/lib/usePermissions';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import * as base44Client from '@/api/base44Client';
import * as erpHttpSession from '@/api/erpHttpSession';

const PRODUTO_CATALOGO_COLUMNS = [
  { field: 'codigo', label: 'Código', sortable: false },
  { field: 'descricao', label: 'Descrição', sortable: false },
  { field: 'unidade_medida', label: 'Unidade', sortable: false },
  { field: 'tipo_item', label: 'Tipo', sortable: false },
  { field: 'grupo_legado', label: 'Classificação', sortable: false },
  { field: 'grupo_produto_nome', label: 'Grupo', sortable: false },
  { field: 'setor_atividade_nome', label: 'Setor', sortable: false },
  { field: 'marca_nome', label: 'Marca', sortable: false },
  { field: 'status', label: 'Status', sortable: false },
  { field: 'estoque_atual', label: 'Estoque', sortable: false },
  { field: 'preco_venda', label: 'Preço Venda', sortable: false },
];

export default function VisualizadorProdutos(props) {
  const queryClient = useQueryClient();
  const {
    empresaAtual,
    grupoAtual,
    contexto,
    isLoading: loadingContexto = false,
    filterInContext,
    updateInContext,
    createInContext,
  } = useContextoVisual();
  const { canEdit } = usePermissions();
  const [selectedProdutos, setSelectedProdutos] = useState(new Set());
  const [isSetorModalOpen, setIsSetorModalOpen] = useState(false);
  const [targetSetorId, setTargetSetorId] = useState(null);
  const [, setHttpContextEpoch] = useState(0);
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const eventName = erpHttpSession.HTTP_CONTEXT_CHANGED || 'erp-http-context-changed';
    const onContextChanged = () => setHttpContextEpoch((prev) => prev + 1);
    window.addEventListener(eventName, onContextChanged);
    return () => window.removeEventListener(eventName, onContextChanged);
  }, []);
  const contextoValido = Boolean(empresaAtual?.id || grupoAtual?.id);
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || null;
  const empresaId = empresaAtual?.id || null;
  const activeHttpSession = base44Client.isHttpBackendMode ? erpHttpSession.readErpHttpSession?.() : null;
  const httpSessionSwitching = Boolean(
    base44Client.isHttpBackendMode
    && activeHttpSession?.token
    && (
      (activeHttpSession.groupId || null) !== (groupId || null)
      || (activeHttpSession.empresaId || null) !== (empresaId || null)
    )
  );
  const contextoCarregando = Boolean(loadingContexto || httpSessionSwitching);
  const escopoLabel = contextoCarregando
    ? 'Carregando contexto…'
    : contexto === 'grupo' || (!empresaId && grupoAtual?.id)
      ? `Grupo: ${grupoAtual?.nome_do_grupo || grupoAtual?.nome || grupoAtual?.nome_grupo || 'Consolidado'}`
      : empresaAtual
        ? `Empresa: ${empresaAtual?.nome_fantasia || empresaAtual?.razao_social || empresaAtual?.id}`
        : 'Sem contexto selecionado';
  const podeEditarProduto = canEdit('Cadastros', 'Produto') || canEdit('Cadastros', null) || canEdit('Estoque', 'Produto') || canEdit('Estoque', null);

  const registrarAuditoriaProduto = async (acao, descricao, dados = {}, sucesso = true) => {
    try {
      await createInContext('AuditLog', {
        acao,
        modulo: 'Cadastros',
        entidade: 'Produto',
        tipo_auditoria: sucesso ? 'cadastro' : 'seguranca',
        descricao,
        empresa_id: empresaId,
        group_id: groupId,
        grupo_id: groupId,
        dados_novos: {
          origem: 'VisualizadorProdutos',
          ...dados,
        },
        data_hora: new Date().toISOString(),
        sucesso,
      });
    } catch (error) {
      console.error('[VisualizadorProdutos] Falha ao auditar acao', error);
    }
  };

  const {
    data: setores = [],
    isLoading: isLoadingSetores,
    isFetching: isFetchingSetores,
    isError: isErrorSetores,
  } = useQuery({
    queryKey: ['setores-atividade', empresaAtual?.id || null, grupoAtual?.id || null],
    queryFn: () => filterInContext('SetorAtividade', {}, 'nome', 200),
    enabled: contextoValido && isSetorModalOpen,
  });
  const setoresLoading = isLoadingSetores || (isFetchingSetores && setores.length === 0);
  const setorSelecionado = setores.find(s => s.id === targetSetorId) || null;

  const updateSetorMutation = useMutation({
    mutationFn: async (/** @type {{setorId: string, setorNome?: string}} */ { setorId, setorNome }) => {
      if (!contextoValido) throw new Error('Selecione um grupo ou empresa antes de atualizar produtos.');
      if (!podeEditarProduto) throw new Error('Seu perfil não permite editar produtos.');
      await registrarAuditoriaProduto('Atualizacao em massa', 'Inicio da atualizacao de setor em massa de produtos', {
        setor_id: setorId,
        setor_nome: setorNome,
        quantidade: selectedProdutos.size,
      });
      const updates = Array.from(selectedProdutos).map(produtoId => 
        updateInContext('Produto', produtoId, {
          setor_atividade_id: setorId,
          setor_atividade_nome: setorNome,
        })
      );
      return Promise.all(updates);
    },
    onSuccess: () => {
      registrarAuditoriaProduto('Atualizacao em massa', 'Atualizacao de setor em massa de produtos concluida', {
        quantidade: selectedProdutos.size,
      });
      toast({ title: '✅ Sucesso!', description: `${selectedProdutos.size} produtos atualizados.` });
      queryClient.invalidateQueries({ queryKey: ['produtos'] });
      setSelectedProdutos(new Set());
      setIsSetorModalOpen(false);
    },
    onError: (error) => {
      registrarAuditoriaProduto('Bloqueio', 'Falha na atualizacao de setor em massa de produtos', {
        erro: error?.message || String(error),
        quantidade: selectedProdutos.size,
      }, false);
      toast({ title: '❌ Erro', description: `Não foi possível atualizar os produtos: ${error.message}`, variant: 'destructive' });
    }
  });

  const handleUpdateSetor = () => {
    if (!targetSetorId) {
      toast({ title: 'Atenção', description: 'Por favor, selecione um setor de destino.', variant: 'destructive' });
      return;
    }
    if (!setorSelecionado) {
      toast({
        title: 'Setores indisponíveis',
        description: setoresLoading
          ? 'Aguarde o carregamento da lista de setores antes de atualizar.'
          : 'O setor selecionado não está disponível neste contexto.',
        variant: 'destructive',
      });
      return;
    }
    updateSetorMutation.mutate({ setorId: setorSelecionado.id, setorNome: setorSelecionado.nome });
  };

  const visualizadorProps = {
    ...props,
    nomeEntidade: 'Produto',
    tituloDisplay: 'Produtos',
    icone: Package,
    camposPrincipais: ['codigo', 'descricao', 'unidade_medida', 'tipo_item', 'grupo_legado', 'grupo_produto_nome', 'setor_atividade_nome', 'marca_nome', 'status', 'estoque_atual', 'preco_venda'],
    columns: PRODUTO_CATALOGO_COLUMNS,
    componenteEdicao: ProdutoFormV22_Completo,
    windowMode: false,
  };

  return (
    <div className="flex flex-col h-full w-full bg-slate-50" data-context-required="true" data-permission="Cadastros.Produto.visualizar">
      <div
        className="px-3 sm:px-4 pt-2.5 pb-1.5 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-2 text-xs shrink-0"
        data-block="produtos-catalogo-banner"
        data-produto-contexto-estado={contextoCarregando ? 'carregando' : contextoValido ? 'ativo' : 'sem-contexto'}
      >
        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant="outline"
            data-produto-escopo={escopoLabel}
            className={
              contextoCarregando
                ? 'bg-sky-50 border-sky-300 text-sky-900'
                : contextoValido
                  ? 'bg-slate-50 border-slate-300 text-slate-800'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
            }
          >
            {contextoCarregando ? (
              <Loader2 className="w-3 h-3 mr-1 animate-spin" aria-hidden />
            ) : contexto === 'grupo' || (!empresaId && grupoAtual?.id) ? (
              <Layers className="w-3 h-3 mr-1 text-indigo-600" aria-hidden />
            ) : (
              <Building2 className="w-3 h-3 mr-1 text-sky-600" aria-hidden />
            )}
            {escopoLabel}
          </Badge>
          {contextoCarregando && (
            <span
              role="status"
              data-produto-contexto-loading="true"
              className="text-sky-800 font-medium"
            >
              Carregando contexto da empresa… descartando respostas anteriores.
            </span>
          )}
        </div>
        <span
          className="inline-flex items-center gap-1 text-[11px] text-slate-600"
          data-produto-indisponibilidade="operacional"
        >
          <Info className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden />
          <span>
            Catálogo oficial exibe Código, Descrição, Unidade, Tipo, Classificação e Status; campos sem evidência (Estoque, Preço Venda, Setor ou Marca) exibem “—” (indisponível — não é zero).
          </span>
        </span>
      </div>
      <div className="flex-1 min-h-0 p-2 sm:p-4 flex flex-col overflow-hidden">
        <VisualizadorUniversalEntidadeV24 {...visualizadorProps} />
      </div>

      <Dialog open={isSetorModalOpen} onOpenChange={setIsSetorModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Atualizar Setor em Massa</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="mb-4 text-sm text-slate-600">
              Você está prestes a alterar o setor de <span className="font-bold">{selectedProdutos.size}</span> produtos selecionados.
            </p>
            <Select
              onValueChange={setTargetSetorId}
              value={targetSetorId}
              disabled={setoresLoading || isErrorSetores}
            >
              <SelectTrigger data-setor-loading={setoresLoading ? 'true' : 'false'} aria-label="Seleção — Visualizador Produtos">
                <SelectValue
                  placeholder={
                    setoresLoading
                      ? 'Carregando setores...'
                      : isErrorSetores
                        ? 'Erro ao carregar setores'
                        : setores.length === 0
                          ? 'Nenhum setor disponível'
                          : 'Selecione o novo setor...'
                  }
                />
              </SelectTrigger>
              <SelectContent>
                {setores.map(setor => (
                  <SelectItem key={setor.id} value={setor.id}>
                    {setor.codigo ? `${setor.codigo} — ` : ''}{setor.nome || setor.descricao || setor.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {setoresLoading && (
              <p className="mt-2 text-xs text-slate-500" role="status">
                Carregando setores de atividade...
              </p>
            )}
            {isErrorSetores && (
              <p className="mt-2 text-xs text-red-600" role="alert">
                Não foi possível carregar os setores de atividade. Tente reabrir o modal.
              </p>
            )}
            {!setoresLoading && !isErrorSetores && setores.length === 0 && (
              <p className="mt-2 text-xs text-amber-700" role="status">
                Nenhum setor de atividade cadastrado neste contexto.
              </p>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsSetorModalOpen(false)}>Cancelar</Button>
            <Button
              onClick={handleUpdateSetor}
              disabled={!setorSelecionado || setoresLoading || updateSetorMutation.isPending || !contextoValido || !podeEditarProduto}
              data-permission="Cadastros.Produto.editar"
              data-action="Cadastros.Produto.atualizar-setor-massa"
              data-context-required="group-or-company"
              data-sensitive
            >
              {updateSetorMutation.isPending ? 'Atualizando...' : 'Atualizar Produtos'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
