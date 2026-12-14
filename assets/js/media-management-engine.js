/**
 * DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES
 * Admin Media & Photo Studio Engine
 * Manages categorized engineering images/videos, homepage section slots,
 * quarantined review queue, and Supabase Storage / `engineering_media` sync.
 */
(function (window, document) {
  'use strict';

  const CORE_SLOTS = [
    { key: 'hero', label: 'Homepage Hero Backdrop', desc: 'Full-width above-the-fold workshop / panel engineering visual' },
    { key: 'about', label: 'About / Lead Engineer Section', desc: 'Engineer & diagnostics showcase in company profile' },
    { key: 'why', label: 'Why Choose DE LAW Section', desc: 'Stator winding, quality control & equipment inspection visual' },
    { key: 'contact', label: 'Workshop & Field Dispatch Banner', desc: 'Contact & multi-state dispatch consultation banner' },
    { key: 'logo-light', label: 'Official Logo (Light Surfaces)', desc: 'Primary light-background emblem & print quotation mark' },
    { key: 'logo-dark', label: 'Official Logo (Dark Header)', desc: 'Navy header crest mark (preserved original aspect ratio)' }
  ];

  const VALID_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  const VALID_VIDEO_TYPES = ['video/mp4'];
  const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
  const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

  const state = {
    category: 'All Media',
    statusMode: 'all', // 'all' | 'published' | 'review' | 'hidden' | 'video'
    search: '',
    confirmDeleteId: null,
    confirmReset: false,
    pendingFile: null
  };

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolveUrl(src) {
    const clean = String(src || '').trim();
    if (!clean) return '../public/assets/aistudio/inverter__4__1f0b6220.jpg';
    if (/^(https?:|data:|blob:|\/)/i.test(clean)) return clean;
    if (clean.startsWith('../')) return clean;
    return '../' + clean;
  }

  function showToast(msg, tone) {
    const box = document.getElementById('studio-toast');
    const txt = document.getElementById('studio-toast-text');
    const icon = document.getElementById('studio-toast-icon');
    if (!box || !txt) return;
    txt.textContent = msg;
    if (icon) {
      icon.className = tone === 'error'
        ? 'fas fa-exclamation-triangle text-rose-400'
        : tone === 'warn'
          ? 'fas fa-info-circle text-amber-300'
          : 'fas fa-check-circle text-emerald-400';
    }
    box.classList.add('show');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => box.classList.remove('show'), 3800);
  }

  function getMediaList() {
    return window.DelawMedia ? window.DelawMedia.loadMediaList() : [];
  }

  function saveList(list) {
    if (window.DelawMedia) window.DelawMedia.saveMediaList(list);
  }

  function isReviewItem(item) {
    return item.reviewStatus === 'needs_review' || item.reviewStatus === 'duplicate' || item.category === 'Uncategorised / Needs Review';
  }

  async function upsertSupabaseMedia(item) {
    if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return { synced: false };
    try {
      const sb = await window.HFHSupabase.getClient();
      if (!sb) return { synced: false };
      const payload = {
        id: item.id,
        title: item.title,
        category: item.category,
        media_type: item.type || 'image',
        file_url: item.src,
        poster_url: item.poster || null,
        alt_text: item.alt || item.title,
        description: item.description || '',
        section_slot: item.sectionSlot || 'gallery',
        is_published: item.published !== false,
        review_status: item.reviewStatus || 'approved',
        sort_order: Number(item.sortOrder) || 99
      };
      const { error } = await sb.from('engineering_media').upsert(payload, { onConflict: 'id' });
      if (error) return { synced: false, error: error.message };
      return { synced: true };
    } catch (err) {
      return { synced: false, error: err && err.message };
    }
  }

  async function deleteSupabaseMedia(id) {
    if (!window.HFHSupabase || !window.HFHSupabase.isConfigured()) return;
    try {
      const sb = await window.HFHSupabase.getClient();
      if (!sb) return;
      await sb.from('engineering_media').delete().eq('id', id);
    } catch (_) { /* ignore offline */ }
  }

  function renderKpis() {
    const list = getMediaList();
    const published = list.filter(m => m.published !== false && !isReviewItem(m)).length;
    const review = list.filter(isReviewItem).length;
    const videos = list.filter(m => m.type === 'video').length;

    const set = (id, v) => {
      const el = document.getElementById(id);
      if (el) el.textContent = String(v);
    };
    set('kpi-total-media', list.length);
    set('kpi-published-media', published);
    set('kpi-review-queue', review);
    set('kpi-video-count', videos);
    const badge = document.getElementById('review-pill-count');
    if (badge) badge.textContent = String(review);
  }

  function renderCategoryTabs() {
    const host = document.getElementById('studio-category-tabs');
    if (!host || !window.DelawMedia) return;
    const list = getMediaList();
    const counts = {};
    list.forEach(m => {
      counts[m.category] = (counts[m.category] || 0) + 1;
    });

    host.innerHTML = window.DelawMedia.CATEGORIES.map(cat => {
      const active = state.category === cat;
      const count = cat === 'All Media' ? list.length : (counts[cat] || 0);
      return `<button type="button" data-cat-tab="${esc(cat)}" class="shrink-0 px-3.5 py-2 rounded-xl text-[11px] font-bold border transition ${
        active
          ? 'bg-[#10243A] text-white border-[#10243A] shadow-sm'
          : 'bg-white text-slate-700 border-slate-200 hover:border-[#F28C28]'
      }">${esc(cat)} <span class="opacity-70 ml-1">(${count})</span></button>`;
    }).join('');
  }

  function renderSectionSlotAssigner() {
    const host = document.getElementById('studio-slot-assigner');
    if (!host || !window.DelawMedia) return;
    const list = getMediaList().filter(m => m.type === 'image');
    const slots = window.DelawMedia.loadSectionSlots();

    host.innerHTML = CORE_SLOTS.map(slot => {
      const selectedId = slots[slot.key] || '';
      const activeMedia = list.find(m => m.id === selectedId) || window.DelawMedia.getSlotMedia(slot.key);
      const previewSrc = resolveUrl(activeMedia && activeMedia.src);
      return `
        <div class="bg-[#F4F6F8] border border-slate-200 rounded-2xl p-4 flex flex-col gap-3">
          <div class="flex items-start gap-3">
            <div class="w-20 h-16 rounded-xl bg-white border border-slate-200 overflow-hidden shrink-0 flex items-center justify-center p-1">
              <img src="${esc(previewSrc)}" alt="${esc(slot.label)}" class="w-full h-full ${slot.key.startsWith('logo') ? 'object-contain' : 'object-cover rounded-lg'}">
            </div>
            <div class="min-w-0 flex-1">
              <div class="text-xs font-extrabold text-[#10243A]">${esc(slot.label)}</div>
              <div class="text-[11px] text-slate-500 mt-0.5 leading-snug">${esc(slot.desc)}</div>
            </div>
          </div>
          <select data-slot-select="${esc(slot.key)}" class="w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs font-semibold text-[#10243A] focus:outline-none focus:border-[#F28C28]">
            ${list.map(m => `<option value="${esc(m.id)}" ${m.id === (activeMedia && activeMedia.id) ? 'selected' : ''}>${esc(m.title)} (${esc(m.category)})</option>`).join('')}
          </select>
        </div>
      `;
    }).join('');
  }

  function getFilteredMedia() {
    const q = state.search.trim().toLowerCase();
    return getMediaList()
      .filter(m => {
        if (state.category !== 'All Media' && m.category !== state.category) return false;
        if (state.statusMode === 'published') return m.published !== false && !isReviewItem(m);
        if (state.statusMode === 'review') return isReviewItem(m);
        if (state.statusMode === 'hidden') return m.published === false;
        if (state.statusMode === 'video') return m.type === 'video';
        return true;
      })
      .filter(m => {
        if (!q) return true;
        return [m.title, m.category, m.description, m.alt, m.sectionSlot, m.src]
          .some(v => String(v || '').toLowerCase().includes(q));
      })
      .sort((a, b) => (Number(a.sortOrder) || 999) - (Number(b.sortOrder) || 999));
  }

  function renderMediaGrid() {
    const grid = document.getElementById('studio-media-grid');
    const empty = document.getElementById('studio-media-empty');
    const countLabel = document.getElementById('studio-filtered-count');
    if (!grid) return;

    const items = getFilteredMedia();
    if (countLabel) {
      countLabel.textContent = `Showing ${items.length} media asset${items.length === 1 ? '' : 's'}`;
    }

    if (!items.length) {
      grid.innerHTML = '';
      if (empty) empty.classList.remove('hidden');
      return;
    }
    if (empty) empty.classList.add('hidden');

    grid.innerHTML = items.map(item => {
      const reviewFlag = isReviewItem(item);
      const isLogo = item.category === 'Company Flyers & Branding' || (item.sectionSlot && item.sectionSlot.startsWith('logo'));
      const statusBadge = item.reviewStatus === 'duplicate'
        ? '<span class="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-[10px] font-extrabold uppercase">Duplicate (Quarantined)</span>'
        : reviewFlag
          ? '<span class="px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 text-[10px] font-extrabold uppercase">Review Queue</span>'
          : item.published !== false
            ? '<span class="px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-extrabold uppercase">Published</span>'
            : '<span class="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[10px] font-extrabold uppercase">Hidden</span>';

      const mediaPreview = item.type === 'video'
        ? `<video class="w-full h-full object-cover bg-black" controls preload="metadata" ${item.poster ? `poster="${esc(resolveUrl(item.poster))}"` : ''}>
             <source src="${esc(resolveUrl(item.src))}${item.poster ? '' : '#t=0.5'}" type="video/mp4">
           </video>`
        : `<img src="${esc(resolveUrl(item.src))}" alt="${esc(item.alt || item.title)}" loading="lazy" class="w-full h-full ${isLogo ? 'object-contain bg-white p-2' : 'object-cover'}">`;

      const confirmDel = state.confirmDeleteId === item.id;

      return `
        <article class="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm flex flex-col">
          <div class="relative h-48 bg-slate-100 overflow-hidden">
            ${mediaPreview}
            <div class="absolute top-2.5 left-2.5 flex flex-wrap gap-1.5">
              ${statusBadge}
              <span class="px-2 py-0.5 rounded-md bg-[#10243A]/90 text-white text-[10px] font-bold uppercase">${esc(item.sectionSlot || 'gallery')}</span>
            </div>
            <span class="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/70 text-white text-[10px] font-bold">#${Number(item.sortOrder) || 99}</span>
          </div>
          <div class="p-4 flex-1 flex flex-col justify-between gap-3">
            <div class="space-y-1.5">
              <div class="text-[11px] font-extrabold uppercase tracking-wider text-[#F28C28]">${esc(item.category)}</div>
              <h3 class="text-sm font-extrabold text-[#10243A] leading-snug line-clamp-2">${esc(item.title)}</h3>
              <p class="text-xs text-slate-500 line-clamp-2">${esc(item.description || item.alt || '')}</p>
            </div>
            <div class="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-1.5">
              <button type="button" data-media-edit="${esc(item.id)}" class="flex-1 px-3 py-2 rounded-xl bg-[#10243A] hover:bg-[#193554] text-white text-[11px] font-bold transition">
                <i class="fas fa-pen mr-1"></i>Edit
              </button>
              <button type="button" data-media-toggle="${esc(item.id)}" class="px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#10243A] text-[11px] font-bold transition">
                ${reviewFlag ? 'Approve' : (item.published !== false ? 'Hide' : 'Publish')}
              </button>
              ${confirmDel
                ? `<button type="button" data-media-delete-confirm="${esc(item.id)}" class="px-3 py-2 rounded-xl bg-rose-600 text-white text-[11px] font-extrabold transition">Confirm</button>
                   <button type="button" data-media-delete-cancel class="px-2.5 py-2 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold">Cancel</button>`
                : `<button type="button" data-media-delete="${esc(item.id)}" class="px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-bold transition" title="Remove asset"><i class="fas fa-trash-alt"></i></button>`
              }
            </div>
          </div>
        </article>
      `;
    }).join('');
  }

  function populateSelectOptions() {
    if (!window.DelawMedia) return;
    const cats = window.DelawMedia.CATEGORIES.filter(c => c !== 'All Media');
    ['up-category', 'ed-category'].forEach(id => {
      const sel = document.getElementById(id);
      if (!sel) return;
      sel.innerHTML = cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');
    });
  }

  function openEditModal(id) {
    const item = getMediaList().find(m => m.id === id);
    if (!item) return;
    document.getElementById('ed-media-id').value = item.id;
    document.getElementById('ed-title').value = item.title || '';
    document.getElementById('ed-category').value = item.category || 'Engineering Workshop';
    document.getElementById('ed-slot').value = item.sectionSlot || 'gallery';
    document.getElementById('ed-sort').value = Number(item.sortOrder) || 99;
    document.getElementById('ed-alt').value = item.alt || '';
    document.getElementById('ed-desc').value = item.description || '';
    document.getElementById('ed-review-status').value = item.reviewStatus || 'approved';
    document.getElementById('ed-published').checked = item.published !== false;
    const prev = document.getElementById('ed-preview-img');
    if (prev) prev.src = resolveUrl(item.type === 'video' ? (item.poster || 'public/assets/aistudio/inverter__20__1a4d1b9b.jpg') : item.src);
    const modal = document.getElementById('modal-media-edit');
    if (modal) modal.classList.add('open');
  }

  function closeEditModal() {
    const modal = document.getElementById('modal-media-edit');
    if (modal) modal.classList.remove('open');
  }

  function readFileAsDataUrl(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
  }

  async function handleUploadSubmit(e) {
    e.preventDefault();
    const file = state.pendingFile;
    const urlInput = (document.getElementById('up-src-url').value || '').trim();
    const title = (document.getElementById('up-title').value || '').trim();
    const category = document.getElementById('up-category').value;
    const slot = document.getElementById('up-slot').value;
    const alt = (document.getElementById('up-alt').value || '').trim() || title;
    const desc = (document.getElementById('up-desc').value || '').trim() || title;
    const published = document.getElementById('up-published').checked;

    if (!title) {
      showToast('Please enter a descriptive asset title.', 'warn');
      return;
    }
    if (!file && !urlInput) {
      showToast('Select a validated image/video file or supply a verified asset path.', 'warn');
      return;
    }

    let mediaType = 'image';
    let finalUrl = urlInput;

    const btn = document.getElementById('up-submit-btn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Uploading...';
    }

    try {
      if (file) {
        const isVideo = VALID_VIDEO_TYPES.includes(file.type);
        const isImg = VALID_IMAGE_TYPES.includes(file.type);
        if (!isVideo && !isImg) {
          throw new Error('Only JPG, PNG, WEBP images and MP4 videos are permitted.');
        }
        if (isImg && file.size > MAX_IMAGE_BYTES) {
          throw new Error('Image exceeds 10 MB size limit.');
        }
        if (isVideo && file.size > MAX_VIDEO_BYTES) {
          throw new Error('Video exceeds 60 MB size limit.');
        }
        mediaType = isVideo ? 'video' : 'image';

        let uploadedToBucket = false;
        if (window.HFHSupabase && window.HFHSupabase.isConfigured()) {
          try {
            const sb = await window.HFHSupabase.getClient();
            if (sb) {
              const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
              const objectPath = `uploads/${Date.now()}-${safeName}`;
              const { error: upErr } = await sb.storage.from('engineering-media').upload(objectPath, file, {
                cacheControl: '3600',
                upsert: false
              });
              if (!upErr) {
                const { data: pubData } = sb.storage.from('engineering-media').getPublicUrl(objectPath);
                if (pubData && pubData.publicUrl) {
                  finalUrl = pubData.publicUrl;
                  uploadedToBucket = true;
                }
              }
            }
          } catch (_) {
            // Fall back cleanly if bucket is not yet provisioned
          }
        }

        if (!uploadedToBucket) {
          if (file.size > 2.2 * 1024 * 1024) {
            throw new Error('Cloud storage is unavailable for files larger than 2 MB offline. Connect Supabase storage or compress the file.');
          }
          finalUrl = await readFileAsDataUrl(file);
        }
      } else if (/\.mp4($|\?)/i.test(finalUrl)) {
        mediaType = 'video';
      }

      const list = getMediaList();
      const newItem = {
        id: 'dl-custom-' + Date.now(),
        title,
        category,
        type: mediaType,
        src: finalUrl,
        alt,
        description: desc,
        sectionSlot: slot,
        published,
        reviewStatus: category === 'Uncategorised / Needs Review' ? 'needs_review' : 'approved',
        sortOrder: list.length + 1
      };

      list.unshift(newItem);
      saveList(list);
      if (['hero', 'about', 'why', 'contact', 'logo-light', 'logo-dark'].includes(slot) && window.DelawMedia) {
        const slots = window.DelawMedia.loadSectionSlots();
        slots[slot] = newItem.id;
        window.DelawMedia.saveSectionSlots(slots);
      }

      const dbRes = await upsertSupabaseMedia(newItem);
      state.pendingFile = null;
      document.getElementById('form-media-upload').reset();
      const previewEl = document.getElementById('up-file-preview');
      if (previewEl) previewEl.innerHTML = '';

      renderAll();
      showToast(dbRes.synced ? 'Media uploaded and synced to Supabase database.' : 'Media added to DE LAW Media Studio.');
    } catch (err) {
      showToast(err.message || 'Upload failed.', 'error');
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-cloud-upload-alt mr-1.5"></i>Save Media Asset';
      }
    }
  }

  function renderAll() {
    renderKpis();
    renderCategoryTabs();
    renderSectionSlotAssigner();
    renderMediaGrid();
  }

  function wireEvents() {
    const searchEl = document.getElementById('studio-search-input');
    if (searchEl) {
      searchEl.addEventListener('input', e => {
        state.search = e.target.value || '';
        renderMediaGrid();
      });
    }

    document.querySelectorAll('[data-status-mode]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.statusMode = btn.getAttribute('data-status-mode') || 'all';
        document.querySelectorAll('[data-status-mode]').forEach(b => {
          const active = b.getAttribute('data-status-mode') === state.statusMode;
          b.className = `px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
            active ? 'bg-[#F28C28] text-[#10243A] border-[#F28C28]' : 'bg-white text-slate-700 border-slate-200 hover:border-slate-400'
          }`;
        });
        renderMediaGrid();
      });
    });

    const catHost = document.getElementById('studio-category-tabs');
    if (catHost) {
      catHost.addEventListener('click', e => {
        const btn = e.target.closest('[data-cat-tab]');
        if (!btn) return;
        state.category = btn.getAttribute('data-cat-tab') || 'All Media';
        renderCategoryTabs();
        renderMediaGrid();
      });
    }

    const slotHost = document.getElementById('studio-slot-assigner');
    if (slotHost) {
      slotHost.addEventListener('change', async e => {
        const sel = e.target.closest('[data-slot-select]');
        if (!sel || !window.DelawMedia) return;
        const slotKey = sel.getAttribute('data-slot-select');
        const mediaId = sel.value;
        const slots = window.DelawMedia.loadSectionSlots();
        slots[slotKey] = mediaId;
        window.DelawMedia.saveSectionSlots(slots);

        const list = getMediaList();
        const target = list.find(m => m.id === mediaId);
        if (target) {
          target.sectionSlot = slotKey;
          target.published = true;
          saveList(list);
          await upsertSupabaseMedia(target);
        }
        renderAll();
        showToast(`Assigned section slot "${slotKey}" to active asset.`);
      });
    }

    const grid = document.getElementById('studio-media-grid');
    if (grid) {
      grid.addEventListener('click', async e => {
        const editBtn = e.target.closest('[data-media-edit]');
        if (editBtn) {
          openEditModal(editBtn.getAttribute('data-media-edit'));
          return;
        }
        const toggleBtn = e.target.closest('[data-media-toggle]');
        if (toggleBtn) {
          const id = toggleBtn.getAttribute('data-media-toggle');
          const list = getMediaList();
          const item = list.find(m => m.id === id);
          if (!item) return;
          if (isReviewItem(item)) {
            item.reviewStatus = 'approved';
            if (item.category === 'Uncategorised / Needs Review') {
              item.category = 'Completed Engineering Projects';
            }
            item.published = true;
            showToast(`Approved "${item.title}" for public showcase.`);
          } else {
            item.published = item.published === false;
            showToast(item.published ? `Published "${item.title}".` : `Hidden "${item.title}" from storefront.`);
          }
          saveList(list);
          await upsertSupabaseMedia(item);
          renderAll();
          return;
        }
        const delBtn = e.target.closest('[data-media-delete]');
        if (delBtn) {
          state.confirmDeleteId = delBtn.getAttribute('data-media-delete');
          renderMediaGrid();
          return;
        }
        if (e.target.closest('[data-media-delete-cancel]')) {
          state.confirmDeleteId = null;
          renderMediaGrid();
          return;
        }
        const delConfirmBtn = e.target.closest('[data-media-delete-confirm]');
        if (delConfirmBtn) {
          const id = delConfirmBtn.getAttribute('data-media-delete-confirm');
          const next = getMediaList().filter(m => m.id !== id);
          state.confirmDeleteId = null;
          saveList(next);
          await deleteSupabaseMedia(id);
          renderAll();
          showToast('Media asset removed from active studio catalog.');
        }
      });
    }

    const fileInput = document.getElementById('up-file-input');
    if (fileInput) {
      fileInput.addEventListener('change', () => {
        const file = fileInput.files && fileInput.files[0];
        state.pendingFile = file || null;
        const prev = document.getElementById('up-file-preview');
        if (!prev) return;
        if (!file) {
          prev.innerHTML = '';
          return;
        }
        const valid = VALID_IMAGE_TYPES.includes(file.type) || VALID_VIDEO_TYPES.includes(file.type);
        if (!valid) {
          state.pendingFile = null;
          prev.innerHTML = '<span class="text-xs font-bold text-rose-600">Invalid file type. Allowed: JPG, PNG, WEBP, MP4.</span>';
          return;
        }
        const objectUrl = URL.createObjectURL(file);
        prev.innerHTML = VALID_VIDEO_TYPES.includes(file.type)
          ? `<video src="${esc(objectUrl)}" class="w-36 h-24 rounded-xl object-cover border border-slate-200" controls muted></video>
             <span class="text-xs font-semibold text-slate-600">${esc(file.name)} (${Math.round(file.size / 1024)} KB)</span>`
          : `<img src="${esc(objectUrl)}" alt="Upload preview" class="w-24 h-24 rounded-xl object-cover border border-slate-200">
             <span class="text-xs font-semibold text-slate-600">${esc(file.name)} (${Math.round(file.size / 1024)} KB)</span>`;
      });
    }

    const upForm = document.getElementById('form-media-upload');
    if (upForm) upForm.addEventListener('submit', handleUploadSubmit);

    const edForm = document.getElementById('form-media-edit');
    if (edForm) {
      edForm.addEventListener('submit', async e => {
        e.preventDefault();
        const id = document.getElementById('ed-media-id').value;
        const list = getMediaList();
        const item = list.find(m => m.id === id);
        if (!item) return;

        item.title = (document.getElementById('ed-title').value || '').trim() || item.title;
        item.category = document.getElementById('ed-category').value;
        item.sectionSlot = document.getElementById('ed-slot').value;
        item.sortOrder = Math.max(1, parseInt(document.getElementById('ed-sort').value, 10) || 99);
        item.alt = (document.getElementById('ed-alt').value || '').trim() || item.title;
        item.description = (document.getElementById('ed-desc').value || '').trim();
        item.reviewStatus = document.getElementById('ed-review-status').value;
        item.published = document.getElementById('ed-published').checked;

        saveList(list);
        if (['hero', 'about', 'why', 'contact', 'logo-light', 'logo-dark'].includes(item.sectionSlot) && item.published && window.DelawMedia) {
          const slots = window.DelawMedia.loadSectionSlots();
          slots[item.sectionSlot] = item.id;
          window.DelawMedia.saveSectionSlots(slots);
        }
        await upsertSupabaseMedia(item);
        closeEditModal();
        renderAll();
        showToast('Asset metadata & classification updated.');
      });
    }

    document.querySelectorAll('[data-close-media-modal]').forEach(btn => {
      btn.addEventListener('click', closeEditModal);
    });

    const resetBtn = document.getElementById('btn-reset-media-defaults');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (!state.confirmReset) {
          state.confirmReset = true;
          resetBtn.textContent = 'Click again to restore defaults';
          setTimeout(() => {
            state.confirmReset = false;
            resetBtn.innerHTML = '<i class="fas fa-undo mr-1.5"></i>Restore Verified Catalog';
          }, 4000);
          return;
        }
        state.confirmReset = false;
        resetBtn.innerHTML = '<i class="fas fa-undo mr-1.5"></i>Restore Verified Catalog';
        if (window.DelawMedia) {
          window.DelawMedia.saveMediaList(window.DelawMedia.DEFAULT_MEDIA);
          window.DelawMedia.saveSectionSlots({
            hero: 'dl-hero-panel-motor',
            about: 'dl-about-ceo-banner',
            why: 'dl-why-commercial-rack',
            contact: 'dl-contact-wood-plaque',
            'logo-light': 'dl-logo-light',
            'logo-dark': 'dl-logo-dark'
          });
          renderAll();
          showToast(`Restored canonical ${window.DelawMedia.DEFAULT_MEDIA.length}-asset DE LAW engineering library.`);
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', async () => {
    const gate = window.HFHSupabase ? await window.HFHSupabase.requireAdmin() : { ok: false, reason: 'not-configured' };
    if (!gate.ok) {
      const main = document.querySelector('main') || document.body;
      main.innerHTML =
        '<div class="max-w-xl mx-auto my-16 bg-white rounded-2xl border border-rose-200 p-8 text-center space-y-4 shadow-sm">' +
        '<h1 class="text-2xl font-extrabold text-[#10243A]">Administrator Access Required</h1>' +
        '<p class="text-sm text-slate-600">' +
        (gate.reason === 'unauthenticated'
          ? 'Please sign in with an authorized DE LAW administrator account to manage workshop media.'
          : gate.reason === 'not-configured'
            ? 'Supabase authentication must be configured for admin media studio access.'
            : 'Your account does not have administrator privileges.') +
        '</p><a href="../auth.html?redirect=admin/media-management.html" class="inline-block px-5 py-2.5 rounded-xl bg-[#10243A] text-white text-xs font-extrabold uppercase tracking-wider">Sign In as Admin</a></div>';
      return;
    }

    populateSelectOptions();
    wireEvents();
    renderAll();
    if (window.DelawMedia && typeof window.DelawMedia.syncFromSupabase === 'function') {
      await window.DelawMedia.syncFromSupabase();
      renderAll();
    }
  });

  window.DelawMediaAdmin = {
    renderAll,
    openEditModal
  };
})(window, document);
