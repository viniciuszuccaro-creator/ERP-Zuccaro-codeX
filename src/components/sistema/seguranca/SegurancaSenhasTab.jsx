import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Lock, AlertTriangle, CheckCircle2 } from "lucide-react";

export default function SegurancaSenhasTab({ formData, setFormData, controlesDesabilitados }) {
  const politica = formData.politica_senha || {};

  return (
    <div className="space-y-4 w-full">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lock className="w-5 h-5 text-orange-600" />
            Política de Senhas
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="senha-tam">Tamanho Mínimo</Label>
              <Input
                id="senha-tam"
                type="number"
                min="4"
                max="32"
                value={politica.tamanho_minimo || 8}
                disabled={controlesDesabilitados}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    politica_senha: {
                      ...politica,
                      tamanho_minimo: Number.isNaN(parseInt(e.target.value, 10))
                        ? 8
                        : parseInt(e.target.value, 10),
                    },
                  })
                }
              />
            </div>

            <div>
              <Label htmlFor="senha-dias">Trocar Senha a Cada (dias)</Label>
              <Input
                id="senha-dias"
                type="number"
                min="0"
                max="365"
                value={politica.trocar_senha_dias ?? 90}
                disabled={controlesDesabilitados}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    politica_senha: {
                      ...politica,
                      trocar_senha_dias: Number.isNaN(parseInt(e.target.value, 10))
                        ? 90
                        : parseInt(e.target.value, 10),
                    },
                  })
                }
              />
              <p className="text-xs text-slate-500 mt-1">0 = nunca expira</p>
            </div>
          </div>

          <div className="border-t pt-4 space-y-3">
            <p className="text-sm font-semibold text-slate-700">Requisitos:</p>

            {[
              {
                id: "senha-maiusc",
                label: "Exigir Maiúsculas",
                key: "exigir_maiusculas",
                action: "Seguranca.senha.exigirMaiusculas",
              },
              {
                id: "senha-minusc",
                label: "Exigir Minúsculas",
                key: "exigir_minusculas",
                action: "Seguranca.senha.exigirMinusculas",
              },
              {
                id: "senha-num",
                label: "Exigir Números",
                key: "exigir_numeros",
                action: "Seguranca.senha.exigirNumeros",
              },
              {
                id: "senha-esp",
                label: "Exigir Caracteres Especiais",
                key: "exigir_especiais",
                action: "Seguranca.senha.exigirEspeciais",
              },
            ].map((item) => (
              <div key={item.key} className="flex items-center justify-between">
                <Label htmlFor={item.id} className="font-normal">
                  {item.label}
                </Label>
                <input
                  id={item.id}
                  type="checkbox"
                  role="switch"
                  data-action={item.action}
                  checked={Boolean(politica[item.key])}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      politica_senha: { ...politica, [item.key]: e.target.checked },
                    })
                  }
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </div>
            ))}
          </div>

          <div className="border-t pt-4">
            <Label htmlFor="senha-hist">Histórico de Senhas</Label>
            <Input
              id="senha-hist"
              type="number"
              min="0"
              max="10"
              value={politica.historico_senhas ?? 3}
              disabled={controlesDesabilitados}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  politica_senha: {
                    ...politica,
                    historico_senhas: Number.isNaN(parseInt(e.target.value, 10))
                      ? 3
                      : parseInt(e.target.value, 10),
                  },
                })
              }
            />
            <p className="text-xs text-slate-500 mt-1">Impede reusar as últimas N senhas</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-red-600" />
            Proteção contra Brute Force
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Label htmlFor="bf-max">Tentativas Máximas</Label>
              <Input
                id="bf-max"
                type="number"
                min="3"
                max="10"
                value={formData.tentativas_login_max}
                disabled={controlesDesabilitados}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    tentativas_login_max: Number.isNaN(parseInt(e.target.value, 10))
                      ? 5
                      : parseInt(e.target.value, 10),
                  })
                }
              />
            </div>
            <div>
              <Label htmlFor="bf-tempo">Tempo de Bloqueio (min)</Label>
              <Input
                id="bf-tempo"
                type="number"
                min="5"
                max="1440"
                value={formData.bloqueio_tempo_minutos}
                disabled={controlesDesabilitados}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    bloqueio_tempo_minutos: Number.isNaN(parseInt(e.target.value, 10))
                      ? 30
                      : parseInt(e.target.value, 10),
                  })
                }
              />
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="bf-ip">Bloquear IPs Suspeitos</Label>
              <p className="text-sm text-slate-600">Bloqueia IPs com muitas tentativas falhas</p>
            </div>
            <input
              id="bf-ip"
              type="checkbox"
              role="switch"
              data-action="Seguranca.bruteforce.bloquearIpSuspeito"
              checked={Boolean(formData.bloqueio_ip_suspeito)}
              disabled={controlesDesabilitados}
              onChange={(e) =>
                setFormData({ ...formData, bloqueio_ip_suspeito: e.target.checked })
              }
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-blue-600" />
            Proteção Adaptativa
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {[
            {
              id: "adapt-ia",
              label: "IA para Detectar Anomalias",
              desc: "Ativa leitura inteligente de comportamento suspeito",
              key: "detectar_anomalias_ia",
              action: "Seguranca.adaptativa.detectarAnomalias",
            },
            {
              id: "adapt-disp",
              label: "Registrar Dispositivos",
              desc: "Mantém histórico local dos dispositivos autorizados",
              key: "registrar_dispositivos",
              action: "Seguranca.adaptativa.registrarDispositivos",
            },
            {
              id: "adapt-notif-disp",
              label: "Notificar Novo Dispositivo",
              desc: "Gera alerta quando houver login em dispositivo novo",
              key: "notificar_novo_dispositivo",
              action: "Seguranca.adaptativa.notificarDispositivo",
            },
            {
              id: "adapt-notif-ip",
              label: "Notificar Novo IP",
              desc: "Gera alerta quando o acesso vier de IP desconhecido",
              key: "notificar_novo_ip",
              action: "Seguranca.adaptativa.notificarIp",
            },
          ].map((item) => (
            <div key={item.key} className="flex items-center justify-between">
              <div>
                <Label htmlFor={item.id}>{item.label}</Label>
                <p className="text-sm text-slate-600">{item.desc}</p>
              </div>
              <input
                id={item.id}
                type="checkbox"
                role="switch"
                data-action={item.action}
                checked={Boolean(formData[item.key])}
                disabled={controlesDesabilitados}
                onChange={(e) => setFormData({ ...formData, [item.key]: e.target.checked })}
                className="h-4 w-4 accent-blue-600 cursor-pointer"
              />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
