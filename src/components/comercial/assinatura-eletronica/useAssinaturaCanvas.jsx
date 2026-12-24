import { useState, useRef, useCallback, useEffect } from 'react';

/**
 * Hook que encapsula toda a lógica de canvas para assinatura eletrônica.
 */
export function useAssinaturaCanvas() {
  const canvasRef = useRef(null);
  const timerRef = useRef(null);
  const [desenhando, setDesenhando] = useState(false);
  const [assinaturaVazia, setAssinaturaVazia] = useState(true);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const inicializarCanvas = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.strokeStyle = '#000000';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }, 100);
  }, []);

  const iniciarDesenho = useCallback((e) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setDesenhando(true);
    const rect = canvas.getBoundingClientRect();
    let x = 0;
    let y = 0;
    if (e.type === 'mousedown') {
      x = e.clientX - rect.left;
      y = e.clientY - rect.top;
    } else if (e.type === 'touchstart' && e.touches?.[0]) {
      x = e.touches[0].clientX - rect.left;
      y = e.touches[0].clientY - rect.top;
    }
    if (rect.width > 0 && rect.height > 0) {
      x *= canvas.width / rect.width;
      y *= canvas.height / rect.height;
    }
    ctx.beginPath();
    ctx.moveTo(x, y);
  }, []);

  const desenhar = useCallback(
    (e) => {
      if (!desenhando) return;
      if (e.cancelable) e.preventDefault();
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const rect = canvas.getBoundingClientRect();
      let x = 0;
      let y = 0;
      if (e.type === 'mousemove') {
        x = e.clientX - rect.left;
        y = e.clientY - rect.top;
      } else if (e.type === 'touchmove' && e.touches?.[0]) {
        x = e.touches[0].clientX - rect.left;
        y = e.touches[0].clientY - rect.top;
      }
      if (rect.width > 0 && rect.height > 0) {
        x *= canvas.width / rect.width;
        y *= canvas.height / rect.height;
      }
      ctx.lineTo(x, y);
      ctx.stroke();
      setAssinaturaVazia(false);
    },
    [desenhando]
  );

  const pararDesenho = useCallback(() => {
    setDesenhando(false);
  }, []);

  const limparAssinatura = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    setAssinaturaVazia(true);
  }, []);

  const obterAssinaturaBase64 = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || assinaturaVazia) return null;
    return canvas.toDataURL('image/png');
  }, [assinaturaVazia]);

  return {
    canvasRef,
    assinaturaVazia,
    inicializarCanvas,
    iniciarDesenho,
    desenhar,
    pararDesenho,
    limparAssinatura,
    obterAssinaturaBase64,
  };
}

export default useAssinaturaCanvas;
