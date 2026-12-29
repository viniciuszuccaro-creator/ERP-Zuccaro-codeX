import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { 
  Tag, 
  Plus, 
  X,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import usePermissions from '@/components/lib/usePermissions';

/**
 * V21.6 - TAGS E CATEGORIZAÇÃO DE CONVERSAS
 * 
 * Sistema de tags para:
 * ✅ Categorização manual e automática
 * ✅ Tags personalizadas
 * ✅ Tags sugeridas pela IA
 * ✅ Filtros por tag
 */
export default function TagsCategorizacao({ conversa }) {
  const { empresaAtual, grupoAtual, updateInContext } = useContextoVisual();
  const { hasPermission } = usePermissions();
  const [novaTag, setNovaTag] = useState('');
  const [editando, setEditando] = useState(false);
  const queryClient = useQueryClient();
  const empresaId = conversa?.empresa_id || empresaAtual?.id;
  const groupId = conversa?.group_id || conversa?.grupo_id || grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id;
  const contextoValido = Boolean(empresaId || groupId);
  const canEditTags = hasPermission('CRM', 'Atendimento', 'editar') ||
    hasPermission('Sistema', 'Integracoes', 'editar');

  const tagsSugeridas = [
    'Urgente', 'VIP', 'Reclamação', 'Orçamento', 'Dúvida', 
    'Financeiro', 'Entrega', 'Técnico', 'Cancelamento', 'Elogio'
  ];

  const coresTag = {
    'Urgente': 'bg-red-600',
    'VIP': 'bg-purple-600',
    'Reclamação': 'bg-orange-600',
    'Orçamento': 'bg-blue-600',
    'Dúvida': 'bg-slate-600',
    'Financeiro': 'bg-green-600',
    'Entrega': 'bg-cyan-600',
    'Técnico': 'bg-indigo-600',
    'Cancelamento': 'bg-red-500',
    'Elogio': 'bg-emerald-600'
  };

  const salvarTagsMutation = useMutation({
    mutationFn: async (/** @type {string[]} */ tags) => {
      if (!contextoValido || !canEditTags) {
        throw new Error('Contexto ou permissão insuficiente para atualizar tags');
      }
      await updateInContext('ConversaOmnicanal', conversa.id, { tags });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['conversas-omnicanal'] });
      toast.success('Tags atualizadas!');
    },
    onError: () => {
      toast.error('Não foi possível atualizar as tags.');
    }
  });

  const adicionarTag = (tag) => {
    if (!contextoValido || !canEditTags || salvarTagsMutation.isPending) return;
    const tagNormalizada = tag.trim();
    if (!tagNormalizada) return;
    
    const tagsAtuais = conversa.tags || [];
    if (tagsAtuais.includes(tagNormalizada)) {
      toast.error('Tag já existe');
      return;
    }
    
    salvarTagsMutation.mutate([...tagsAtuais, tagNormalizada], {
      onSuccess: () => setNovaTag('')
    });
  };

  const removerTag = (tagRemover) => {
    const tagsAtuais = conversa.tags || [];
    salvarTagsMutation.mutate(tagsAtuais.filter(t => t !== tagRemover));
  };

  if (!conversa) return null;

  const tagsAtuais = conversa.tags || [];

  return (
    <div className="w-full h-full space-y-3" data-permission="CRM.Atendimento.editar" data-context-required="group-or-company">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Tag className="w-4 h-4 text-blue-600" />
          Tags
        </h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setEditando(!editando)}
          disabled={!contextoValido || !canEditTags}
          className="min-h-11 min-w-11 text-xs"
          aria-label={editando ? 'Concluir edição de tags' : 'Editar tags'}
          aria-expanded={editando}
          data-action="TagsCategorizacao.editar"
          data-permission="CRM.Atendimento.editar"
          data-context-required="group-or-company"
        >
          {editando ? <Check className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
        </Button>
      </div>

      {/* Tags Atuais */}
      <div className="flex flex-wrap gap-1">
        {tagsAtuais.length === 0 ? (
          <span className="text-xs text-slate-400" role="status" aria-live="polite">Nenhuma tag</span>
        ) : (
          tagsAtuais.map((tag, idx) => (
            <Badge 
              key={idx} 
              className={`${coresTag[tag] || 'bg-slate-600'} text-xs`}
            >
              {tag}
              {editando && (
                <button
                  type="button"
                  onClick={() => removerTag(tag)}
                  className="ml-1 inline-flex min-h-11 min-w-11 items-center justify-center rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-50"
                  disabled={!contextoValido || !canEditTags || salvarTagsMutation.isPending}
                  data-action="TagsCategorizacao.remover"
                  data-permission="CRM.Atendimento.editar"
                  data-context-required="group-or-company"
                  data-sensitive="true"
                  aria-label="Remover tag"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </Badge>
          ))
        )}
      </div>

      {/* Adicionar Tag */}
      {editando && (
        <div className="space-y-2">
          <div className="flex gap-1">
            <Input
              value={novaTag}
              onChange={(e) => setNovaTag(e.target.value)}
              placeholder="Nova tag…"
              className="min-h-11 text-xs"
              disabled={!contextoValido || !canEditTags || salvarTagsMutation.isPending}
              onKeyDown={(e) => {
                if (e.key !== 'Enter' || e.nativeEvent.isComposing) return;
                e.preventDefault();
                adicionarTag(novaTag);
              }} aria-label="Nova tag…" />
            <Button
              size="sm"
              onClick={() => adicionarTag(novaTag)}
              disabled={!novaTag.trim() || !contextoValido || !canEditTags || salvarTagsMutation.isPending}
              className="min-h-11 min-w-11 px-2"
              aria-label="Adicionar tag"
              data-action="TagsCategorizacao.adicionar"
              data-permission="CRM.Atendimento.editar"
              data-context-required="group-or-company"
              data-sensitive="true"
            >
              <Plus className="w-3 h-3" />
            </Button>
          </div>

          {/* Tags Sugeridas */}
          <div>
            <p className="text-xs text-slate-500 mb-1">Sugeridas:</p>
            <div className="flex flex-wrap gap-1">
              {tagsSugeridas
                .filter(tag => !tagsAtuais.includes(tag))
                .slice(0, 6)
                .map((tag, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => adicionarTag(tag)}
                    disabled={!contextoValido || !canEditTags || salvarTagsMutation.isPending}
                    data-action="TagsCategorizacao.adicionarSugerida"
                    data-permission="CRM.Atendimento.editar"
                    data-context-required="group-or-company"
                    data-sensitive="true"
                    className={`${coresTag[tag] || 'bg-slate-400'} min-h-11 text-white text-xs px-3 rounded-full hover:opacity-80 transition-opacity`}
                  >
                    + {tag}
                  </button>
                ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
