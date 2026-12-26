import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectClassName =
  "mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function MonitoramentoTabGeral({ formData, setFormData, disabled = false }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base">Configurações Gerais</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-ativo" className="text-base">
              Monitoramento Ativo
            </Label>
            <p className="text-sm text-slate-600">Ativar monitoramento de performance</p>
          </div>
          <input
            id="mon-ativo"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.ativo"
            checked={Boolean(formData.ativo)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        <div>
          <Label htmlFor="mon-nivel">Nível de Monitoramento</Label>
          <select
            id="mon-nivel"
            data-action="Monitoramento.nivel"
            className={selectClassName}
            value={formData.nivel_monitoramento || "Intermediário"}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, nivel_monitoramento: e.target.value })}
          >
            <option value="Básico">Básico (apenas erros)</option>
            <option value="Intermediário">Intermediário (erros + lentos)</option>
            <option value="Avançado">Avançado (tudo + métricas)</option>
            <option value="Completo">Completo (profiling detalhado)</option>
          </select>
          <p className="text-xs text-slate-500 mt-1">
            Níveis mais altos coletam mais dados mas podem impactar performance
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="mon-intervalo">Intervalo de Coleta (segundos)</Label>
            <Input
              id="mon-intervalo"
              type="number"
              min="10"
              max="300"
              disabled={disabled}
              value={formData.intervalo_coleta_segundos ?? 60}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  intervalo_coleta_segundos: Number.isNaN(parseInt(e.target.value, 10))
                    ? 60
                    : parseInt(e.target.value, 10),
                })
              }
            />
          </div>
          <div>
            <Label htmlFor="mon-retencao">Retenção de Logs (dias)</Label>
            <Input
              id="mon-retencao"
              type="number"
              min="7"
              max="365"
              disabled={disabled}
              value={formData.retencao_logs_dias ?? 30}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  retencao_logs_dias: Number.isNaN(parseInt(e.target.value, 10))
                    ? 30
                    : parseInt(e.target.value, 10),
                })
              }
            />
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          {[
            {
              key: "monitorar_queries",
              label: "Monitorar Queries",
              desc: "Rastrear queries do banco",
              action: "Monitoramento.monitorarQueries",
            },
            {
              key: "monitorar_apis",
              label: "Monitorar APIs",
              desc: "Rastrear chamadas de API",
              action: "Monitoramento.monitorarApis",
            },
            {
              key: "monitorar_integracao",
              label: "Monitorar Integrações",
              desc: "Rastrear integrações externas",
              action: "Monitoramento.monitorarIntegracao",
            },
            {
              key: "monitorar_exports",
              label: "Monitorar Exportações",
              desc: "Rastrear PDF/Excel",
              action: "Monitoramento.monitorarExports",
            },
          ].map(({ key, label, desc, action }) => (
            <div key={key} className="flex items-center justify-between">
              <div>
                <Label htmlFor={`mon-${key}`}>{label}</Label>
                <p className="text-xs text-slate-600">{desc}</p>
              </div>
              <input
                id={`mon-${key}`}
                type="checkbox"
                role="switch"
                data-action={action}
                checked={Boolean(formData[key])}
                disabled={disabled}
                onChange={(e) => setFormData({ ...formData, [key]: e.target.checked })}
                className="h-4 w-4 accent-blue-600 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
