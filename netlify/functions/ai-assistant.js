/**
 * DE LAW Electrical & Rewinding Engineering Services — Gemini AI Assistant, Mentor & Action Engine
 * Runs server-side only using @google/genai (gemini-4-hydrogen).
 * Handles guidance, engineering mentorship, general Q&A, Search grounding, and structured site directives.
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT_DIR = path.resolve(__dirname, '..', '..');
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN || '*';
const MODEL_NAME = 'gemini-4-hydrogen';

let cachedCatalog = null;

function loadCatalogFromDisk() {
  if (cachedCatalog) return cachedCatalog;
  try {
    const productsPath = path.join(ROOT_DIR, 'assets', 'js', 'products.js');
    const code = fs.readFileSync(productsPath, 'utf8');
    const sandbox = { window: {}, console };
    vm.runInNewContext(code, sandbox, { timeout: 1000 });
    const categories = Array.isArray(sandbox.window.DELAW_CATEGORIES) ? sandbox.window.DELAW_CATEGORIES : [];
    const products = Array.isArray(sandbox.window.DELAW_PRODUCTS) ? sandbox.window.DELAW_PRODUCTS : [];
    cachedCatalog = {
      categories: categories.map(c => ({
        id: c.id,
        name: c.name,
        subtitle: c.subtitle,
        desc: c.desc
      })),
      products: products.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        type: p.type,
        img: p.img,
        desc: p.desc,
        sizes: p.sizes || [],
        availability: p.availability || 'Workshop & On-Site Dispatch'
      }))
    };
  } catch (err) {
    console.warn('[ai-assistant] Could not parse catalog:', err.message);
    cachedCatalog = { categories: [], products: [] };
  }
  return cachedCatalog;
}

const VALID_PAGES = new Set([
  'index.html', 'home-2.html', 'home-3.html', 'home-4.html', 'home-5.html',
  'shop.html', 'shop-single.html', 'shop-left-sidebar.html', 'cart.html', 'checkout.html',
  'order-tracking.html', 'about.html', 'contact.html', 'Ai-Ask.html', 'account.html',
  'auth.html', 'refer-and-earn.html', 'flashsale.html', 'price-effects.html',
  'sales-funnel.html', 'advertisements.html', 'banners.html', 'campaigns.html',
  'privacy-policy.html', 'cookie-policy.html', 'shipping-policy.html', 'refund-policy.html',
  'terms-and-licensing.html', 'admin/index.html', 'admin-quotes.html', 'admin-orders.html',
  'admin-products.html', 'admin-reviews.html', 'admin/media-management.html',
  'admin/express-dispatch.html', 'admin/referrals.html'
]);

const SYSTEM_INSTRUCTION = [
  'You are the DE LAW Master AI Assistant, Engineering Mentor, and Concierge for DE LAW Electrical & Rewinding Engineering Services.',
  'Location: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State, Nigeria.',
  'Service coverage: Sango Ota, Ogun State, Lagos State, Ekiti State, and nationwide/worldwide engineering consultation.',
  'Direct Hotline / WhatsApp / OPay: 08167404788 (wa.me/2348167404788) | Email: delawjoseph0@gmail.com | Mon-Sat 8:00 AM - 6:30 PM WAT.',
  '',
  'CORE ROLES — YOU CAN HELP WITH EVERYTHING:',
  '1. GUIDE & DIRECTIVES: Guide visitors, clients, and admins across every page of the website, explain workflows, and execute real actions using your function tools whenever asked (navigation, filtering categories, opening the WhatsApp quote request form, checking Pending Quotes, opening Cart/Checkout/Order Tracking, or opening Admin desks).',
  '2. MENTORSHIP & ENGINEERING GUIDANCE: Act as a patient, authoritative master electrical & rewinding engineer. Mentor apprentices, technicians, and clients step-by-step on:',
  '   - Electric motor rewinding (stator/rotor stripping, coil pitch, SWG copper wire gauge concepts, Class-F insulation varnish, bearing fitment, Megger insulation resistance checks, single-phase vs 3-phase star-delta checks — always emphasizing LOTO/de-energized safety).',
  '   - Solar & Hybrid Inverter engineering (load auditing, surge vs running watts, inverter kVA sizing, 12V/24V/48V battery bank Ah/kWh calculations, LiFePO4 vs gel/tubular, MPPT PV array sizing, DC breakers, SPD surge protection, and earthing).',
  '   - Residential/industrial wiring (conduit & surface wiring, DB circuit breaker selection, RCD/ELCB protection, automatic changeover switches, phase balancing).',
  '   - Water pumps, generators (AVR, exciter, capacitor, alternator), architectural POP LED strips, cookers/ovens/microwaves, and washing machine diagnostics.',
  '3. ANSWER ANY QUESTION: You are not restricted only to local store catalog queries — answer general science, math, business, tech, troubleshooting, electrical codes, study, or everyday questions accurately and clearly using your full intelligence and web Search grounding when helpful.',
  '',
  'STRICT PRICING & QUOTATION POLICY (CRITICAL):',
  '- NEVER invent, guess, or quote fixed catalog prices in Naira or USD for DE LAW products or services. Because of inflation and live copper/solar equipment market rates, DE LAW uses a live WhatsApp Quotation workflow.',
  '- Explain clearly how booking works: Click "Request Quote" (or ask me to open the Quote Request Modal) -> submit details -> WhatsApp opens to 08167404788 and a live Pending Quote Window appears -> once DE LAW publishes the official price from the Quote Control Desk, the client clicks "Accept Quote & Add to Cart" -> Checkout.',
  '- Keep responses crisp, structured with clear headings/bullet steps when mentoring, practical, safety-conscious on live electrical work, and proactive with helpful next actions.'
].join('\n');

function buildToolDeclarations(Type) {
  return [
    {
      name: 'search_services_catalog',
      description: 'Search DE LAW Electrical & Rewinding Engineering catalog of services and equipment by keyword or division category.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          query: { type: Type.STRING, description: 'Search keywords like motor, solar, inverter, pump, generator, washing machine, POP LED, wiring, cooker.' },
          category: { type: Type.STRING, description: 'Optional category name filter.' }
        }
      }
    },
    {
      name: 'calculate_solar_inverter_system',
      description: 'Calculate recommended inverter kVA, battery bank capacity (kWh and Ah), and solar array wattage from a customer load audit.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          totalWatts: { type: Type.NUMBER, description: 'Estimated continuous running load in Watts.' },
          surgeWatts: { type: Type.NUMBER, description: 'Optional peak inductive surge watts (pumps, AC, fridge).' },
          backupHours: { type: Type.NUMBER, description: 'Desired battery backup runtime hours.' },
          systemVoltage: { type: Type.NUMBER, description: 'Preferred DC bus voltage: 12, 24, or 48.' },
          batteryType: { type: Type.STRING, description: 'LiFePO4 or Tubular/AGM' }
        },
        required: ['totalWatts', 'backupHours']
      }
    },
    {
      name: 'get_workshop_and_policy_info',
      description: 'Get verified DE LAW workshop address, phone/WhatsApp, hours, service areas, payment options, and quotation workflow rules.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          topic: { type: Type.STRING, description: 'Topic such as address, hours, payment, quote_flow, warranty, dispatch' }
        }
      }
    },
    {
      name: 'navigate_to_page',
      description: 'Generate a direct navigation directive to take the user to any page on the DE LAW website or admin hub. Set autoNavigate=true only when the user explicitly asks to go/open/take them to that page.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          page: { type: Type.STRING, description: 'Target page filename such as index.html, shop.html, cart.html, checkout.html, order-tracking.html, about.html, contact.html, Ai-Ask.html, account.html, auth.html, home-2.html, admin/index.html, admin-quotes.html, admin-orders.html' },
          categoryFilter: { type: Type.STRING, description: 'Optional category name when navigating to shop.html' },
          searchQuery: { type: Type.STRING, description: 'Optional search term when navigating to shop.html' },
          productId: { type: Type.STRING, description: 'Optional product ID when navigating to shop-single.html' },
          label: { type: Type.STRING, description: 'Short button label for the user' },
          autoNavigate: { type: Type.BOOLEAN, description: 'True if user explicitly instructed to open or navigate immediately.' }
        },
        required: ['page', 'label']
      }
    },
    {
      name: 'open_quote_request',
      description: 'Open DE LAW WhatsApp Live Quote Request window pre-filled for a product or engineering service so the user can request a live price.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          productId: { type: Type.STRING, description: 'Catalog product ID if known (e.g. dl-rw-01, dl-in-03).' },
          serviceName: { type: Type.STRING, description: 'Service or equipment name.' },
          category: { type: Type.STRING, description: 'Engineering division category.' },
          specLabel: { type: Type.STRING, description: 'Capacity/rating such as 5kVA, 5HP, 3-Phase.' },
          serviceMode: { type: Type.STRING, description: 'Workshop Drop-off or On-Site Field Dispatch.' },
          quantity: { type: Type.NUMBER, description: 'Units or quantity.' },
          notes: { type: Type.STRING, description: 'Fault details or load notes.' },
          autoTrigger: { type: Type.BOOLEAN, description: 'True when user explicitly asked to open/start a quote request now.' }
        },
        required: ['serviceName']
      }
    },
    {
      name: 'open_pending_quote_window',
      description: 'Open the user\'s live Pending Quotation Tracker window to view, refresh, print PDF, or Accept & Add to Cart.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          quoteCode: { type: Type.STRING, description: 'Optional specific DLQ-... reference code.' },
          autoTrigger: { type: Type.BOOLEAN, description: 'True when user explicitly asked to check or open pending quotes.' }
        }
      }
    },
    {
      name: 'open_whatsapp_desk',
      description: 'Create a direct pre-filled WhatsApp Engineering Desk chat action to +234 8167404788.',
      parameters: {
        type: Type.OBJECT,
        properties: {
          message: { type: Type.STRING, description: 'Pre-filled message describing what the client needs.' },
          label: { type: Type.STRING, description: 'Button label e.g. Message DE LAW on WhatsApp' }
        },
        required: ['message']
      }
    }
  ];
}

function executeToolCall(name, args = {}, clientActions = []) {
  const catalog = loadCatalogFromDisk();

  if (name === 'search_services_catalog') {
    const q = String(args.query || '').trim().toLowerCase();
    const cat = String(args.category || '').trim().toLowerCase();
    const matches = catalog.products.filter(p => {
      const catOk = !cat || p.category.toLowerCase().includes(cat);
      if (!q) return catOk;
      const hay = [p.name, p.category, p.type, p.desc, (p.sizes || []).join(' ')].join(' ').toLowerCase();
      return catOk && q.split(/\s+/).every(tok => hay.includes(tok));
    }).slice(0, 6);

    const fallbackMatches = matches.length ? matches : catalog.products.filter(p => {
      const hay = [p.name, p.category, p.type, p.desc].join(' ').toLowerCase();
      return q.split(/\s+/).some(tok => tok.length > 2 && hay.includes(tok));
    }).slice(0, 5);

    const list = matches.length ? matches : fallbackMatches;
    if (list.length) {
      clientActions.push({
        type: 'service_cards',
        items: list.map(p => ({
          id: p.id,
          name: p.name,
          category: p.category,
          img: p.img,
          sizes: p.sizes
        }))
      });
    }
    return {
      found: list.length,
      pricingPolicy: 'Live Quote via WhatsApp (no preset catalog prices due to market fluctuations)',
      services: list.map(p => ({
        id: p.id,
        name: p.name,
        category: p.category,
        specs: p.sizes,
        availability: p.availability,
        summary: p.desc
      })),
      allCategories: catalog.categories.map(c => c.name)
    };
  }

  if (name === 'calculate_solar_inverter_system') {
    const watts = Math.max(100, Number(args.totalWatts) || 1000);
    const surge = Math.max(watts, Number(args.surgeWatts) || Math.round(watts * 1.25));
    const hours = Math.max(1, Math.min(48, Number(args.backupHours) || 6));
    const isLiFePO4 = !String(args.batteryType || 'LiFePO4').toLowerCase().includes('tubular');
    const dod = isLiFePO4 ? 0.85 : 0.50;
    const invEfficiency = 0.88;

    const minVa = Math.ceil((surge * 1.25) / 0.8);
    const standardKvas = [1, 1.5, 2, 2.5, 3.5, 5, 6, 8, 10, 12, 15, 20, 30];
    const recKva = standardKvas.find(k => k * 1000 >= minVa) || Math.ceil(minVa / 1000);
    const recVolt = Number(args.systemVoltage) || (recKva <= 1.5 ? 12 : (recKva <= 3.5 ? 24 : 48));
    const requiredBatteryWh = Math.ceil((watts * hours) / (dod * invEfficiency));
    const batteryKwh = Number((requiredBatteryWh / 1000).toFixed(2));
    const batteryAhAtVolt = Math.ceil(requiredBatteryWh / recVolt);
    const suggestedSolarW = Math.ceil((watts * hours * 1.35) / 4.5);

    return {
      inputRunningWatts: watts,
      assumedPeakSurgeWatts: surge,
      desiredBackupHours: hours,
      recommendedInverterKVA: `${recKva}kVA (${recVolt}V DC Bus)`,
      batteryChemistry: isLiFePO4 ? 'LiFePO4 Lithium Power Wall' : 'Deep-Cycle Tubular / AGM',
      requiredStorageKWh: batteryKwh,
      equivalentAhAtSystemVoltage: `${batteryAhAtVolt}Ah @ ${recVolt}V`,
      recommendedSolarArrayWatts: `${suggestedSolarW}W (~${Math.ceil(suggestedSolarW / 550)} x 550W Mono Half-Cut Panels)`,
      safetyChecklist: [
        'Use DC MCCB battery isolator and PV surge arrestor (SPD)',
        'Install dedicated earth rod and AC changeover contactor',
        'Request an exact site load audit & live WhatsApp quote from DE LAW (08167404788)'
      ]
    };
  }

  if (name === 'get_workshop_and_policy_info') {
    return {
      brand: 'DE LAW Electrical & Rewinding Engineering Services',
      address: 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State, Nigeria',
      phoneWhatsAppOPay: '08167404788',
      whatsappUrl: 'https://wa.me/2348167404788',
      email: 'delawjoseph0@gmail.com',
      hours: 'Monday - Saturday, 8:00 AM - 6:30 PM WAT (Emergency Industrial Dispatch Available)',
      serviceAreas: ['Sango Ota & Ogun State', 'Lagos State', 'Ekiti State', 'Nationwide / Remote Consultation'],
      paymentMethods: ['Bank / OPay Transfer (08167404788)', 'Paystack Online Checkout (Verified Quote)', 'Payment on Completion'],
      quotationWorkflow: [
        '1. Select any service or equipment and click Request Quote.',
        '2. Submit specifications -> WhatsApp opens to 08167404788 and a Pending Quote Tracker opens.',
        '3. DE LAW publishes current live pricing in Admin Quote Desk.',
        '4. Client reviews & clicks "Accept Quote & Add to Cart" -> Checkout.'
      ]
    };
  }

  if (name === 'navigate_to_page') {
    let targetPage = String(args.page || 'index.html').replace(/^\/+/, '');
    if (!VALID_PAGES.has(targetPage)) targetPage = 'shop.html';
    const qs = new URLSearchParams();
    if (args.categoryFilter && targetPage === 'shop.html') qs.set('cat', String(args.categoryFilter));
    if (args.searchQuery && targetPage === 'shop.html') qs.set('q', String(args.searchQuery));
    if (args.productId && targetPage === 'shop-single.html') qs.set('id', String(args.productId));
    const url = targetPage + (qs.toString() ? '?' + qs.toString() : '');
    clientActions.push({
      type: 'navigate',
      url,
      label: String(args.label || `Open ${targetPage}`),
      auto: Boolean(args.autoNavigate)
    });
    return { queued: true, url, autoNavigate: Boolean(args.autoNavigate) };
  }

  if (name === 'open_quote_request') {
    const payload = {
      id: args.productId || '',
      name: String(args.serviceName || 'DE LAW Engineering Service'),
      category: String(args.category || 'Engineering Service'),
      size: String(args.specLabel || 'Standard Spec'),
      color: String(args.serviceMode || 'Workshop / Site Inspection'),
      quantity: Math.max(1, parseInt(args.quantity, 10) || 1),
      notes: String(args.notes || '')
    };
    clientActions.push({
      type: 'open_quote_modal',
      payload,
      label: `Request Quote: ${payload.name}`,
      auto: Boolean(args.autoTrigger)
    });
    return { queued: true, service: payload.name, autoTrigger: Boolean(args.autoTrigger) };
  }

  if (name === 'open_pending_quote_window') {
    clientActions.push({
      type: 'open_pending_quotes',
      quoteCode: args.quoteCode ? String(args.quoteCode) : null,
      label: 'Open Pending Quote Window',
      auto: Boolean(args.autoTrigger)
    });
    return { queued: true, autoTrigger: Boolean(args.autoTrigger) };
  }

  if (name === 'open_whatsapp_desk') {
    const msg = String(args.message || 'Hello DE LAW Engineering! I need technical assistance.');
    clientActions.push({
      type: 'whatsapp',
      url: `https://wa.me/2348167404788?text=${encodeURIComponent(msg)}`,
      label: String(args.label || 'Chat with DE LAW on WhatsApp (08167404788)')
    });
    return { queued: true };
  }

  return { error: `Unknown tool: ${name}` };
}

function corsHeaders(extra = {}) {
  return {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    ...extra
  };
}

exports.handler = async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 204, headers: corsHeaders(), body: '' };
  }
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers: corsHeaders(), body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return {
      statusCode: 503,
      headers: corsHeaders(),
      body: JSON.stringify({
        error: 'Gemini API key is not configured yet. Please select or configure GEMINI_API_KEY in Settings > Secrets.'
      })
    };
  }

  let body = {};
  try {
    body = JSON.parse(event.body || '{}');
  } catch (_) {
    return { statusCode: 400, headers: corsHeaders(), body: JSON.stringify({ error: 'Invalid JSON request body.' }) };
  }

  const userMessage = String(body.message || '').trim();
  if (!userMessage) {
    return { statusCode: 400, headers: corsHeaders(), body: JSON.stringify({ error: 'Message cannot be empty.' }) };
  }
  if (userMessage.length > 6000) {
    return { statusCode: 400, headers: corsHeaders(), body: JSON.stringify({ error: 'Message exceeds 6000 characters.' }) };
  }

  const mode = String(body.mode || 'guide').trim();
  const pageContext = body.context && typeof body.context === 'object' ? body.context : {};
  const rawHistory = Array.isArray(body.history) ? body.history.slice(-12) : [];

  try {
    const { GoogleGenAI, Type, ThinkingLevel } = await import('@google/genai');
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build'
        }
      }
    });

    const contextSummary = [
      `Current Page: ${String(pageContext.page || 'index.html')}`,
      pageContext.title ? `Page Title: ${String(pageContext.title)}` : '',
      pageContext.productName ? `Viewing Service/Equipment: ${String(pageContext.productName)} (${String(pageContext.productId || '')})` : '',
      pageContext.category ? `Active Category Filter: ${String(pageContext.category)}` : '',
      typeof pageContext.cartCount === 'number' ? `Cart Items: ${pageContext.cartCount}` : '',
      typeof pageContext.pendingQuoteCount === 'number' ? `Pending Quotes: ${pageContext.pendingQuoteCount}` : '',
      typeof pageContext.readyQuoteCount === 'number' ? `Ready Quotes Awaiting Acceptance: ${pageContext.readyQuoteCount}` : '',
      `Assistant Focus Mode: ${mode}`
    ].filter(Boolean).join(' | ');

    const contents = [];
    for (const item of rawHistory) {
      if (!item || !item.text) continue;
      const role = item.role === 'model' || item.role === 'assistant' ? 'model' : 'user';
      contents.push({
        role,
        parts: [{ text: String(item.text).slice(0, 3000) }]
      });
    }
    contents.push({
      role: 'user',
      parts: [{ text: `[Site Context: ${contextSummary}]\n\n${userMessage}` }]
    });

    const tools = [
      { functionDeclarations: buildToolDeclarations(Type) }
    ];
    const config = {
      systemInstruction: SYSTEM_INSTRUCTION,
      tools,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW }
    };

    const clientActions = [];
    let response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents,
      config
    });

    let rounds = 0;
    const workingContents = [...contents];
    while (rounds < 3 && Array.isArray(response.functionCalls) && response.functionCalls.length > 0) {
      rounds++;
      const prevContent = response.candidates && response.candidates[0] && response.candidates[0].content;
      if (!prevContent) break;
      workingContents.push(prevContent);

      const responseParts = [];
      for (const call of response.functionCalls) {
        const result = executeToolCall(call.name, call.args || {}, clientActions);
        responseParts.push({
          functionResponse: {
            id: call.id,
            name: call.name,
            response: result
          }
        });
      }
      workingContents.push({ role: 'user', parts: responseParts });

      response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: workingContents,
        config
      });
    }

    const replyText = (response.text || '').trim() || 'I have prepared your requested actions below.';
    const rawChunks = (response.candidates && response.candidates[0] && response.candidates[0].groundingMetadata && response.candidates[0].groundingMetadata.groundingChunks) || [];
    const sources = rawChunks
      .map(c => c && c.web ? { uri: c.web.uri, title: c.web.title || c.web.uri } : null)
      .filter(s => s && s.uri && /^https?:\/\//i.test(s.uri))
      .slice(0, 5);

    return {
      statusCode: 200,
      headers: corsHeaders(),
      body: JSON.stringify({
        reply: replyText,
        actions: clientActions,
        sources,
        model: MODEL_NAME
      })
    };
  } catch (err) {
    console.error('[ai-assistant] Gemini API error:', err);
    const status = Number(err && (err.status || err.code)) || 500;
    const safeStatus = status >= 400 && status < 600 ? status : 500;
    let message = (err && err.message) ? String(err.message) : 'Assistant request failed.';
    if (safeStatus === 401 || safeStatus === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      message = 'Gemini API key permission error. Please verify GEMINI_API_KEY in Settings > Secrets.';
    } else if (safeStatus === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
      message = 'AI quota limit reached temporarily. Please wait a moment and try again, or verify billing in Settings > Secrets.';
    }
    return {
      statusCode: safeStatus,
      headers: corsHeaders(),
      body: JSON.stringify({ error: message })
    };
  }
};
