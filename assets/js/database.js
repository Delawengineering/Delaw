(function () {
  'use strict';

  const DB_NAME = 'kedi_harbor_db';
  const STORAGE_KEY = 'kedi_harbor_store';
  const DEFAULT_SCHEMA = {
    users: {
      primaryKey: 'id',
      indexes: ['email', 'role', 'createdAt'],
      seed: [
        { id: 'user-001', name: 'Engr. Joseph Lawal', email: 'delawjoseph0@gmail.com', role: 'lead-engineer', createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' },
        { id: 'user-002', name: 'Tunde Adeyemi', email: 'tunde.client@example.com', role: 'facility-manager', createdAt: '2026-07-17T10:00:00.000Z', updatedAt: '2026-07-17T10:00:00.000Z' },
        { id: 'user-003', name: 'Amina Bello', email: 'amina.client@example.com', role: 'client', createdAt: '2026-07-17T12:00:00.000Z', updatedAt: '2026-07-17T12:00:00.000Z' }
      ]
    },
    sessions: {
      primaryKey: 'id',
      indexes: ['userId', 'status', 'updatedAt'],
      seed: [
        { id: 'session-001', userId: 'user-001', status: 'active', createdAt: '2026-07-17T09:01:00.000Z', updatedAt: '2026-07-17T09:01:00.000Z' },
        { id: 'session-002', userId: 'user-003', status: 'active', createdAt: '2026-07-17T12:15:00.000Z', updatedAt: '2026-07-17T12:15:00.000Z' }
      ]
    },
    conversations: {
      primaryKey: 'id',
      indexes: ['userId', 'status', 'updatedAt'],
      seed: [
        { id: 'conversation-001', userId: 'user-003', status: 'open', createdAt: '2026-07-17T12:20:00.000Z', updatedAt: '2026-07-17T12:20:00.000Z' }
      ]
    },
    messages: {
      primaryKey: 'id',
      indexes: ['conversationId', 'senderType', 'createdAt'],
      seed: [
        { id: 'message-001', conversationId: 'conversation-001', senderType: 'client', body: 'I need a coil rewinding quote for a 10HP 3-phase water pump motor.', createdAt: '2026-07-17T12:21:00.000Z', updatedAt: '2026-07-17T12:21:00.000Z' }
      ]
    },
    products: {
      primaryKey: 'id',
      indexes: ['category', 'featured', 'rating'],
      seed: [
        { id: 'product-001', name: '3-Phase Industrial Motor Rewinding', category: 'Motor Rewinding', featured: true, rating: 4.9, createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' },
        { id: 'product-002', name: 'Hybrid MPPT Solar Inverter System Installation', category: 'Solar & Inverter Systems', featured: true, rating: 4.9, createdAt: '2026-07-17T09:05:00.000Z', updatedAt: '2026-07-17T09:05:00.000Z' }
      ]
    },
    analytics: {
      primaryKey: 'id',
      indexes: ['date', 'metric', 'entityType'],
      seed: [
        { id: 'analytics-001', date: '2026-07-17', metric: 'activeUsers', entityType: 'dashboard', value: 124, createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' },
        { id: 'analytics-002', date: '2026-07-17', metric: 'serviceJobs', entityType: 'dashboard', value: 1429, createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' }
      ]
    },
    orders: {
      primaryKey: 'id',
      indexes: ['customer', 'status', 'amount', 'createdAt'],
      seed: [
        { id: 'order-001', customer: 'Tunde Adeyemi', email: 'tunde.client@example.com', amount: 85000, method: 'Bank Transfer', status: 'completed', date: '2026-07-17T14:25:00.000Z', createdAt: '2026-07-17T14:25:00.000Z', updatedAt: '2026-07-17T14:25:00.000Z' },
        { id: 'order-002', customer: 'Amina Bello', email: 'amina.client@example.com', amount: 145000, method: 'Bank Transfer', status: 'pending', date: '2026-07-17T13:10:00.000Z', createdAt: '2026-07-17T13:10:00.000Z', updatedAt: '2026-07-17T13:10:00.000Z' },
        { id: 'order-003', customer: 'Damilola Balogun', email: 'damilola.client@example.com', amount: 32000, method: 'Bank Transfer', status: 'processing', date: '2026-07-17T12:00:00.000Z', createdAt: '2026-07-17T12:00:00.000Z', updatedAt: '2026-07-17T12:00:00.000Z' }
      ]
    },
    reports: {
      primaryKey: 'id',
      indexes: ['type', 'createdAt'],
      seed: [
        { id: 'report-001', type: 'daily-summary', createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' }
      ]
    },
    adminMessages: {
      primaryKey: 'id',
      indexes: ['targetType', 'targetId', 'createdAt'],
      seed: [
        { id: 'admin-message-001', targetType: 'site', targetId: 'global', body: 'DE LAW workshop portal sync is active.', createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' }
      ]
    },
    newsletterSubscribers: {
      primaryKey: 'id',
      indexes: ['contact', 'method', 'interest', 'status', 'subscribedAt'],
      seed: [
        { id: 'newsletter-001', fullName: 'Ada Okafor', method: 'Email', contact: 'ada.facility@example.com', interest: 'Solar & Motor Maintenance', status: 'Active', subscribedAt: '2026-07-17T09:00:00.000Z', createdAt: '2026-07-17T09:00:00.000Z', updatedAt: '2026-07-17T09:00:00.000Z' }
      ]
    }
  };

  function isBrowser() {
    return typeof window !== 'undefined' && typeof localStorage !== 'undefined';
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function cloneData(value) {
    if (typeof structuredClone === 'function') {
      return structuredClone(value);
    }
    return JSON.parse(JSON.stringify(value));
  }

  function notifySubscribers() {
    if (typeof window === 'undefined') {
      return;
    }

    window.dispatchEvent(new CustomEvent('kedi-harbor-db-updated', {
      detail: { timestamp: Date.now() }
    }));
  }

  function normalizeRecord(table, record) {
    const schema = DEFAULT_SCHEMA[table];
    if (!schema) {
      throw new Error('Unknown table: ' + table);
    }

    const id = record?.id || (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : 'id-' + Date.now() + '-' + Math.random().toString(16).slice(2));
    const baseRecord = {
      ...record,
      id,
      createdAt: record?.createdAt || nowIso(),
      updatedAt: record?.updatedAt || nowIso()
    };

    return baseRecord;
  }

  function readStore() {
    if (!isBrowser()) {
      return { dbName: DB_NAME, schema: DEFAULT_SCHEMA, tables: {} };
    }

    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = {
        dbName: DB_NAME,
        schema: DEFAULT_SCHEMA,
        tables: Object.fromEntries(Object.keys(DEFAULT_SCHEMA).map((table) => [table, [...DEFAULT_SCHEMA[table].seed]]))
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }

    try {
      return JSON.parse(raw);
    } catch (error) {
      console.warn('Kedi Harbor database parse failed, resetting store.', error);
      const reset = {
        dbName: DB_NAME,
        schema: DEFAULT_SCHEMA,
        tables: Object.fromEntries(Object.keys(DEFAULT_SCHEMA).map((table) => [table, [...DEFAULT_SCHEMA[table].seed]]))
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(reset));
      return reset;
    }
  }

  function writeStore(store) {
    if (!isBrowser()) {
      return store;
    }

    const snapshot = cloneData(store);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    notifySubscribers();
    return snapshot;
  }

  function ensureTable(table) {
    const store = readStore();
    if (!store.tables[table]) {
      store.tables[table] = [];
      writeStore(store);
    }
    return store;
  }

  function requireTable(table) {
    if (!DEFAULT_SCHEMA[table]) {
      throw new Error('Unsupported table: ' + table);
    }
    return ensureTable(table);
  }

  function create(table, record) {
    const store = requireTable(table);
    const payload = normalizeRecord(table, record);
    store.tables[table].push(payload);
    writeStore(store);
    return cloneData(payload);
  }

  function read(table, id) {
    const store = requireTable(table);
    const rows = store.tables[table] || [];
    const match = rows.find((item) => item.id === id) || null;
    return match ? cloneData(match) : null;
  }

  function readMany(table, filter = {}) {
    const store = requireTable(table);
    const rows = store.tables[table] || [];

    const filtered = rows.filter((item) => {
      return Object.entries(filter).every(([key, expected]) => {
        if (typeof expected === 'function') {
          return expected(item[key], item);
        }
        return item[key] === expected;
      });
    });

    return cloneData(filtered);
  }

  function update(table, id, changes) {
    const store = requireTable(table);
    const rows = store.tables[table] || [];
    const index = rows.findIndex((item) => item.id === id);
    if (index === -1) {
      return null;
    }

    rows[index] = {
      ...rows[index],
      ...changes,
      updatedAt: nowIso()
    };

    writeStore(store);
    return cloneData(rows[index]);
  }

  function remove(table, id) {
    const store = requireTable(table);
    const rows = store.tables[table] || [];
    const index = rows.findIndex((item) => item.id === id);
    if (index === -1) {
      return false;
    }

    rows.splice(index, 1);
    writeStore(store);
    return true;
  }

  function subscribe(table, callback) {
    if (typeof window === 'undefined' || typeof callback !== 'function') {
      return () => {};
    }

    const handler = (event) => {
      const snapshot = readStore();
      callback({
        table,
        rows: cloneData(snapshot.tables[table] || []),
        source: event?.type || 'manual'
      });
    };

    window.addEventListener('kedi-harbor-db-updated', handler);
    if (typeof window.addEventListener === 'function') {
      window.addEventListener('storage', handler);
    }

    return () => {
      window.removeEventListener('kedi-harbor-db-updated', handler);
      window.removeEventListener('storage', handler);
    };
  }

  function clear(table) {
    const store = requireTable(table);
    store.tables[table] = [];
    writeStore(store);
    return true;
  }

  function reset() {
    const resetStore = {
      dbName: DB_NAME,
      schema: DEFAULT_SCHEMA,
      tables: Object.fromEntries(Object.keys(DEFAULT_SCHEMA).map((table) => [table, [...DEFAULT_SCHEMA[table].seed]]))
    };
    if (isBrowser()) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(resetStore));
    }
    return resetStore;
  }

  function getMeta() {
    const store = readStore();
    return {
      dbName: store.dbName,
      schema: store.schema,
      tables: Object.keys(store.tables)
    };
  }

  const KediHarborDB = {
    name: DB_NAME,
    schema: DEFAULT_SCHEMA,
    init: reset,
    meta: getMeta,
    create,
    read,
    readMany,
    update,
    remove,
    clear,
    reset,
    subscribe,
    snapshot() {
      return cloneData(readStore());
    },
    list(table, filter = {}) {
      return readMany(table, filter);
    }
  };

  if (typeof window !== 'undefined') {
    window.KediHarborDB = KediHarborDB;
    window.KediDatabase = KediHarborDB;
  }

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KediHarborDB;
  }
})();
