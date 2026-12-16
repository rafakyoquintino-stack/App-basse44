# App Ebook — Ebook Profissional

Aplicativo web responsivo para uma livraria digital, com catálogo, área do usuário, biblioteca e leitor de e-books.

## Tecnologias

- React 19
- TanStack Start e TanStack Router
- Vite e Tailwind CSS
- Base44 SDK (dados, autenticação e serviços da plataforma)
- Stripe (fluxo de pagamento implementado no código; requer chaves e configuração)
- Visualizador de PDF no aplicativo

## Módulos no código

- Catálogo de e-books e páginas de detalhes.
- Painel administrativo para cadastro e edição de e-books.
- Biblioteca do usuário e fluxo de compra.
- Leitor de PDF e registro de progresso de leitura.
- Login, cadastro, recuperação de senha e MFA.
- Integração de checkout e endpoint de webhook Stripe.
- Entidades Base44 para e-books, arquivos, compras e progresso de leitura.

## Requisitos e execução local

Use uma versão de Node.js compatível com as dependências do projeto.

```bash
npm ci
npx base44 login
npx base44 link
npx base44 dev
```

Build e verificações:

```bash
npm run build
npm run lint
```

## Configuração necessária

O projeto depende do ambiente Base44 para dados e autenticação. O checkout também depende da configuração das chaves e dos webhooks do Stripe. Configure os segredos nos painéis dos respectivos serviços; nunca adicione tokens, senhas, chaves privadas ou credenciais a arquivos versionados.

A presença dos módulos no código não comprova que os provedores estejam configurados ou que o fluxo esteja validado em produção. Faça testes completos de login, permissões, checkout, confirmação de pagamento, acesso aos PDFs e progresso de leitura antes de liberar vendas reais.

## Estrutura

- `src/routes/`: páginas e endpoints.
- `src/components/admin/`: gerenciamento do catálogo.
- `src/components/book/`: capas e cartões de e-books.
- `src/components/reader/`: leitor de PDF.
- `src/components/auth/`: telas de autenticação.
- `src/lib/`: serviços, autenticação e integração Stripe.
- `base44/entities/`: modelos de dados da aplicação.

## Imagens e arquivos de livros

O diretório exportado não contém imagens locais nem PDFs de e-books. As capas e arquivos que forem armazenados como URLs na Base44 continuam hospedados na origem configurada; este repositório contém o código que os utiliza. PDFs protegidos por direitos autorais não devem ser incluídos sem autorização.

## Publicação

A publicação do app é feita pelo fluxo Base44:

```bash
npx base44 deploy
```

Este repositório público mantém o código-fonte e não substitui a configuração do app e dos segredos no Base44/Stripe.
