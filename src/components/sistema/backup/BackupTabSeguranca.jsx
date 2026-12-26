import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield } from "lucide-react";

const selectClassName =
  "mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function BackupTabSeguranca({ formData, setFormData, disabled = false }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Shield className="w-5 h-5 text-purple-600" />
          Segurança e Criptografia
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="backup-cripto" className="text-base">
              Criptografia
            </Label>
            <p className="text-sm text-slate-600">Criptografar backups (recomendado)</p>
          </div>
          <input
            id="backup-cripto"
            type="checkbox"
            role="switch"
            data-action="Backup.criptografiaAtiva"
            checked={Boolean(formData.criptografia_ativa)}
            disabled={disabled}
            onChange={(e) => setFormData({ ...formData, criptografia_ativa: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.criptografia_ativa && (
          <div className="p-4 bg-purple-50 rounded-lg border border-purple-200">
            <p className="text-sm font-semibold text-purple-900 mb-2">
              🔒 Algoritmo: {formData.algoritmo_criptografia || "AES-256-GCM"}
            </p>
            <p className="text-xs text-purple-700">
              • Criptografia de ponta a ponta
              <br />• Chaves gerenciadas automaticamente
              <br />• Padrão militar de segurança
            </p>
          </div>
        )}

        <div className="border-t pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="backup-compressao">Compressão</Label>
              <p className="text-sm text-slate-600">Reduz tamanho dos backups</p>
            </div>
            <input
              id="backup-compressao"
              type="checkbox"
              role="switch"
              data-action="Backup.compressaoAtiva"
              checked={Boolean(formData.compressao_ativa)}
              disabled={disabled}
              onChange={(e) => setFormData({ ...formData, compressao_ativa: e.target.checked })}
              className="h-4 w-4 accent-blue-600 cursor-pointer"
            />
          </div>

          {formData.compressao_ativa && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label htmlFor="backup-alg-comp" className="text-xs">
                  Algoritmo
                </Label>
                <select
                  id="backup-alg-comp"
                  data-action="Backup.algoritmoCompressao"
                  className={selectClassName}
                  value={formData.algoritmo_compressao || "gzip"}
                  disabled={disabled}
                  onChange={(e) =>
                    setFormData({ ...formData, algoritmo_compressao: e.target.value })
                  }
                >
                  <option value="gzip">gzip (balanceado)</option>
                  <option value="bzip2">bzip2 (alta compressão)</option>
                  <option value="lz4">lz4 (rápido)</option>
                  <option value="zstd">zstd (moderno)</option>
                </select>
              </div>
              <div>
                <Label htmlFor="backup-nivel-comp" className="text-xs">
                  Nível (1-9)
                </Label>
                <Input
                  id="backup-nivel-comp"
                  type="number"
                  min="1"
                  max="9"
                  disabled={disabled}
                  value={formData.nivel_compressao || 6}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      nivel_compressao: parseInt(e.target.value, 10) || 6,
                    })
                  }
                  className="text-sm"
                />
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
