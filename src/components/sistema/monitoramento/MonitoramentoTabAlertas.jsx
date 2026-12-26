import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail } from "lucide-react";

export default function MonitoramentoTabAlertas({ formData, setFormData, disabled = false }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Mail className="w-5 h-5 text-blue-600" />
          Configuração de Alertas
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-alertas-auto">Gerar Alertas Automáticos</Label>
            <p className="text-sm text-slate-600">
              Criar alertas quando thresholds forem excedidos
            </p>
          </div>
          <input
            id="mon-alertas-auto"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.alertasAutomaticos"
            checked={Boolean(formData.gerar_alertas_automaticos)}
            disabled={disabled}
            onChange={(e) =>
              setFormData({ ...formData, gerar_alertas_automaticos: e.target.checked })
            }
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-notif-email">Notificar por E-mail</Label>
            <p className="text-sm text-slate-600">Enviar e-mail quando alertas forem gerados</p>
          </div>
          <input
            id="mon-notif-email"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.notificarEmail"
            checked={Boolean(formData.notificar_email)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, notificar_email: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.notificar_email && (
          <div>
            <Label htmlFor="mon-emails">E-mails para Notificação</Label>
            <Input
              id="mon-emails"
              placeholder="admin@empresa.com, ti@empresa.com"
              disabled={disabled}
              value={(formData.emails_notificacao || []).join(", ")}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  emails_notificacao: e.target.value
                    .split(",")
                    .map((email) => email.trim())
                    .filter(Boolean),
                })
              }
            />
            <p className="text-xs text-slate-500 mt-1">Separe múltiplos e-mails com vírgula</p>
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-agrupar">Agrupar Alertas Similares</Label>
            <p className="text-sm text-slate-600">Evitar spam de alertas duplicados</p>
          </div>
          <input
            id="mon-agrupar"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.agruparAlertas"
            checked={Boolean(formData.agrupar_alertas_similares)}
            disabled={disabled}
            onChange={(e) =>
              setFormData({ ...formData, agrupar_alertas_similares: e.target.checked })
            }
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.agrupar_alertas_similares && (
          <div>
            <Label htmlFor="mon-janela">Janela de Agrupamento (minutos)</Label>
            <Input
              id="mon-janela"
              type="number"
              min="5"
              max="60"
              disabled={disabled}
              value={formData.janela_agrupamento_minutos ?? 15}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  janela_agrupamento_minutos: Number.isNaN(parseInt(e.target.value, 10))
                    ? 15
                    : parseInt(e.target.value, 10),
                })
              }
            />
          </div>
        )}

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mon-criticos">Alertar Apenas Críticos</Label>
            <p className="text-sm text-slate-600">
              Notificar apenas alertas de severidade Critical
            </p>
          </div>
          <input
            id="mon-criticos"
            type="checkbox"
            role="switch"
            data-action="Monitoramento.alertarApenasCriticos"
            checked={Boolean(formData.alertar_apenas_criticos)}
            disabled={disabled}
            onChange={(e) =>
              setFormData({ ...formData, alertar_apenas_criticos: e.target.checked })
            }
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>
      </CardContent>
    </Card>
  );
}
