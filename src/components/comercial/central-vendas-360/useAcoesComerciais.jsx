// Ações sensíveis do Comercial — granularidade RBAC centralizada (fail-closed) para a Central 360°
import usePermissions from '@/components/lib/usePermissions';

export default function useAcoesComerciais() {
  const { hasPermission, isLoading } = usePermissions();
  const pronto = !isLoading;

  return {
    carregando: isLoading,
    podeVisualizar: pronto && hasPermission('Comercial', 'Pedidos', 'visualizar'),
    podeEditar: pronto && hasPermission('Comercial', 'Pedidos', 'editar'),
    podeCriar: pronto && hasPermission('Comercial', 'Pedidos', 'criar'),
    podeAprovarDesconto: pronto && (
      hasPermission('Comercial', 'Pedidos', 'aprovar')
      || hasPermission('Comercial', 'Pedidos', 'desconto')
      || hasPermission('Comercial', 'Pedidos', 'aprovar_desconto')
    ),
    podeAprovar: pronto && hasPermission('Comercial', 'Pedidos', 'aprovar'),
    podeEmitir: pronto && hasPermission('Comercial', 'Pedidos', 'emitir'),
    podeExportar: pronto && hasPermission('Comercial', 'Pedidos', 'exportar'),
  };
}
