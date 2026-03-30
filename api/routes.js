/**
 * api/routes.js
 * Rotas de API para pagamentos PIX via FreePay Brasil
 */

const express = require('express');
const router = express.Router();
const fs = require('fs');
const path = require('path');

// ─── POST /api/create-pix ────────────────────────────────────────────────────
/**
 * Cria uma transação PIX na FreePay Brasil
 * Body: { amount, customer, items, shipping, metadata }
 */
router.post('/create-pix', async (req, res) => {
  try {
    const body = req.body || {};
    console.log('[create-pix] Recebido:', JSON.stringify(body));

    const publicKey = process.env.FREEPAY_PUBLIC_KEY;
    const secretKey = process.env.FREEPAY_SECRET_KEY;

    if (!publicKey || !secretKey || publicKey === 'sua_public_key_aqui') {
      return res.status(500).json({ error: 'Chaves FreePay não configuradas. Edite o arquivo .env' });
    }

    const auth = Buffer.from(`${publicKey}:${secretKey}`).toString('base64');

    // Normalizar CPF
    const cpfRaw = body.customer?.document || '';
    const cpfDigits = String(cpfRaw).replace(/\D/g, '');

    // Normalizar telefone
    const phoneRaw = body.customer?.phone || '';
    const phoneDigits = String(phoneRaw).replace(/\D/g, '');
    const phone = phoneDigits.startsWith('55') ? `+${phoneDigits}` : `+55${phoneDigits}`;

    // Montar payload FreePay
    const fpPayload = {
      payment_method: 'pix',
      amount: body.amount, // em centavos
      postback_url: process.env.FREEPAY_POSTBACK_URL || `http://localhost:${process.env.PORT || 3000}/webhook/payment`,
      customer: {
        name: body.customer?.name || '',
        email: body.customer?.email || '',
        phone: phone,
        document: {
          type: cpfDigits.length === 11 ? 'cpf' : 'cnpj',
          number: cpfDigits
        }
      },
      items: body.items || [],
      shipping: {
        fee: 0,
        address: {
          street: body.shipping?.street || '',
          street_number: body.shipping?.street_number || '',
          complement: body.shipping?.complement || '',
          zip_code: body.shipping?.zip_code || '',
          neighborhood: body.shipping?.neighborhood || '',
          city: body.shipping?.city || '',
          state: body.shipping?.state || '',
          country: 'BR'
        }
      },
      metadata: {
        product: body.metadata?.product || 'Starlink',
        order_id: `ORD-${Date.now()}`
      }
    };

    console.log('[create-pix] Payload FreePay:', JSON.stringify(fpPayload));

    const response = await fetch('https://api.freepaybrasil.com/v1/payment-transaction/create', {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(fpPayload)
    });

    const text = await response.text();
    console.log('[create-pix] Resposta FreePay status:', response.status, 'body:', text);

    let json;
    try { json = JSON.parse(text); } catch (e) { json = { raw: text }; }

    // Normalizar resposta para o frontend
    if (json && json.data) {
      const d = json.data;
      if (!d.transactionId && d.id) d.transactionId = d.id;
      if (!d.calculatedAmount && (d.amount || d.total)) d.calculatedAmount = d.amount || d.total;
      const pixObj = d.pix || d.payment || {};
      if (!d.pixCode) d.pixCode = pixObj.qr_code || pixObj.qrcode || pixObj.code || pixObj.payload || null;
      if (!d.pixQrCodeUrl) d.pixQrCodeUrl = pixObj.qr_code_url || pixObj.qrcodeUrl || null;
    }

    return res.status(response.status || 200).json(json);
  } catch (err) {
    console.error('[create-pix] Erro:', err);
    return res.status(500).json({ error: 'Erro interno', detail: String(err) });
  }
});

// ─── GET /api/transaction/:id ────────────────────────────────────────────────
/**
 * Consulta o status de uma transação
 */
router.get('/transaction/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const publicKey = process.env.FREEPAY_PUBLIC_KEY;
    const secretKey = process.env.FREEPAY_SECRET_KEY;
    const auth = Buffer.from(`${publicKey}:${secretKey}`).toString('base64');

    const response = await fetch(`https://api.freepaybrasil.com/v1/payment-transaction/${id}`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Accept': 'application/json'
      }
    });

    const text = await response.text();
    let json;
    try { json = JSON.parse(text); } catch (e) { json = { raw: text }; }
    return res.status(response.status || 200).json(json);
  } catch (err) {
    return res.status(500).json({ error: 'Erro ao consultar transação', detail: String(err) });
  }
});

module.exports = router;
