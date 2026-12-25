import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield } from "lucide-react";

export default function MonitoramentoTabAvancado({ formData, setFormData, disabled = false }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="w-5 h-5 text-purple-600" />
          Configurações Avançadas
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-ia-anomalias">Detectar Anomalias com IA</Label>
            <p className="text-sm text-slate-600">Usar IA para detectar padrões anormais</p>
          </div>
          <input
            id="mon-ia-anomalias"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.ia.detectarAnomalias"
            checked={Boolean(formData.detectar_anomalias_ia)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, detectar_anomalias_ia: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.detectar_anomalias_ia && (
          <div>
            <Label htmlFor="mon-ia-confianca">Confiança Mínima IA (%)</Label>
            <Input
              id="mon-ia-confianca"
              type="number"
              min="50"
              max="100"
              disabled={disabled}
              value={formData.ia_confianca_minima ?? 80}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  ia_confianca_minima: Number.isNaN(parseInt(e.target.value, 10))
                    ? 80
                    : parseInt(e.target.value, 10),
                })
              }
            />
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-profiling">Profiling Ativo</Label>
            <p className="text-sm text-slate-600">Profiling detalhado de funções</p>
          </div>
          <input
            id="mon-profiling"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.profilingAtivo"
            checked={Boolean(formData.profiling_ativo)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, profiling_ativo: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-samplear">Samplear Requisições</Label>
            <p className="text-sm text-slate-600">
              Monitorar apenas % das requisições (economia)
            </p>
          </div>
          <input
            id="mon-samplear"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.samplearRequisicoes"
            checked={Boolean(formData.samplear_requisicoes)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, samplear_requisicoes: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.samplear_requisicoes && (
          <div>
            <Label htmlFor="mon-amostragem">Taxa de Amostragem (%)</Label>
            <Input
              id="mon-amostragem"
              type="number"
              min="1"
              max="100"
              disabled={disabled}
              value={formData.taxa_amostragem_percent || 100}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  taxa_amostragem_percent: Number.isNaN(parseInt(e.target.value, 10))
                    ? 100
                    : parseInt(e.target.value, 10),
                })
              }
            />
            <p className="text-xs text-slate-500 mt-1">
              Recomendado: 10-20% para sistemas com alto volume
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
