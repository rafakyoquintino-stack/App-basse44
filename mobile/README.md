# App móvel Expo

Esta pasta será o projeto independente para Android e iOS. A aplicação web da raiz permanece intacta.

## Estado

A migração foi planejada em `../migration-progress.md`. O scaffold executável do Expo ainda precisa ser gerado e validado em ambiente Node/Expo; não declare o app como compilado ou publicado antes dessa validação.

## Scaffold recomendado

A partir da raiz do repositório, gere o template Expo Router atual dentro desta pasta (use o template SDK recomendado pela versão atual do create-expo-app):

```bash
npx create-expo-app@latest mobile --template default
```

Se o assistente pedir confirmação para substituir esta pasta, preserve este README e gere o template em uma pasta temporária; depois mova os arquivos gerados para `mobile/`.

Depois:

```bash
cd mobile
npx expo install
npx expo-doctor
npx expo start
```

## Regras de arquitetura

- Expo Router para rotas móveis.
- TypeScript e componentes React Native para telas nativas.
- Serviços de API em `src/services/`; não importar módulos da aplicação web.
- Segredos somente no servidor. Variáveis `EXPO_PUBLIC_*` são públicas e nunca podem conter chaves privadas.
- A autenticação deve usar o fluxo móvel oficialmente suportado pelo provedor.
- Não processar webhooks Stripe no dispositivo.
- Não liberar PDFs privados sem autorização verificada no servidor.
- A compra de conteúdo digital precisa de uma decisão de conformidade com as políticas da Apple e do Google antes de ativar checkout no app.
- Usar DOM components do Expo como ponte de migração apenas quando necessário; substituir telas prioritárias por experiências nativas.

Consulte `../migration-progress.md` para o inventário e os critérios de aceite.
