# Plano de migração da autenticação Base44 → Supabase

Projeto: AVKI  
Branch: `migration/supabase-no-base44`  
Status: planejamento técnico; nenhuma troca de autenticação foi ativada.

## Objetivo

Substituir a autenticação Base44 por Supabase Auth de forma incremental, mantendo a versão publicada funcionando até a validação completa.

## Situação atual confirmada

- `src/api/base44Client.js` cria o cliente Base44.
- `src/lib/app-params.js` lê parâmetros `VITE_BASE44_*` e recupera o token Base44.
- `src/lib/AuthContext.jsx` consulta `base44.auth.me()`, faz logout e redireciona para o login Base44.
- `@base44/sdk` continua sendo dependência do projeto.
- `@supabase/supabase-js` ainda não está no `package.json`/lockfile.
- O banco Supabase possui a tabela `profiles`; a autenticação do app ainda não foi migrada.

## Etapas de implementação

### 1. Preparar dependências e ambiente

1. Instalar `@supabase/supabase-js` na branch de migração usando npm.
2. Confirmar que `package.json` e `package-lock.json` foram atualizados juntos.
3. Configurar `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` no ambiente local e no projeto Vercel de preview.
4. Manter segredos administrativos apenas no servidor; nunca usar `service_role` em variável `VITE_*`.

### 2. Criar cliente Supabase isolado

- Criar um módulo único para instanciar `createClient`.
- Ativar persistência e renovação automática da sessão no navegador.
- Não importar nem substituir o cliente Base44 nos fluxos existentes ainda.
- Falhar com mensagem clara quando as variáveis públicas estiverem ausentes.

### 3. Implementar autenticação paralela

Criar um adaptador de autenticação Supabase separado, com operações equivalentes às usadas pela interface:

- obter sessão atual;
- obter usuário atual;
- observar mudanças de autenticação;
- iniciar e encerrar sessão;
- tratar sessão ausente sem confundir falha de rede com usuário desconectado.

A interface deve continuar recebendo um formato estável de usuário para reduzir alterações nos componentes.

### 4. Validar o perfil e as permissões

- Confirmar o vínculo entre `auth.users.id` e `public.profiles.id`.
- Verificar criação/atualização do perfil pelo fluxo de cadastro.
- Testar usuário comum e administrador.
- Confirmar que as políticas RLS impedem leitura e alteração de dados de outros usuários.
- Não confiar em papel administrativo informado pelo navegador.

### 5. Testes obrigatórios antes de ativar

- visitante sem sessão;
- cadastro e confirmação de e-mail, se habilitada;
- login válido e inválido;
- recarregar a página com sessão ativa;
- renovar sessão expirada;
- logout;
- acesso direto a rota protegida;
- retorno à rota original depois do login;
- usuário sem perfil;
- usuário comum tentando acessar área administrativa;
- falha de rede/indisponibilidade do Supabase.

### 6. Ativação gradual e reversão

- Ativar Supabase Auth somente na branch de preview.
- Manter Base44 disponível enquanto Stripe, funções de servidor e arquivos ainda dependerem dele.
- Comparar os resultados dos testes antes de mudar o provedor padrão.
- Se houver falha, reverter a alteração da branch; não alterar a produção.
- Remover Base44 somente após todos os fluxos dependentes terem sido migrados e testados.

## Bloqueio atual

A implementação do cliente e do adaptador depende da instalação real do pacote e da atualização correspondente do lockfile. Sem terminal/npm neste ambiente, essa etapa não pode ser executada com segurança. O comando deve ser realizado na raiz do repositório:

```bash
npm install @supabase/supabase-js
```

Depois, conferir e commitar os dois arquivos (`package.json` e `package-lock.json`) na branch de migração. Não executar `npm ci` antes de o lockfile estar sincronizado.

## Critério para considerar a autenticação migrada

A autenticação só estará migrada quando os testes acima passarem no preview e os componentes, middlewares e rotas não dependerem mais do Base44 para identificar ou autorizar usuários. Isso não significa que Stripe, funções de servidor ou armazenamento já estejam migrados.
