// Política pura e transporte simulado para Hub + Copiloto (sem tocar HubAtendimento.jsx).
// Garante isolamento por (groupId, empresaId, clienteId), desambiguação de homônimos,
// vínculo estrito de destinatário, revogação, descarte de resposta tardia,
// aprovação vinculada ao texto atual do rascunho e transbordo humano com contexto.

import { buildEscalarParaHub, digitsOnly } from '../lib/atendimentoConversaPolicy.js';

const txt = (v) => String(v ?? '').trim();

/** Assinatura determinística do texto atual do rascunho. */
export function assinaturaTextoRascunho(texto = '') {
  const norm = String(texto ?? '').replace(/\r\n/g, '\n').trim();
  let hash = 2166136261;
  for (let i = 0; i < norm.length; i += 1) {
    hash ^= norm.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `${norm.length}:${(hash >>> 0).toString(16)}`;
}

/**
 * Resolve cliente sem ambiguidade: homônimos com o mesmo nome exigem cliente_id explícito.
 * @param {Array<any>} clientes
 * @param {{ clienteId?: string|null, nome?: string, empresaId?: string|null, groupId?: string|null }} criterio
 */
export function resolverClienteSemHomonio(clientes = [], { clienteId = null, nome = '', empresaId = null, groupId = null } = {}) {
  const lista = (Array.isArray(clientes) ? clientes : []).filter((c) => {
    if (groupId && c?.group_id && c.group_id !== groupId) return false;
    if (empresaId && c?.empresa_id && c.empresa_id !== empresaId) {
      const comp = Array.isArray(c.empresas_compartilhadas_ids) && c.empresas_compartilhadas_ids.includes(empresaId);
      if (!comp) return false;
    }
    return true;
  });

  if (txt(clienteId)) {
    const exato = lista.find((c) => txt(c?.id) === txt(clienteId));
    if (!exato) return { ok: false, motivo: 'Cliente não encontrado no escopo atual.', cliente: null, candidatos: [] };
    return { ok: true, motivo: null, cliente: exato, candidatos: [exato] };
  }

  const alvo = txt(nome).toLowerCase();
  if (!alvo) return { ok: false, motivo: 'Informe cliente_id ou nome para identificar.', cliente: null, candidatos: [] };
  const candidatos = lista.filter((c) => [c?.nome, c?.razao_social, c?.nome_fantasia].some((n) => txt(n).toLowerCase() === alvo));
  if (candidatos.length > 1) {
    return { ok: false, motivo: 'Homônimos encontrados: selecione o cliente pelo ID.', cliente: null, candidatos };
  }
  if (candidatos.length === 0) {
    return { ok: false, motivo: 'Nenhum cliente localizado no escopo.', cliente: null, candidatos: [] };
  }
  return { ok: true, motivo: null, cliente: candidatos[0], candidatos };
}

export function validarDestinatarioCliente({ cliente = null, destinatario = null, canal = 'WhatsApp', empresaId = null } = {}) {
  if (!cliente?.id || !txt(empresaId)) return { ok: false, motivo: 'Cliente e empresa obrigatórios para validar destinatário.' };
  if (cliente.empresa_id && cliente.empresa_id !== empresaId) {
    const comp = Array.isArray(cliente.empresas_compartilhadas_ids) && cliente.empresas_compartilhadas_ids.includes(empresaId);
    if (!comp) return { ok: false, motivo: 'Cliente pertence a outra empresa.' };
  }
  const destId = txt(destinatario?.cliente_id);
  if (destId && destId !== txt(cliente.id)) {
    return { ok: false, motivo: 'Destinatário pertence a outro cliente.' };
  }
  const contatoDest = canal === 'Email' ? txt(destinatario?.destino).toLowerCase() : digitsOnly(destinatario?.destino);
  if (!contatoDest) return { ok: false, motivo: 'Destinatário sem contato válido.' };
  const permitidos = canal === 'Email'
    ? [txt(cliente.email).toLowerCase()].filter(Boolean)
    : [cliente.whatsapp, cliente.celular, cliente.telefone, cliente.fone].map(digitsOnly).filter(Boolean);
  if (!permitidos.includes(contatoDest)) {
    return { ok: false, motivo: 'Destinatário não confere com os contatos oficiais do cliente.' };
  }
  return { ok: true, motivo: null };
}

/** Cria gerenciador de sessão Hub + Copiloto com proteção contra troca de contexto, revogação e resposta tardia. */
export function criarSessaoHubCopiloto({ groupId = null, empresaId = null, cliente = null, destinatario = null, canal = 'WhatsApp' } = {}) {
  let estado = {
    seq: 1,
    groupId,
    empresaId,
    cliente,
    destinatario,
    canal,
    rascunho: '',
    aprovacao: null, // { assinatura, operadorId, revogada }
    revogado: false,
    ultimoDescarte: null,
  };

  const invalidarPorMudancaContexto = () => {
    estado.seq += 1;
    estado.aprovacao = null;
    estado.revogado = false;
  };

  return {
    getEstado: () => ({ ...estado, aprovacao: estado.aprovacao ? { ...estado.aprovacao } : null }),

    trocarEmpresa({ groupId: g, empresaId: e }) {
      estado.groupId = g ?? estado.groupId;
      estado.empresaId = e ?? null;
      estado.cliente = null;
      estado.destinatario = null;
      estado.rascunho = '';
      invalidarPorMudancaContexto();
    },

    trocarCliente({ cliente: novoCliente, destinatario: novoDest = null }) {
      estado.cliente = novoCliente || null;
      estado.destinatario = novoDest || null;
      invalidarPorMudancaContexto();
    },

    atualizarRascunho(novoTexto) {
      estado.rascunho = String(novoTexto ?? '');
      // Aprovação só vale se assinatura bater com o texto atual; não limpa histórico mas exige reaprovação.
    },

    aprovarRascunho({ operadorId = '' } = { operadorId: '' }) {
      if (!txt(operadorId)) throw new Error('Operador obrigatório para aprovar rascunho.');
      if (!txt(estado.rascunho)) throw new Error('Rascunho vazio não pode ser aprovado.');
      estado.revogado = false;
      estado.aprovacao = {
        assinatura: assinaturaTextoRascunho(estado.rascunho),
        operadorId: txt(operadorId),
        revogada: false,
      };
      return { ...estado.aprovacao };
    },

    revogarAprovacao() {
      estado.revogado = true;
      if (estado.aprovacao) estado.aprovacao.revogada = true;
    },

    aprovadoParaTextoAtual() {
      if (estado.revogado || !estado.aprovacao || estado.aprovacao.revogada) return false;
      return estado.aprovacao.assinatura === assinaturaTextoRascunho(estado.rascunho);
    },

    /** Aplica resposta assíncrona de copiloto somente se o seq/contexto ainda for o atual. */
    aplicarRespostaSimulada({ seq, groupId: g, empresaId: e, clienteId, texto }) {
      const atual = seq === estado.seq
        && g === estado.groupId
        && e === estado.empresaId
        && txt(clienteId) === txt(estado.cliente?.id)
        && !estado.revogado;
      if (!atual) {
        estado.ultimoDescarte = { motivo: 'resposta_tardia_ou_contexto_alterado', seq, clienteId };
        return { aplicada: false, stale: true };
      }
      estado.rascunho = String(texto ?? '');
      return { aplicada: true, stale: false };
    },

    podeEnviar() {
      if (!txt(estado.empresaId) || !estado.cliente?.id) return { ok: false, motivo: 'Empresa ou cliente ausente.' };
      if (estado.revogado) return { ok: false, motivo: 'Aprovação revogada.' };
      if (!this.aprovadoParaTextoAtual()) return { ok: false, motivo: 'Rascunho alterado ou sem aprovação para o texto atual.' };
      return validarDestinatarioCliente({
        cliente: estado.cliente,
        destinatario: estado.destinatario,
        canal: estado.canal,
        empresaId: estado.empresaId,
      });
    },

    /** Executa envio por transporte simulado; revalida após a resposta contra revogação/troca durante o voo. */
    async enviarComTransporteSimulado(transporteFn) {
      const gate = this.podeEnviar();
      if (!gate.ok) return { enviado: false, motivo: gate.motivo };
      const snap = {
        seq: estado.seq,
        groupId: estado.groupId,
        empresaId: estado.empresaId,
        clienteId: estado.cliente.id,
        destinatario: estado.destinatario?.destino,
        texto: estado.rascunho,
        assinatura: assinaturaTextoRascunho(estado.rascunho),
      };
      const resp = await transporteFn(snap);
      const aindaValido = snap.seq === estado.seq
        && !estado.revogado
        && this.aprovadoParaTextoAtual()
        && snap.assinatura === assinaturaTextoRascunho(estado.rascunho);
      if (!aindaValido) {
        estado.ultimoDescarte = { motivo: 'revogado_ou_alterado_em_voo', seq: snap.seq };
        return { enviado: false, stale: true, motivo: 'Contexto alterado ou revogado durante o envio.' };
      }
      return { enviado: true, stale: false, resposta: resp, snapshot: snap };
    },

    /** Transfere para atendimento humano reutilizando buildEscalarParaHub com contexto validado. */
    transferirParaHumano({ motivo = '', documentoNumero = '', sessaoId = '' } = {}) {
      if (!txt(estado.empresaId) || !estado.cliente?.id) {
        throw new Error('Empresa e cliente obrigatórios para transferir ao atendimento humano.');
      }
      const resumo = [txt(motivo), documentoNumero ? `Doc: ${documentoNumero}` : '', estado.rascunho ? `Rascunho: ${txt(estado.rascunho)}` : '']
        .filter(Boolean)
        .join(' · ');
      return buildEscalarParaHub({
        sessaoId,
        empresaId: estado.empresaId,
        groupId: estado.groupId,
        canal: estado.canal,
        cliente: estado.cliente,
        mensagem: resumo,
      });
    },
  };
}
