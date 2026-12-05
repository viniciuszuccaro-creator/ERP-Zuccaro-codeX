import useCadastroRecordState from './useCadastroRecordState';
import React, { useState } from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Globe, Save } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";
import { useContextoVisual } from "@/components/lib/useContextoVisual";

export default function ParametroPortalClienteForm({ parametro, onSubmit, windowMode = false }) {
  const { canCreate, canEdit } = usePermissions();
  const { empresaAtual, grupoAtual, contexto } = useContextoVisual();
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id || parametro?.group_id || null;
  const contextoValido = Boolean(groupId || empresaAtual?.id || parametro?.empresa_id);
  const podeCriar = canCreate("Cadastros", "ParametroPortalCliente") || canCreate("Sistema", "PortalCliente") || canCreate("Cadastros", null);
  const podeEditar = canEdit("Cadastros", "ParametroPortalCliente") || canEdit("Sistema", "PortalCliente") || canEdit("Cadastros", null);
  const podeSalvar = parametro?.id ? podeEditar : podeCriar;
  const [formData, setFormData] = useCadastroRecordState(parametro || {
    habilitar_portal: true,
    permitir_visualizar_pedidos: true,
    permitir_aprovar_orcamentos: true,
    permitir_upload_projetos: true,
    permitir_chat: true,
    permitir_chamados: true,
    permitir_download_documentos: true,
    prazo_expiracao_link_dias: 30,
    observacoes: ""
  }, JSON.stringify([parametro?.id ?? null, parametro?.updated_at ?? parametro?.updated_date ?? null, grupoAtual?.id ?? null, empresaAtual?.id ?? null, contexto]));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!contextoValido) {
      alert('Selecione um grupo ou empresa antes de salvar.');
      return;
    }
    if (!podeSalvar) {
      alert('Sem permissao para salvar parametros do portal do cliente.');
      return;
    }
    onSubmit({
      ...formData,
      group_id: groupId || formData.group_id,
      empresa_id: contexto === "empresa" ? empresaAtual?.id : formData.empresa_id,
    });
  };

  const containerClass = windowMode
    ? "w-full h-full overflow-auto bg-white p-6"
    : "space-y-6";

  return (
    <div className={containerClass} data-cadastro-visual="sky-param-portal">
      {windowMode && (
        <div className="mb-6 pb-4 border-b bg-gradient-to-r from-sky-50 to-sky-100 rounded-t-lg px-3 -mx-1">
          <h2 className="text-xl font-bold flex items-center gap-2 text-slate-900">
            <Globe className="w-6 h-6 text-sky-700" />
            {parametro?.id ? "Editar Portal do Cliente" : "Parâmetros do Portal do Cliente"}
          </h2>
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-6">
        <Card className="border-sky-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="w-5 h-5 text-sky-700" />
              Parâmetros do Portal do Cliente
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center justify-between">
                <Label>Habilitar Portal</Label>
                <Switch
                  checked={formData.habilitar_portal}
                  onCheckedChange={(val) => setFormData({ ...formData, habilitar_portal: val })}
                  disabled={!podeSalvar}
                  data-permission="Cadastros.ParametroPortalCliente.editar"
                  data-action="alternar-portal-cliente"
                  data-sensitive
                  aria-label="Habilitar Portal" />
              </div>
              <div className="flex items-center justify-between">
                <Label>Visualizar Pedidos</Label>
                <Switch
                  checked={formData.permitir_visualizar_pedidos}
                  onCheckedChange={(val) => setFormData({ ...formData, permitir_visualizar_pedidos: val })}
                  disabled={!podeSalvar}
                  data-permission="Cadastros.ParametroPortalCliente.editar"
                  data-action="alternar-portal-visualizar-pedidos"
                  data-sensitive
                  aria-label="Visualizar Pedidos" />
              </div>
              <div className="flex items-center justify-between">
                <Label>Aprovar Orçamentos</Label>
                <Switch
                  checked={formData.permitir_aprovar_orcamentos}
                  onCheckedChange={(val) => setFormData({ ...formData, permitir_aprovar_orcamentos: val })}
                  disabled={!podeSalvar}
                  data-permission="Cadastros.ParametroPortalCliente.editar"
                  data-action="alternar-portal-aprovar-orcamentos"
                  data-sensitive
                  aria-label="Aprovar Orçamentos" />
              </div>
              <div className="flex items-center justify-between">
                <Label>Upload de Projetos</Label>
                <Switch
                  checked={formData.permitir_upload_projetos}
                  onCheckedChange={(val) => setFormData({ ...formData, permitir_upload_projetos: val })}
                  disabled={!podeSalvar}
                  data-permission="Cadastros.ParametroPortalCliente.editar"
                  data-action="alternar-portal-upload-projetos"
                  data-sensitive
                  aria-label="Upload de Projetos" />
              </div>
              <div className="flex items-center justify-between">
                <Label>Chat com Vendedor</Label>
                <Switch
                  checked={formData.permitir_chat}
                  onCheckedChange={(val) => setFormData({ ...formData, permitir_chat: val })}
                  disabled={!podeSalvar}
                  data-permission="Cadastros.ParametroPortalCliente.editar"
                  data-action="alternar-portal-chat"
                  data-sensitive
                  aria-label="Chat com Vendedor" />
              </div>
              <div className="flex items-center justify-between">
                <Label>Chamados</Label>
                <Switch
                  checked={formData.permitir_chamados}
                  onCheckedChange={(val) => setFormData({ ...formData, permitir_chamados: val })}
                  disabled={!podeSalvar}
                  data-permission="Cadastros.ParametroPortalCliente.editar"
                  data-action="alternar-portal-chamados"
                  data-sensitive
                  aria-label="Chamados" />
              </div>
            </div>

            <div>
              <Label htmlFor="parametroportalcli-prazo-de-expiracao-dias">Prazo de Expiração (dias)</Label>
              <Input id="parametroportalcli-prazo-de-expiracao-dias"
                type="number" inputMode="numeric"
                value={formData.prazo_expiracao_link_dias}
                onChange={(e) => setFormData({ ...formData, prazo_expiracao_link_dias: parseInt(e.target.value) })}
                disabled={!podeSalvar}
                data-permission="Cadastros.ParametroPortalCliente.editar"
                data-action="editar-expiracao-link-portal-cliente"
                data-sensitive
              />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="submit" className="bg-sky-600 hover:bg-sky-700" disabled={!contextoValido || !podeSalvar} data-permission="Cadastros.ParametroPortalCliente.salvar" data-action="salvar-parametros-portal-cliente" data-sensitive>
            <Save className="w-4 h-4 mr-2" />
            Salvar Parâmetros
          </Button>
        </div>
      </form>
    </div>
  );
}
