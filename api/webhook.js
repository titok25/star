/**
 * api/webhook.js
 * Endpoint para receber notificações de pagamento da FreePay Brasil
 */

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// ─── POST /webhook/payment ──────────────────────────────────────────────────
/**
 * Recebe notificações de atualização de transações da FreePay Brasil
 * 
 * Payload esperado:
 * {
 *   "Id": "abc123",
 *   "Status": "PAID|PENDING|EXPIRED|REFUSED|REFUNDED",
 *   "Amount": 699.90,
 *   "PaymentMethod": "pix",
 *   "PaidAt": "2025-11-05T21:19:42",
 *   "PostbackUrl": "https://..."
 * }
 */
router.post('/payment', (req, res) => {
  try {
    const payload = req.body;
    const timestamp = new Date().toISOString();

    console.log(`[webhook] ${timestamp} - Recebido:`, JSON.stringify(payload));

    // Salvar log do webhook
    const logDir = path.join(__dirname, '..', 'webhooks');
    if (!fs.existsSync(logDir)) fs.mkdirSync(logDir, { recursive: true });

    const logFile = path.join(logDir, 'payments.log');
    const logEntry = `${timestamp} | ID: ${payload.Id || 'N/A'} | Status: ${payload.Status || 'N/A'} | Amount: R$${payload.Amount || 0} | Method: ${payload.PaymentMethod || 'N/A'}\n`;
    fs.appendFileSync(logFile, logEntry);

    // Salvar JSON completo para auditoria
    const jsonFile = path.join(logDir, `${payload.Id || Date.now()}.json`);
    fs.writeFileSync(jsonFile, JSON.stringify({ timestamp, ...payload }, null, 2));

    // Processar status
    switch (payload.Status) {
      case 'PAID':
        console.log(`[webhook] ✅ PAGAMENTO CONFIRMADO - Transação: ${payload.Id}, Valor: R$${payload.Amount}`);
        // TODO: Aqui você pode:
        // - Atualizar banco de dados
        // - Enviar e-mail de confirmação
        // - Gerar boleto de entrega
        // - Registrar no sistema de gestão
        break;
      case 'PENDING':
        console.log(`[webhook] ⏳ Aguardando pagamento - Transação: ${payload.Id}`);
        break;
      case 'EXPIRED':
        console.log(`[webhook] ⏰ Transação expirada - Transação: ${payload.Id}`);
        break;
      case 'REFUSED':
        console.log(`[webhook] ❌ Transação recusada - Transação: ${payload.Id}`);
        break;
      case 'REFUNDED':
        console.log(`[webhook] 🔄 Transação estornada - Transação: ${payload.Id}`);
        break;
      default:
        console.log(`[webhook] Status: ${payload.Status} - Transação: ${payload.Id}`);
    }

    return res.status(200).json({ received: true, status: payload.Status });
  } catch (err) {
    console.error('[webhook] Erro:', err);
    return res.status(500).json({ error: 'Erro ao processar webhook' });
  }
});

// ─── GET /webhook/logs ──────────────────────────────────────────────────────
/**
 * Lista os últimos pagamentos recebidos via webhook
 */
router.get('/logs', (req, res) => {
  try {
    const logFile = path.join(__dirname, '..', 'webhooks', 'payments.log');
    if (!fs.existsSync(logFile)) return res.json({ logs: [] });
    const content = fs.readFileSync(logFile, 'utf8');
    const logs = content.trim().split('\n').filter(Boolean).reverse();
    return res.json({ logs });
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao ler logs' });
  }
});

module.exports = router;
