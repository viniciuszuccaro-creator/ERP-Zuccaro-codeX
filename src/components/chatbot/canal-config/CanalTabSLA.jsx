import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Shield, Save, RefreshCw } from "lucide-react";

const DEFAULT_SLA_CONFIG = {
  tempo_primeira_resposta_minutos: 5,
  tempo_resolucao_minutos: 60,
  tempo_espera_fila_maximo_minutos: 10,
  alertar_gestores: true,
  escalar_automaticamente: true,
};

/** Sub-componente extraído: Configuração de SLA do canal */
export default function CanalTabSLA({ config, onSave, isSaving }) {
  const [slaConfig, setSlaConfig] = useState(DEFAULT_SLA_CONFIG);
  const lastConfigIdRef = useRef(null);
  const configId = config?.id ?? null;

  useEffect(() => {
    if (!config?.sla_config || lastConfigIdRef.current === configId) return;
    lastConfigIdRef.current = configId;
    setSlaConfig(config.sla_config);
  }, [configId, config]);

  const handleSave = () => onSave({ sla_config: slaConfig });

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-red-600" />
          Configuração de SLA
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="sla-primeira">Primeira Resposta (min)</Label>
            <Input
              id="sla-primeira"
              type="number"
              value={slaConfig.tempo_primeira_resposta_minutos}
              onChange={(e) =>
                setSlaConfig({
                  ...slaConfig,
                  tempo_primeira_resposta_minutos: parseInt(e.target.value, 10) || 5,
                })
              }
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="sla-resolucao">Resolução (min)</Label>
            <Input
              id="sla-resolucao"
              type="number"
              value={slaConfig.tempo_resolucao_minutos}
              onChange={(e) =>
                setSlaConfig({
                  ...slaConfig,
                  tempo_resolucao_minutos: parseInt(e.target.value, 10) || 60,
                })
              }
              className="mt-1"
            />
          </div>
          <div>
            <Label htmlFor="sla-espera">Espera Fila (min)</Label>
            <Input
              id="sla-espera"
              type="number"
              value={slaConfig.tempo_espera_fila_maximo_minutos}
              onChange={(e) =>
                setSlaConfig({
                  ...slaConfig,
                  tempo_espera_fila_maximo_minutos: parseInt(e.target.value, 10) || 10,
                })
              }
              className="mt-1"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm">Alertar gestores ao exceder SLA</span>
            <input
              type="checkbox"
              role="switch"
              aria-label="Alertar gestores ao exceder SLA"
              checked={Boolean(slaConfig.alertar_gestores)}
              onChange={(e) =>
                setSlaConfig({ ...slaConfig, alertar_gestores: e.target.checked })
              }
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>
          <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
            <span className="text-sm">Escalar automaticamente</span>
            <input
              type="checkbox"
              role="switch"
              aria-label="Escalar automaticamente"
              checked={Boolean(slaConfig.escalar_automaticamente)}
              onChange={(e) =>
                setSlaConfig({ ...slaConfig, escalar_automaticamente: e.target.checked })
              }
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex justify-end pt-4">
          <Button type="button" onClick={handleSave} disabled={isSaving} className="bg-red-600">
            {isSaving ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Salvar SLA
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
