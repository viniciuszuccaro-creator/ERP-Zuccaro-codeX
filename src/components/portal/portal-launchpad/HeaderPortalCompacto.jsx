import React from 'react';
import { UserCircle } from 'lucide-react';

export default function HeaderPortalCompacto({ clienteNome = null, extraContent = null }) {
  const nomeLimpo = typeof clienteNome === 'string' ? clienteNome.trim() : '';

  return (
    <header
      data-testid="header-portal-compacto"
      className="rounded-lg shadow-sm bg-gradient-to-r from-teal-600 to-emerald-600 p-2.5"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-9 h-9 bg-white/20 backdrop-blur-sm rounded-lg flex items-center justify-center">
            <UserCircle className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-bold text-white">Portal do Cliente</h1>
            <p data-testid="portal-subtitulo" className="text-teal-100 text-xs">
              {nomeLimpo ? `Bem-vindo, ${nomeLimpo}` : 'Pedidos, boletos, entregas e documentos'}
            </p>
          </div>
        </div>
        {extraContent}
      </div>
    </header>
  );
}
