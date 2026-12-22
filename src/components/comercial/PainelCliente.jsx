import React from 'react';
import { formatCentral360Money } from '@/components/comercial/centralCliente360Money';

const CAMPOS_CLIENTE = [
  { key: 'nome_fantasia', label: 'Nome fantasia', tipo: 'texto' },
  { key: 'razao_social', label: 'Razão social', tipo: 'texto' },
  { key: 'cpf', label: 'CPF', tipo: 'texto' },
  { key: 'cnpj', label: 'CNPJ', tipo: 'texto' },
  { key: 'email', label: 'E-mail', tipo: 'texto' },
  { key: 'telefone', label: 'Telefone', tipo: 'texto' },
  { key: 'celular', label: 'Celular', tipo: 'texto' },
  { key: 'whatsapp', label: 'WhatsApp', tipo: 'texto' },
  { key: 'status', label: 'Situação', tipo: 'texto' },
  { key: 'limite_credito', label: 'Limite de crédito', tipo: 'moeda' },
  { key: 'credito_disponivel', label: 'Crédito disponível', tipo: 'moeda' },
];

const parseNumeroOpcional = (valor) => {
  if (valor === null || valor === undefined || typeof valor === 'boolean') return NaN;
  if (typeof valor === 'string' && valor.trim() === '') return NaN;
  const num = Number(valor);
  return Number.isFinite(num) ? num : NaN;
};

const textoValido = (valor) => {
  if (valor === null || valor === undefined || typeof valor === 'boolean') return null;
  const texto = String(valor).trim();
  return texto !== '' ? texto : null;
};

function clientePertenceAoContexto(
  cliente,
  { groupId, empresaId, clienteIdEsperado, negociacao = null }
) {
  if (!groupId || !empresaId || !clienteIdEsperado) return false;
  if (!cliente || typeof cliente !== 'object' || !cliente.id) return false;
  if (String(cliente.id) !== String(clienteIdEsperado)) {
    return false;
  }
  if (cliente.group_id && String(cliente.group_id) !== String(groupId)) {
    return false;
  }
  if (cliente.empresa_id && String(cliente.empresa_id) !== String(empresaId)) {
    const compartilhadas = Array.isArray(cliente.empresas_compartilhadas_ids)
      ? cliente.empresas_compartilhadas_ids.map(String)
      : [];
    if (!compartilhadas.includes(String(empresaId))) {
      return false;
    }
  }
  if (negociacao && typeof negociacao === 'object') {
    const reg =
      negociacao.registro && typeof negociacao.registro === 'object'
        ? negociacao.registro
        : null;
    const negGroup =
      negociacao.group_id ?? negociacao.groupId ?? reg?.group_id ?? reg?.groupId;
    const negEmp =
      negociacao.empresa_id ?? negociacao.empresaId ?? reg?.empresa_id ?? reg?.empresaId;
    if (negGroup && String(negGroup) !== String(groupId)) return false;
    if (negEmp && String(negEmp) !== String(empresaId)) return false;
  }
  return true;
}

/**
 * Painel lateral de Cliente 360 na Central 360 (Base44).
 * Fail-closed em RBAC (`permitido !== true` e `podeFinanceiro !== true`),
 * valida vínculo ao contexto canônico (grupo/empresa/cliente) e preserva zero numérico.
 *
 * @param {object} [props]
 * @param {object|null} [props.cliente]
 * @param {object|null} [props.negociacao]
 * @param {object|null} [props.empresaAtual]
 * @param {object|null} [props.grupoAtual]
 * @param {boolean} [props.permitido=false]
 * @param {boolean} [props.podeFinanceiro=false]
 */
export default function PainelCliente({
  cliente = null,
  negociacao = null,
  empresaAtual = null,
  grupoAtual = null,
  permitido = false,
  podeFinanceiro = false,
} = {}) {
  if (permitido !== true) {
    return (
      <section
        data-testid="painel-cliente-bloqueado"
        className="w-full rounded-md border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600"
      >
        Sem permissão de leitura no módulo Comercial/Cadastros.
      </section>
    );
  }

  const groupId = grupoAtual?.id || null;
  const empresaId = empresaAtual?.id || null;
  const clienteIdEsperado =
    negociacao?.cliente_id || negociacao?.registro?.cliente_id || null;

  if (!groupId || !empresaId) {
    return (
      <section
        data-testid="painel-cliente-contexto-incompleto"
        className="w-full rounded-md border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800"
      >
        Contexto incompleto (grupo e empresa) — selecione uma empresa para exibir o cliente.
      </section>
    );
  }

  if (!cliente) {
    return (
      <section
        data-testid="painel-cliente-vazio"
        className="w-full rounded-md border border-sky-200 bg-sky-50/40 p-3 text-[11px] text-slate-600"
      >
        Cliente não localizado no cadastro para esta negociação.
      </section>
    );
  }

  if (
    !clientePertenceAoContexto(cliente, {
      groupId,
      empresaId,
      clienteIdEsperado,
      negociacao,
    })
  ) {
    return (
      <section
        data-testid="painel-cliente-divergente"
        className="w-full rounded-md border border-amber-200 bg-amber-50 p-3 text-[11px] text-amber-800"
      >
        Cadastro do cliente não corresponde ao contexto vigente (grupo, empresa ou negociação).
      </section>
    );
  }

  const linhas = CAMPOS_CLIENTE.reduce((acc, campo) => {
    if (campo.tipo === 'moeda') {
      if (podeFinanceiro !== true) return acc;
      const raw = cliente[campo.key];
      if (raw === null || raw === undefined) return acc;
      const num = parseNumeroOpcional(raw);
      acc.push({
        key: campo.key,
        label: campo.label,
        valor: Number.isFinite(num) ? formatCentral360Money(num) : '—',
      });
      return acc;
    }

    const txt = textoValido(cliente[campo.key]);
    if (txt !== null) {
      acc.push({
        key: campo.key,
        label: campo.label,
        valor: txt,
      });
    }
    return acc;
  }, []);

  const linhasExibidas =
    linhas.length > 0
      ? linhas
      : [{ key: 'nome', label: 'Nome', valor: textoValido(cliente.nome) || '—' }];

  return (
    <section
      data-testid="painel-cliente"
      aria-label="Dados cadastrais do cliente"
      className="w-full space-y-2.5 rounded-md border border-sky-200 bg-sky-50/40 p-2.5"
    >
      <div className="w-full divide-y divide-slate-100 rounded-md border border-sky-200/80 bg-white">
        <dl className="divide-y divide-slate-100">
          {linhasExibidas.map((item) => (
            <div
              key={item.key}
              data-testid={`painel-cliente-campo-${item.key}`}
              className="flex items-start justify-between gap-3 px-3 py-2 text-xs"
            >
              <dt className="text-slate-500">{item.label}</dt>
              <dd className="text-right font-medium tabular-nums text-slate-800">{item.valor}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p className="text-[11px] leading-relaxed text-slate-500">
        Cadastro único do grupo. Obras, endereços e contatos adicionais são mantidos em Cadastros
        Gerais.
      </p>
    </section>
  );
}
