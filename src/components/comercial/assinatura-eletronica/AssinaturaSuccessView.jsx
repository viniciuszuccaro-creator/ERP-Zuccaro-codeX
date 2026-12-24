import React from 'react';
import { Card } from '@/components/ui/card';
import { CheckCircle, Download } from 'lucide-react';

function formatarDataHoraSP(ts) {
  const dt = ts ? new Date(ts) : new Date();
  if (Number.isNaN(dt.getTime())) return 'Data indisponível';
  return new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    dateStyle: 'short',
    timeStyle: 'short',
  }).format(dt);
}

/**
 * Tela de sucesso exibida após a assinatura ser registrada.
 */
export default function AssinaturaSuccessView({
  dadosAssinatura = {},
  onBaixar,
  onConcluir,
  dataReferencia,
}) {
  return (
    <div className="py-12 text-center" data-testid="assinatura-success-view">
      <CheckCircle className="w-20 h-20 text-green-600 mx-auto mb-4" />
      <h3 className="text-2xl font-bold text-green-900 mb-2">Documento Assinado!</h3>
      <p className="text-green-800 mb-6">Sua assinatura foi registrada com sucesso</p>
      <Card className="p-6 max-w-md mx-auto mb-6 text-left">
        <p className="font-semibold mb-3">Detalhes da Assinatura:</p>
        <div className="space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-slate-600">Assinante:</span>
            <strong>{dadosAssinatura.nome_completo || '-'}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">CPF:</span>
            <strong>{dadosAssinatura.cpf || '-'}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Data/Hora:</span>
            <strong data-testid="success-data-hora">{formatarDataHoraSP(dataReferencia)}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">IP:</span>
            <strong>{dadosAssinatura.ip_address || 'Registrado no servidor'}</strong>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-600">Dispositivo:</span>
            <strong>
              {dadosAssinatura.dispositivo || 'Desktop'} - {dadosAssinatura.navegador || '-'}
            </strong>
          </div>
        </div>
      </Card>
      <div className="flex justify-center gap-3">
        <button
          type="button"
          data-testid="btn-baixar-comprovante"
          onClick={onBaixar}
          className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          <Download className="w-4 h-4" />
          Baixar Comprovante
        </button>
        <button
          type="button"
          data-testid="btn-concluir-assinatura"
          onClick={onConcluir}
          className="inline-flex items-center gap-2 rounded-md bg-green-600 hover:bg-green-700 px-4 py-2 text-sm font-medium text-white"
        >
          <CheckCircle className="w-4 h-4" />
          Concluir
        </button>
      </div>
    </div>
  );
}
