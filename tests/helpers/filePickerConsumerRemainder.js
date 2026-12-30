import assert from 'node:assert/strict';

const consumerEdits = {
  "src/components/comercial/CorteDobraIATab.jsx": [
    [
      "import React, { useState } from 'react';\nimport { FilePickerButton } from '@/components/ui/file-picker-button';\nimport { base44 } from '@/api/base44Client';",
      "import React, { useState } from 'react';\nimport { base44 } from '@/api/base44Client';"
    ],
    [
      "          <CardContent>\n            <FilePickerButton accept=\".pdf,.dwg,.dxf\" onChange={handleUploadIA}\n              disabled={processandoIA} className=\"w-full bg-purple-600 hover:bg-purple-700\">\n              {processandoIA ? (\n                <>\n                  <span className=\"animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2\" aria-hidden />\n                  Processando IA...\n                </>\n              ) : (\n                <>\n                  <Upload className=\"w-4 h-4 mr-2\" aria-hidden />\n                  Selecionar Arquivo (IA Automática)\n                </>\n              )}\n            </FilePickerButton>\n            <p className=\"text-xs text-purple-700 mt-2 text-center\">\n",
      "          <CardContent>\n            <input\n              type=\"file\"\n              accept=\".pdf,.dwg,.dxf\"\n              onChange={handleUploadIA}\n              className=\"hidden\"\n              id=\"upload-ia\"\n              disabled={processandoIA}\n            />\n            <label htmlFor=\"upload-ia\">\n              <Button asChild className=\"w-full bg-purple-600 hover:bg-purple-700\" disabled={processandoIA}>\n                <span>\n                  {processandoIA ? (\n                    <>\n                      <div className=\"animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2\" />\n                      Processando IA...\n                    </>\n                  ) : (\n                    <>\n                      <Upload className=\"w-4 h-4 mr-2\" />\n                      Selecionar Arquivo (IA Automática)\n                    </>\n                  )}\n                </span>\n              </Button>\n            </label>\n            <p className=\"text-xs text-purple-700 mt-2 text-center\">\n"
    ]
  ],
  "src/components/fiscal/ImportarXMLNFe.jsx": [
    [
      "import React, { useState } from 'react';\nimport { FilePickerButton } from '@/components/ui/file-picker-button';\nimport { base44 } from '@/api/base44Client';",
      "import React, { useState } from 'react';\nimport { base44 } from '@/api/base44Client';"
    ],
    [
      "            \n            <FilePickerButton accept=\".xml\" onChange={handleFileUpload}\n              disabled={processando || !contextoValido || !canImportarXML} className=\"bg-blue-600 hover:bg-blue-700\">\n              {processando ? (\n                <>\n                  <span className=\"animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2\" aria-hidden />\n                  Processando XML...\n                </>\n              ) : (\n                <>\n                  <FileText className=\"w-4 h-4 mr-2\" aria-hidden />\n                  Selecionar Arquivo XML\n                </>\n              )}\n            </FilePickerButton>\n\n",
      "            \n            <input\n              type=\"file\"\n              accept=\".xml\"\n              onChange={handleFileUpload}\n              className=\"hidden\"\n              id=\"xml-upload\"\n              disabled={processando || !contextoValido || !canImportarXML}\n            />\n            <label htmlFor=\"xml-upload\">\n              <Button asChild disabled={processando || !contextoValido || !canImportarXML} className=\"bg-blue-600 hover:bg-blue-700\">\n                <span>\n                  {processando ? (\n                    <>\n                      <div className=\"animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2\" />\n                      Processando XML...\n                    </>\n                  ) : (\n                    <>\n                      <FileText className=\"w-4 h-4 mr-2\" />\n                      Selecionar Arquivo XML\n                    </>\n                  )}\n                </span>\n              </Button>\n            </label>\n\n"
    ]
  ]
};

export function filePickerConsumerRemainder(file, text) {
  for (const [current, previous] of consumerEdits[file] || []) {
    assert.equal(text.split(current).length, 2, 'Exact file picker change');
    text = text.replace(current, () => previous);
  }
  return text;
}
