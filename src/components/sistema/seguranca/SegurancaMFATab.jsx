import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Smartphone } from "lucide-react";

export default function SegurancaMFATab({ formData, setFormData, controlesDesabilitados }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Smartphone className="w-5 h-5 text-green-600" />
          Autenticação de Dois Fatores (MFA)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="mfa-exigir" className="text-base">
              Exigir MFA
            </Label>
            <p className="text-sm text-slate-600">Obrigar autenticação de dois fatores</p>
          </div>
          <input
            id="mfa-exigir"
            type="checkbox"
            role="switch"
            data-action="Seguranca.mfa.exigir"
            checked={Boolean(formData.exigir_mfa)}
            disabled={controlesDesabilitados}
            onChange={(e) => setFormData({ ...formData, exigir_mfa: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.exigir_mfa && (
          <>
            <div>
              <Label className="mb-2 block">Métodos Disponíveis</Label>
              <div className="space-y-2">
                {["Email", "WhatsApp", "SMS", "Authenticator"].map((metodo) => (
                  <div key={metodo} className="flex items-center gap-2">
                    <input
                      id={`mfa-metodo-${metodo}`}
                      type="checkbox"
                      data-action={`Seguranca.MFA.metodo.${metodo}`}
                      checked={(formData.mfa_metodos_disponiveis || []).includes(metodo)}
                      disabled={controlesDesabilitados}
                      onChange={(e) => {
                        const metodos = formData.mfa_metodos_disponiveis || [];
                        if (e.target.checked) {
                          setFormData({
                            ...formData,
                            mfa_metodos_disponiveis: [...metodos, metodo],
                          });
                        } else {
                          setFormData({
                            ...formData,
                            mfa_metodos_disponiveis: metodos.filter((m) => m !== metodo),
                          });
                        }
                      }}
                      className="h-4 w-4 accent-blue-600 cursor-pointer"
                    />
                    <Label htmlFor={`mfa-metodo-${metodo}`} className="font-normal cursor-pointer">
                      {metodo}
                    </Label>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <Label htmlFor="mfa-validade">Validade do Código MFA (min)</Label>
              <Input
                id="mfa-validade"
                type="number"
                min="1"
                max="30"
                value={formData.mfa_validade_codigo_minutos}
                disabled={controlesDesabilitados}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    mfa_validade_codigo_minutos: Number.isNaN(parseInt(e.target.value, 10))
                      ? 5
                      : parseInt(e.target.value, 10),
                  })
                }
              />
            </div>

            <div className="border-t pt-4 space-y-3">
              <p className="text-sm font-semibold text-slate-700">Exigir MFA em:</p>

              <div className="flex items-center justify-between">
                <Label htmlFor="mfa-novo-ip" className="font-normal">
                  Novo IP Address
                </Label>
                <input
                  id="mfa-novo-ip"
                  type="checkbox"
                  role="switch"
                  data-action="Seguranca.mfa.novoIp"
                  checked={Boolean(formData.mfa_exigir_novo_ip)}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({ ...formData, mfa_exigir_novo_ip: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="mfa-novo-disp" className="font-normal">
                  Novo Dispositivo
                </Label>
                <input
                  id="mfa-novo-disp"
                  type="checkbox"
                  role="switch"
                  data-action="Seguranca.mfa.novoDispositivo"
                  checked={Boolean(formData.mfa_exigir_novo_dispositivo)}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({ ...formData, mfa_exigir_novo_dispositivo: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="mfa-horario" className="font-normal">
                  Horário Incomum
                </Label>
                <input
                  id="mfa-horario"
                  type="checkbox"
                  role="switch"
                  data-action="Seguranca.mfa.horarioIncomum"
                  checked={Boolean(formData.mfa_exigir_horario_incomum)}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({ ...formData, mfa_exigir_horario_incomum: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
