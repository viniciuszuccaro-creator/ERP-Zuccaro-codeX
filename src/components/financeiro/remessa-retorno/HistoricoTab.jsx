import React from 'react';
import { FileText, Download } from 'lucide-react';
import { formatarBRLCNAB, formatarDataCNAB } from './RemessaTab';

export default function HistoricoTab({ arquivos = [], podeBaixar = false }) {
  return (
    <section className="rounded-lg border bg-white">
      <header className="bg-slate-50 border-b p-4">
        <h3 className="text-base font-semibold">Histórico de Arquivos CNAB</h3>
      </header>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-slate-50 text-left border-b">
              <th className="p-3">Tipo</th>
              <th className="p-3">Banco</th>
              <th className="p-3">Nº Arquivo</th>
              <th className="p-3">Data</th>
              <th className="p-3">Qtd Títulos</th>
              <th className="p-3">Valor Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Ações</th>
            </tr>
          </thead>
          <tbody>
            {arquivos.map((arquivo) => (
              <tr key={arquivo.id} data-testid={`historico-cnab-${arquivo.id}`} className="border-b">
                <td className="p-3">
                  <span
                    className={`inline-flex items-center rounded px-2 py-0.5 text-xs font-medium ${
                      arquivo.tipo_arquivo === 'Remessa'
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {arquivo.tipo_arquivo || '—'}
                  </span>
                </td>
                <td className="p-3">{arquivo.banco_nome || '—'}</td>
                <td className="p-3">{arquivo.numero_arquivo ?? '—'}</td>
                <td className="p-3 text-sm">{formatarDataCNAB(arquivo.data_geracao)}</td>
                <td className="p-3">{arquivo.quantidade_titulos ?? 0}</td>
                <td className="p-3 font-bold">{formatarBRLCNAB(arquivo.valor_total)}</td>
                <td className="p-3">
                  <span className="inline-flex items-center rounded border px-2 py-0.5 text-xs">
                    {arquivo.status || '—'}
                  </span>
                </td>
                <td className="p-3">
                  <button
                    type="button"
                    data-testid={`btn-baixar-cnab-${arquivo.id}`}
                    data-action="Financeiro.Remessa.baixar"
                    disabled={!podeBaixar || !arquivo.conteudo_arquivo}
                    onClick={() => {
                      if (!podeBaixar || !arquivo.conteudo_arquivo) return;
                      const blob = new Blob([arquivo.conteudo_arquivo], { type: 'text/plain;charset=utf-8' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = arquivo.arquivo_nome || 'arquivo.cnab';
                      a.click();
                      setTimeout(() => URL.revokeObjectURL(url), 5000);
                    }}
                    className="inline-flex items-center rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <Download className="w-4 h-4 mr-1" />
                    Baixar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {arquivos.length === 0 && (
          <div className="text-center py-12 text-slate-500">
            <FileText className="w-16 h-16 mx-auto mb-4 opacity-30" />
            <p>Nenhum arquivo processado ainda</p>
          </div>
        )}
      </div>
    </section>
  );
}
