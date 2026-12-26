import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Key } from "lucide-react";

const selectClassName =
  "mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function SegurancaJWTTab({ formData, setFormData, controlesDesabilitados }) {
  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Key className="w-5 h-5 text-blue-600" />
          Configurações JWT
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <Label htmlFor="jwt-ativo" className="text-base">
              JWT Ativo
            </Label>
            <p className="text-sm text-slate-600">Usar JWT para autenticação</p>
          </div>
          <input
            id="jwt-ativo"
            type="checkbox"
            role="switch"
            data-action="Seguranca.jwt.ativo"
            checked={Boolean(formData.jwt_ativo)}
            disabled={controlesDesabilitados}
            onChange={(e) => setFormData({ ...formData, jwt_ativo: e.target.checked })}
            className="h-4 w-4 accent-blue-600 cursor-pointer"
          />
        </div>

        {formData.jwt_ativo && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="jwt-algoritmo">Algoritmo</Label>
                <select
                  id="jwt-algoritmo"
                  data-action="Seguranca.jwt.algoritmo"
                  className={selectClassName}
                  value={formData.jwt_algoritmo || "HS256"}
                  disabled={controlesDesabilitados}
                  onChange={(e) => setFormData({ ...formData, jwt_algoritmo: e.target.value })}
                >
                  <option value="HS256">HS256 (HMAC SHA-256)</option>
                  <option value="HS384">HS384 (HMAC SHA-384)</option>
                  <option value="HS512">HS512 (HMAC SHA-512)</option>
                  <option value="RS256">RS256 (RSA SHA-256)</option>
                </select>
              </div>

              <div>
                <Label htmlFor="jwt-access">Validade Access Token (min)</Label>
                <Input
                  id="jwt-access"
                  type="number"
                  min="5"
                  max="120"
                  value={formData.jwt_validade_access_minutos}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      jwt_validade_access_minutos: Number.isNaN(parseInt(e.target.value, 10))
                        ? 15
                        : parseInt(e.target.value, 10),
                    })
                  }
                />
                <p className="text-xs text-slate-500 mt-1">Recomendado: 15-30 minutos</p>
              </div>

              <div>
                <Label htmlFor="jwt-refresh">Validade Refresh Token (dias)</Label>
                <Input
                  id="jwt-refresh"
                  type="number"
                  min="1"
                  max="90"
                  value={formData.jwt_validade_refresh_dias}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      jwt_validade_refresh_dias: Number.isNaN(parseInt(e.target.value, 10))
                        ? 30
                        : parseInt(e.target.value, 10),
                    })
                  }
                />
                <p className="text-xs text-slate-500 mt-1">Recomendado: 7-30 dias</p>
              </div>
            </div>

            <div className="border-t pt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="jwt-rotacao">Rotação de Refresh Tokens</Label>
                  <p className="text-sm text-slate-600">Gera novo token a cada uso (segurança)</p>
                </div>
                <input
                  id="jwt-rotacao"
                  type="checkbox"
                  role="switch"
                  data-action="Seguranca.jwt.rotacaoRefresh"
                  checked={Boolean(formData.jwt_rotacao_refresh)}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({ ...formData, jwt_rotacao_refresh: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="jwt-familia">Família de Tokens</Label>
                  <p className="text-sm text-slate-600">Detecta roubo de tokens</p>
                </div>
                <input
                  id="jwt-familia"
                  type="checkbox"
                  role="switch"
                  data-action="Seguranca.jwt.familiaTokens"
                  checked={Boolean(formData.jwt_familia_tokens)}
                  disabled={controlesDesabilitados}
                  onChange={(e) =>
                    setFormData({ ...formData, jwt_familia_tokens: e.target.checked })
                  }
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </div>

              {formData.jwt_familia_tokens && (
                <div className="flex items-center justify-between">
                  <div>
                    <Label htmlFor="jwt-revogar">Revogar Família em Suspeita</Label>
                    <p className="text-sm text-slate-600">
                      Revoga todos tokens se detectar uso duplo
                    </p>
                  </div>
                  <input
                    id="jwt-revogar"
                    type="checkbox"
                    role="switch"
                    data-action="Seguranca.jwt.revogarFamiliaSuspeita"
                    checked={Boolean(formData.jwt_revogar_familia_em_suspeita)}
                    disabled={controlesDesabilitados}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        jwt_revogar_familia_em_suspeita: e.target.checked,
                      })
                    }
                    className="h-4 w-4 accent-blue-600 cursor-pointer"
                  />
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
