/**
 * DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES
 * Printable Formal Quotations, Invoices & Service Receipts Engine
 * Preserves official DE LAW logo aspect ratio and clean @media print output.
 */
(function () {
  "use strict";

  var BUSINESS = {
    name: "DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES",
    shortName: "DE LAW ENGINEERING",
    address: "Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State, Nigeria",
    phone: "08167404788",
    whatsapp: "2348167404788",
    email: "delawjoseph0@gmail.com",
    coverage: "Ogun State, Lagos State, Ekiti State & Nationwide Dispatch",
    logoLight: "public/assets/aistudio/logo_4fbc1c26.jpg",
    bankNote: "OPay / Business Settlement: 08167404788 — DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES"
  };

  function escapeHtml(val) {
    return String(val == null ? "" : val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function formatNaira(amount) {
    var num = Number(amount);
    if (!Number.isFinite(num)) num = 0;
    return "NGN " + num.toLocaleString("en-NG", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
  }

  function normalizeType(type) {
    var t = String(type || "quotation").toLowerCase();
    if (t === "invoice" || t === "receipt" || t === "quotation") return t;
    return "quotation";
  }

  function ensurePrintStyles() {
    if (document.getElementById("delaw-documents-style")) return;
    var style = document.createElement("style");
    style.id = "delaw-documents-style";
    style.textContent = [
      "#delaw-doc-modal-root { position: fixed; inset: 0; z-index: 99990; background: rgba(16, 36, 58, 0.78); backdrop-filter: blur(4px); display: flex; align-items: flex-start; justify-content: center; overflow-y: auto; padding: 24px 16px; font-family: 'Plus Jakarta Sans', 'Public Sans', system-ui, sans-serif; }",
      "#delaw-doc-shell { width: 100%; max-width: 860px; background: #ffffff; border-radius: 14px; box-shadow: 0 24px 60px rgba(10, 22, 36, 0.35); overflow: hidden; border: 1px solid #d9e1ea; }",
      "#delaw-doc-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; padding: 14px 20px; background: #10243A; color: #ffffff; }",
      "#delaw-doc-toolbar .delaw-doc-btn { display: inline-flex; align-items: center; gap: 8px; padding: 9px 15px; border-radius: 8px; font-size: 13px; font-weight: 700; cursor: pointer; text-decoration: none; border: none; transition: opacity 0.15s ease; }",
      "#delaw-doc-toolbar .delaw-doc-btn:hover { opacity: 0.92; }",
      "#delaw-doc-toolbar .delaw-btn-print { background: #F28C28; color: #10243A; }",
      "#delaw-doc-toolbar .delaw-btn-wa { background: #1E7E48; color: #ffffff; }",
      "#delaw-doc-toolbar .delaw-btn-close { background: rgba(255,255,255,0.14); color: #ffffff; }",
      "#delaw-printable-sheet { padding: 32px; color: #10243A; background: #ffffff; }",
      ".delaw-doc-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 20px; border-bottom: 3px solid #10243A; padding-bottom: 18px; margin-bottom: 22px; }",
      ".delaw-doc-brand { display: flex; align-items: center; gap: 16px; max-width: 520px; }",
      ".delaw-doc-logo-box { width: 112px; height: 76px; background: #ffffff; border: 1px solid #d9e1ea; border-radius: 8px; padding: 6px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }",
      ".delaw-doc-logo-box img { width: 100%; height: 100%; object-fit: contain; display: block; }",
      ".delaw-doc-title-badge { text-align: right; }",
      ".delaw-doc-type-pill { display: inline-block; padding: 6px 14px; border-radius: 6px; font-size: 12px; font-weight: 800; letter-spacing: 0.08em; text-transform: uppercase; background: #F28C28; color: #10243A; margin-bottom: 8px; }",
      ".delaw-doc-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; margin-bottom: 22px; }",
      ".delaw-doc-card { background: #F4F6F8; border: 1px solid #e1e7ef; border-radius: 10px; padding: 14px 16px; }",
      ".delaw-doc-card h4 { margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.08em; color: #697586; font-weight: 800; }",
      ".delaw-doc-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px; }",
      ".delaw-doc-table th { background: #10243A; color: #ffffff; text-align: left; padding: 10px 12px; font-size: 11px; text-transform: uppercase; letter-spacing: 0.06em; }",
      ".delaw-doc-table td { border-bottom: 1px solid #e1e7ef; padding: 11px 12px; vertical-align: top; }",
      ".delaw-doc-totals { margin-left: auto; width: 100%; max-width: 340px; border: 1px solid #d9e1ea; border-radius: 10px; overflow: hidden; }",
      ".delaw-doc-totals-row { display: flex; justify-content: space-between; padding: 9px 14px; font-size: 13px; border-bottom: 1px solid #eef2f6; }",
      ".delaw-doc-totals-row.grand { background: #10243A; color: #ffffff; font-weight: 800; font-size: 15px; border-bottom: none; }",
      ".delaw-doc-footer { margin-top: 26px; padding-top: 16px; border-top: 1px dashed #cbd5e1; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; font-size: 12px; color: #475569; }",
      "@media (max-width: 640px) { .delaw-doc-grid, .delaw-doc-footer { grid-template-columns: 1fr; } .delaw-doc-title-badge { text-align: left; } #delaw-printable-sheet { padding: 18px; } }",
      "@media print {",
      "  body * { visibility: hidden !important; }",
      "  #delaw-doc-modal-root, #delaw-doc-modal-root * { visibility: visible !important; }",
      "  #delaw-doc-modal-root { position: static !important; inset: auto !important; background: #ffffff !important; padding: 0 !important; display: block !important; overflow: visible !important; }",
      "  #delaw-doc-shell { box-shadow: none !important; border: none !important; max-width: 100% !important; border-radius: 0 !important; }",
      "  #delaw-doc-toolbar { display: none !important; }",
      "  #delaw-printable-sheet { padding: 10mm !important; }",
      "}"
    ].join("\n");
    document.head.appendChild(style);
  }

  function closePrintModal() {
    var existing = document.getElementById("delaw-doc-modal-root");
    if (existing) existing.remove();
  }

  function buildWhatsappUrl(data, typeLabel, docNumber, grandTotal) {
    var lines = [
      "Hello DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES,",
      typeLabel + " Ref: " + docNumber,
      "Client: " + (data.customer && data.customer.name ? data.customer.name : "Walk-in / Online Client"),
      "Total Amount: " + formatNaira(grandTotal),
      "",
      "Line Items:"
    ];
    (data.items || []).slice(0, 12).forEach(function (it, idx) {
      var qty = Number(it.quantity || it.qty || 1);
      var unit = Number(it.unitPrice != null ? it.unitPrice : (it.price || 0));
      lines.push((idx + 1) + ". " + (it.name || it.title || "Engineering Service") + " x" + qty + " (" + formatNaira(unit * qty) + ")");
    });
    if (data.equipmentSpecs) {
      lines.push("Site / Equipment Notes: " + data.equipmentSpecs);
    }
    return "https://wa.me/" + BUSINESS.whatsapp + "?text=" + encodeURIComponent(lines.join("\n"));
  }

  function openPrintModal(rawData) {
    ensurePrintStyles();
    closePrintModal();

    var data = rawData || {};
    var type = normalizeType(data.type);
    var typeLabel = type === "receipt"
      ? "OFFICIAL SERVICE RECEIPT"
      : type === "invoice"
        ? "ENGINEERING SERVICE INVOICE"
        : "FORMAL ENGINEERING QUOTATION";

    var docPrefix = type === "receipt" ? "DELAW-RCP-" : type === "invoice" ? "DELAW-INV-" : "DELAW-QT-";
    var docNumber = data.docNumber || (docPrefix + Date.now().toString().slice(-6));
    var dateStr = data.date || new Date().toLocaleDateString("en-NG", {
      year: "numeric",
      month: "short",
      day: "numeric"
    });

    var customer = data.customer || {};
    var items = Array.isArray(data.items) && data.items.length
      ? data.items
      : [{ name: "Electrical & Rewinding Inspection / Engineering Service", category: "Workshop Service", qty: 1, unitPrice: Number(data.total || 0) }];

    var computedSubtotal = 0;
    var rowsHtml = items.map(function (item, idx) {
      var qty = Math.max(1, Number(item.qty || item.quantity || 1));
      var unit = Number(item.unitPrice != null ? item.unitPrice : (item.price || 0));
      if (!Number.isFinite(unit)) unit = 0;
      var lineTotal = item.total != null ? Number(item.total) : unit * qty;
      if (!Number.isFinite(lineTotal)) lineTotal = unit * qty;
      computedSubtotal += lineTotal;

      return [
        "<tr>",
        "<td style='width:36px;color:#697586;font-weight:700;'>" + (idx + 1) + "</td>",
        "<td>",
        "<div style='font-weight:700;color:#10243A;'>" + escapeHtml(item.name || item.title || "Engineering Service") + "</div>",
        (item.category || item.spec) ? "<div style='font-size:11px;color:#697586;margin-top:2px;'>" + escapeHtml(item.category || item.spec) + "</div>" : "",
        "</td>",
        "<td style='text-align:center;font-weight:600;'>" + qty + "</td>",
        "<td style='text-align:right;font-family:\"JetBrains Mono\",monospace;'>" + escapeHtml(formatNaira(unit)) + "</td>",
        "<td style='text-align:right;font-weight:700;font-family:\"JetBrains Mono\",monospace;'>" + escapeHtml(formatNaira(lineTotal)) + "</td>",
        "</tr>"
      ].join("");
    }).join("");

    var subtotal = data.subtotal != null ? Number(data.subtotal) : computedSubtotal;
    var dispatchFee = Number(data.dispatchFee || 0);
    var discount = Number(data.discount || 0);
    var grandTotal = data.total != null ? Number(data.total) : Math.max(0, subtotal + dispatchFee - discount);
    var amountPaid = data.amountPaid != null
      ? Number(data.amountPaid)
      : (type === "receipt" || String(data.paymentStatus || "").toLowerCase() === "paid" ? grandTotal : 0);
    var balanceDue = data.balanceDue != null ? Number(data.balanceDue) : Math.max(0, grandTotal - amountPaid);

    var statusText = data.paymentStatus || (type === "receipt" ? "PAID" : type === "invoice" ? (balanceDue <= 0 ? "PAID" : "PAYMENT DUE") : "ESTIMATE VALID 14 DAYS");
    var waUrl = buildWhatsappUrl(data, typeLabel, docNumber, grandTotal);

    var root = document.createElement("div");
    root.id = "delaw-doc-modal-root";
    root.setAttribute("role", "dialog");
    root.setAttribute("aria-modal", "true");
    root.setAttribute("aria-label", typeLabel);

    root.innerHTML = [
      "<div id='delaw-doc-shell'>",
      "  <div id='delaw-doc-toolbar'>",
      "    <div style='display:flex;align-items:center;gap:10px;'>",
      "      <span style='font-size:13px;font-weight:800;letter-spacing:0.04em;'>" + escapeHtml(typeLabel) + " &middot; " + escapeHtml(docNumber) + "</span>",
      "    </div>",
      "    <div style='display:flex;flex-wrap:wrap;gap:8px;'>",
      "      <a class='delaw-doc-btn delaw-btn-wa' href='" + escapeHtml(waUrl) + "' target='_blank' rel='noopener noreferrer'>Send via WhatsApp</a>",
      "      <button type='button' class='delaw-doc-btn delaw-btn-print' data-delaw-print-trigger>Print / Save PDF</button>",
      "      <button type='button' class='delaw-doc-btn delaw-btn-close' data-delaw-close-trigger>Close</button>",
      "    </div>",
      "  </div>",
      "  <div id='delaw-printable-sheet'>",
      "    <div class='delaw-doc-header'>",
      "      <div class='delaw-doc-brand'>",
      "        <div class='delaw-doc-logo-box'>",
      "          <img src='" + escapeHtml((typeof window !== "undefined" && window.location && window.location.pathname.indexOf("/admin/") !== -1) ? ("../" + BUSINESS.logoLight) : BUSINESS.logoLight) + "' alt='DE LAW ELECTRICAL &amp; REWINDING ENGINEERING SERVICES Official Logo' class='delaw-logo-img' />",
      "        </div>",
      "        <div>",
      "          <div style='font-size:16px;font-weight:800;line-height:1.25;color:#10243A;'>" + escapeHtml(BUSINESS.name) + "</div>",
      "          <div style='font-size:12px;color:#475569;margin-top:4px;'>" + escapeHtml(BUSINESS.address) + "</div>",
      "          <div style='font-size:12px;color:#475569;'>Tel / WhatsApp: <strong>" + escapeHtml(BUSINESS.phone) + "</strong> &middot; " + escapeHtml(BUSINESS.email) + "</div>",
      "          <div style='font-size:11px;color:#697586;margin-top:2px;'>" + escapeHtml(BUSINESS.coverage) + "</div>",
      "        </div>",
      "      </div>",
      "      <div class='delaw-doc-title-badge'>",
      "        <div class='delaw-doc-type-pill'>" + escapeHtml(typeLabel) + "</div>",
      "        <div style='font-size:13px;font-weight:800;font-family:\"JetBrains Mono\",monospace;'>Ref: " + escapeHtml(docNumber) + "</div>",
      "        <div style='font-size:12px;color:#475569;margin-top:2px;'>Date: " + escapeHtml(dateStr) + "</div>",
      "        <div style='font-size:11px;font-weight:700;color:#10243A;margin-top:4px;'>Status: " + escapeHtml(statusText) + "</div>",
      "      </div>",
      "    </div>",
      "    <div class='delaw-doc-grid'>",
      "      <div class='delaw-doc-card'>",
      "        <h4>Client / Facility Details</h4>",
      "        <div style='font-size:14px;font-weight:700;color:#10243A;'>" + escapeHtml(customer.name || "Valued Client") + "</div>",
      customer.phone ? "<div style='font-size:12px;color:#334155;margin-top:3px;'>Phone: " + escapeHtml(customer.phone) + "</div>" : "",
      customer.email ? "<div style='font-size:12px;color:#334155;margin-top:2px;'>Email: " + escapeHtml(customer.email) + "</div>" : "",
      (customer.address || customer.state) ? "<div style='font-size:12px;color:#334155;margin-top:2px;'>Site: " + escapeHtml([customer.address, customer.city, customer.state].filter(Boolean).join(", ")) + "</div>" : "",
      "      </div>",
      "      <div class='delaw-doc-card'>",
      "        <h4>Engineering &amp; Service Scope</h4>",
      "        <div style='font-size:12px;color:#334155;'><strong>Service Mode:</strong> " + escapeHtml(data.serviceMode || "Workshop / Field Engineering Dispatch") + "</div>",
      data.paymentMethod ? "<div style='font-size:12px;color:#334155;margin-top:3px;'><strong>Payment Channel:</strong> " + escapeHtml(data.paymentMethod) + "</div>" : "",
      data.equipmentSpecs ? "<div style='font-size:12px;color:#334155;margin-top:3px;'><strong>Equipment / Load Notes:</strong> " + escapeHtml(data.equipmentSpecs) + "</div>" : "<div style='font-size:12px;color:#334155;margin-top:3px;'><strong>Inspection Standard:</strong> Copper coil test, insulation continuity &amp; load verification.</div>",
      "      </div>",
      "    </div>",
      "    <table class='delaw-doc-table'>",
      "      <thead>",
      "        <tr>",
      "          <th>#</th>",
      "          <th>Service / Equipment Description</th>",
      "          <th style='text-align:center;'>Qty</th>",
      "          <th style='text-align:right;'>Unit Rate</th>",
      "          <th style='text-align:right;'>Line Total</th>",
      "        </tr>",
      "      </thead>",
      "      <tbody>" + rowsHtml + "</tbody>",
      "    </table>",
      "    <div class='delaw-doc-totals'>",
      "      <div class='delaw-doc-totals-row'><span>Subtotal</span><span style='font-family:\"JetBrains Mono\",monospace;'>" + escapeHtml(formatNaira(subtotal)) + "</span></div>",
      dispatchFee > 0 ? "<div class='delaw-doc-totals-row'><span>Field Mobilisation / Dispatch</span><span style='font-family:\"JetBrains Mono\",monospace;'>" + escapeHtml(formatNaira(dispatchFee)) + "</span></div>" : "",
      discount > 0 ? "<div class='delaw-doc-totals-row'><span>Discount / Adjustment</span><span style='font-family:\"JetBrains Mono\",monospace;color:#1E7E48;'>-" + escapeHtml(formatNaira(discount)) + "</span></div>" : "",
      "      <div class='delaw-doc-totals-row grand'><span>Total</span><span style='font-family:\"JetBrains Mono\",monospace;'>" + escapeHtml(formatNaira(grandTotal)) + "</span></div>",
      (type !== "quotation" || amountPaid > 0) ? "<div class='delaw-doc-totals-row'><span>Amount Paid</span><span style='font-family:\"JetBrains Mono\",monospace;'>" + escapeHtml(formatNaira(amountPaid)) + "</span></div>" : "",
      (type !== "quotation" && balanceDue > 0) ? "<div class='delaw-doc-totals-row'><span>Balance Due</span><span style='font-family:\"JetBrains Mono\",monospace;color:#B91C1C;font-weight:700;'>" + escapeHtml(formatNaira(balanceDue)) + "</span></div>" : "",
      "    </div>",
      "    <div class='delaw-doc-footer'>",
      "      <div>",
      "        <div style='font-weight:800;color:#10243A;margin-bottom:4px;'>Terms, Warranty &amp; Settlement</div>",
      "        <div>" + escapeHtml(data.warrantyNote || "All motor rewinding, inverter commissioning, and repair jobs undergo full bench or load testing prior to handover. Final pricing for hidden internal faults is confirmed after diagnostic opening.") + "</div>",
      "        <div style='margin-top:6px;font-weight:700;color:#10243A;'>" + escapeHtml(BUSINESS.bankNote) + "</div>",
      "      </div>",
      "      <div style='text-align:right;display:flex;flex-direction:column;justify-content:flex-end;'>",
      "        <div style='border-top:1px solid #94a3b8;display:inline-block;margin-left:auto;min-width:210px;padding-top:6px;font-weight:700;color:#10243A;'>Authorized Signatory &mdash; DE LAW Engineering</div>",
      "        <div style='font-size:11px;color:#697586;margin-top:2px;'>" + escapeHtml(BUSINESS.phone) + " &middot; " + escapeHtml(BUSINESS.email) + "</div>",
      "      </div>",
      "    </div>",
      "  </div>",
      "</div>"
    ].join("\n");

    document.body.appendChild(root);

    root.addEventListener("click", function (ev) {
      if (ev.target === root) closePrintModal();
    });
    var closeBtn = root.querySelector("[data-delaw-close-trigger]");
    if (closeBtn) closeBtn.addEventListener("click", closePrintModal);
    var printBtn = root.querySelector("[data-delaw-print-trigger]");
    if (printBtn) printBtn.addEventListener("click", function () { window.print(); });
  }

  window.DelawDocuments = {
    BUSINESS: BUSINESS,
    openPrintModal: openPrintModal,
    closePrintModal: closePrintModal,
    formatNaira: formatNaira
  };
})();
