# Migração Web → Expo (Android e iOS)

## Objetivo

Criar um aplicativo móvel para Android e iOS sem substituir nem interromper o site atual. Todo o trabalho móvel acontece em `mobile/` e nesta branch de migração; a aplicação web e suas configurações permanecem na raiz.

## Estado inicial verificado

- Aplicação web: React 19, Vite, TanStack Start/Router e Tailwind.
- Serviços: Base44 SDK para dados/autenticação; Stripe para checkout e webhook.
- Rotas identificadas: loja/catálogo, detalhes do e-book, login, cadastro, MFA, recuperação de senha, biblioteca, leitura por e-book, conta, administração e sucesso da compra.
- Entidades Base44 identificadas: Ebook, EbookFile, Purchase e progresso de leitura.
- O repositório não contém os PDFs nem as capas locais; os arquivos são referenciados por URLs externas/Base44.
- A versão web deve continuar funcionando e sendo publicada independentemente do app.

## Estratégia

Migração incremental, sem reescrita total:

1. Criar um projeto Expo independente em `mobile/`, com Expo Router e TypeScript.
2. Criar uma camada de API móvel para falar com serviços HTTPS existentes. Não importar diretamente módulos web, código de servidor, DOM, cookies ou SDKs exclusivos do navegador.
3. Primeiro disponibilizar uma casca móvel funcional e validar navegação/autenticação em ambiente de teste.
4. Migrar as telas em ordem de valor:
   - Loja e detalhes de e-books.
   - Login, cadastro, recuperação de senha e MFA.
   - Biblioteca e leitor de PDF.
   - Conta e progresso de leitura.
   - Administração (acesso restrito).
5. Usar componentes DOM do Expo somente como ponte temporária para telas web compatíveis. Preferir componentes nativos nas telas de navegação, formulários, listas e leitor.
6. Manter a aplicação web como produto separado; nenhuma rota web será removida nesta migração.

## Inventário de telas e serviços

| Módulo web | Estratégia móvel inicial | Observações |
| --- | --- | --- |
| Loja e catálogo | Nativizar | Consumir catálogo por API; preservar pesquisa e categorias. |
| Detalhes do e-book | Nativizar | Capas por URL; detalhes e preço vêm do serviço. |
| Login/cadastro | Nativizar | Validar fluxo Base44 e armazenamento seguro de sessão. |
| MFA/recuperação | Nativizar | Reproduzir fluxos e estados do provedor, sem expor tokens. |
| Biblioteca | Nativizar | Exigir sessão e autorização por compra. |
| Leitor PDF | Nativizar | Obter acesso autorizado ao arquivo; não embutir PDFs privados no app. |
| Conta/progresso | Nativizar | Sincronizar progresso por API autenticada. |
| Administração | Nativizar depois | Exigir papel/permissão administrativa validada no servidor. |
| Webhook Stripe | Manter no servidor | Nunca executar webhook ou guardar segredo Stripe no app. |

## Pontos que precisam ser confirmados antes da integração

- URL de produção do app Base44 e endpoints públicos/autenticados disponíveis para clientes móveis.
- Mecanismo oficialmente suportado pelo Base44 para autenticação móvel, renovação de sessão e logout.
- Como serão emitidas URLs temporárias/autorizadas para PDFs privados.
- Política comercial para vendas de conteúdo digital dentro do app: as regras da Apple e do Google podem exigir faturamento nativo (In-App Purchase / Play Billing), dependendo do fluxo, região e enquadramento. O Stripe atual não deve ser simplesmente copiado para compras digitais dentro do app.
- Identificadores finais do app, ícones, conta Expo/EAS e contas de publicação Apple/Google.

## Critérios de aceite

- Site atual compila e continua publicado sem alterações funcionais causadas pela migração.
- App Expo inicia em Android e iOS.
- Navegação, autenticação, autorização de compras e leitura são testadas em dispositivos/simuladores.
- Nenhuma chave privada, token ou segredo é incluído no bundle móvel ou no Git.
- Fluxos de compra seguem as políticas atuais das lojas antes de produção.

## Próxima execução técnica

Gerar o scaffold Expo atualizado dentro de `mobile/` com `create-expo-app` (template padrão com Expo Router), instalar dependências usando `npx expo install`, executar `npx expo-doctor` e iniciar a primeira tela nativa. A geração/instalação de dependências e os testes de build precisam ser executados em ambiente Node/Expo; não devem ser simulados por commits de arquivos de configuração.
