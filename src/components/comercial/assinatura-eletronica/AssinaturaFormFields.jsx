import React from 'react';
import { isCpfValido, isEmailValidoOpcional } from './useAssinaturaData';

/**
 * Campos do formulário de dados do assinante (nome, CPF, email, cargo).
 */
export default function AssinaturaFormFields({
  dadosAssinatura = {},
  setDadosAssinatura,
}) {
  const update = (field) => (e) =>
    setDadosAssinatura?.((prev) => ({ ...prev, [field]: e.target.value }));

  const cpfInformado = String(dadosAssinatura.cpf || '').trim();
  const cpfInvalido = cpfInformado.length > 0 && !isCpfValido(cpfInformado);
  const emailInformado = String(dadosAssinatura.email || '').trim();
  const emailInvalido = emailInformado.length > 0 && !isEmailValidoOpcional(emailInformado);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4" data-testid="assinatura-form-fields">
      <div>
        <label htmlFor="assinatura-nome" className="block text-sm font-medium text-slate-700">
          Nome Completo *
        </label>
        <input
          id="assinatura-nome"
          type="text"
          data-testid="assinatura-input-nome"
          value={dadosAssinatura.nome_completo || ''}
          onChange={update('nome_completo')}
          required
          className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
        />
      </div>
      <div>
        <label htmlFor="assinatura-cpf" className="block text-sm font-medium text-slate-700">
          CPF *
        </label>
        <input
          id="assinatura-cpf"
          type="text"
          data-testid="assinatura-input-cpf"
          value={dadosAssinatura.cpf || ''}
          onChange={update('cpf')}
          placeholder="000.000.000-00"
          required
          className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
        />
        {cpfInvalido && (
          <p className="text-xs text-red-600 mt-1" data-testid="assinatura-erro-cpf">
            CPF inválido
          </p>
        )}
      </div>
      <div>
        <label htmlFor="assinatura-email" className="block text-sm font-medium text-slate-700">
          E-mail
        </label>
        <input
          id="assinatura-email"
          type="email"
          data-testid="assinatura-input-email"
          value={dadosAssinatura.email || ''}
          onChange={update('email')}
          className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
        />
        {emailInvalido && (
          <p className="text-xs text-red-600 mt-1" data-testid="assinatura-erro-email">
            E-mail inválido
          </p>
        )}
      </div>
      <div>
        <label htmlFor="assinatura-cargo" className="block text-sm font-medium text-slate-700">
          Cargo
        </label>
        <input
          id="assinatura-cargo"
          type="text"
          data-testid="assinatura-input-cargo"
          value={dadosAssinatura.cargo || ''}
          onChange={update('cargo')}
          placeholder="Ex: Diretor"
          className="mt-1 w-full h-10 rounded-md border border-slate-300 bg-white px-3 text-sm"
        />
      </div>
    </div>
  );
}
