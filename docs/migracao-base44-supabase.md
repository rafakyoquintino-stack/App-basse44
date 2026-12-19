# Migração do App AVKI: Base44 → Supabase

## Estado desta etapa

Esta branch prepara a migração sem interromper o site publicado. O esquema inicial foi criado em `supabase/migrations/0001_initial_schema.sql`.

**Ainda não foi removido nenhum SDK Base44 do frontend nem alterado o projeto de produção.** O site atual continua dependendo do Base44 até a substituição e validação de todas as rotas e serviços.

## Arquitetura de destino

- Frontend e publicação: Vercel (manter o domínio atual).
- Banco: Supabase PostgreSQL.
- Login e sessões: Supabase Auth.
- PDFs privados: Supabase Storage, bucket privado `ebook-files`.
- Código e histórico: GitHub.
- Pagamentos: manter o provedor atualmente configurado durante a primeira migração; webhooks devem rodar apenas em código servidor seguro.

Não usar MongoDB nem Fly.io nesta arquitetura.

## Dados mapeados

| Base44 | Supabase |
| --- | --- |
| Ebook | `public.ebooks` |
| EbookFile | `public.ebook_files` + bucket privado |
| Purchase | `public.purchases` |
| ReadingProgress | `public.reading_progress` |
| Usuário Base44 | `auth.users` + `public.profiles` |

Os campos `legacy_base44_id` permitem manter a correspondência entre registros antigos e novos durante a importação.

## Passos obrigatórios antes do corte

1. Criar um projeto Supabase e guardar URL e chaves nas variáveis de ambiente da Vercel (nunca no Git).
2. Aplicar `supabase/migrations/0001_initial_schema.sql` no SQL Editor do projeto.
3. Criar/importar usuários e perfis. **Senhas Base44 não devem ser presumidas exportáveis**; se não houver exportação segura de hashes compatíveis, os usuários precisarão definir uma nova senha pelo fluxo de recuperação.
4. Importar os e-books e preservar os IDs antigos em `legacy_base44_id`.
5. Copiar capas e PDFs para o bucket privado; gravar o caminho de cada PDF em `ebook_files.storage_path`.
6. Importar compras mantendo status, valor, moeda, comprador, identificador do provedor e data de pagamento. Não conceder acesso com base apenas em uma URL de retorno; validar o pagamento no provedor.
7. Importar progresso de leitura e validar a relação usuário/e-book.
8. Implementar os serviços do frontend e servidor usando Supabase Auth, PostgreSQL e Storage.
9. Configurar webhooks e segredos no ambiente servidor da Vercel.
10. Testar catálogo, login, recuperação de senha, administração, checkout, confirmação de pagamento, biblioteca e leitura de PDF em preview.
11. Fazer o corte somente após testes e backup; manter rollback disponível.

## Segurança já prevista no esquema

- Catálogo publicado é legível publicamente.
- Escrita de e-books e PDFs é restrita a administradores.
- Compras são legíveis pelo comprador e pelo administrador; criação e confirmação devem ocorrer no servidor.
- Progresso de leitura é isolado por usuário.
- PDFs ficam em bucket privado e a leitura exige compra paga ou papel de administrador.
- O papel `admin` não pode ser alterado pelo próprio usuário no cliente. Depois de criar a conta administrativa, promover o primeiro administrador manualmente no SQL Editor, após confirmar o UUID correto.

## Variáveis esperadas

Frontend:
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

Servidor (somente ambiente seguro da Vercel):
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- Segredos do provedor de pagamento e webhook já utilizado.

Nunca colocar `SUPABASE_SERVICE_ROLE_KEY`, chaves privadas ou segredos de pagamento em variáveis `VITE_*`, no código-fonte ou em commits.

## Limitações conhecidas

- Esta etapa cria a estrutura SQL, mas não migra dados nem arquivos porque não há exportação do Base44 disponível.
- O login antigo não pode ser declarado migrado até confirmar a portabilidade das credenciais; planejar redefinição de senha se necessário.
- Não desligar nem remover o Base44 da produção antes de validar todos os fluxos na nova infraestrutura.
- A migração do código precisa substituir também `@base44/sdk`, `@base44/vite-plugin`, `base44:runtime`, middlewares, server functions e referências de autenticação/arquivos. Remover apenas dependências do `package.json` quebraria o app.
