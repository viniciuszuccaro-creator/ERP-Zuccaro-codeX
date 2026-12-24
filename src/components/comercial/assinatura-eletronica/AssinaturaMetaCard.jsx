import React from 'react';
import { Card } from '@/components/ui/card';
import { Clock, User, MapPin, Shield, Smartphone, Monitor } from 'lucide-react';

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
 * Card que exibe os metadados da assinatura (data/hora em SP, dispositivo, IP, hash).
 */
export default function AssinaturaMetaCard({
  dadosAssinatura = {},
  documentoId,
  dataReferencia,
}) {
  return (
    <Card className="p-4 bg-slate-50" data-testid="assinatura-meta-card">
      <p className="font-semibold mb-3 text-sm">
        Dados da Assinatura (registrados automaticamente):
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-slate-500" />
          <div>
            <p className="text-slate-500">Data/Hora</p>
            <p className="font-semibold" data-testid="meta-data-hora">
              {formatarDataHoraSP(dataReferencia)}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {dadosAssinatura.dispositivo === 'Mobile' ? (
            <Smartphone className="w-4 h-4 text-slate-500" />
          ) : (
            <Monitor className="w-4 h-4 text-slate-500" />
          )}
          <div>
            <p className="text-slate-500">Dispositivo</p>
            <p className="font-semibold">{dadosAssinatura.dispositivo || 'Desktop'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <User className="w-4 h-4 text-slate-500" />
          <div>
            <p className="text-slate-500">Navegador</p>
            <p className="font-semibold">{dadosAssinatura.navegador || '-'}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-slate-500" />
          <div>
            <p className="text-slate-500">IP</p>
            <p className="font-semibold" data-testid="meta-ip">
              {dadosAssinatura.ip_address || 'Registrado no servidor'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 sm:col-span-2">
          <Shield className="w-4 h-4 text-slate-500" />
          <div>
            <p className="text-slate-500">Hash SHA-256</p>
            <p className="font-mono text-xs" data-testid="meta-hash">
              {documentoId ? `${String(documentoId).substring(0, 16)}...` : 'Pendente'}
            </p>
          </div>
        </div>
      </div>
    </Card>
  );
}
