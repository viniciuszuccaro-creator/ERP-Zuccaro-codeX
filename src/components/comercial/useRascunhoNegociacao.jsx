// Recuperação da edição da mesa na Central 360 (recuperado do Base44: useRascunhoNegociacao.jsx).
// Reutiliza o cache existente (useIndexedDBCache) com isolamento por usuário/grupo/empresa;
// nunca confirma nem fecha vendas offline.
import { useEffect, useMemo, useRef, useState } from 'react';
import { idbDelete, idbGet, idbSet } from '@/components/lib/useIndexedDBCache';
import {
  RASCUNHO_TTL_MS,
  chaveRascunhoEscopo,
  montarSnapshotRascunho,
  validarRascunhoRecuperado,
} from './centralRascunhoNegociacao';

export default function useRascunhoNegociacao({
  userId = null,
  groupId = null,
  empresaId = null,
  negociacaoChave = null,
  habilitado = false,
  sujo = false,
  itens = [],
  dados = {},
  versao = null,
} = {
  userId: null,
  groupId: null,
  empresaId: null,
  negociacaoChave: null,
  habilitado: false,
  sujo: false,
  itens: [],
  dados: {},
  versao: null,
}) {
  const chave = useMemo(
    () => chaveRascunhoEscopo({ userId, groupId, empresaId, negociacaoChave }),
    [userId, groupId, empresaId, negociacaoChave]
  );
  const [pronto, setPronto] = useState(null);
  const [pendente, setPendente] = useState(null);
  const [conflitoVersao, setConflitoVersao] = useState(false);
  const [estado, setEstado] = useState('');
  const ignorar = useRef(false);
  const gravado = useRef(false);

  useEffect(() => {
    if (!habilitado || !chave) {
      setPronto(null);
      setPendente(null);
      setConflitoVersao(false);
      return undefined;
    }
    let ativo = true;
    setPronto(null);
    setPendente(null);
    setConflitoVersao(false);
    idbGet(chave).then((salvo) => {
      if (!ativo) return;
      const check = validarRascunhoRecuperado(salvo, {
        userId, groupId, empresaId, negociacaoChave, versaoAtual: versao,
      });
      if (check.valido) {
        setPendente(salvo);
        setConflitoVersao(check.conflitoVersao);
      }
      setPronto(chave);
    }).catch(() => {
      if (ativo) setPronto(chave);
    });
    return () => { ativo = false; };
  }, [chave, habilitado, userId, groupId, empresaId, negociacaoChave, versao]);

  useEffect(() => {
    if (!habilitado || !chave || pronto !== chave || pendente || !sujo) return undefined;
    let ativo = true;
    ignorar.current = false;
    gravado.current = false;
    const snapshot = montarSnapshotRascunho({
      userId, groupId, empresaId, negociacaoChave, itens, dados, versao,
    });
    const salvar = async () => {
      if (ignorar.current) return;
      const ok = await idbSet(chave, snapshot, RASCUNHO_TTL_MS);
      if (ok) gravado.current = true;
      if (ativo) {
        setEstado(ok
          ? 'Rascunho local salvo, ainda não sincronizado'
          : 'Não foi possível guardar o rascunho neste dispositivo');
      }
    };
    setEstado('Guardando rascunho local…');
    const timer = setTimeout(salvar, 600);
    const guardarAoSair = () => { void salvar(); };
    window.addEventListener('pagehide', guardarAoSair);
    return () => {
      ativo = false;
      clearTimeout(timer);
      window.removeEventListener('pagehide', guardarAoSair);
      if (!ignorar.current && !gravado.current) void idbSet(chave, snapshot, RASCUNHO_TTL_MS);
    };
  }, [chave, habilitado, pronto, pendente, sujo, userId, groupId, empresaId, negociacaoChave, itens, dados, versao]);

  const limpar = async () => {
    ignorar.current = true;
    const ok = chave ? await idbDelete(chave) : false;
    setPendente(null);
    setConflitoVersao(false);
    setEstado(ok ? '' : 'Não foi possível remover o rascunho local');
  };

  return {
    pendente,
    conflitoVersao,
    estado,
    carregando: Boolean(habilitado && chave && pronto !== chave),
    recuperar: () => setPendente(null),
    limpar,
  };
}
