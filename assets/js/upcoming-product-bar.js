/**
 * DE LAW Electrical & Rewinding Engineering Services — Shared Upcoming Service Pipeline Bar
 * Lets admins add/remove upcoming engineering service packages from Promo/Portal studios.
 */
(function (window, document) {
    'use strict';

    const CATEGORIES = [
        'Motor Rewinding & Coil Repairs',
        'Electrical Installations & Wiring',
        'Industrial Electrical Engineering',
        'Solar & Inverter Systems',
        'Water Pumps & Pressure Systems',
        'Generator Repair & Servicing',
        'Appliance & Heating Repairs',
        'Washing Machine Maintenance'
    ];

    const SAMPLE_IMAGES = [
        'public/assets/aistudio/inverter__4__1f0b6220.jpg',
        'public/assets/aistudio/pumping_machhine__5__4ebb3477.jpg',
        'public/assets/aistudio/inverter__1__9a0427b6.jpg',
        'public/assets/aistudio/inverter__12__2b892944.jpg',
        'public/assets/aistudio/pumping_machhine__2__8c468c1e.jpg',
        'public/assets/aistudio/solar-panel__1__b3df6c50.jpg',
        'public/assets/aistudio/solar1_45f263de.jpg',
        'public/assets/aistudio/washing_machine_repair_be9c140c.webp'
    ];

    function esc(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function mountUpcomingBar() {
        const host = document.getElementById('kedi-upcoming-bar');
        if (!host || !window.KediCatalogRegistry) return;

        const upcoming = window.KediCatalogRegistry.getUpcomingProducts();

        host.innerHTML = `
            <div style="background:#ffffff;border:1px solid #cbd5e1;border-radius:1.5rem;padding:1.25rem 1.5rem;box-shadow:0 4px 14px rgba(15,23,42,0.04);">
                <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;">
                    <div>
                        <span style="font-size:10px;font-weight:900;text-transform:uppercase;letter-spacing:0.2em;color:#F28C28;">
                            <i class="fas fa-tools"></i> Upcoming Engineering Package Pipeline (${upcoming.length})
                        </span>
                        <h3 style="margin:2px 0 0;font-size:17px;font-weight:900;color:#10243A;">All Scheduled Engineering Packages Synced</h3>
                        <p style="margin:2px 0 0;font-size:12px;color:#64748b;">Every upcoming engineering item below syncs automatically across Service Promos, Rate Effects, Campaigns, and Banners.</p>
                    </div>
                    <button type="button" id="kedi-upc-toggle-btn" style="background:#10243A;color:#fff;border:none;border-radius:12px;padding:9px 16px;font-size:11px;font-weight:900;text-transform:uppercase;letter-spacing:0.08em;cursor:pointer;">
                        <i class="fas fa-plus"></i> Add Engineering Package
                    </button>
                </div>

                <form id="kedi-upc-form" style="display:none;margin-top:14px;padding-top:14px;border-top:1px dashed #cbd5e1;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;align-items:end;">
                    <div>
                        <label style="display:block;font-size:10px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:4px;">Package Name *</label>
                        <input id="kupc-name" type="text" required placeholder="e.g. 10kVA Hybrid Lithium Package" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;font-weight:600;">
                    </div>
                    <div>
                        <label style="display:block;font-size:10px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:4px;">Department</label>
                        <select id="kupc-cat" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;font-weight:600;">
                            ${CATEGORIES.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('')}
                        </select>
                    </div>
                    <div>
                        <label style="display:block;font-size:10px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:4px;">Estimate (&#8358;)</label>
                        <input id="kupc-price" type="number" min="500" required value="45000" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;font-weight:600;">
                    </div>
                    <div>
                        <label style="display:block;font-size:10px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:4px;">Schedule Window</label>
                        <input id="kupc-date" type="text" value="Q1 Dispatch" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;font-weight:600;">
                    </div>
                    <div>
                        <label style="display:block;font-size:10px;font-weight:800;text-transform:uppercase;color:#475569;margin-bottom:4px;">Verified Engineering Photo</label>
                        <select id="kupc-img" style="width:100%;padding:7px 10px;border:1px solid #cbd5e1;border-radius:10px;font-size:12px;font-weight:600;">
                            ${SAMPLE_IMAGES.map(im => `<option value="${esc(im)}">${esc(im.split('/').pop())}</option>`).join('')}
                        </select>
                    </div>
                    <button type="submit" style="background:#F28C28;color:#10243A;border:none;border-radius:10px;padding:9px 14px;font-size:11px;font-weight:900;text-transform:uppercase;cursor:pointer;">Save &amp; Sync</button>
                </form>

                <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
                    ${upcoming.map(u => `
                        <span style="display:inline-flex;align-items:center;gap:6px;background:#fff7ed;border:1px solid #fed7aa;color:#9a3412;padding:4px 10px;border-radius:9999px;font-size:11px;font-weight:800;">
                            <i class="fas fa-bolt" style="color:#F28C28;"></i>
                            <span>${esc(u.name)}</span>
                            <span style="opacity:0.75;">(${esc(u.releaseDate || 'Scheduled')})</span>
                        </span>
                    `).join('')}
                </div>
            </div>
        `;

        const toggleBtn = document.getElementById('kedi-upc-toggle-btn');
        const form = document.getElementById('kedi-upc-form');
        if (toggleBtn && form) {
            toggleBtn.onclick = () => {
                const open = form.style.display === 'grid';
                form.style.display = open ? 'none' : 'grid';
            };
            form.onsubmit = (e) => {
                e.preventDefault();
                const nameRaw = document.getElementById('kupc-name').value.trim();
                const name = nameRaw.toLowerCase().includes('upcoming') ? nameRaw : `${nameRaw} (Upcoming)`;
                window.KediCatalogRegistry.addUpcomingProduct({
                    name,
                    category: document.getElementById('kupc-cat').value,
                    price: Number(document.getElementById('kupc-price').value) || 45000,
                    releaseDate: document.getElementById('kupc-date').value.trim() || 'Scheduled',
                    img: document.getElementById('kupc-img').value
                });
                mountUpcomingBar();
            };
        }
    }

    document.addEventListener('DOMContentLoaded', mountUpcomingBar);
    window.addEventListener('kediCatalogUpdated', mountUpcomingBar);
    window.mountKediUpcomingBar = mountUpcomingBar;
})(window, document);
