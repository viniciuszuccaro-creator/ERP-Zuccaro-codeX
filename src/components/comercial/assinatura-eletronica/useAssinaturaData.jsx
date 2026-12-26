import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';

export function isCpfValido(cpf) {
  const digits = String(cpf ?? '').replace(/\D/g, '');
  if (digits.length !== 11 || /^(\d)\1{10}$/.test(digits)) return false;
  let soma = 0;
  for (let i = 0; i < 9; i++) soma += Number(digits[i]) * (10 - i);
  let resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  if (resto !== Number(digits[9])) return false;
  soma = 0;
  for (let i = 0; i < 10; i++) soma += Number(digits[i]) * (11 - i);
  resto = (soma * 10) % 11;
  if (resto === 10) resto = 0;
  return resto === Number(digits[10]);
}

export function isEmailValidoOpcional(email) {
  const trimmed = String(email ?? '').trim();
  if (!trimmed) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
}

/**
 * Hook que encapsula o carregamento de usuário e detecção de dispositivo
 * para a assinatura eletrônica (sem fabricar IP aleatório).
 */
export function useAssinaturaData(isOpen) {
  const [currentUser, setCurrentUser] = useState(null);
  const [dadosAssinatura, setDadosAssinatura] = useState({
    nome_completo: '',
    cpf: '',
    email: '',
    cargo: '',
    ip_address: '',
    dispositivo: '',
    navegador: '',
  });

  useEffect(() => {
    if (!isOpen) return undefined;
    let ativo = true;

    const carregarUsuario = async () => {
      try {
        const user = await base44.auth.me();
        if (!ativo || !user) return;
        setCurrentUser(user);
        setDadosAssinatura((prev) => ({
          ...prev,
          nome_completo: prev.nome_completo || user.full_name || '',
          email: prev.email || user.email || '',
        }));
      } catch (error) {
        console.error('Erro ao carregar usuário:', error);
      }
    };

    const userAgent = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const isMobile = /iPhone|iPad|iPod|Android/i.test(userAgent);
    const dispositivo = isMobile ? 'Mobile' : 'Desktop';
    let navegador = 'Desconhecido';
    if (userAgent.includes('Firefox')) navegador = 'Firefox';
    else if (userAgent.includes('SamsungBrowser')) navegador = 'Samsung Internet';
    else if (userAgent.includes('Opera') || userAgent.includes('OPR')) navegador = 'Opera';
    else if (userAgent.includes('Trident')) navegador = 'Internet Explorer';
    else if (userAgent.includes('Edg') || userAgent.includes('Edge')) navegador = 'Edge';
    else if (userAgent.includes('Chrome')) navegador = 'Chrome';
    else if (userAgent.includes('Safari')) navegador = 'Safari';

    setDadosAssinatura((prev) => ({
      ...prev,
      dispositivo,
      navegador,
      ip_address: prev.ip_address || 'Registrado no servidor',
    }));

    carregarUsuario();
    return () => {
      ativo = false;
    };
  }, [isOpen]);

  const dadosValidos =
    Boolean(String(dadosAssinatura.nome_completo || '').trim()) &&
    isCpfValido(dadosAssinatura.cpf) &&
    isEmailValidoOpcional(dadosAssinatura.email);

  return {
    currentUser,
    dadosAssinatura,
    setDadosAssinatura,
    dadosValidos,
  };
}

export default useAssinaturaData;
