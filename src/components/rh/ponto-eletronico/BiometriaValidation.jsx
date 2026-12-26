import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Camera, CheckCircle, Fingerprint, MapPin } from "lucide-react";
import usePermissions from "@/components/lib/usePermissions";

export default function BiometriaValidation({
  videoRef,
  cameraAtiva = false,
  registroPonto = {},
  onAtivarCamera,
  onCapturarFoto,
  onSimularBiometria,
  onCapturarLocalizacao,
  setCameraAtiva,
  podeCriar,
}) {
  const { canCreate, isLoading: permLoading } = usePermissions();
  const allowCriar =
    typeof podeCriar === "boolean"
      ? podeCriar
      : !permLoading && Boolean(canCreate?.("RH"));

  const fotoUrl = registroPonto?.foto_facial_url || "";
  const biometriaValidada = Boolean(registroPonto?.biometria_validada);
  const gpsLat = Number(registroPonto?.localizacao_gps?.latitude || 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Fingerprint className="w-5 h-5" />
          Validação Biométrica
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Câmera facial */}
        <div className="border rounded-lg p-4 bg-slate-50">
          <div className="text-center mb-3">
            <Camera className="w-8 h-8 mx-auto text-slate-600 mb-2" />
            <div className="font-medium">Reconhecimento Facial</div>
            <div className="text-sm text-slate-600">Capture sua foto para validação</div>
          </div>
          {cameraAtiva ? (
            <div className="space-y-3">
              <video ref={videoRef} autoPlay className="w-full rounded border" />
              <div className="flex gap-2">
                <button
                  type="button"
                  data-testid="btn-capturar-foto"
                  disabled={!allowCriar}
                  onClick={onCapturarFoto}
                  className="flex-1 h-9 px-3 rounded-md bg-green-600 hover:bg-green-700 text-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
                >
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Capturar
                </button>
                <button
                  type="button"
                  onClick={() => setCameraAtiva?.(false)}
                  className="h-9 px-3 rounded-md border border-slate-300 bg-white text-sm font-medium"
                >
                  Cancelar
                </button>
              </div>
            </div>
          ) : fotoUrl ? (
            <div className="space-y-3">
              <img src={fotoUrl} alt="Foto facial" className="w-full rounded border" />
              <Badge variant="outline" className="w-full justify-center py-2">
                <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                Foto validada
              </Badge>
            </div>
          ) : (
            <button
              type="button"
              data-testid="btn-ativar-camera"
              disabled={!allowCriar}
              onClick={onAtivarCamera}
              className="w-full h-9 px-3 rounded-md border border-slate-300 bg-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
            >
              <Camera className="w-4 h-4 mr-2" />
              Ativar Câmera
            </button>
          )}
        </div>

        {/* Biometria digital */}
        <div className="border rounded-lg p-4 bg-slate-50">
          <div className="text-center mb-3">
            <Fingerprint className="w-8 h-8 mx-auto text-slate-600 mb-2" />
            <div className="font-medium">Biometria Digital</div>
          </div>
          <button
            type="button"
            data-testid="btn-validar-biometria"
            onClick={onSimularBiometria}
            disabled={!allowCriar || biometriaValidada}
            className={`w-full h-9 px-3 rounded-md text-sm font-medium flex items-center justify-center disabled:opacity-50 ${
              biometriaValidada
                ? "bg-slate-900 text-white"
                : "border border-slate-300 bg-white text-slate-900"
            }`}
          >
            {biometriaValidada ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2" />
                Biometria Validada
              </>
            ) : (
              <>
                <Fingerprint className="w-4 h-4 mr-2" />
                Validar Digital
              </>
            )}
          </button>
        </div>

        {/* GPS */}
        <div className="border rounded-lg p-4 bg-slate-50">
          <div className="text-center mb-3">
            <MapPin className="w-8 h-8 mx-auto text-slate-600 mb-2" />
            <div className="font-medium">Geolocalização</div>
          </div>
          <button
            type="button"
            data-testid="btn-capturar-gps"
            disabled={!allowCriar}
            onClick={onCapturarLocalizacao}
            className="w-full h-9 px-3 rounded-md border border-slate-300 bg-white text-sm font-medium flex items-center justify-center disabled:opacity-50"
          >
            {gpsLat !== 0 ? (
              <>
                <CheckCircle className="w-4 h-4 mr-2 text-green-600" />
                GPS Capturado
              </>
            ) : (
              <>
                <MapPin className="w-4 h-4 mr-2" />
                Capturar Localização
              </>
            )}
          </button>
        </div>
      </CardContent>
    </Card>
  );
}
