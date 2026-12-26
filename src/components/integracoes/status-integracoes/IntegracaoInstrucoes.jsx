import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FileText, DollarSign, MessageCircle } from "lucide-react";

const COLOR_STYLES = {
  blue: {
    box: "bg-blue-50 border-blue-200",
    icon: "text-blue-600",
    title: "text-blue-900",
    text: "text-blue-700",
  },
  green: {
    box: "bg-green-50 border-green-200",
    icon: "text-green-600",
    title: "text-green-900",
    text: "text-green-700",
  },
  emerald: {
    box: "bg-emerald-50 border-emerald-200",
    icon: "text-emerald-600",
    title: "text-emerald-900",
    text: "text-emerald-700",
  },
};

const INSTRUCTIONS = [
  {
    icon: FileText,
    cor: "blue",
    title: "1. NF-e (eNotas.io ou NFe.io)",
    steps: [
      "Crie conta em eNotas.com.br ou NFe.io",
      "Obtenha sua API Key",
      "Configure em: Fiscal → Configurações → Integração NF-e",
      "Faça upload do Certificado Digital A1",
    ],
  },
  {
    icon: DollarSign,
    cor: "green",
    title: "2. Boletos/PIX (Asaas)",
    steps: [
      "Crie conta em Asaas.com",
      "Ative sua conta (necessita CNPJ e documentos)",
      "Obtenha API Key em: Integrações → Sua Chave de API",
      "Configure em: Financeiro → Configurações → Gateway de Pagamento",
    ],
  },
  {
    icon: MessageCircle,
    cor: "emerald",
    title: "3. WhatsApp Business (Evolution API)",
    steps: [
      "Opção 1: Hospede sua própria Evolution API",
      "Opção 2: Use serviço gerenciado (diversos no mercado)",
      "Configure URL e API Key",
      "Escaneie QR Code para conectar seu WhatsApp",
      "Configure em: Integrações → WhatsApp Business",
    ],
  },
];

export default function IntegracaoInstrucoes() {
  return (
    <Card className="border-0 shadow-md w-full">
      <CardHeader className="bg-slate-50 border-b">
        <CardTitle className="text-base">Como Configurar as Integrações</CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <div className="space-y-4">
          {INSTRUCTIONS.map((inst, idx) => {
            const Icon = inst.icon;
            const cls = COLOR_STYLES[inst.cor] || COLOR_STYLES.blue;
            return (
              <div
                key={idx}
                className={`flex items-start gap-3 p-3 rounded-lg border ${cls.box}`}
              >
                <Icon className={`w-5 h-5 ${cls.icon} flex-shrink-0 mt-0`} />
                <div>
                  <p className={`font-semibold ${cls.title}`}>{inst.title}</p>
                  <p className={`text-sm ${cls.text} mt-1`}>
                    {inst.steps.map((s, i) => (
                      <React.Fragment key={i}>
                        • {s}
                        <br />
                      </React.Fragment>
                    ))}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
