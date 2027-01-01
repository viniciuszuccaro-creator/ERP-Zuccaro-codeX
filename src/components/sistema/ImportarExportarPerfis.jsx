import React, { useLayoutEffect, useRef, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Download, Upload, CheckCircle, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export default function ImportarExportarPerfis({ perfis, onImportar, contextoChave, podeImportar = false }) {
  const fileInputRef = useRef(null);
  const revisaoImportacao = useRef(0);
  const importacaoPendente = useRef(false);
  const [importando, setImportando] = useState(false);
  useLayoutEffect(() => () => { revisaoImportacao.current += 1; }, [contextoChave, podeImportar]);

  const exportarPerfis = () => {
    const dados = {
      versao: "1.0",
      data_exportacao: new Date().toISOString(),
      perfis: perfis.map(p => ({
        nome_perfil: p.nome_perfil,
        descricao: p.descricao,
        nivel_perfil: p.nivel_perfil,
        permissoes: p.permissoes,
        ativo: p.ativo
      }))
    };

    const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `perfis-acesso-export-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);

    toast.success(`${perfis.length} perfis exportados!`);
  };

  const importarPerfis = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !podeImportar || !onImportar || importacaoPendente.current) return;

    const revisao = revisaoImportacao.current;
    importacaoPendente.current = true;
    setImportando(true);
    try {
      const dados = JSON.parse(await file.text());
      if (revisao !== revisaoImportacao.current) return;
      if (!Array.isArray(dados?.perfis) || !dados.perfis.length
        || dados.perfis.some((perfil) => typeof perfil?.nome_perfil !== "string" || !perfil.nome_perfil.trim())) {
        throw new Error("Arquivo sem perfis válidos para importar.");
      }

      const confirmados = await onImportar(dados.perfis);
      if (revisao !== revisaoImportacao.current || confirmados === null) return;
      if (confirmados === dados.perfis.length) toast.success(`${confirmados} perfis importados.`);
      else toast.warning(`Importação interrompida. ${confirmados} de ${dados.perfis.length} perfis confirmados.`);
    } catch (error) {
      if (revisao === revisaoImportacao.current) toast.error("Erro ao importar: " + error.message);
    } finally {
      importacaoPendente.current = false;
      setImportando(false);
    }
  };

  return (
    <Card>
      <CardHeader className="bg-slate-50 border-b">
        <CardTitle className="text-base">Importar / Exportar Perfis</CardTitle>
      </CardHeader>
      <CardContent className="p-4 space-y-4">
        <Alert>
          <AlertTriangle className="w-4 h-4" />
          <AlertDescription className="text-sm">
            Use essa funcionalidade para fazer backup ou replicar perfis entre ambientes
          </AlertDescription>
        </Alert>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <Button
            onClick={exportarPerfis}
            className="w-full justify-start bg-blue-600 hover:bg-blue-700"
            disabled={perfis.length === 0}
            data-action="RBAC.Perfil.exportar"
          >
            <Download className="w-4 h-4 mr-2" />
            Exportar {perfis.length} Perfis
          </Button>

          <Button
            onClick={() => fileInputRef.current?.click()}
            disabled={!podeImportar || importando}
            aria-busy={importando || undefined}
            variant="outline"
            className="w-full justify-start"
            data-action="RBAC.Perfil.importar.abrirArquivo"
          >
            <Upload className="w-4 h-4 mr-2" />
            Importar Perfis
          </Button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={importarPerfis}
          className="hidden"
          data-action="RBAC.Perfil.importar.arquivo"
          aria-label="Importar perfis JSON"
        />
      </CardContent>
    </Card>
  );
}
