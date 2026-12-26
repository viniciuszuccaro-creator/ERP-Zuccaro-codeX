import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const selectClassName =
  "mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function BackupTabGeral({ formData, setFormData, disabled = false }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base">Configurações Gerais</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="backup-ativo" className="text-base">
              Backup Automático
            </Label>
            <p className="text-sm text-slate-600">Ativar backup automático agendado</p>
          </div>
          <input
            id="backup-ativo"
            type="checkbox"
            role="switch"
            data-action="Backup.automatico.ativo"
            checked={Boolean(formData.ativo)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, ativo: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="backup-frequencia">Frequência</Label>
            <select
              id="backup-frequencia"
              data-action="Backup.frequencia"
              className={selectClassName}
              value={formData.frequencia || "Diário"}
              disabled={disabled}
              onChange={(e) => setFormData({ ...formData, frequencia: e.target.value })}
            >
              <option value="Diário">Diário</option>
              <option value="Semanal">Semanal</option>
              <option value="Quinzenal">Quinzenal</option>
              <option value="Mensal">Mensal</option>
            </select>
          </div>

          <div>
            <Label htmlFor="backup-horario">Horário de Execução</Label>
            <Input
              id="backup-horario"
              type="time"
              disabled={disabled}
              value={formData.horario_execucao || "02:00"}
              onChange={(e) => setFormData({ ...formData, horario_execucao: e.target.value })}
            />
          </div>

          {formData.frequencia === "Semanal" && (
            <div>
              <Label htmlFor="backup-dia-semana">Dia da Semana</Label>
              <select
                id="backup-dia-semana"
                data-action="Backup.diaSemana"
                className={selectClassName}
                value={formData.dia_semana || "Domingo"}
                disabled={disabled}
                onChange={(e) => setFormData({ ...formData, dia_semana: e.target.value })}
              >
                {["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"].map(
                  (d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  )
                )}
              </select>
            </div>
          )}

          {formData.frequencia === "Mensal" && (
            <div>
              <Label htmlFor="backup-dia-mes">Dia do Mês</Label>
              <Input
                id="backup-dia-mes"
                type="number"
                min="1"
                max="31"
                disabled={disabled}
                value={formData.dia_mes || 1}
                onChange={(e) =>
                  setFormData({ ...formData, dia_mes: parseInt(e.target.value, 10) || 1 })
                }
              />
            </div>
          )}

          <div>
            <Label htmlFor="backup-tipo">Tipo de Backup</Label>
            <select
              id="backup-tipo"
              data-action="Backup.tipoBackupPadrao"
              className={selectClassName}
              value={formData.tipo_backup_padrao || "Completo"}
              disabled={disabled}
              onChange={(e) => setFormData({ ...formData, tipo_backup_padrao: e.target.value })}
            >
              <option value="Completo">Completo</option>
              <option value="Incremental">Incremental</option>
              <option value="Diferencial">Diferencial</option>
            </select>
          </div>

          <div>
            <Label htmlFor="backup-retencao">Retenção (dias)</Label>
            <Input
              id="backup-retencao"
              type="number"
              min="7"
              max="365"
              disabled={disabled}
              value={formData.retencao_dias ?? 30}
              onChange={(e) =>
                setFormData({ ...formData, retencao_dias: parseInt(e.target.value, 10) || 30 })
              }
            />
            <p className="text-xs text-slate-500 mt-1">
              Backups serão mantidos por {formData.retencao_dias ?? 30} dias
            </p>
          </div>
        </div>

        <div className="border-t pt-4 space-y-3">
          {[
            {
              label: "Incluir Anexos",
              desc: "PDFs, imagens, arquivos de projetos",
              field: "incluir_anexos",
              action: "Backup.incluirAnexos",
            },
            {
              label: "Incluir Logs de Auditoria",
              desc: "Histórico de ações dos usuários",
              field: "incluir_logs",
              action: "Backup.incluirLogs",
            },
            {
              label: "Validar Integridade",
              desc: "Verificar integridade após backup",
              field: "validar_integridade",
              action: "Backup.validarIntegridade",
            },
          ].map((item) => (
            <div key={item.field} className="flex items-center justify-between">
              <div>
                <Label htmlFor={`backup-${item.field}`}>{item.label}</Label>
                <p className="text-xs text-slate-600">{item.desc}</p>
              </div>
              <input
                id={`backup-${item.field}`}
                type="checkbox"
                role="switch"
                data-action={item.action}
                checked={Boolean(formData[item.field])}
                disabled={disabled}
                onChange={(e) => setFormData({ ...formData, [item.field]: e.target.checked })}
                className="h-4 w-4 accent-blue-600 cursor-pointer"
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
