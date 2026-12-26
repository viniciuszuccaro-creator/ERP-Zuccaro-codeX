// Atalhos laterais da Central 360 (recuperado do Base44: AtalhosLateral.jsx).
// Responsivo (barra horizontal no mobile / coluna lateral no desktop), tema azul-claro,
// RBAC fail-closed e suporte opcional para destacar painel em janela / 2º monitor.
import React from 'react';
import { ExternalLink } from 'lucide-react';
import { filtrarAtalhosPermitidos360 } from './centralAtalhos360Config';

export default function AtalhosLateral({
  ativo = null,
  onSelect,
  onDestacarJanela = null,
  hasPermission = null,
  carregandoPermissoes = false,
}) {
  const permitidos = filtrarAtalhosPermitidos360(hasPermission, carregandoPermissoes);

  if (carregandoPermissoes) {
    return (
      <div
        data-testid="atalhos-lateral-carregando"
        className="flex lg:flex-col gap-1 rounded-lg border border-sky-200 bg-white p-1.5 lg:w-[92px] shrink-0 text-[10px] text-slate-500"
      >
        Permissões…
      </div>
    );
  }

  return (
    <nav
      aria-label="Atalhos laterais da Central 360"
      data-testid="atalhos-lateral"
      className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible rounded-lg border border-sky-200 bg-white p-1.5 lg:w-[92px] shrink-0"
    >
      {permitidos.map((atalho) => {
        const Icon = atalho.icon;
        const selecionado = ativo === atalho.id;
        return (
          <div key={atalho.id} className="flex lg:w-full items-stretch gap-0.5 shrink-0">
            <button
              type="button"
              data-atalho-id={atalho.id}
              onClick={() => onSelect?.(selecionado ? null : atalho.id)}
              title={atalho.label}
              aria-pressed={selecionado}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                selecionado
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-700 hover:bg-sky-50 hover:text-sky-900'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden />
              <span>{atalho.label}</span>
            </button>
            {typeof onDestacarJanela === 'function' && (
              <button
                type="button"
                data-destacar-id={atalho.id}
                onClick={() => onDestacarJanela(atalho.id)}
                title={`Abrir ${atalho.label} em janela separada`}
                aria-label={`Abrir ${atalho.label} em janela separada`}
                className="px-1 rounded-md text-slate-400 hover:bg-sky-50 hover:text-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              >
                <ExternalLink className="w-3 h-3" aria-hidden />
              </button>
            )}
          </div>
        );
      })}
      {!permitidos.length && (
        <span data-testid="atalhos-lateral-vazio" className="px-1 py-2 text-[10px] text-slate-500 text-center">
          Sem painéis autorizados
        </span>
      )}
    </nav>
  );
}
