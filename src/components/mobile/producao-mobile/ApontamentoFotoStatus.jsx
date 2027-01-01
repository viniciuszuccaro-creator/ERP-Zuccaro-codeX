import React from "react";
import { Camera } from "lucide-react";

export default function ApontamentoFotoStatus() {
  return (
    <p className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900" role="status">
      <Camera className="h-5 w-5 shrink-0" aria-hidden="true" />
      O anexo de fotos está indisponível. Você pode registrar o apontamento sem foto.
    </p>
  );
}
