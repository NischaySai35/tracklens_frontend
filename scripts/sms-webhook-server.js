/**
 * Minimal webhook server for:
 *  - POST /webhook/sms    -> receives SMS payload from Twilio / SMS-forward app
 *  - POST /ai/chat        -> proxy chat messages to Gemini (server-side)
 *  - POST /ai/suggest     -> run DB-aware AI suggestion for a user
 *
 * Configure these ENV vars:
 *  - POCKETBASE_URL
 *  - POCKETBASE_ADMIN_EMAIL
 *  - POCKETBASE_ADMIN_PASSWORD
 *  - GEMINI_API_KEY
 *  - PORT (optional, default 3001)
 *
 * Note: This is a simple example. Add authentication/validation for production.
 */
import express from 'express';
import bodyParser from 'body-parser';
import PocketBase from 'pocketbase';
import cors from 'cors';
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

const app = express();
app.use(bodyParser.json());
app.use(cors()); // allow frontend (5173) to call backend
const PORT = process.env.PORT || 3001;

const POCKETBASE_URL = process.env.POCKETBASE_URL || 'http://127.0.0.1:8090';
const PB_ADMIN_EMAIL = process.env.POCKETBASE_ADMIN_EMAIL;
const PB_ADMIN_PASSWORD = process.env.POCKETBASE_ADMIN_PASSWORD;
const GEMINI_KEY = process.env.GEMINI_API_KEY; // read from .env
const DEFAULT_USER_PHONE = process.env.DEFAULT_USER_PHONE || '8147447343';

const pb = new PocketBase(POCKETBASE_URL);

console.debug('SERVER START', { PORT, POCKETBASE_URL, DEFAULT_USER_PHONE, hasGeminiKey: !!GEMINI_KEY });

async function ensureAdminAuth() {
  try {
    if (!pb.authStore.isValid) {
      console.debug('ensureAdminAuth: authenticating admin', { email: PB_ADMIN_EMAIL });
      const resp = await pb.admins.authWithPassword(PB_ADMIN_EMAIL, PB_ADMIN_PASSWORD);
      console.debug('ensureAdminAuth: auth result', { adminId: pb.authStore.model?.id || null, resp: !!resp });
    } else {
      console.debug('ensureAdminAuth: already authenticated', { adminId: pb.authStore.model?.id || null });
    }
  } catch (err) {
    console.error('ensureAdminAuth error', err?.response?.data || err?.message || err);
    throw err;
  }
}

// basic SMS parser: finds amounts and determines credit/debit
function parseSmsText(text) {
  console.debug('parseSmsText input', { text });
  const amtMatch = text.match(/([0-9]+(?:[.,][0-9]{1,2})?)/);
  const amount = amtMatch ? parseFloat(amtMatch[1].replace(',', '.')) : null;
  const lower = text.toLowerCase();
  const isCredit = /credited|credit|received|deposit|cashback/i.test(lower);
  const isDebit = /debited|spent|purchase|paid|withdrawn|payment|spent/i.test(lower);
  const parsed = { amount, isCredit, isDebit, raw: text };
  console.debug('parseSmsText output', parsed);
  return parsed;
}

const allowedCategories = ['Food','Education','Skills','Fun Activity','Savings','Grocery','Clothing'];

function sanitizeCategory(cat) {
  console.debug('sanitizeCategory input', { cat });
  if (!cat) return null;
  const match = allowedCategories.find(a => a.toLowerCase() === String(cat).toLowerCase());
  console.debug('sanitizeCategory result', { match });
  return match || null;
}

async function callGeminiChat(prompt, opts = {}) {
  try {
    const url = `https://generativelanguage.googleapis.com/v1beta2/models/chat-bison-001:generateMessage?key=${GEMINI_KEY}`;
    const body = {
      messages: [{ author: 'user', content: [{ type: 'text', text: prompt }] }],
      temperature: opts.temperature ?? 0.2,
      maxOutputTokens: opts.maxOutputTokens ?? 256
    };
    console.debug('callGeminiChat request', { url, bodyPreview: prompt.slice(0, 400), opts });
    const resp = await axios.post(url, body, { timeout: 20000 });
    console.debug('callGeminiChat response keys', { keys: Object.keys(resp.data || {}) });
    const candidates = resp.data?.candidates || [];
    const text = (candidates[0]?.content || []).map(c => c.text || '').join('') || '';
    console.debug('callGeminiChat text length', { len: text.length });
    return text.trim();
  } catch (err) {
    console.error('callGeminiChat error full:', JSON.stringify(err.response?.data || err.message || err, null, 2));
    throw err;
  }
}

// improve Gemini logging and fallback for classification
async function classifyWithAI(smsText) {
  console.debug('classifyWithAI start', { smsTextPreview: smsText?.slice(0,200) });
  if (!process.env.GEMINI_API_KEY) {
    console.warn('classifyWithAI: GEMINI_API_KEY missing');
    return { type: 'unknown' };
  }
  try {
    const out = await callGeminiChat(`You are a finance helper. From this SMS determine:
1) is it a debit or credit?
2) amount (number)
3) category (one word or short)
4) reason/note

SMS: "${smsText}"

Return JSON only like:
{"type":"debit"|"credit"|"unknown","amount":123.45,"category":"...","note":"..."
}`, { temperature: 0.0, maxOutputTokens: 200 });
    console.debug('classifyWithAI raw out', { outPreview: out?.slice(0,1000) });
    try {
      const parsed = JSON.parse(out);
      console.debug('classifyWithAI parsed JSON', parsed);
      return parsed;
    } catch (e) {
      console.warn('classifyWithAI JSON parse failed, returning raw note', { err: e?.message, outPreview: out?.slice(0,400) });
      return { type: 'unknown', amount: null, category: null, note: out };
    }
  } catch (err) {
    console.error('Gemini classify error full:', JSON.stringify(err.response?.data || err.message || err, null, 2));
    // fallback simple parser if AI fails
    const fallback = simpleParseSms(smsText);
    console.debug('classifyWithAI fallback result', fallback);
    return fallback;
  }
}

// simple parser fallback (very basic)
function simpleParseSms(text = '') {
  console.debug('simpleParseSms input', { textPreview: text?.slice(0,200) });
  const m = text.match(/(\d+(?:\.\d{1,2})?)/);
  const amount = m ? parseFloat(m[1]) : null;
  const isDebit = /debited|withdrawn|spent|paid|debit/i.test(text);
  const isCredit = /credited|deposit|received|credit/i.test(text);
  const result = { type: isDebit ? 'debit' : isCredit ? 'credit' : 'unknown', amount, category: 'Uncategorized', note: text, raw: text };
  console.debug('simpleParseSms output', result);
  return result;
}

async function findUserIdByPhone(phone) {
  console.debug('findUserIdByPhone start', { phone });
  if (!phone) return null;
  const normalized = phone.replace(/[^\d]/g, '');
  console.debug('findUserIdByPhone normalized', { normalized });
  try {
    await ensureAdminAuth();
    // look for a user with phone field matching normalized
    try {
      const user = await pb.collection('users').getFirstListItem(`phone="${normalized}"`);
      console.debug('findUserIdByPhone found user', { id: user?.id, email: user?.email });
      if (user && user.id) return user.id;
    } catch (e) {
      console.debug('findUserIdByPhone user not found', { e: e?.message || e });
    }
    // If not found, create a new user automatically (name + unique email + phone)
    const email = `sms_${normalized}_${Date.now()}@example.com`;
    console.debug('findUserIdByPhone creating user', { email });
    const created = await pb.collection('users').create({
      name: `SMS ${normalized}`,
      email,
      phone: normalized,
      password: `pw_${Date.now()}` // temporary random password
    });
    console.debug('findUserIdByPhone created user', { id: created.id });
    return created.id;
  } catch (err) {
    console.error('findUserIdByPhone error', err?.response?.data || err?.message || err);
    return null;
  }
}

app.post('/webhook/sms', async (req, res) => {
  console.debug('/webhook/sms received', { body: req.body });
  try {
    await ensureAdminAuth();
    const { body, from, user_id } = req.body;
    if (!body || !from) {
      console.warn('/webhook/sms missing body/from', { body, from });
      return res.status(400).json({ error: 'missing body or from' });
    }

    const parsed = parseSmsText(body || '');
    const aiRes = await classifyWithAI(body || '');
    console.debug('/webhook/sms parse+ai', { parsed, aiRes });

    // map incoming phone -> user id (use provided user_id or lookup/create)
    const mappedUserId = user_id || (await findUserIdByPhone(from || DEFAULT_USER_PHONE));
    console.debug('/webhook/sms mappedUserId', { mappedUserId, from, providedUserId: user_id });
    if (!mappedUserId) {
      console.warn('/webhook/sms no mapped user', { from });
      return res.status(400).json({ ok: false, reason: 'No user mapping for phone. Add user or check DEFAULT_USER_PHONE in .env' });
    }

    // Decide whether to create expense or income
    if (parsed.amount && (parsed.isDebit || parsed.isCredit || parsed.type === 'debit' || parsed.type === 'credit')) {
      const isDebit = parsed.isDebit || parsed.type === 'debit';
      const isCredit = parsed.isCredit || parsed.type === 'credit';
      if (isDebit) {
        const chosenCategory = sanitizeCategory(aiRes?.category || parsed?.category);
        const recPayload = {
          user_id: mappedUserId,
          amount: parsed.amount,
          note: aiRes?.note || parsed.raw || parsed.note || '',
          date: new Date().toISOString().split('T')[0]
        };
        if (chosenCategory) recPayload.category = chosenCategory;
        console.debug('attempt create expense', { recPayload });
        try {
          const rec = await pb.collection('expenses').create(recPayload);
          console.debug('expense created', { recId: rec?.id, rec });
          return res.json({ ok: true, record: rec });
        } catch (createErr) {
          console.error('create expense failed', createErr?.response?.data || createErr?.message || createErr);
          // retry without category if validation error still mentions category
          if (createErr?.response?.data?.data?.category) {
            console.debug('create failed due to category, retrying without category');
            delete recPayload.category;
            try {
              const rec2 = await pb.collection('expenses').create(recPayload);
              console.debug('expense created after retry (no category)', { rec2Id: rec2?.id });
              return res.json({ ok: true, record: rec2, note: 'created without category due to validation' });
            } catch (e2) {
              console.error('retry create without category failed', e2?.response?.data || e2?.message || e2);
              return res.status(500).json({ ok: false, error: 'create_failed', details: e2?.response?.data || e2?.message });
            }
          }
          return res.status(500).json({ ok: false, error: 'create_failed', details: createErr?.response?.data || createErr?.message });
        }
      } else if (isCredit) {
        // update/create user_income
        console.debug('processing credit', { mappedUserId, amount: parsed.amount });
        try {
          const existing = await pb.collection('user_income').getFirstListItem(`user_id="${mappedUserId}"`);
          console.debug('user_income exists', { existingId: existing.id, existingTotal: existing.total_income });
          await pb.collection('user_income').update(existing.id, {
            total_income: parseFloat(existing.total_income || 0) + parsed.amount,
            updated_at: new Date().toISOString().split('T')[0]
          });
        } catch (e) {
          console.debug('user_income not found, creating new', { err: e?.message || e });
          if (e.status === 404 || e.name === 'Error') {
            const createdInc = await pb.collection('user_income').create({
              user_id: mappedUserId,
              total_income: parsed.amount,
              updated_at: new Date().toISOString().split('T')[0]
            });
            console.debug('user_income created', { id: createdInc.id });
          } else {
            console.error('user_income error', e?.response?.data || e?.message || e);
            throw e;
          }
        }
        return res.json({ ok: true, credited: parsed.amount });
      }
    }
    console.debug('/webhook/sms unknown/no amount', { parsed });
    return res.json({ ok: false, reason: 'No amount or unknown type' });
  } catch (err) {
    console.error('sms webhook error full', err?.response?.data || err?.message || err);
    return res.status(500).json({ ok: false, error: err?.message || err });
  }
});

// AI CHAT with user-aware spending context
app.post('/ai/chat', async (req, res) => {
  console.debug('/ai/chat received', { body: req.body });
  try {
    const { message, userId } = req.body;
    if (!message || !userId) {
      console.warn('/ai/chat missing message or userId', { message, userId });
      return res.status(400).json({ error: "message and userId required" });
    }

    await ensureAdminAuth();

    // Fetch past 50 expenses for this user
    const expenses = await pb.collection("expenses").getFullList({
      filter: `user_id="${userId}"`,
      sort: "-date",
      limit: 50
    });

    console.debug('/ai/chat fetched expenses count', { count: expenses.length });

    const history = expenses
      .map(e => `${e.category} - ₹${e.amount} - ${e.note || ""}`)
      .join("\n");

    const prompt = `
You are a personal finance assistant.
Here is the user's spending history:

${history}

The user says: "${message}"

Respond with helpful, *simple* guidance personalized to their spending.
Keep the answer short and actionable.
`;

    console.debug('/ai/chat prompt preview', { promptPreview: prompt.slice(0, 1000) });

    const aiResp = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`,
      { contents: [{ parts: [{ text: prompt }] }] }
    );

    console.debug('/ai/chat aiResp keys', { keys: Object.keys(aiResp.data || {}) });

    const reply =
      aiResp.data?.candidates?.[0]?.content?.parts?.[0]?.text ||
      "No reply";

    console.debug('/ai/chat reply preview', { replyPreview: reply?.slice(0, 1000) });

    res.json({ reply });

  } catch (err) {
    console.error('/ai/chat error full', JSON.stringify(err.response?.data || err.message || err, null, 2));
    res.status(500).json({ error: "ai error" });
  }
});

// Provide a user-aware suggestion endpoint (server queries PB for transactions and asks AI for insights)
app.post('/ai/suggest', async (req, res) => {
  console.debug('/ai/suggest received', { body: req.body });
  try {
    await ensureAdminAuth();

    const { userId } = req.body;
    if (!userId) {
      console.warn('/ai/suggest missing userId');
      return res.status(400).json({ error: 'missing userId' });
    }

    // Fetch recent transactions
    const expenses = await pb.collection('expenses').getFullList({
      filter: `user_id="${userId}"`,
      sort: '-date',
      limit: 50
    });

    console.debug('/ai/suggest fetched expenses count', { count: expenses.length });

    const totals = expenses.map(e => 
      `${e.date || e.created} - ${e.category} - ${e.amount} - ${e.note || ''}`
    ).join('\n');

    const prompt = `
Given the following recent transactions:
${totals}
Provide:
1) Top 3 actionable tips to save money.
2) Any anomalies (possible duplicates or suspicious expenses).
3) Suggested re-categorization (if needed).
`;

    console.debug('/ai/suggest prompt preview', { promptPreview: prompt.slice(0, 1200) });

    const aiResp = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${GEMINI_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }]
      }
    );

    console.debug('/ai/suggest aiResp keys', { keys: Object.keys(aiResp.data || {}) });

    const message = aiResp.data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    console.debug('/ai/suggest message preview', { preview: message?.slice(0, 2000) });

    res.json({ message });

  } catch (err) {
    console.error('/ai/suggest error full', JSON.stringify(err.response?.data || err.message || err, null, 2));
    res.status(500).json({ error: 'AI suggestion failed' });
  }
});

app.listen(PORT, () => {
  console.log(`Webhook & AI proxy server running on port ${PORT}`);
  console.debug('Server listening, env overview', {
    POCKETBASE_URL,
    hasPBAdmin: !!PB_ADMIN_EMAIL,
    hasGeminiKey: !!GEMINI_KEY,
    DEFAULT_USER_PHONE
  });
});
