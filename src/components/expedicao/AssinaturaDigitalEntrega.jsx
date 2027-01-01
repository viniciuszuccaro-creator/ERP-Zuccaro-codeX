import React, { useState, useRef } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Pen, Eraser, CheckCircle, MapPin, Camera, Upload } from "lucide-react";
import { base44 } from "@/api/base44Client";

/**
 * Componente de Assinatura Digital para Confirmação de Entrega
 */
export default function AssinaturaDigitalEntrega({ onAssinaturaConcluida, isLoading }) {
  const canvasRef = useRef(null);
  const enviandoRef = useRef(false);
  const ativoRef = useRef(false);
  React.useLayoutEffect(() => {
    ativoRef.current = true;
    return () => { ativoRef.current = false; };
  }, []);
  const fotoEnviadaRef = useRef(null);
  const ultimaConfirmacaoRef = useRef(null);
  const [enviando, setEnviando] = useState(false);
  const [erroEnvio, setErroEnvio] = useState("");
  const ponteiroAtivo = useRef(null);
  const [assinado, setAssinado] = useState(false);

  const [dados, setDados] = useState({
    nome_recebedor: "",
    documento_recebedor: "",
    cargo_recebedor: "",
    observacoes_recebimento: "",
    foto_comprovante: null
  });

  const [localizacao, setLocalizacao] = useState(null);
  const [previewFoto, setPreviewFoto] = useState(null);

  // Capturar geolocalização
  React.useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setLocalizacao({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude
          });
        },
        (error) => {
          console.log("Geolocalização não disponível:", error);
        },
        { timeout: 5000 }
      );
    }
  }, []);

  const coordenadas = (canvas, evento) => {
    const rect = canvas.getBoundingClientRect();
    return [
      (evento.clientX - rect.left) * canvas.width / rect.width,
      (evento.clientY - rect.top) * canvas.height / rect.height,
    ];
  };

  const iniciarDesenho = (evento) => {
    if (enviandoRef.current || isLoading || evento.button !== 0 || ponteiroAtivo.current !== null) return;
    const canvas = evento.currentTarget;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    canvas.setPointerCapture(evento.pointerId);
    ponteiroAtivo.current = evento.pointerId;
    const [x, y] = coordenadas(canvas, evento);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const desenhar = (evento) => {
    if (enviandoRef.current || isLoading || ponteiroAtivo.current !== evento.pointerId) return;
    const canvas = evento.currentTarget;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const [x, y] = coordenadas(canvas, evento);
    ctx.lineTo(x, y);
    ctx.stroke();
    setAssinado(true);
  };

  const pararDesenho = (evento) => {
    if (ponteiroAtivo.current === evento.pointerId) ponteiroAtivo.current = null;
  };

  const limparAssinatura = () => {
    if (enviandoRef.current || isLoading) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ponteiro = ponteiroAtivo.current;
    ponteiroAtivo.current = null;
    if (ponteiro !== null && canvas.hasPointerCapture(ponteiro)) {
      canvas.releasePointerCapture(ponteiro);
    }
    canvas.getContext("2d")?.clearRect(0, 0, canvas.width, canvas.height);
    setAssinado(false);
  };

  const fotoSelecionada = dados.foto_comprovante;
  React.useEffect(() => {
    if (!fotoSelecionada) {
      setPreviewFoto(null);
      return;
    }
    const url = URL.createObjectURL(fotoSelecionada);
    setPreviewFoto(url);
    return () => URL.revokeObjectURL(url);
  }, [fotoSelecionada]);

  const handleFotoChange = (e) => {
    if (enviandoRef.current || isLoading) return;
    const file = e.target.files?.[0];
    if (file) setDados((anterior) => ({ ...anterior, foto_comprovante: file }));
  };

  const handleConfirmar = async () => {
    if (!ativoRef.current || enviandoRef.current || isLoading) return;
    if (!dados.nome_recebedor) {
      alert("Informe o nome de quem recebeu");
      return;
    }

    if (!assinado) {
      alert("É necessário assinar");
      return;
    }

    enviandoRef.current = true;
    setEnviando(true);
    setErroEnvio("");
    try {
      const assinaturaBase64 = canvasRef.current.toDataURL();
      const dataHoraAssinatura = new Date().toISOString();
      const arquivoFoto = dados.foto_comprovante;
      let fotoUrl = null;
      if (arquivoFoto) {
        if (fotoEnviadaRef.current?.arquivo !== arquivoFoto) {
          const uploadResult = await base44.integrations.Core.UploadFile({ file: arquivoFoto });
          if (!ativoRef.current) return;
          if (!uploadResult?.file_url) throw new Error("Upload sem confirmação da foto.");
          fotoEnviadaRef.current = { arquivo: arquivoFoto, url: uploadResult.file_url };
        }
        fotoUrl = fotoEnviadaRef.current.url;
      }

      const comprovante = {
        nome_recebedor: dados.nome_recebedor,
        documento_recebedor: dados.documento_recebedor,
        cargo_recebedor: dados.cargo_recebedor,
        observacoes_recebimento: dados.observacoes_recebimento,
        assinatura_base64: assinaturaBase64,
        foto_url: fotoUrl,
        latitude: localizacao?.latitude,
        longitude: localizacao?.longitude,
      };
      const conteudo = JSON.stringify(comprovante);
      if (ultimaConfirmacaoRef.current?.conteudo !== conteudo) {
        ultimaConfirmacaoRef.current = { conteudo, dataHora: dataHoraAssinatura };
      }
      onAssinaturaConcluida({
        ...comprovante,
        data_hora_assinatura: ultimaConfirmacaoRef.current.dataHora,
      });
    } catch {
      if (ativoRef.current) setErroEnvio("Não foi possível preparar o comprovante. Tente novamente.");
    } finally {
      enviandoRef.current = false;
      if (ativoRef.current) setEnviando(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Geolocalização */}
      {localizacao && (
        <Card className="bg-green-50 border-green-200">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <MapPin className="w-5 h-5 text-green-600" />
              <div>
                <p className="text-sm font-semibold text-green-900">Localização capturada</p>
                <p className="text-xs text-green-700">
                  Lat: {localizacao.latitude.toFixed(6)} | Long: {localizacao.longitude.toFixed(6)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Foto */}
      <Card>
        <CardHeader className="bg-blue-50 border-b">
          <CardTitle className="text-sm flex items-center gap-2">
            <Camera className="w-5 h-5 text-blue-600" />
            Foto do Comprovante (opcional)
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          {previewFoto ? (
            <div className="relative">
              <img src={previewFoto} alt="Preview" className="w-full h-64 object-cover rounded border-2" />
              <Button
                type="button"
                variant="destructive"
                size="sm"
                className="absolute top-2 right-2"
                disabled={isLoading || enviando}
                onClick={() => {
                  if (enviandoRef.current || isLoading) return;
                  setDados((anterior) => ({ ...anterior, foto_comprovante: null }));
                }}
              >
                Remover
              </Button>
            </div>
          ) : (
            <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center">
              <input
                type="file"
                id="foto"
                accept="image/*"
                capture="environment"
                onChange={handleFotoChange}
                disabled={isLoading || enviando}
                className="hidden"
              />
              <label htmlFor="foto" className="cursor-pointer">
                <Upload className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                <p className="text-sm text-slate-600">Clique para tirar foto ou fazer upload</p>
              </label>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dados do Recebedor */}
      <Card>
        <CardHeader className="bg-purple-50 border-b">
          <CardTitle className="text-sm">Dados do Recebedor *</CardTitle>
        </CardHeader>
        <CardContent className="p-6 space-y-4">
          <div>
            <Label htmlFor="assinaturadigitale-nome-completo">Nome Completo *</Label>
            <Input id="assinaturadigitale-nome-completo"
              value={dados.nome_recebedor}
              onChange={(e) => setDados({ ...dados, nome_recebedor: e.target.value })}
              required
              className="mt-2"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="assinaturadigitale-cpf-rg-opcional">CPF/RG (opcional)</Label>
              <Input id="assinaturadigitale-cpf-rg-opcional"
                value={dados.documento_recebedor}
                onChange={(e) => setDados({ ...dados, documento_recebedor: e.target.value })}
                className="mt-2"
              />
            </div>
            <div>
              <Label htmlFor="assinaturadigitale-cargo-opcional">Cargo (opcional)</Label>
              <Input id="assinaturadigitale-cargo-opcional"
                value={dados.cargo_recebedor}
                onChange={(e) => setDados({ ...dados, cargo_recebedor: e.target.value })}
                placeholder="Gerente, Porteiro…"
                className="mt-2"
              />
            </div>
          </div>
          <div>
            <Label htmlFor="assinaturadigitale-observacoes">Observações</Label>
            <Textarea id="assinaturadigitale-observacoes"
              value={dados.observacoes_recebimento}
              onChange={(e) => setDados({ ...dados, observacoes_recebimento: e.target.value })}
              rows={2}
              className="mt-2"
            />
          </div>
        </CardContent>
      </Card>

      {/* Assinatura */}
      <Card>
        <CardHeader className="bg-orange-50 border-b">
          <CardTitle className="text-sm flex items-center gap-2">
            <Pen className="w-5 h-5 text-orange-600" />
            Assinatura Digital *
          </CardTitle>
        </CardHeader>
        <CardContent className="p-6">
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={600}
              height={200}
              className="ring-2 ring-slate-300 rounded bg-white cursor-crosshair w-full touch-none"
              onPointerDown={iniciarDesenho}
              onPointerMove={desenhar}
              onPointerUp={pararDesenho}
              onPointerCancel={pararDesenho}
              onLostPointerCapture={pararDesenho}
            />
            {assinado && (
              <Badge className="absolute top-2 right-2 bg-green-600">
                <CheckCircle className="w-3 h-3 mr-1" />
                Assinado
              </Badge>
            )}
          </div>
          <div className="flex gap-2 mt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={limparAssinatura}
              disabled={isLoading || enviando}
            >
              <Eraser className="w-4 h-4 mr-2" />
              Limpar
            </Button>
          </div>
        </CardContent>
      </Card>

      {erroEnvio && <p role="alert" className="text-sm text-red-700">{erroEnvio}</p>}

      {/* Botão Confirmar */}
      <Button
        onClick={handleConfirmar}
        disabled={!dados.nome_recebedor || !assinado || isLoading || enviando}
        className="w-full h-14 text-lg bg-green-600 hover:bg-green-700"
      >
        {isLoading || enviando ? 'Confirmando...' : 'Confirmar Entrega'}
      </Button>
    </div>
  );
}