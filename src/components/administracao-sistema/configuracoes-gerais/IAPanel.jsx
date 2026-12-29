import React from "react";
import { isHttpBackendMode } from "@/api/base44Client";
import ConfigCenter from "@/components/sistema/ConfigCenter";

import ProtectedSection from "@/components/security/ProtectedSection";

export default function IAPanel() {
  return (
    <div className="w-full">
      <ProtectedSection module="Sistema" section={["Configurações","IA"]} action="visualizar">
          {isHttpBackendMode ? (
            <p className="p-3 text-sm text-slate-600" role="status">
              A API ainda não disponibiliza a Central de Configurações. Este painel não verifica a conexão com o provedor de IA.
            </p>
          ) : <ConfigCenter />}
      </ProtectedSection>
    </div>
  );
}
