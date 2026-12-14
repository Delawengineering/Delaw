const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeDomMock() {
  const headChildren = [];
  const createEl = (tag) => {
    const el = {
      tagName: String(tag || '').toUpperCase(),
      attrs: {},
      textContent: '',
      rel: '',
      href: '',
      type: '',
      setAttribute(k, v) {
        this.attrs[k] = String(v);
        if (k === 'rel') this.rel = String(v);
        if (k === 'href') this.href = String(v);
        if (k === 'type') this.type = String(v);
      },
      getAttribute(k) {
        return this.attrs[k] || null;
      },
      appendChild(child) {
        headChildren.push(child);
        return child;
      },
      querySelector(sel) {
        if (sel === 'link[rel="canonical"]') {
          return headChildren.find((c) => c.tagName === 'LINK' && c.rel === 'canonical') || null;
        }
        const m = sel.match(/^meta\[([^=]+)="([^"]+)"\]$/);
        if (m) {
          return headChildren.find((c) => c.tagName === 'META' && c.attrs[m[1]] === m[2]) || null;
        }
        const s = sel.match(/^script\[([^=]+)="([^"]+)"\]$/);
        if (s) {
          return headChildren.find((c) => c.tagName === 'SCRIPT' && c.attrs[s[1]] === s[2]) || null;
        }
        return null;
      },
    };
    return el;
  };

  const head = createEl('head');
  const document = {
    title: 'DE LAW Test',
    readyState: 'complete',
    head,
    createElement: createEl,
    addEventListener() {},
  };
  const window = {
    location: {
      origin: 'https://delawengineering.netlify.app',
      pathname: '/home-4.html',
      search: '',
      href: 'https://delawengineering.netlify.app/home-4.html',
    },
    DELAW_PRODUCTS: [],
    DELAW_CATEGORIES: [],
  };
  window.window = window;
  window.document = document;
  return { window, document, headChildren };
}

test('geo-seo-engine.js initializes without ReferenceError and creates canonical + GEO tags', () => {
  const code = fs.readFileSync(path.join(__dirname, '..', 'assets', 'js', 'geo-seo-engine.js'), 'utf8');
  const { window, document, headChildren } = makeDomMock();

  const ctx = vm.createContext({
    window,
    document,
    URLSearchParams,
    fetch: async () => ({ ok: false, json: async () => null }),
    console,
  });

  vm.runInContext(code, ctx);

  const canonical = document.head.querySelector('link[rel="canonical"]');
  assert.ok(canonical, 'Canonical link should be injected');
  assert.equal(canonical.href, 'https://delawengineering.netlify.app/home-4.html');
  assert.ok(headChildren.some((c) => c.attrs['data-hfh-geo-schema'] === 'local-geo'), 'LocalBusiness GEO schema should be injected');
});

test('intake-quote-submit validates inputs and rejects malformed payloads with HTTP 400', async () => {
  const { handler } = require('../netlify/functions/intake-quote-submit');

  const badType = await handler({
    httpMethod: 'POST',
    headers: {},
    body: JSON.stringify({ formType: 'unknown', name: 'Ade', phone: '08012345678', notes: 'Motor issue' }),
  });
  assert.equal(badType.statusCode, 400);

  const badEmail = await handler({
    httpMethod: 'POST',
    headers: {},
    body: JSON.stringify({
      formType: 'direct_intake',
      name: 'Engr. Tunde',
      phone: '08031234567',
      email: 'not-an-email',
      scope: 'Electric Motor Rewinding',
      notes: '10HP motor overheating',
    }),
  });
  assert.equal(badEmail.statusCode, 400);
});

test('intake-quote-submit persists to direct_intake_requests & service_quotation_requests, builds WhatsApp URL, escapes HTML, and emails admin + client', async () => {
  const origEnv = { ...process.env };
  const origFetch = global.fetch;

  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-secret';
  process.env.RESEND_API_KEY = 're_test_key';

  const dbInserts = [];
  const dbPatches = [];
  const emailsSent = [];

  global.fetch = async (url, opts = {}) => {
    const u = String(url);
    const method = (opts.method || 'GET').toUpperCase();

    if (u.includes('/rest/v1/email_settings')) {
      return { ok: true, json: async () => [{ provider: 'resend', sender_name: 'DE LAW', sender_email: 'delawjoseph0@gmail.com', reply_to_email: 'delawjoseph0@gmail.com' }] };
    }
    if (u.includes('/rest/v1/commission_settings')) {
      return { ok: true, json: async () => [{ shop_owner_email: 'delawjoseph0@gmail.com' }] };
    }
    if (u.includes('/rest/v1/direct_intake_requests') || u.includes('/rest/v1/service_quotation_requests')) {
      const body = JSON.parse(opts.body || '{}');
      if (method === 'POST') {
        dbInserts.push({ url: u, body });
        return { ok: true, json: async () => [{ id: 'uuid-123', ...body }] };
      }
      if (method === 'PATCH') {
        dbPatches.push({ url: u, body });
        return { ok: true, json: async () => [{ id: 'uuid-123', ...body }] };
      }
    }
    if (u === 'https://api.resend.com/emails') {
      const payload = JSON.parse(opts.body || '{}');
      emailsSent.push(payload);
      return { ok: true, json: async () => ({ id: 'msg_' + emailsSent.length }) };
    }
    if (u.includes('/rest/v1/email_logs')) {
      return { ok: true, json: async () => ([{ id: 'log-1' }]) };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  try {
    delete require.cache[require.resolve('../netlify/functions/intake-quote-submit')];
    const { handler } = require('../netlify/functions/intake-quote-submit');

    // 1. Direct Intake Form (home-4.html)
    const res1 = await handler({
      httpMethod: 'POST',
      headers: { origin: 'https://delawengineering.netlify.app' },
      body: JSON.stringify({
        formType: 'direct_intake',
        name: 'Engr. <script>alert(1)</script> Musa',
        phone: '08035551234',
        email: 'musa@example.com',
        scope: 'Electric Motor / Coil Rewinding',
        notes: '7.5HP 3-phase motor winding burnt at Sango Ota',
        sourcePage: 'home-4.html',
      }),
    });
    assert.equal(res1.statusCode, 200);
    const body1 = JSON.parse(res1.body);
    assert.equal(body1.ok, true);
    assert.equal(body1.table, 'direct_intake_requests');
    assert.equal(body1.persisted, true);
    assert.equal(body1.emailStatus, 'sent');
    assert.equal(body1.clientReceiptStatus, 'sent');
    assert.ok(body1.whatsappUrl.startsWith('https://wa.me/2348167404788?text='));
    assert.equal(dbInserts.length, 1);
    assert.ok(dbInserts[0].url.includes('/rest/v1/direct_intake_requests'));
    assert.equal(dbPatches.length, 1);
    assert.equal(dbPatches[0].body.email_status, 'sent');

    // Verify HTML escaping in emails
    assert.equal(emailsSent.length, 2);
    assert.deepEqual(emailsSent[0].to, ['delawjoseph0@gmail.com']);
    assert.ok(!emailsSent[0].html.includes('<script>alert(1)</script>'), 'XSS tag must be escaped in admin email');
    assert.ok(emailsSent[0].html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'));
    assert.deepEqual(emailsSent[1].to, ['musa@example.com']);

    // 2. Service Quotation Request (contact.html)
    const res2 = await handler({
      httpMethod: 'POST',
      headers: {},
      body: JSON.stringify({
        formType: 'service_quotation',
        name: 'Adebayo Solar Ltd',
        phone: '08129998877',
        scope: 'Solar & Hybrid Inverter Installation',
        location: 'Ikeja, Lagos',
        notes: 'Need 10kVA hybrid inverter + 15kWh LiFePO4 battery bank quote',
        sourcePage: 'contact.html',
      }),
    });
    assert.equal(res2.statusCode, 200);
    const body2 = JSON.parse(res2.body);
    assert.equal(body2.ok, true);
    assert.equal(body2.table, 'service_quotation_requests');
    assert.equal(body2.clientReceiptStatus, 'skipped');
    assert.ok(dbInserts[1].url.includes('/rest/v1/service_quotation_requests'));
    assert.equal(dbInserts[1].body.site_location, 'Ikeja, Lagos');
  } finally {
    global.fetch = origFetch;
    process.env = origEnv;
  }
});

test('intake-quote-submit GET/PATCH enforces admin authentication', async () => {
  const origEnv = { ...process.env };
  const origFetch = global.fetch;

  process.env.SUPABASE_URL = 'https://mock.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-role-secret';

  global.fetch = async (url) => {
    const u = String(url);
    if (u.includes('/auth/v1/user')) {
      return { ok: true, json: async () => ({ id: 'user-customer' }) };
    }
    if (u.includes('/rest/v1/profiles')) {
      return { ok: true, json: async () => [{ role: 'customer', email: 'client@example.com' }] };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };

  try {
    delete require.cache[require.resolve('../netlify/functions/intake-quote-submit')];
    const { handler } = require('../netlify/functions/intake-quote-submit');

    const unauth = await handler({ httpMethod: 'GET', headers: {} });
    assert.equal(unauth.statusCode, 401);

    const forbidden = await handler({
      httpMethod: 'PATCH',
      headers: { authorization: 'Bearer valid-customer-jwt' },
      body: JSON.stringify({ id: 'uuid-123', formType: 'direct_intake', status: 'quoted' }),
    });
    assert.equal(forbidden.statusCode, 403);
  } finally {
    global.fetch = origFetch;
    process.env = origEnv;
  }
});
