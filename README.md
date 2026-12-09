# Um Sinal

Leitura de mão por foto, e depois tarô e horóscopo (protótipo). "Todo mundo pede um sinal. Aqui você recebe."

- `npm install` e `npm run dev` para rodar em http://localhost:3000
- `/` landing page; `/leitura` perguntas, foto e validação da palma no navegador (MediaPipe Hands)
- Regras de validação da foto: `src/lib/palm-rules.ts`
- O runtime do MediaPipe fica em `public/mediapipe/wasm`; o modelo é baixado do Google pelo navegador

Próxima etapa: prévia da leitura com IA e pagamento.
