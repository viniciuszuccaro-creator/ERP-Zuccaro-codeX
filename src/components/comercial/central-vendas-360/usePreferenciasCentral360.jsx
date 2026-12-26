import { useCallback, useMemo, useState } from 'react';
import { useUser } from '@/components/lib/UserContext';
import { useContextoVisual } from '@/components/lib/useContextoVisual';
import {
  chavePreferencias360,
  lerPreferencias360,
  PREFERENCIAS_PADRAO_360,
  salvarPreferencias360,
} from '../centralPreferencias360.js';

export default function usePreferenciasCentral360() {
  const { user } = useUser();
  const { grupoAtual, empresaAtual } = useContextoVisual();
  const userId = user?.id;
  const groupId = grupoAtual?.id || empresaAtual?.group_id || empresaAtual?.grupo_id;
  const empresaId = empresaAtual?.id;
  const escopo = useMemo(() => ({ userId, groupId, empresaId }), [userId, groupId, empresaId]);
  const chave = chavePreferencias360(escopo);
  const [edicao, setEdicao] = useState(null);
  const preferencias = useMemo(
    () => chave && edicao?.chave === chave ? edicao.dados : lerPreferencias360(escopo),
    [chave, edicao, escopo],
  );

  const persistir = useCallback((proximo) => {
    if (!chave) return;
    const { dados } = salvarPreferencias360(escopo, proximo);
    setEdicao({ chave, dados });
  }, [chave, escopo]);

  return useMemo(() => ({
    larguras: preferencias.larguras,
    ordenacao: preferencias.ordenacao,
    filtros: preferencias.filtros,
    larguraPainel: preferencias.larguraPainel,
    setLargura: (id, px) => persistir({
      ...preferencias,
      larguras: { ...preferencias.larguras, [id]: px },
    }),
    setOrdenacao: (ordenacao) => persistir({ ...preferencias, ordenacao }),
    setFiltro: (campo, valor) => persistir({
      ...preferencias,
      filtros: { ...preferencias.filtros, [campo]: valor },
    }),
    limparFiltros: () => persistir({ ...preferencias, filtros: PREFERENCIAS_PADRAO_360.filtros }),
    setLarguraPainel: (px) => persistir({ ...preferencias, larguraPainel: px }),
  }), [preferencias, persistir]);
}
