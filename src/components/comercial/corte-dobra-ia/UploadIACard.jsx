import React, { useState } from 'react';
import { Upload, Bot, Check, X, AlertCircle } from 'lucide-react';

const EXTENSOES_PERMITIDAS = ['.pdf', '.dwg', '.dxf'];
export const MAX_ARQUIVO_IA_BYTES = 25 * 1024 * 1024;

export function validarArquivoProjetoIA(file) {
  if (!file || typeof file.name !== 'string') {
    return { valido: false, erro: 'Arquivo inválido' };
  }
  const nomeLower = file.name.toLowerCase();
  const extOk = EXTENSOES_PERMITIDAS.some((ext) => nomeLower.endsWith(ext));
  if (!extOk) {
    return { valido: false, erro: 'Formato não permitido. Envie PDF, DWG ou DXF.' };
  }
  if (typeof file.size === 'number' && file.size > MAX_ARQUIVO_IA_BYTES) {
    return { valido: false, erro: 'Arquivo excede o limite de 25 MB.' };
  }
  return { valido: true, erro: null };
}

export function formatarConfiancaIA(valor) {
  const n = Number(valor);
  if (!Number.isFinite(n) || n < 0 || n > 100) return '—';
  return `${Math.round(n)}%`;
}

/**
 * Cartão de upload e prévia de corte e dobra por IA (DWG/DXF/PDF).
 * Fail-closed: sem `podeImportar` explícito, seleção e confirmação ficam bloqueadas.
 */
export default function UploadIACard({
  onUpload,
  processandoIA = false,
  previewPosicoes = null,
  onConfirmar,
  onCancelar,
  podeImportar = false,
}) {
  const [erroArquivo, setErroArquivo] = useState(null);
  const inputDesabilitado = !podeImportar || Boolean(processandoIA);
  const posicoesPreview = Array.isArray(previewPosicoes?.posicoes) ? previewPosicoes.posicoes : [];

  const handleFileChange = (event) => {
    setErroArquivo(null);
    if (!podeImportar || processandoIA) return;
    const file = event?.target?.files?.[0];
    if (!file) return;
    const check = validarArquivoProjetoIA(file);
    if (!check.valido) {
      setErroArquivo(check.erro);
      return;
    }
    onUpload?.(event);
  };

  return (
    <section className="rounded-lg border-2 border-purple-300 bg-purple-50 p-4 space-y-3">
      <h3 className="text-base font-semibold flex items-center gap-2 text-slate-900">
        <Bot className="w-5 h-5 text-purple-600" />
        Upload com IA (DWG/PDF)
      </h3>

      <div>
        <input
          type="file"
          accept=".pdf,.dwg,.dxf"
          onChange={handleFileChange}
          className="hidden"
          id="upload-ia"
          data-testid="input-upload-ia"
          disabled={inputDesabilitado}
        />
        <label
          htmlFor={inputDesabilitado ? undefined : 'upload-ia'}
          data-testid="label-upload-ia"
          aria-disabled={inputDesabilitado}
          className={`w-full inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium text-white ${
            inputDesabilitado
              ? 'bg-purple-400 opacity-50 cursor-not-allowed'
              : 'bg-purple-600 hover:bg-purple-700 cursor-pointer'
          }`}
        >
          {processandoIA ? (
            <>
              <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />
              Processando IA...
            </>
          ) : (
            <>
              <Upload className="w-4 h-4 mr-2" />
              Selecionar Arquivo (IA Automática)
            </>
          )}
        </label>

        <p className="text-xs text-purple-700 mt-2 text-center">
          A IA extrairá automaticamente posições + etapas da obra
        </p>

        {erroArquivo && (
          <p data-testid="erro-upload-ia" className="text-xs text-red-600 mt-2 text-center">
            {erroArquivo}
          </p>
        )}
      </div>

      {previewPosicoes && (
        <div data-testid="preview-ia-card" className="mt-4 border-2 border-amber-400 rounded-lg bg-amber-50 p-3">
          <div className="flex items-center gap-2 mb-2">
            <AlertCircle className="w-4 h-4 text-amber-600" />
            <span className="font-semibold text-sm text-amber-900">Prévia da Importação IA</span>
          </div>
          <div className="text-xs text-amber-800 space-y-1 mb-3">
            <p><strong>Arquivo:</strong> {previewPosicoes.arquivo_nome || '—'}</p>
            <p><strong>Posições detectadas:</strong> <span data-testid="preview-ia-count">{posicoesPreview.length}</span></p>
            <p><strong>Confiança IA:</strong> <span data-testid="preview-ia-confianca">{formatarConfiancaIA(previewPosicoes.confianca)}</span></p>
          </div>
          <div className="max-h-40 overflow-auto rounded border border-amber-200 bg-white mb-3">
            <table className="w-full text-xs">
              <thead className="bg-amber-100 sticky top-0">
                <tr>
                  <th className="p-1.5 text-left">Código</th>
                  <th className="p-1.5 text-left">Bitola</th>
                  <th className="p-1.5 text-left">Formato</th>
                  <th className="p-1.5 text-right">Qtd</th>
                  <th className="p-1.5 text-left">Etapa</th>
                </tr>
              </thead>
              <tbody>
                {posicoesPreview.map((pos, idx) => (
                  <tr key={pos?.codigo ?? idx} className="border-t border-amber-100">
                    <td className="p-1.5">{pos.codigo || '-'}</td>
                    <td className="p-1.5">{pos.bitola ? `${pos.bitola}mm` : '-'}</td>
                    <td className="p-1.5">{pos.formato || '-'}</td>
                    <td className="p-1.5 text-right">
                      {Number.isFinite(Number(pos.quantidade)) && Number(pos.quantidade) >= 0 ? Number(pos.quantidade) : 0}
                    </td>
                    <td className="p-1.5">{pos.etapa_obra_nome || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              data-testid="btn-confirmar-ia"
              disabled={!podeImportar || posicoesPreview.length === 0}
              onClick={podeImportar && posicoesPreview.length > 0 ? onConfirmar : undefined}
              className="flex-1 inline-flex items-center justify-center rounded-md bg-green-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="w-4 h-4 mr-1" />
              Confirmar e Gravar
            </button>
            <button
              type="button"
              data-testid="btn-cancelar-ia"
              onClick={onCancelar}
              className="flex-1 inline-flex items-center justify-center rounded-md border border-red-400 px-3 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
            >
              <X className="w-4 h-4 mr-1" />
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
