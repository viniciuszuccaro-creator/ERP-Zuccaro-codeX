import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import IntegracoesIndex, { getIntegrationTab } from '@/components/administracao-sistema/IntegracoesIndex';
import ProtectedSection from '@/components/security/ProtectedSection';

/** Mantém o endereço legado para perfis com acesso granular a Integrações. */
export default function IntegracoesPage() {
  const { search, hash } = useLocation();
  const params = new URLSearchParams(search);
  const integrationTab = getIntegrationTab(params.get('integracao')) || getIntegrationTab(params.get('tab'));
  if (integrationTab) params.set('integracao', integrationTab);
  params.set('tab', 'integracoes');
  const entradaLegada = (
    <div className="w-full h-full p-4 md:p-6" data-permission="Sistema.Integracoes.visualizar">
      <IntegracoesIndex initialTab={null} />
    </div>
  );

  return (
    <ProtectedSection module="Sistema" section="Integracoes" action="visualizar">
      <ProtectedSection module="Sistema" action="visualizar" hideInstead fallback={entradaLegada}>
        <Navigate replace to={{ pathname: createPageUrl('AdministracaoSistema'), search: `?${params}`, hash }} />
      </ProtectedSection>
    </ProtectedSection>
  );
}
