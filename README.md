# 🛰️ Starlink Checkout — Sistema de Pagamento via PIX

Sistema completo de checkout para 3 produtos Starlink com integração à API FreePay Brasil e webhook de confirmação de pagamentos.

---

## 📦 Estrutura do Projeto

```
starlink-checkout/
├── server.js              # Servidor Express (importa rotas de API)
├── .env                   # Configurações e chaves de API
├── package.json
├── public/
│   ├── index.html         # Página de seleção de produtos
│   ├── checkout-g2.html   # Checkout Starlink G2 (R$ 699,90)
│   ├── checkout-mini.html # Checkout Starlink Mini (R$ 599,90)
│   └── checkout-g3case.html # Checkout Starlink G3 + Case (R$ 899,90)
├── api/
│   ├── routes.js          # Rotas de API para criar PIX e consultar transações
│   ├── webhook.js         # Endpoint de webhook para receber notificações
│   └── create-pix.js      # Handler original de referência (compatibilidade)
└── webhooks/
    ├── payments.log       # Log de todos os pagamentos recebidos
    └── {id}.json          # JSON completo de cada transação
```

---

## ⚙️ Configuração

### 1. Instalar dependências
```bash
npm install
```

### 2. Configurar as chaves da FreePay Brasil

Edite o arquivo `.env` com suas credenciais:

```env
PORT=3000
FREEPAY_PUBLIC_KEY=sua_public_key_aqui
FREEPAY_SECRET_KEY=sua_secret_key_aqui
FREEPAY_POSTBACK_URL=https://seu-dominio.com/webhook/payment
```

> **Onde encontrar as chaves:** Acesse o painel FreePay Brasil → Configurações → Credenciais API

### 3. Iniciar o servidor
```bash
node server.js
```

O servidor iniciará em `http://localhost:3000`

---

## 🌐 Páginas Disponíveis

| Página | URL | Produto | Preço |
|--------|-----|---------|-------|
| Seleção | `/` | Todos os produtos | — |
| Checkout G2 | `/checkout-g2.html` | Starlink G2 | R$ 699,90 |
| Checkout Mini | `/checkout-mini.html` | Starlink Mini | R$ 599,90 |
| Checkout G3+Case | `/checkout-g3case.html` | Starlink G3 + Case | R$ 899,90 |

---

## 📁 Arquivos de API

### `api/routes.js`
Contém as rotas de API para pagamentos:

- **`POST /api/create-pix`** — Cria uma transação PIX na FreePay Brasil
- **`GET /api/transaction/:id`** — Consulta o status de uma transação

### `api/webhook.js`
Contém os endpoints de webhook:

- **`POST /webhook/payment`** — Recebe notificações da FreePay Brasil
- **`GET /webhook/logs`** — Lista os últimos pagamentos recebidos

### `api/create-pix.js`
Handler original de referência para compatibilidade com sistemas legados.

---

## 🔗 Endpoints da API

### `POST /api/create-pix`
Cria uma transação PIX na FreePay Brasil.

**Body:**
```json
{
  "amount": 69990,
  "customer": {
    "name": "João Silva",
    "email": "joao@email.com",
    "phone": "(11) 99999-9999",
    "document": "123.456.789-01"
  },
  "items": [{ "name": "Starlink G2", "quantity": 1, "unit_price": 69990 }],
  "shipping": {
    "street": "Av. Paulista",
    "street_number": "1000",
    "zip_code": "01310-000",
    "neighborhood": "Bela Vista",
    "city": "São Paulo",
    "state": "SP"
  },
  "metadata": { "product": "starlink-g2" }
}
```

**Resposta de sucesso (200):**
```json
{
  "data": {
    "transactionId": "abc123",
    "status": "PENDING",
    "pixCode": "00020126...",
    "pixQrCodeUrl": "https://..."
  }
}
```

**Resposta de erro:**
```json
{
  "error": "Chaves FreePay não configuradas. Edite o arquivo .env"
}
```

---

### `GET /api/transaction/:id`
Consulta o status de uma transação.

**Exemplo:**
```bash
curl http://localhost:3000/api/transaction/abc123
```

**Resposta:**
```json
{
  "data": {
    "id": "abc123",
    "status": "PAID",
    "amount": 69990,
    "paymentMethod": "pix"
  }
}
```

---

### `POST /webhook/payment`
Endpoint para receber notificações da FreePay Brasil.

**Configure esta URL no painel FreePay ou no `.env` como `FREEPAY_POSTBACK_URL`.**

**Payload recebido:**
```json
{
  "Id": "abc123",
  "Status": "PAID",
  "Amount": 699.90,
  "PaymentMethod": "pix",
  "PaidAt": "2025-11-05T21:19:42"
}
```

**Status possíveis:**
| Status | Significado |
|--------|-------------|
| `PENDING` | Aguardando pagamento |
| `PAID` | Pagamento confirmado ✅ |
| `EXPIRED` | PIX expirado |
| `REFUSED` | Transação recusada |
| `REFUNDED` | Estornado |

**Resposta esperada:**
```json
{
  "received": true,
  "status": "PAID"
}
```

---

### `GET /webhook/logs`
Lista os últimos pagamentos recebidos via webhook.

**Exemplo:**
```bash
curl http://localhost:3000/webhook/logs
```

**Resposta:**
```json
{
  "logs": [
    "2026-03-30T14:21:28.141Z | ID: abc123 | Status: PAID | Amount: R$699.9 | Method: pix",
    "2026-03-30T14:20:15.000Z | ID: xyz789 | Status: PENDING | Amount: R$599.9 | Method: pix"
  ]
}
```

---

## 📋 Funcionalidades

- ✅ **3 páginas de checkout** independentes para cada produto
- ✅ **Formulário completo** com nome, CPF, e-mail, telefone e endereço de entrega
- ✅ **Máscaras automáticas** para CPF, telefone e CEP
- ✅ **Busca de CEP** automática via ViaCEP
- ✅ **Validação de campos** antes do envio
- ✅ **Geração de QR Code PIX** com imagem e código copia-e-cola
- ✅ **Contagem regressiva** de 30 minutos para expiração
- ✅ **Polling automático** a cada 5 segundos para verificar pagamento
- ✅ **Tela de sucesso** ao confirmar pagamento
- ✅ **Webhook** para receber notificações da FreePay
- ✅ **Log de pagamentos** em arquivo e JSON individual por transação
- ✅ **Design responsivo** para mobile e desktop
- ✅ **Arquivos de API organizados** em pasta separada

---

## 🚀 Deploy em Produção

Para colocar em produção, você precisará de:

1. Um servidor com Node.js (VPS, Heroku, Railway, etc.)
2. Domínio com HTTPS (obrigatório para webhook)
3. Configurar `FREEPAY_POSTBACK_URL` com a URL pública do servidor

Exemplo com PM2:
```bash
npm install -g pm2
pm2 start server.js --name starlink-checkout
pm2 save
```

---

## 🔒 Segurança

- As chaves de API ficam apenas no servidor (arquivo `.env`)
- O frontend nunca acessa a API FreePay diretamente
- Todas as requisições passam pelo backend Node.js
- Nunca commite o arquivo `.env` no Git
- Logs de pagamento são salvos localmente para auditoria

---

## 📞 Suporte

Documentação FreePay Brasil: https://freepaybrasil.readme.io

---

## 📝 Exemplo de Integração com Banco de Dados

Para salvar os pedidos no banco de dados, edite o arquivo `api/webhook.js` na seção `case 'PAID'`:

```javascript
case 'PAID':
  console.log(`✅ PAGAMENTO CONFIRMADO - Transação: ${payload.Id}`);
  
  // Exemplo com MongoDB
  const order = await Order.create({
    transactionId: payload.Id,
    amount: payload.Amount,
    status: 'paid',
    paidAt: new Date(payload.PaidAt),
    customer: { /* dados do cliente */ }
  });
  
  // Enviar e-mail de confirmação
  await sendConfirmationEmail(order);
  
  // Gerar boleto de entrega
  await generateShippingLabel(order);
  
  break;
```
