// Diálogo de envio da proposta ao cliente (recuperado do Base44: EnviarPropostaDialog.jsx + useEnvioProposta).
// Suporta WhatsApp ou E-mail, seleção entre múltiplos contatos do cliente e agendamento de follow-up no CRM.
// Reutiliza formatCentral360Money; controles acessíveis por teclado e tema azul-claro.
import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, Loader2, Mail, MessageCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { formatCentral360Money } from './centralCliente360Money';

const contatoPorTipo = (cliente, tipos) => {
  const lista = Array.isArray(cliente?.contatos) ? cliente.contatos : [];
  const achado = lista.find((c) => tipos.includes(String(c?.tipo || '').toLowerCase()));
  return achado?.valor || '';
};

export const whatsappDoCliente = (cliente) =>
  contatoPorTipo(cliente, ['whatsapp']) || cliente?.whatsapp || cliente?.celular || cliente?.telefone || '';

export const emailDoCliente = (cliente) =>
  contatoPorTipo(cliente, ['e-mail', 'email']) || cliente?.email || '';

const dataCurtaSP = (valor) => {
  if (!valor) return '—';
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    const [a, m, d] = valor.split('-');
    return `${d}/${m}/${a}`;
  }
  const d = new Date(valor);
  return Number.isNaN(d.getTime()) ? String(valor) : d.toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
};

export function montarMensagemProposta(negociacao = {}, contexto = '') {
  const primeiroNome = String(negociacao?.cliente_nome || '').trim().split(/\s+/)[0] || 'tudo bem';
  const itens = (Array.isArray(negociacao?.itens) ? negociacao.itens : []).slice(0, 12).map((item, i) =>
    `${i + 1}. ${item.descricao} — ${item.quantidade} ${item.unidade || 'UN'} × ${formatCentral360Money(item.valor_unitario || 0)} = ${formatCentral360Money(item.valor_total || 0)}`
  );
  return [
    `*Proposta ${negociacao?.numero || ''}*${contexto ? ` — ${contexto}` : ''}`,
    '',
    `Olá, ${primeiroNome}!`,
    'Segue nossa proposta comercial:',
    ...itens,
    '',
    `Total: *${formatCentral360Money(negociacao?.totais?.total || 0)}*`,
    `Condição de pagamento: ${negociacao?.condicao_pagamento || '—'}`,
    `Prazo de entrega: ${negociacao?.prazo || '—'}`,
    `Validade da proposta: ${dataCurtaSP(negociacao?.validade)}`,
    '',
    'Qualquer dúvida estou à disposição para ajustar a proposta.',
  ].join('\n');
}

export function montarAssuntoProposta(negociacao = {}, contexto = '') {
  return `Proposta ${negociacao?.numero || ''}${contexto ? ` — ${contexto}` : ''}`.trim();
}

export default function EnviarPropostaDialog({
  aberto = false,
  onOpenChange,
  negociacao = null,
  cliente = null,
  contexto = '',
  dataFollowUpPadrao = '',
  enviando = false,
  onEnviar,
}) {
  const [canal, setCanal] = useState('whatsapp');
  const [destinatario, setDestinatario] = useState('');
  const [assunto, setAssunto] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [followUpAtivo, setFollowUpAtivo] = useState(true);
  const [followUpData, setFollowUpData] = useState(dataFollowUpPadrao);
  const [followUpAcao, setFollowUpAcao] = useState('');

  const mensagemPadrao = useMemo(
    () => (negociacao ? montarMensagemProposta(negociacao, contexto) : ''),
    [negociacao, contexto]
  );

  const contatosDoCanal = useMemo(() => {
    const tipos = canal === 'whatsapp' ? /whatsapp|celular|telefone/i : /e-?mail/i;
    const lista = (Array.isArray(cliente?.contatos) ? cliente.contatos : [])
      .filter((contato) => contato?.valor && tipos.test(String(contato.tipo || '')));
    const padrao = canal === 'whatsapp'
      ? (cliente?.whatsapp || cliente?.celular || cliente?.telefone || '')
      : (cliente?.email || negociacao?.registro?.cliente_email || '');
    const completos = padrao ? [{ nome: 'Contato principal', tipo: canal, valor: padrao }, ...lista] : [...lista];
    return completos.filter((contato, indice, array) =>
      array.findIndex((outro) => outro.valor === contato.valor) === indice);
  }, [cliente, canal, negociacao]);

  useEffect(() => {
    if (!aberto || !negociacao) return;
    const whats = whatsappDoCliente(cliente);
    const email = emailDoCliente(cliente) || negociacao.registro?.cliente_email || '';
    const canalInicial = whats || !email ? 'whatsapp' : 'email';
    setCanal(canalInicial);
    setDestinatario(canalInicial === 'whatsapp' ? whats : email);
    setAssunto(montarAssuntoProposta(negociacao, contexto));
    setMensagem(mensagemPadrao);
    setFollowUpAtivo(true);
    setFollowUpData(dataFollowUpPadrao);
    setFollowUpAcao(`Cobrar retorno da proposta ${negociacao.numero || ''}`.trim());
  }, [aberto, negociacao, cliente, contexto, dataFollowUpPadrao, mensagemPadrao]);

  const trocarCanal = (novoCanal) => {
    setCanal(novoCanal);
    if (novoCanal === 'email') {
      setDestinatario(emailDoCliente(cliente) || negociacao?.registro?.cliente_email || '');
    } else {
      setDestinatario(whatsappDoCliente(cliente));
    }
  };

  const confirmar = async () => {
    if (enviando || !destinatario.trim()) return;
    const ok = await onEnviar?.({
      canal,
      destinatario: destinatario.trim(),
      mensagem,
      assunto,
      followUpAtivo,
      followUpData,
      followUpAcao,
    });
    if (ok) onOpenChange?.(false);
  };

  return (
    <Dialog open={Boolean(aberto)} onOpenChange={(v) => { if (!enviando) onOpenChange?.(v); }}>
      <DialogContent
        className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto border-sky-200 bg-white"
        data-testid="enviar-proposta-dialog"
      >
        <DialogHeader>
          <DialogTitle className="text-slate-900">Enviar proposta {negociacao?.numero || ''}</DialogTitle>
          <DialogDescription className="text-slate-600">
            O cliente recebe a proposta com itens, totais, condição e validade. O follow-up entra na agenda comercial.
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            data-testid="enviar-canal-whatsapp"
            aria-pressed={canal === 'whatsapp'}
            onClick={() => trocarCanal('whatsapp')}
            className={`flex items-center gap-2 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              canal === 'whatsapp' ? 'border-emerald-600 bg-emerald-50' : 'border-sky-200 hover:bg-sky-50'
            }`}
          >
            <MessageCircle className="w-4 h-4 text-emerald-600" aria-hidden />
            <span className="text-sm font-semibold text-slate-800">WhatsApp</span>
          </button>
          <button
            type="button"
            data-testid="enviar-canal-email"
            aria-pressed={canal === 'email'}
            onClick={() => trocarCanal('email')}
            className={`flex items-center gap-2 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
              canal === 'email' ? 'border-sky-600 bg-sky-50' : 'border-sky-200 hover:bg-sky-50'
            }`}
          >
            <Mail className="w-4 h-4 text-sky-600" aria-hidden />
            <span className="text-sm font-semibold text-slate-800">E-mail</span>
          </button>
        </div>

        {contatosDoCanal.length > 1 && (
          <div className="space-y-1.5">
            <label htmlFor="proposta-contato-select" className="block text-xs font-medium text-slate-700">
              Contato de envio
            </label>
            <select
              id="proposta-contato-select"
              value={destinatario}
              onChange={(e) => setDestinatario(e.target.value)}
              className="w-full rounded-md border border-sky-200 bg-white px-2.5 py-2 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              {!contatosDoCanal.some((c) => c.valor === destinatario) && destinatario && (
                <option value={destinatario}>{destinatario}</option>
              )}
              {contatosDoCanal.map((contato, indice) => (
                <option key={`${contato.valor}-${indice}`} value={contato.valor}>
                  {contato.nome ? `${contato.nome} — ` : ''}{contato.valor}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1.5">
            <label htmlFor="proposta-destinatario" className="block text-xs font-medium text-slate-700">
              {canal === 'whatsapp' ? 'WhatsApp do cliente *' : 'E-mail do cliente *'}
            </label>
            <input
              id="proposta-destinatario"
              data-testid="enviar-destinatario"
              value={destinatario}
              onChange={(e) => setDestinatario(e.target.value)}
              placeholder={canal === 'whatsapp' ? '(00) 00000-0000' : 'cliente@empresa.com.br'}
              className="w-full h-9 rounded-md border border-sky-200 px-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
          </div>
          {canal === 'email' && (
            <div className="space-y-1.5">
              <label htmlFor="proposta-assunto" className="block text-xs font-medium text-slate-700">
                Assunto
              </label>
              <input
                id="proposta-assunto"
                data-testid="enviar-assunto"
                value={assunto}
                onChange={(e) => setAssunto(e.target.value)}
                className="w-full h-9 rounded-md border border-sky-200 px-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
              />
            </div>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="proposta-mensagem" className="block text-xs font-medium text-slate-700">
            Mensagem
          </label>
          <textarea
            id="proposta-mensagem"
            data-testid="enviar-mensagem"
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            rows={8}
            className="w-full rounded-md border border-sky-200 p-2.5 text-xs font-mono leading-relaxed text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          />
        </div>

        <div className="rounded-lg border border-sky-200 bg-sky-50/40 p-2.5 space-y-2">
          <div className="flex items-center gap-2">
            <input
              id="proposta-followup-ativo"
              type="checkbox"
              checked={followUpAtivo}
              onChange={(e) => setFollowUpAtivo(e.target.checked)}
              className="h-4 w-4 rounded border-sky-300 text-sky-600 accent-sky-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            />
            <label htmlFor="proposta-followup-ativo" className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
              <CalendarClock className="w-3.5 h-3.5 text-amber-500" aria-hidden />
              Agendar follow-up no CRM
            </label>
          </div>
          {followUpAtivo && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <label htmlFor="proposta-followup-data" className="block text-xs font-medium text-slate-700">
                  Data do retorno
                </label>
                <input
                  id="proposta-followup-data"
                  type="date"
                  value={followUpData}
                  onChange={(e) => setFollowUpData(e.target.value)}
                  className="w-full h-9 rounded-md border border-sky-200 bg-white px-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="proposta-followup-acao" className="block text-xs font-medium text-slate-700">
                  Próxima ação
                </label>
                <input
                  id="proposta-followup-acao"
                  value={followUpAcao}
                  onChange={(e) => setFollowUpAcao(e.target.value)}
                  className="w-full h-9 rounded-md border border-sky-200 bg-white px-2.5 text-sm text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
                />
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <button
            type="button"
            disabled={Boolean(enviando)}
            onClick={() => onOpenChange?.(false)}
            className="inline-flex h-9 items-center justify-center rounded-md border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="enviar-proposta-confirmar"
            onClick={confirmar}
            disabled={Boolean(enviando || !destinatario.trim())}
            className="inline-flex h-9 items-center justify-center rounded-md bg-sky-600 px-3 text-xs font-medium text-white hover:bg-sky-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {enviando && <Loader2 className="w-4 h-4 mr-1 animate-spin" aria-hidden />}
            Enviar proposta
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
