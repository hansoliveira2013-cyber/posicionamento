# FN Transportes - Painel Logístico

Esta é uma Single Page Application (SPA) desenvolvida em React + TypeScript para importação e análise de planilhas de transporte.

## Logo da Empresa

Para que a logo da **FN Transportes** apareça corretamente no cabeçalho da aplicação:
1. Renomeie o arquivo de imagem da logo para **`logo.png`**.
2. Coloque-o na mesma pasta onde está o arquivo `index.html`.

## Funcionalidades

1. **Upload de Excel**: Processamento local (Client-side) de arquivos `.xlsx`.
2. **Mapeamento Inteligente**: Interface para corrigir colunas caso o Excel não siga o padrão exato.
3. **Cálculo de Status**:
   - 🔴 **Pendente**: Se houver motivo de pendência.
   - 🟡 **Aguardando**: Se chegou (horário preenchido) mas não descarregou.
   - 🔵 **Em rota**: Se tem agenda mas não chegou.
   - 🟢 **Entregue**: Se data de descarga está preenchida.
4. **Edição de Pendências**:
   - Menu dropdown para motivos (Devolução de carga, Sinistro, Perda de janela, Devolução de produto).
   - Campos condicionais para **Devolução de produto** (Nota fiscal e Observação).
5. **Filtros e Busca**: Filtragem por status, motorista e busca textual global.
6. **Exportação**: Gera Excel com os dados filtrados, colunas de status e detalhes de devolução.

## Como Rodar (Desenvolvimento)

Este projeto utiliza React e TypeScript. Você precisará de um ambiente Node.js.

1. Instale as dependências:
   ```bash
   npm install react react-dom xlsx @types/react @types/react-dom
   # Se estiver usando Vite (recomendado)
   npm install -D vite @vitejs/plugin-react typescript
   ```

2. Execute:
   ```bash
   npm run dev
   ```

## Estrutura de Deploy (Zip)

Para gerar a versão final que funciona apenas abrindo o `index.html` (com limitações de módulos ES) ou para hospedar no Firebase/Netlify/Vercel:

1. Execute o build:
   ```bash
   npm run build
   ```
2. A pasta `dist/` conterá o `index.html`, os arquivos JS/CSS e você deve copiar o `logo.png` para lá.
3. Faça upload da pasta `dist` para qualquer host estático.

## Ajustes de Regras de Negócio

Para alterar a lógica de cores ou status, edite o arquivo `services/excelService.ts` na função `calculateStatus`.

Para alterar as colunas obrigatórias, edite `types.ts` na constante `REQUIRED_COLUMNS`.
