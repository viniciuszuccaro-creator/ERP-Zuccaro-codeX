export function formatarDataCadastro(valor) {
  if (valor == null || valor === '') return null;
  const data = new Date(valor);
  if (!Number.isFinite(data.getTime())) return null;

  // Datas civis não representam um instante e não devem mudar com o fuso do navegador.
  if (typeof valor === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
    if (data.toISOString().slice(0, 10) !== valor) return null;
    const [ano, mes, dia] = valor.split('-');
    return `${dia}/${mes}/${ano}`;
  }
  return data.toLocaleDateString('pt-BR');
}
