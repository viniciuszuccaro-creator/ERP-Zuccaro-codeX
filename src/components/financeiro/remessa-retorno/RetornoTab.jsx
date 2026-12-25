import React from 'react';
import { Upload } from 'lucide-react';

export default function RetornoTab({
  handleFileUpload,
  processandoRetorno = false,
  contextoValido = false,
  podeProcessarRetorno = false,
}) {
  const desabilitado = Boolean(processandoRetorno) || !contextoValido || !podeProcessarRetorno;

  return (
    <section className="rounded-lg border bg-white">
      <header className="bg-green-50 border-b p-4">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <Upload className="w-5 h-5 text-green-600" />
          Importar Arquivo de Retorno CNAB
        </h3>
      </header>
      <div className="p-6 space-y-4">
        <div role="note" className="rounded-lg border border-blue-300 bg-blue-50 p-4">
          <p className="font-semibold text-blue-900 mb-2">Como funciona:</p>
          <ul className="text-sm text-blue-700 space-y-1 list-disc ml-5">
            <li>Faça upload do arquivo retorno (.RET) recebido do banco</li>
            <li>O sistema processará automaticamente as ocorrências</li>
            <li>Títulos pagos serão baixados automaticamente</li>
            <li>Confirmações de registro também serão processadas</li>
          </ul>
        </div>

        <div className="border-2 border-dashed border-slate-300 rounded-lg p-12 text-center">
          <Upload className="w-16 h-16 mx-auto text-slate-400 mb-4" />
          <p className="text-slate-600 mb-4">Arraste o arquivo de retorno ou clique para selecionar</p>
          <input
            type="file"
            data-testid="input-arquivo-retorno"
            accept=".ret,.RET,.txt,.TXT,.rem,.REM,.cnab,.CNAB"
            onChange={(e) => {
              if (desabilitado) return;
              handleFileUpload?.(e);
            }}
            className="max-w-xs mx-auto block text-sm disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={desabilitado}
          />
          {processandoRetorno && (
            <div className="mt-4">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto" />
              <p className="text-sm text-slate-600 mt-2">Processando arquivo...</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
