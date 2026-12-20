# Continuação da migração Base44 → Supabase

Projeto Supabase: AVKI (`qsneiuzrwrvaenpevcvm`)
Branch de trabalho: `migration/supabase-no-base44`

## Estado confirmado

- O banco remoto contém as tabelas `profiles`, `ebooks`, `ebook_files`, `purchases` e `reading_progress`.
- As tabelas estavam vazias na última leitura de validação.
- O bucket privado `ebook-files` existe.
- RLS está habilitado nas cinco tabelas.
- As funções `handle_new_user`, `is_admin` e `owns_ebook` foram movidas para o esquema não exposto `private`; as políticas foram atualizadas para chamá-las.
- A verificação de segurança retornou zero alertas.
- O histórico remoto de migrações registra `20261220003346_harden_security_definer_functions`.
- Tipos TypeScript foram gerados em `src/types/supabase.ts`.

## Variáveis de ambiente

Copie `.env.example` para `.env.local` e preencha a chave publicável no seu ambiente local e no Vercel. Nunca use chave secreta ou service_role no frontend.

Dashboard de chaves: https://supabase.com/dashboard/project/qsneiuzrwrvaenpevcvm/settings/api-keys

## Sincronização do histórico (pendente)

O comando oficial `supabase db pull --yes --remote` ainda precisa ser executado por alguém com Supabase CLI autenticada e vinculada ao projeto. O conector MCP não oferece o equivalente seguro a esse comando de introspecção/registro de baseline. Não foi criado um baseline fictício nem aplicada a migração inicial do repositório ao banco existente.

No terminal, a partir da raiz do repositório:

```bash
npm install
npx supabase login
npx supabase link --project-ref qsneiuzrwrvaenpevcvm
npx supabase db pull --yes --remote
```

Depois, confira o arquivo criado em `supabase/migrations` antes de commitá-lo nesta branch.

## Próxima etapa de código

O app ainda usa Base44 em autenticação, middlewares, funções de servidor, Stripe e arquivos. Não remova `@base44/sdk` nem o plugin Vite antes de substituir e testar esses fluxos. A dependência `@supabase/supabase-js` ainda não foi adicionada porque não foi possível regenerar `package-lock.json` sem executar npm.

## Segurança e produção

- A chave publicável pode ficar no frontend; service_role e Stripe secrets devem ficar somente no ambiente server-side.
- A pasta `private` não deve ser exposta pela API REST.
- Não migrar pagamentos, autenticação ou arquivos até concluir testes de ponta a ponta.
- O site publicado permanece apontando para a configuração atual; esta branch não foi promovida para produção.
