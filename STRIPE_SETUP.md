# Configuração do Stripe — Ebook Profissional

O checkout usa Stripe Checkout hospedado, em pagamento único (BRL). O valor e o título são lidos do e-book publicado no catálogo; não é necessário cadastrar manualmente um produto por título no Stripe.

## 1. Configure os segredos no ambiente Base44

No painel do aplicativo Base44, cadastre os seguintes segredos no ambiente do servidor:

- `STRIPE_SECRET_KEY`: chave secreta de teste da conta Stripe (`sk_test_...`).
- `STRIPE_WEBHOOK_SECRET`: segredo de assinatura do endpoint de webhook (`whsec_...`).

Não coloque essas chaves em arquivos `.env` versionados, no frontend, em variáveis `VITE_*` ou em mensagens. O código lê esses valores pelo runtime seguro `base44:runtime`.

## 2. Crie o webhook no Stripe (modo de teste)

No Dashboard Stripe, selecione modo de teste e crie um endpoint apontando para:

```
https://SEU-DOMINIO-PUBLICADO/api/public-routes/stripe-webhook
```

Inscreva o endpoint no evento:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

Copie o segredo de assinatura desse endpoint (`whsec_...`) para `STRIPE_WEBHOOK_SECRET` no Base44. Não use o segredo de um endpoint de produção no ambiente de teste.

## 3. Faça um teste ponta a ponta

1. Publique o app e confirme que o endpoint de webhook responde.
2. Cadastre um e-book publicado com preço em centavos BRL (por exemplo, R$ 29,90 = 2990).
3. Entre com uma conta de teste, abra o e-book e inicie a compra.
4. Conclua o pagamento usando um cartão de teste documentado pelo Stripe.
5. Confirme no Dashboard Stripe que a sessão foi paga e que o webhook foi entregue com sucesso.
6. Confirme que a compra aparece como paga e que o e-book é liberado na biblioteca.
7. Teste cancelamento, tentativa de acesso sem compra e repetição de notificações de webhook.

O retorno para a página de sucesso, sozinho, não libera o e-book: o servidor consulta o Stripe e confere pagamento, moeda e valor antes de atualizar a compra.

## 4. Antes de ativar cobranças reais

- Complete a ativação/verificação da conta Stripe e confira os meios de pagamento habilitados para o Brasil.
- Configure chaves e webhook separados em modo live (`sk_live_...` e `whsec_...`).
- Faça a troca somente depois de validar o fluxo em teste.
- Revise os termos da loja, política de reembolso, privacidade e informações de contato.
- Nunca misture chaves de teste com endpoint ou segredo de produção.
