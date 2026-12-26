const doisDigitos = (valor) => String(valor).padStart(2, '0');

export function separarDataHoraLocal(valor) {
  if (!valor) return { data: '', hora: '' };
  const instante = new Date(valor);
  if (!Number.isFinite(instante.getTime())) return { data: '', hora: '' };
  return {
    data: `${instante.getFullYear()}-${doisDigitos(instante.getMonth() + 1)}-${doisDigitos(instante.getDate())}`,
    hora: `${doisDigitos(instante.getHours())}:${doisDigitos(instante.getMinutes())}`,
  };
}

export function dataHoraEditada(data, hora, original, horaPadrao) {
  const anterior = separarDataHoraLocal(original);
  if (original && anterior.data && anterior.data === data && anterior.hora === hora) {
    return original;
  }
  return `${data}T${hora || horaPadrao}:00`;
}
