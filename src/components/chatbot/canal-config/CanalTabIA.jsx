import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Brain, Save, RefreshCw } from "lucide-react";

const DEFAULT_IA_CONFIG = {
  modelo: "gpt-4",
  temperatura: 0.7,
  max_tokens: 500,
  contexto_sistema: "",
  usar_historico_cliente: true,
  usar_base_conhecimento: true,
  detectar_idioma: true,
};

/** Sub-componente extraído: Configuração de IA do canal */
export default function CanalTabIA({ config, onSave, isSaving }) {
  const [iaConfig, setIaConfig] = useState(DEFAULT_IA_CONFIG);
  const lastConfigIdRef = useRef(null);
  const configId = config?.id ?? null;

  useEffect(() => {
    if (!config?.ia_config || lastConfigIdRef.current === configId) return;
    lastConfigIdRef.current = configId;
    setIaConfig(config.ia_config);
  }, [configId, config]);

  const handleSave = () => onSave({ ia_config: iaConfig });

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Brain className="w-5 h-5 text-purple-600" />
          Configuração da IA
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <Label htmlFor="ia-modelo">Modelo</Label>
            <select
              id="ia-modelo"
              value={iaConfig.modelo}
              onChange={(e) => setIaConfig({ ...iaConfig, modelo: e.target.value })}
              className="w-full mt-1 px-3 py-2 border border-slate-300 bg-white rounded-md text-sm"
            >
              <option value="gpt-4">GPT-4</option>
              <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
              <option value="claude-3">Claude 3</option>
            </select>
          </div>
          <div>
            <Label htmlFor="ia-temp">Temperatura ({iaConfig.temperatura})</Label>
            <input
              id="ia-temp"
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={iaConfig.temperatura}
              onChange={(e) =>
                setIaConfig({ ...iaConfig, temperatura: parseFloat(e.target.value) || 0 })
              }
              className="w-full mt-3"
            />
          </div>
          <div>
            <Label htmlFor="ia-tokens">Max Tokens</Label>
            <Input
              id="ia-tokens"
              type="number"
              value={iaConfig.max_tokens}
              onChange={(e) =>
                setIaConfig({
                  ...iaConfig,
                  max_tokens: parseInt(e.target.value, 10) || 500,
                })
              }
              className="mt-1"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="ia-contexto">Contexto do Sistema</Label>
          <Textarea
            id="ia-contexto"
            value={iaConfig.contexto_sistema}
            onChange={(e) => setIaConfig({ ...iaConfig, contexto_sistema: e.target.value })}
            placeholder="Instruções de comportamento para a IA..."
            className="mt-1 h-24"
          />
        </div>

        <div className="grid md:grid-cols-3 gap-4">
          {[
            { key: "usar_historico_cliente", label: "Usar histórico" },
            { key: "usar_base_conhecimento", label: "Base conhecimento" },
            { key: "detectar_idioma", label: "Detectar idioma" },
          ].map((opt) => (
            <div
              key={opt.key}
              className="flex items-center justify-between p-3 bg-slate-50 rounded-lg"
            >
              <span className="text-sm">{opt.label}</span>
              <input
                type="checkbox"
                role="switch"
                aria-label={opt.label}
                checked={Boolean(iaConfig[opt.key])}
                onChange={(e) => setIaConfig({ ...iaConfig, [opt.key]: e.target.checked })}
                className="h-4 w-4 accent-blue-600 cursor-pointer"
              />
            </div>
          ))}
        </div>

        <div className="flex justify-end pt-4">
          <Button type="button" onClick={handleSave} disabled={isSaving} className="bg-purple-600">
            {isSaving ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Save className="w-4 h-4 mr-2" />
            )}
            Salvar IA
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
