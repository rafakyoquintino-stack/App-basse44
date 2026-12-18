# Instruções do projeto

- Preserve a aplicação web existente na raiz; não substitua Vite/TanStack por Expo.
- Todo código do aplicativo móvel deve ficar em `mobile/`.
- Siga `migration-progress.md` antes de migrar qualquer fluxo.
- Para migração de React web para nativo, consulte as Expo Skills oficiais: `expo-web-to-native`, `expo-dom` e `expo-router` no repositório https://github.com/expo/skills.
- Prefira migração incremental e telas nativas; DOM components são uma ponte, não o destino final.
- Não copie SDKs exclusivos de navegador, cookies, módulos `.server.*`, segredos ou webhooks para o bundle móvel.
- Não assuma que autenticação, compras ou acesso a PDFs funcionam em mobile até testar o fluxo real.
- Rode os testes da aplicação web e `npx expo-doctor`/build móvel quando houver ambiente de execução disponível.
