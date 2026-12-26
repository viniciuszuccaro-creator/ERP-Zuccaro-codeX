export function estadoLeituraPainel({ data, isSuccess, isError, isLoading }, limite) {
  if (isLoading) return 'carregando';
  if (isError || !isSuccess || !Array.isArray(data)) return 'indisponivel';
  return data.length > limite ? 'amostra' : 'completa';
}
