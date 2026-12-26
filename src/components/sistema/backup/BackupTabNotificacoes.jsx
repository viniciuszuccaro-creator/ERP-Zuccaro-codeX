import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Mail } from "lucide-react";

export default function BackupTabNotificacoes({ formData, setFormData, disabled = false }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Mail className="w-5 h-5 text-green-600" />
          Notificações
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="backup-notif-email">Notificar por E-mail</Label>
            <p className="text-sm text-slate-600">Enviar e-mail ao concluir backup</p>
          </div>
          <input
            id="backup-notif-email"
            type="checkbox"
            role="switch"
            data-action="Backup.notificarEmail"
            checked={Boolean(formData.notificar_email)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, notificar_email: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.notificar_email && (
          <div>
            <Label htmlFor="backup-emails">E-mails para Notificação</Label>
            <Input
              id="backup-emails"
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
            <Label htmlFor="backup-notif-erro">Notificar Apenas Erros</Label>
            <p className="text-sm text-slate-600">Enviar e-mail apenas se houver erro</p>
          </div>
          <input
            id="backup-notif-erro"
            type="checkbox"
            role="switch"
            data-action="Backup.notificarApenasErro"
            checked={Boolean(formData.notificar_apenas_erro)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, notificar_apenas_erro: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>
      </CardContent>
    </Card>
  );
}
