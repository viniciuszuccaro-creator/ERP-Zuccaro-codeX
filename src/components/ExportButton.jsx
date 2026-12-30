import { baixarCSV, encodeCsvCell, nomeArquivoComData } from "@/components/lib/exportacao-excel/csvCore";
import React from "react";
import { useExportRevision } from "@/components/lib/useExportRevision";
import { useContextoVisual } from "@/components/lib/useContextoVisual";
import { useUser } from "@/components/lib/UserContext";
import { Button } from "@/components/ui/button";
import { Download, FileText } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

/**
 * Botão de Exportação Universal - V19.1
 * CSV e JSON nativos (sem dependências externas)
 */
const sanitizeExportValue = (value) => {
  const text = String(value ?? '');
  const sanitized = text.replace(/[\r\n]+/g, ' ').trim();
  return /^[=+\-@]/.test(sanitized) ? `'${sanitized}` : sanitized;
};

const normalizeExportRows = (rows = [], columns = null) => {
  const source = columns
    ? rows.map(row => {
        const obj = {};
        columns.forEach(col => {
          obj[col.header || col.key] = row[col.key];
        });
        return obj;
      })
    : rows;

  return source.map(row => Object.fromEntries(
    Object.entries(row || {}).map(([key, value]) => [key, sanitizeExportValue(value)])
  ));
};

export default function ExportButton({ data = [], filename = "export", columns = null, disabled = false, onBeforeExport, ...buttonProps }) {

  const { contextoCanonico } = useContextoVisual();
  const { user } = useUser();
  const { empresaId, groupId, scopeType } = contextoCanonico || {};
  const exportRevision = useExportRevision(JSON.stringify([empresaId, groupId, scopeType, user?.id]), disabled);

  const canExport = async (format) => {
    if (disabled) {
      toast.error('Exportação bloqueada por permissão ou contexto');
      return false;
    }
    if (onBeforeExport && await onBeforeExport(format) === false) return false;
    if (!data || data.length === 0) {
      toast.error('Nenhum dado para exportar');
      return false;
    }
    return true;
  };

  const exportToCSV = async () => {
    const revision = exportRevision.current;
    if (!(await canExport('csv')) || revision !== exportRevision.current) return;

    const dadosExport = normalizeExportRows(data, columns);

    const headers = Object.keys(dadosExport[0]);
    const csvContent = [
      headers.map(encodeCsvCell).join(';'),
      ...dadosExport.map(row => 
        headers.map(h => encodeCsvCell(row[h])).join(';')
      )
    ].join('\n');

    baixarCSV(nomeArquivoComData(filename), csvContent);

    toast.success(`✅ ${data.length} registros exportados para CSV!`);
  };

  const exportToJSON = async () => {
    const revision = exportRevision.current;
    if (!(await canExport('json')) || revision !== exportRevision.current) return;

    const dadosExport = normalizeExportRows(data, columns);

    const jsonContent = JSON.stringify(dadosExport, null, 2);
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `${filename}_${new Date().toISOString().split('T')[0]}.json`;
    link.click();
    URL.revokeObjectURL(link.href);

    toast.success(`✅ ${data.length} registros exportados para JSON!`);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          disabled={disabled}
          aria-label="Exportar dados"
          {...buttonProps}
        >
          <Download className="w-4 h-4 mr-2" aria-hidden />
          Exportar
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={exportToCSV} disabled={disabled}>
          <FileText className="w-4 h-4 mr-2 text-green-600" aria-hidden />
          CSV (Excel)
        </DropdownMenuItem>
        <DropdownMenuItem onClick={exportToJSON} disabled={disabled}>
          <FileText className="w-4 h-4 mr-2 text-blue-600" aria-hidden />
          JSON
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
