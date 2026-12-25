import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";

const selectClassName =
  "mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500";

export default function ConfigTabAparencia({ preferencesForm, updateSystemPref, disabled = false }) {
  const sys = preferencesForm?.configuracoes_sistema || {};

  return (
    <Card className="border-0 shadow-md w-full">
      <CardHeader className="border-b bg-slate-50">
        <CardTitle>Preferências de Exibição</CardTitle>
      </CardHeader>
      <CardContent className="p-6 space-y-6">
        <div>
          <Label htmlFor="pref-tema">Tema do Sistema</Label>
          <select
            id="pref-tema"
            className={selectClassName}
            value={sys.tema || "Claro"}
            disabled={disabled}
            onChange={(e) => updateSystemPref("tema", e.target.value)}
          >
            <option value="Claro">☀️ Claro</option>
            <option value="Escuro">🌙 Escuro</option>
            <option value="Auto">🔄 Automático (Sistema)</option>
          </select>
          <p className="text-xs text-slate-500 mt-1">Em breve disponível</p>
        </div>

        <div>
          <Label htmlFor="pref-idioma">Idioma</Label>
          <select
            id="pref-idioma"
            className={selectClassName}
            value={sys.idioma || "pt-BR"}
            disabled={disabled}
            onChange={(e) => updateSystemPref("idioma", e.target.value)}
          >
            <option value="pt-BR">🇧🇷 Português (Brasil)</option>
            <option value="en-US">🇺🇸 English (US)</option>
            <option value="es-ES">🇪🇸 Español</option>
          </select>
        </div>

        <div>
          <Label htmlFor="pref-formato-data">Formato de Data</Label>
          <select
            id="pref-formato-data"
            className={selectClassName}
            value={sys.formato_data || "DD/MM/YYYY"}
            disabled={disabled}
            onChange={(e) => updateSystemPref("formato_data", e.target.value)}
          >
            <option value="DD/MM/YYYY">DD/MM/YYYY (Brasileiro)</option>
            <option value="MM/DD/YYYY">MM/DD/YYYY (Americano)</option>
            <option value="YYYY-MM-DD">YYYY-MM-DD (ISO)</option>
          </select>
        </div>

        <div>
          <Label htmlFor="pref-formato-moeda">Formato de Moeda</Label>
          <select
            id="pref-formato-moeda"
            className={selectClassName}
            value={sys.formato_moeda || "BRL"}
            disabled={disabled}
            onChange={(e) => updateSystemPref("formato_moeda", e.target.value)}
          >
            <option value="BRL">R$ Real Brasileiro (BRL)</option>
            <option value="USD">$ Dólar Americano (USD)</option>
            <option value="EUR">€ Euro (EUR)</option>
          </select>
        </div>

        <div>
          <Label htmlFor="pref-timezone">Fuso Horário</Label>
          <select
            id="pref-timezone"
            className={selectClassName}
            value={sys.timezone || "America/Sao_Paulo"}
            disabled={disabled}
            onChange={(e) => updateSystemPref("timezone", e.target.value)}
          >
            <option value="America/Sao_Paulo">🇧🇷 São Paulo (GMT-3)</option>
            <option value="America/New_York">🇺🇸 Nova York (GMT-5)</option>
            <option value="Europe/London">🇬🇧 Londres (GMT+0)</option>
            <option value="Asia/Tokyo">🇯🇵 Tóquio (GMT+9)</option>
          </select>
        </div>
      </CardContent>
    </Card>
  );
}
