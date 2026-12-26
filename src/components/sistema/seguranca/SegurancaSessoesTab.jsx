import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Clock } from "lucide-react";

export default function SegurancaSessoesTab({ formData, setFormData, controlesDesabilitados }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Clock className="w-5 h-5 text-purple-600" />
          Controle de Sessões
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="sessao-unica" className="text-base">
              Sessão Única
            </Label>
            <p className="text-sm text-slate-600">Permite apenas 1 dispositivo conectado</p>
          </div>
          <input
            id="sessao-unica"
            type="checkbox"
            role="switch"
            data-action="Seguranca.sessoes.sessaoUnica"
            checked={Boolean(formData.sessao_unica)}
            disabled={controlesDesabilitados}
            onChange={(e) => setFormData({ ...formData, sessao_unica: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {!formData.sessao_unica && (
          <div>
            <Label htmlFor="sessoes-max">Sessões Simultâneas Máximas</Label>
            <Input
              id="sessoes-max"
              type="number"
              min="1"
              max="10"
              value={formData.sessoes_simultaneas_max}
              disabled={controlesDesabilitados}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  sessoes_simultaneas_max: Number.isNaN(parseInt(e.target.value, 10))
                    ? 3
                    : parseInt(e.target.value, 10),
                })
              }
            />
            <p className="text-xs text-slate-500 mt-1">
              Quantidade máxima de dispositivos conectados simultaneamente
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="sessao-inatividade">Timeout Inatividade (min)</Label>
            <Input
              id="sessao-inatividade"
              type="number"
              min="5"
              max="480"
              value={formData.timeout_inatividade_minutos}
              disabled={controlesDesabilitados}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  timeout_inatividade_minutos: Number.isNaN(parseInt(e.target.value, 10))
                    ? 60
                    : parseInt(e.target.value, 10),
                })
              }
            />
            <p className="text-xs text-slate-500 mt-1">
              Desconecta após este tempo sem atividade
            </p>
          </div>

          <div>
            <Label htmlFor="sessao-absoluto">Timeout Absoluto (horas)</Label>
            <Input
              id="sessao-absoluto"
              type="number"
              min="1"
              max="168"
              value={formData.timeout_absoluto_horas}
              disabled={controlesDesabilitados}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  timeout_absoluto_horas: Number.isNaN(parseInt(e.target.value, 10))
                    ? 24
                    : parseInt(e.target.value, 10),
                })
              }
            />
            <p className="text-xs text-slate-500 mt-1">Tempo máximo de uma sessão</p>
          </div>
        </div>

        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="sessao-auto">Encerrar Sessões Antigas Automaticamente</Label>
            <p className="text-sm text-slate-600">
              Ao atingir o limite, encerra as mais antigas
            </p>
          </div>
          <input
            id="sessao-auto"
            type="checkbox"
            role="switch"
            data-action="Seguranca.sessoes.encerrarAntigasAuto"
            checked={Boolean(formData.encerrar_sessoes_antigas_auto)}
            disabled={controlesDesabilitados}
            onChange={(e) =>
              setFormData({ ...formData, encerrar_sessoes_antigas_auto: e.target.checked })
            }
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>
      </CardContent>
    </Card>
  );
}
