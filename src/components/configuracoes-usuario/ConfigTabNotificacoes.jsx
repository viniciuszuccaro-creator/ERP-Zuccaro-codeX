import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Bell, Mail, AlertCircle, Settings, User, Clock, Volume2, Monitor } from "lucide-react";

const CATEGORIAS = [
  { key: "Sistema", label: "Sistema", icon: Settings, color: "text-slate-600" },
  { key: "Comercial", label: "Comercial", icon: User, color: "text-blue-600" },
  { key: "Financeiro", label: "Financeiro", icon: Bell, color: "text-green-600" },
  { key: "Estoque", label: "Estoque", icon: Monitor, color: "text-purple-600" },
  { key: "RH", label: "RH", icon: User, color: "text-pink-600" },
  { key: "Fiscal", label: "Fiscal", icon: Bell, color: "text-orange-600" },
  { key: "Geral", label: "Geral", icon: Bell, color: "text-slate-600" },
];

const PRIORIDADES = [
  { key: "Urgente", label: "Urgente", color: "bg-red-100 text-red-700", desc: "Requer ação imediata" },
  { key: "Alta", label: "Alta", color: "bg-orange-100 text-orange-700", desc: "Importante, requer atenção" },
  { key: "Normal", label: "Normal", color: "bg-blue-100 text-blue-700", desc: "Informações relevantes" },
  { key: "Baixa", label: "Baixa", color: "bg-slate-100 text-slate-700", desc: "Informações opcionais" },
];

const selectClassName =
  "mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

function NativeToggle({ id, checked, onChange, disabled, ariaLabel }) {
  return (
    <input
      id={id}
      type="checkbox"
      role="switch"
      aria-label={ariaLabel}
      checked={Boolean(checked)}
      disabled={disabled}
      onChange={(e) => onChange(e.target.checked)}
      className="h-4 w-4 accent-blue-600 cursor-pointer rounded"
    />
  );
}

export default function ConfigTabNotificacoes({
  preferencesForm,
  updateNotificationPref,
  pushHabilitado,
  handleSolicitarPush,
  testarPushNotification,
  disabled = false,
}) {
  const prefs = preferencesForm?.preferencias_notificacoes || {};
  const canais = prefs.canais || {};
  const categorias = prefs.categorias || {};
  const prioridades = prefs.prioridades || {};
  const horarioSilencioso = prefs.horario_silencioso || {};
  const resumoEmail = prefs.resumo_email || {};
  const ativo = Boolean(prefs.notificacoes_ativadas);

  return (
    <Card className="border-0 shadow-md w-full">
      <CardHeader className="border-b bg-slate-50">
        <CardTitle>Preferências de Notificações</CardTitle>
        <p className="text-sm text-slate-600 mt-2">
          Configure como e quando você deseja receber notificações do sistema
        </p>
      </CardHeader>
      <CardContent className="p-6 space-y-8">
        <div className="flex items-center justify-between p-4 bg-blue-50 rounded-lg border border-blue-200">
          <div>
            <p className="font-semibold text-slate-900">Habilitar Notificações</p>
            <p className="text-sm text-slate-600">
              Ativar ou desativar todas as notificações do sistema
            </p>
          </div>
          <NativeToggle
            id="notif-master"
            ariaLabel="Habilitar Notificações"
            checked={ativo}
            disabled={disabled}
            onChange={(c) => updateNotificationPref("notificacoes_ativadas", c)}
          />
        </div>

        {!ativo && (
          <div className="p-4 bg-amber-50 rounded-lg flex gap-2">
            <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-sm text-amber-900 font-semibold">Atenção</p>
              <p className="text-sm text-amber-800 mt-1">
                Você não receberá nenhuma notificação enquanto esta opção estiver desativada.
              </p>
            </div>
          </div>
        )}

        {ativo && (
          <>
            <div>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Bell className="w-5 h-5 text-blue-600" />
                Canais de Notificação
              </h3>
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                {[
                  {
                    label: "Sistema (In-App)",
                    desc: "Notificações dentro do sistema",
                    path: "canais.sistema",
                    key: "sistema",
                  },
                  {
                    label: "E-mail",
                    desc: "Receber notificações por e-mail",
                    path: "canais.email",
                    key: "email",
                  },
                ].map((ch) => (
                  <div key={ch.path} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{ch.label}</p>
                      <p className="text-sm text-slate-600">{ch.desc}</p>
                    </div>
                    <NativeToggle
                      id={`notif-canal-${ch.key}`}
                      ariaLabel={ch.label}
                      checked={canais[ch.key]}
                      disabled={disabled}
                      onChange={(c) => updateNotificationPref(ch.path, c)}
                    />
                  </div>
                ))}

                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <p className="font-medium text-slate-900">Push Desktop</p>
                    <p className="text-sm text-slate-600">Notificações do navegador no desktop</p>
                    {!pushHabilitado && canais.push && (
                      <p className="text-xs text-orange-600 mt-1">
                        ⚠️ Permissão não concedida pelo navegador
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {!pushHabilitado && canais.push && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={disabled}
                        onClick={handleSolicitarPush}
                        className="text-xs"
                      >
                        Permitir
                      </Button>
                    )}
                    <NativeToggle
                      id="notif-canal-push"
                      ariaLabel="Push Desktop"
                      checked={canais.push}
                      disabled={disabled}
                      onChange={(c) => {
                        if (c && !pushHabilitado) handleSolicitarPush();
                        updateNotificationPref("canais.push", c);
                      }}
                    />
                  </div>
                </div>

                {pushHabilitado && canais.push && (
                  <div className="pt-2 border-t">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={disabled}
                      onClick={testarPushNotification}
                      className="w-full"
                    >
                      <Bell className="w-4 h-4 mr-2" />
                      Testar Notificação Push
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Settings className="w-5 h-5 text-gray-600" />
                Categorias de Notificações
              </h3>
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                <p className="text-sm text-slate-600 mb-4">
                  Escolha quais tipos de notificações você deseja receber
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {CATEGORIAS.map((cat) => (
                    <div
                      key={cat.key}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <cat.icon className={`w-4 h-4 ${cat.color}`} />
                        <span className="font-medium text-slate-900">{cat.label}</span>
                      </div>
                      <NativeToggle
                        id={`notif-cat-${cat.key}`}
                        ariaLabel={cat.label}
                        checked={categorias[cat.key]}
                        disabled={disabled}
                        onChange={(c) => updateNotificationPref(`categorias.${cat.key}`, c)}
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-red-600" />
                Níveis de Prioridade
              </h3>
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                <p className="text-sm text-slate-600 mb-4">
                  Receber notificações apenas com estas prioridades
                </p>
                {PRIORIDADES.map((prio) => (
                  <div
                    key={prio.key}
                    className="flex items-center justify-between p-3 border rounded-lg hover:bg-slate-100 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Badge className={prio.color}>{prio.label}</Badge>
                      <span className="text-sm text-slate-600">{prio.desc}</span>
                    </div>
                    <NativeToggle
                      id={`notif-prio-${prio.key}`}
                      ariaLabel={prio.label}
                      checked={prioridades[prio.key]}
                      disabled={disabled}
                      onChange={(c) => updateNotificationPref(`prioridades.${prio.key}`, c)}
                    />
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5 text-purple-600" />
                Horário Silencioso
              </h3>
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">Não Perturbe</p>
                    <p className="text-sm text-slate-600">
                      Pausar notificações em horários específicos
                    </p>
                  </div>
                  <NativeToggle
                    id="notif-silencioso"
                    ariaLabel="Não Perturbe"
                    checked={horarioSilencioso.ativo}
                    disabled={disabled}
                    onChange={(c) => updateNotificationPref("horario_silencioso.ativo", c)}
                  />
                </div>
                {horarioSilencioso.ativo && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t mt-4">
                    <div>
                      <Label htmlFor="silencioso-inicio">Início</Label>
                      <Input
                        id="silencioso-inicio"
                        type="time"
                        disabled={disabled}
                        value={horarioSilencioso.inicio || "22:00"}
                        onChange={(e) =>
                          updateNotificationPref("horario_silencioso.inicio", e.target.value)
                        }
                      />
                    </div>
                    <div>
                      <Label htmlFor="silencioso-fim">Fim</Label>
                      <Input
                        id="silencioso-fim"
                        type="time"
                        disabled={disabled}
                        value={horarioSilencioso.fim || "08:00"}
                        onChange={(e) =>
                          updateNotificationPref("horario_silencioso.fim", e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Mail className="w-5 h-5 text-blue-600" />
                Resumo por E-mail
              </h3>
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-slate-900">Enviar Resumo Periódico</p>
                    <p className="text-sm text-slate-600">
                      Receba um resumo das notificações por e-mail
                    </p>
                  </div>
                  <NativeToggle
                    id="notif-resumo-ativo"
                    ariaLabel="Enviar Resumo Periódico"
                    checked={resumoEmail.ativo}
                    disabled={disabled}
                    onChange={(c) => updateNotificationPref("resumo_email.ativo", c)}
                  />
                </div>
                {resumoEmail.ativo && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t mt-4">
                    <div>
                      <Label htmlFor="resumo-frequencia">Frequência</Label>
                      <select
                        id="resumo-frequencia"
                        className={selectClassName}
                        disabled={disabled}
                        value={resumoEmail.frequencia || "Diário"}
                        onChange={(e) =>
                          updateNotificationPref("resumo_email.frequencia", e.target.value)
                        }
                      >
                        <option value="Diário">Diário</option>
                        <option value="Semanal">Semanal (Segunda-feira)</option>
                        <option value="Mensal">Mensal (Dia 1)</option>
                      </select>
                    </div>
                    <div>
                      <Label htmlFor="resumo-horario">Horário de Envio</Label>
                      <Input
                        id="resumo-horario"
                        type="time"
                        disabled={disabled}
                        value={resumoEmail.horario || "09:00"}
                        onChange={(e) =>
                          updateNotificationPref("resumo_email.horario", e.target.value)
                        }
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div>
              <h3 className="font-semibold text-lg mb-4 flex items-center gap-2">
                <Volume2 className="w-5 h-5 text-indigo-600" />
                Opções Adicionais
              </h3>
              <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                {[
                  {
                    label: "Som de Notificação",
                    desc: "Reproduzir som ao receber notificação",
                    path: "som_notificacao",
                  },
                  {
                    label: "Notificação Desktop",
                    desc: "Mostrar notificações mesmo quando não estiver no sistema",
                    path: "notificacao_desktop",
                  },
                ].map((opt) => (
                  <div key={opt.path} className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-slate-900">{opt.label}</p>
                      <p className="text-sm text-slate-600">{opt.desc}</p>
                    </div>
                    <NativeToggle
                      id={`notif-opt-${opt.path}`}
                      ariaLabel={opt.label}
                      checked={prefs[opt.path]}
                      disabled={disabled}
                      onChange={(c) => updateNotificationPref(opt.path, c)}
                    />
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
