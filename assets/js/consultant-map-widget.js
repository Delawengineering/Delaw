/**
 * DE LAW Electrical & Rewinding Engineering Services — Workshop Locator & Dispatch Map Widget
 * Workshop: Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State
 * Contact: 08167404788 | delawjoseph0@gmail.com
 */
(function (window, document) {
    'use strict';

    const ADDRESS_TEXT = 'Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State (Serving Ekiti State, Lagos State, Ogun State & Worldwide Consultation)';
    const PHONE_1 = '08167404788';
    const EMAIL_ADDR = 'delawjoseph0@gmail.com';
    const WA_PHONE = '2348167404788';
    const MAP_EMBED_ROAD = 'https://maps.google.com/maps?q=Owode+Ijako,+along+Sango+Ota+Road,+Kuburatu+Alawa+Street,+29A,+Ogun+State,+Nigeria&t=m&z=14&ie=UTF8&iwloc=&output=embed';
    const MAP_EMBED_SAT = 'https://maps.google.com/maps?q=Owode+Ijako,+along+Sango+Ota+Road,+Kuburatu+Alawa+Street,+29A,+Ogun+State,+Nigeria&t=k&z=14&ie=UTF8&iwloc=&output=embed';
    const MAP_DIRECTIONS_URL = 'https://www.google.com/maps/search/?api=1&query=Owode+Ijako+along+Sango+Ota+Road+Kuburatu+Alawa+Street+29A+Ogun+State+Nigeria';

    function injectWidgetStyles() {
        if (document.getElementById('kedi-location-widget-styles')) return;
        const style = document.createElement('style');
        style.id = 'kedi-location-widget-styles';
        style.textContent = `
            .klm-section {
                background: linear-gradient(135deg, #0b1827 0%, #10243a 60%, #16304d 100%);
                color: #f8fafc;
                padding: 56px 20px;
                border-top: 1px solid rgba(242, 140, 40, 0.35);
                font-family: 'Plus Jakarta Sans', 'Public Sans', system-ui, -apple-system, sans-serif;
            }
            .klm-container {
                max-width: 1280px;
                margin: 0 auto;
                display: grid;
                grid-template-columns: minmax(0, 1fr) minmax(0, 1.35fr);
                gap: 28px;
                align-items: stretch;
            }
            @media (max-width: 991px) {
                .klm-container { grid-template-columns: 1fr; }
            }
            .klm-card {
                background: rgba(255, 255, 255, 0.05);
                border: 1px solid rgba(242, 140, 40, 0.28);
                border-radius: 24px;
                padding: 28px;
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                backdrop-filter: blur(10px);
            }
            .klm-badge {
                display: inline-flex;
                align-items: center;
                gap: 8px;
                background: rgba(242, 140, 40, 0.16);
                border: 1px solid rgba(242, 140, 40, 0.45);
                color: #fdba74;
                padding: 5px 12px;
                border-radius: 9999px;
                font-size: 11px;
                font-weight: 800;
                letter-spacing: 0.1em;
                text-transform: uppercase;
                margin-bottom: 14px;
                width: fit-content;
            }
            .klm-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
                background: #f28c28;
                box-shadow: 0 0 0 4px rgba(242, 140, 40, 0.25);
            }
            .klm-heading {
                font-size: 24px;
                font-weight: 900;
                color: #ffffff;
                margin: 0 0 18px;
                line-height: 1.2;
            }
            .klm-info-box {
                background: rgba(11, 24, 39, 0.65);
                border: 1px solid rgba(255, 255, 255, 0.1);
                border-radius: 16px;
                padding: 16px 18px;
                margin-bottom: 14px;
            }
            .klm-info-label {
                font-size: 11px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.1em;
                color: #f28c28;
                margin-bottom: 6px;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .klm-info-text {
                font-size: 14px;
                line-height: 1.65;
                color: #e2e8f0;
                margin: 0;
            }
            .klm-actions {
                display: grid;
                grid-template-columns: repeat(2, minmax(0, 1fr));
                gap: 10px;
                margin-top: 8px;
            }
            @media (max-width: 480px) {
                .klm-actions { grid-template-columns: 1fr; }
            }
            .klm-btn {
                display: inline-flex;
                align-items: center;
                justify-content: center;
                gap: 8px;
                padding: 11px 14px;
                border-radius: 12px;
                font-size: 12px;
                font-weight: 800;
                text-decoration: none;
                border: 1px solid transparent;
                cursor: pointer;
                transition: transform 0.2s ease, opacity 0.2s ease;
            }
            .klm-btn:hover { transform: translateY(-2px); opacity: 0.94; }
            .klm-btn-wa { background: #25d366; color: #052e16; }
            .klm-btn-call { background: #f28c28; color: #ffffff; }
            .klm-btn-ghost { background: rgba(255, 255, 255, 0.08); color: #f8fafc; border-color: rgba(255, 255, 255, 0.18); }
            .klm-map-card {
                background: rgba(255, 255, 255, 0.04);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 24px;
                padding: 16px;
                display: flex;
                flex-direction: column;
                gap: 12px;
            }
            .klm-map-head {
                display: flex;
                align-items: center;
                justify-content: space-between;
                flex-wrap: wrap;
                gap: 10px;
            }
            .klm-map-toggle {
                display: inline-flex;
                background: rgba(11, 24, 39, 0.75);
                border: 1px solid rgba(255, 255, 255, 0.14);
                border-radius: 999px;
                padding: 3px;
                gap: 4px;
            }
            .klm-map-toggle button {
                border: none;
                background: transparent;
                color: #cbd5e1;
                font-size: 11px;
                font-weight: 800;
                padding: 5px 12px;
                border-radius: 999px;
                cursor: pointer;
            }
            .klm-map-toggle button.active {
                background: #f28c28;
                color: #ffffff;
            }
            .klm-map-frame {
                width: 100%;
                min-height: 300px;
                flex: 1;
                border: 0;
                border-radius: 16px;
                background: #0b1827;
            }
        `;
        document.head.appendChild(style);
    }

    function renderLocationWidget() {
        const container = document.getElementById('kedi-location-map-section');
        if (!container) return;
        injectWidgetStyles();

        container.innerHTML = `
            <div class="klm-section">
                <div class="klm-container">
                    <div class="klm-card">
                        <div>
                            <div class="klm-badge"><span class="klm-dot"></span> Engineering Workshop &amp; Field Dispatch</div>
                            <h3 class="klm-heading">Visit DE LAW Workshop or Book Field Service</h3>
                            <div class="klm-info-box">
                                <div class="klm-info-label"><i class="fas fa-map-marker-alt"></i> Workshop Address</div>
                                <p class="klm-info-text">${ADDRESS_TEXT}</p>
                            </div>
                            <div class="klm-info-box">
                                <div class="klm-info-label"><i class="fas fa-phone-alt"></i> Direct Engineering Desk</div>
                                <p class="klm-info-text">
                                    <strong>Call / WhatsApp:</strong> <a href="tel:+234${PHONE_1.slice(1)}" style="color:#fdba74;text-decoration:none;font-weight:800;">${PHONE_1}</a><br>
                                    <strong>Email:</strong> <a href="mailto:${EMAIL_ADDR}" style="color:#fdba74;text-decoration:none;font-weight:800;">${EMAIL_ADDR}</a><br>
                                    <strong>Hours:</strong> Mon &ndash; Sat, 8:00 AM &ndash; 6:30 PM WAT (Emergency Dispatch Available)
                                </p>
                            </div>
                        </div>
                        <div class="klm-actions">
                            <a class="klm-btn klm-btn-call" href="tel:+234${PHONE_1.slice(1)}"><i class="fas fa-phone-alt"></i> Call ${PHONE_1}</a>
                            <a class="klm-btn klm-btn-wa" href="https://wa.me/${WA_PHONE}?text=${encodeURIComponent('Hello DE LAW Electrical & Rewinding Engineering Services! I need an inspection or service quotation.')}" target="_blank" rel="noopener"><i class="fab fa-whatsapp"></i> WhatsApp Engineer</a>
                            <a class="klm-btn klm-btn-ghost" href="mailto:${EMAIL_ADDR}"><i class="fas fa-envelope"></i> Email Engineering</a>
                            <a class="klm-btn klm-btn-ghost" href="${MAP_DIRECTIONS_URL}" target="_blank" rel="noopener"><i class="fas fa-directions"></i> Workshop Directions</a>
                        </div>
                    </div>
                    <div class="klm-map-card">
                        <div class="klm-map-head">
                            <span style="font-size:13px;font-weight:800;color:#f8fafc;"><i class="fas fa-bolt" style="color:#f28c28;margin-right:6px;"></i>Owode Ijako, Sango Ota Workshop &amp; Service Coverage</span>
                            <div class="klm-map-toggle">
                                <button type="button" class="active" data-map-mode="road">Road</button>
                                <button type="button" data-map-mode="sat">Satellite</button>
                            </div>
                        </div>
                        <iframe class="klm-map-frame" id="klm-map-iframe" src="${MAP_EMBED_ROAD}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="DE LAW Workshop Location"></iframe>
                    </div>
                </div>
            </div>
        `;

        container.querySelectorAll('[data-map-mode]').forEach(btn => {
            btn.addEventListener('click', () => {
                container.querySelectorAll('[data-map-mode]').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                const iframe = document.getElementById('klm-map-iframe');
                if (iframe) iframe.src = btn.getAttribute('data-map-mode') === 'sat' ? MAP_EMBED_SAT : MAP_EMBED_ROAD;
            });
        });
    }

    document.addEventListener('DOMContentLoaded', renderLocationWidget);
})(window, document);
