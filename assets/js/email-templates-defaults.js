/**
 * DE LAW Electrical & Rewinding Engineering Services — Default Email Templates & Visual HTML Builder
 * Supports dynamic variables: {{user_name}}, {{user_email}}, {{verification_link}},
 * {{reset_password_link}}, {{order_number}}, {{website_name}}, {{order_total}}, {{payment_reference}}
 */
(function (window) {
    'use strict';

    const SITE_ORIGIN = (typeof window !== 'undefined' && window.location && window.location.protocol && window.location.protocol.startsWith('http'))
        ? window.location.origin
        : '';

    const DEFAULT_SETTINGS = {
        id: 'default',
        provider: 'resend',
        sender_name: 'DE LAW Electrical & Rewinding Engineering Services',
        sender_email: 'delawjoseph0@gmail.com',
        reply_to_email: 'delawjoseph0@gmail.com',
        verified_domain: 'delawengineering.com',
        smtp_host: 'smtp.resend.com',
        smtp_port: 587,
        smtp_username: 'resend',
        brand_logo_url: (SITE_ORIGIN ? SITE_ORIGIN + '/' : '') + 'public/assets/aistudio/logo_4fbc1c26.jpg',
        brand_primary_color: '#10243A',
        brand_accent_color: '#F28C28',
        brand_bg_color: '#F4F6F8',
        brand_font_family: '"Plus Jakarta Sans", "Public Sans", Arial, sans-serif',
        brand_footer_text: 'DE LAW Electrical & Rewinding Engineering Services • Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State • 08167404788',
        failure_alert_email: 'delawjoseph0@gmail.com',
        notify_on_failure: true
    };

    function escapeHtml(v) {
        return String(v ?? '')
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }

    /**
     * Compile a structured visual_config object into responsive table-based HTML email
     * compatible with Gmail, Apple Mail, Outlook, and mobile clients.
     */
    function buildEmailHtml(vc) {
        const cfg = Object.assign({
            logoUrl: DEFAULT_SETTINGS.brand_logo_url,
            primaryColor: '#10243A',
            accentColor: '#F28C28',
            bgColor: '#F4F6F8',
            cardColor: '#ffffff',
            textColor: '#1e293b',
            fontFamily: '"Plus Jakarta Sans", Arial, sans-serif',
            bodyFont: '"Public Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            eyebrow: 'DE LAW ELECTRICAL & REWINDING ENGINEERING SERVICES',
            heading: 'Engineering Service Update',
            bodyHtml: '<p>Hello {{user_name}},</p><p>Thank you for choosing {{website_name}}.</p>',
            buttonText: 'View Service Portal',
            buttonUrl: (SITE_ORIGIN || '') + '/shop.html',
            buttonColor: '#F28C28',
            buttonTextColor: '#ffffff',
            footerText: DEFAULT_SETTINGS.brand_footer_text,
            showButton: true
        }, vc || {});

        const btnBlock = cfg.showButton && cfg.buttonText ? `
            <tr>
              <td align="center" style="padding: 12px 32px 28px 32px;">
                <a href="${escapeHtml(cfg.buttonUrl)}" target="_blank" style="display:inline-block;background-color:${escapeHtml(cfg.buttonColor)};color:${escapeHtml(cfg.buttonTextColor)};font-family:${escapeHtml(cfg.bodyFont)};font-size:14px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;text-decoration:none;padding:14px 32px;border-radius:10px;">
                  ${escapeHtml(cfg.buttonText)}
                </a>
              </td>
            </tr>` : '';

        return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(cfg.heading)}</title>
</head>
<body style="margin:0;padding:0;background-color:${escapeHtml(cfg.bgColor)};font-family:${escapeHtml(cfg.bodyFont)};color:${escapeHtml(cfg.textColor)};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:${escapeHtml(cfg.bgColor)};padding:32px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background-color:${escapeHtml(cfg.cardColor)};border-radius:16px;overflow:hidden;border:1px solid #cbd5e1;box-shadow:0 12px 32px rgba(16,36,58,0.08);">
          <tr>
            <td align="center" style="background-color:${escapeHtml(cfg.primaryColor)};padding:24px 24px;border-bottom:4px solid ${escapeHtml(cfg.accentColor)};">
              ${cfg.logoUrl ? `<div style="display:inline-block;background:#ffffff;border-radius:12px;padding:8px 14px;margin:0 auto 12px auto;"><img src="${escapeHtml(cfg.logoUrl)}" alt="{{website_name}}" style="display:block;height:52px;width:auto;max-width:190px;object-fit:contain;"></div>` : ''}
              <div style="font-family:${escapeHtml(cfg.bodyFont)};font-size:11px;font-weight:800;letter-spacing:0.2em;text-transform:uppercase;color:${escapeHtml(cfg.accentColor)};">
                ${escapeHtml(cfg.eyebrow)}
              </div>
            </td>
          </tr>
          <tr>
            <td style="padding:34px 32px 16px 32px;">
              <h1 style="margin:0 0 18px 0;font-family:${escapeHtml(cfg.fontFamily)};font-size:24px;line-height:1.25;font-weight:800;color:${escapeHtml(cfg.primaryColor)};">
                ${escapeHtml(cfg.heading)}
              </h1>
              <div style="font-family:${escapeHtml(cfg.bodyFont)};font-size:15px;line-height:1.68;color:${escapeHtml(cfg.textColor)};">
                ${cfg.bodyHtml}
              </div>
            </td>
          </tr>
          ${btnBlock}
          <tr>
            <td style="background-color:#f8fafc;padding:22px 32px;border-top:1px solid #e2e8f0;text-align:center;">
              <p style="margin:0 0 6px 0;font-family:${escapeHtml(cfg.bodyFont)};font-size:12px;font-weight:600;color:#475569;">
                ${escapeHtml(cfg.footerText)}
              </p>
              <p style="margin:0;font-family:${escapeHtml(cfg.bodyFont)};font-size:11px;color:#64748b;">
                Sent to {{user_email}} • <a href="{{unsubscribe_url}}" style="color:${escapeHtml(cfg.accentColor)};text-decoration:underline;">Unsubscribe</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
    }

    function makeTemplate(def) {
        const vc = Object.assign({
            logoUrl: DEFAULT_SETTINGS.brand_logo_url,
            primaryColor: DEFAULT_SETTINGS.brand_primary_color,
            accentColor: DEFAULT_SETTINGS.brand_accent_color,
            bgColor: DEFAULT_SETTINGS.brand_bg_color,
            fontFamily: DEFAULT_SETTINGS.brand_font_family,
            footerText: DEFAULT_SETTINGS.brand_footer_text,
            showButton: true
        }, def.visual_config || {});
        return {
            template_key: def.template_key,
            name: def.name,
            category: def.category,
            is_supabase_auth: Boolean(def.is_supabase_auth),
            subject: def.subject,
            preheader: def.preheader || '',
            variables: def.variables || ['user_name', 'user_email', 'website_name'],
            visual_config: vc,
            html_content: buildEmailHtml(vc),
            is_active: true
        };
    }

    const DEFAULT_TEMPLATES = [
        makeTemplate({
            template_key: 'welcome',
            name: 'Welcome Email',
            category: 'transactional',
            is_supabase_auth: false,
            subject: 'Welcome to {{website_name}}, {{user_name}}',
            preheader: 'Your industrial electrical & motor rewinding service portal is ready.',
            variables: ['user_name', 'user_email', 'website_name', 'unsubscribe_url'],
            visual_config: {
                eyebrow: 'CLIENT PORTAL WELCOME',
                heading: 'Welcome to DE LAW Engineering Services',
                bodyHtml: '<p>Dear {{user_name}},</p><p>Thank you for registering with <strong>{{website_name}}</strong>. You can now request motor rewinding quotes, book solar &amp; inverter installations, log appliance repairs, and track active workshop jobs.</p><p>Workshop: <strong>Owode Ijako, along Sango Ota Road, Kuburatu Alawa Street, Number 29A, Ogun State</strong> • Call/WhatsApp: <strong>08167404788</strong>.</p>',
                buttonText: 'Explore Engineering Services',
                buttonUrl: (SITE_ORIGIN || '') + '/shop.html'
            }
        }),
        makeTemplate({
            template_key: 'email_verification',
            name: 'Email Verification (Supabase Auth)',
            category: 'auth',
            is_supabase_auth: true,
            subject: 'Verify your email for {{website_name}}',
            preheader: 'Confirm your email address to activate your engineering client portal.',
            variables: ['user_name', 'user_email', 'verification_link', 'website_name'],
            visual_config: {
                eyebrow: 'ACCOUNT SECURITY • SUPABASE AUTH',
                heading: 'Confirm Your Email Address',
                bodyHtml: '<p>Hello {{user_name}},</p><p>Please verify your email address (<strong>{{user_email}}</strong>) to complete your registration with {{website_name}}.</p><p>For your security, this verification link expires automatically. If you did not create an account, you may safely ignore this message.</p>',
                buttonText: 'Verify Email Address',
                buttonUrl: '{{verification_link}}'
            }
        }),
        makeTemplate({
            template_key: 'password_recovery',
            name: 'Password Recovery (Supabase Auth)',
            category: 'auth',
            is_supabase_auth: true,
            subject: 'Reset your {{website_name}} password',
            preheader: 'Secure one-time link to reset your password.',
            variables: ['user_name', 'user_email', 'reset_password_link', 'website_name'],
            visual_config: {
                eyebrow: 'PASSWORD RECOVERY • SUPABASE AUTH',
                heading: 'Reset Your Password',
                bodyHtml: '<p>Hello {{user_name}},</p><p>We received a request to reset the password for your {{website_name}} account ({{user_email}}).</p><p>Click the button below to choose a new password. If you did not request a reset, no changes have been made to your account.</p>',
                buttonText: 'Reset Password',
                buttonUrl: '{{reset_password_link}}'
            }
        }),
        makeTemplate({
            template_key: 'password_change',
            name: 'Password Change Notification',
            category: 'auth',
            is_supabase_auth: true,
            subject: 'Your {{website_name}} password was changed',
            preheader: 'Security alert for your engineering client portal.',
            variables: ['user_name', 'user_email', 'website_name'],
            visual_config: {
                eyebrow: 'SECURITY NOTIFICATION',
                heading: 'Password Updated Successfully',
                bodyHtml: '<p>Hello {{user_name}},</p><p>This is a confirmation that the password for your <strong>{{website_name}}</strong> account ({{user_email}}) was recently changed.</p><p>If you did not authorize this change, please contact our engineering desk immediately at 08167404788.</p>',
                buttonText: 'Review Client Portal',
                buttonUrl: (SITE_ORIGIN || '') + '/account.html'
            }
        }),
        makeTemplate({
            template_key: 'account_notification',
            name: 'Account Notification',
            category: 'transactional',
            is_supabase_auth: false,
            subject: 'Important update on your {{website_name}} account',
            preheader: 'Facility profile and equipment specs updated.',
            variables: ['user_name', 'user_email', 'website_name'],
            visual_config: {
                eyebrow: 'CLIENT PORTAL NOTICE',
                heading: 'Your Facility Profile Was Updated',
                bodyHtml: '<p>Hello {{user_name}},</p><p>Your client profile and equipment voltage/load specifications on <strong>{{website_name}}</strong> have been updated.</p><p>You can review your saved equipment specs, workshop invoices, and job history anytime from your portal.</p>',
                buttonText: 'Open Client Portal',
                buttonUrl: (SITE_ORIGIN || '') + '/account.html'
            }
        }),
        makeTemplate({
            template_key: 'order_confirmation',
            name: 'Service Booking Confirmation',
            category: 'transactional',
            is_supabase_auth: false,
            subject: 'Service Job {{order_number}} confirmed — {{website_name}}',
            preheader: 'Thank you for your booking! Our engineering desk has logged your job.',
            variables: ['user_name', 'user_email', 'order_number', 'order_total', 'website_name'],
            visual_config: {
                eyebrow: 'ENGINEERING JOB CONFIRMATION',
                heading: 'Service Job Logged ({{order_number}})',
                bodyHtml: '<p>Dear {{user_name}},</p><p>We have logged your service job <strong>{{order_number}}</strong> with {{website_name}}.</p><p><strong>Estimated / Total Amount:</strong> {{order_total}}</p><p>Our workshop and field engineering unit in Sango Ota will follow up with diagnostics and dispatch updates. Call <strong>08167404788</strong> anytime.</p>',
                buttonText: 'Track Your Service Job',
                buttonUrl: (SITE_ORIGIN || '') + '/order-tracking.html'
            }
        }),
        makeTemplate({
            template_key: 'payment_notification',
            name: 'Payment Receipt Notification',
            category: 'transactional',
            is_supabase_auth: false,
            subject: 'Payment receipt for job {{order_number}} — {{website_name}}',
            preheader: 'Your engineering service payment has been verified.',
            variables: ['user_name', 'user_email', 'order_number', 'order_total', 'payment_reference', 'website_name'],
            visual_config: {
                eyebrow: 'ENGINEERING PAYMENT RECEIPT',
                heading: 'Payment Verified Successfully',
                bodyHtml: '<p>Dear {{user_name}},</p><p>Your payment of <strong>{{order_total}}</strong> for service job <strong>{{order_number}}</strong> has been verified.</p><p><strong>Payment Reference:</strong> {{payment_reference}}</p><p>Thank you for choosing {{website_name}}.</p>',
                buttonText: 'View Job Status & Receipt',
                buttonUrl: (SITE_ORIGIN || '') + '/order-tracking.html'
            }
        }),
        makeTemplate({
            template_key: 'custom_transactional',
            name: 'Custom Engineering Dispatch',
            category: 'custom',
            is_supabase_auth: false,
            subject: 'Update from {{website_name}}',
            preheader: 'Engineering bulletin & service advisory from DE LAW.',
            variables: ['user_name', 'user_email', 'order_number', 'website_name', 'unsubscribe_url'],
            visual_config: {
                eyebrow: 'ENGINEERING BULLETIN',
                heading: 'Service Update for {{user_name}}',
                bodyHtml: '<p>Dear {{user_name}},</p><p>Use this template for preventive maintenance reminders, solar inverter audit reports, or commercial service announcements.</p>',
                buttonText: 'Visit DE LAW Engineering',
                buttonUrl: (SITE_ORIGIN || '') + '/index.html'
            }
        })
    ];

    /**
     * Convert template variables into Supabase Auth Go-template syntax
     * for pasting directly into Supabase Dashboard -> Authentication -> Email Templates.
     */
    function toSupabaseAuthTemplate(html) {
        return String(html || '')
            .replace(/\{\{\s*verification_link\s*\}\}/g, '{{ .ConfirmationURL }}')
            .replace(/\{\{\s*reset_password_link\s*\}\}/g, '{{ .ConfirmationURL }}')
            .replace(/\{\{\s*user_email\s*\}\}/g, '{{ .Email }}')
            .replace(/\{\{\s*user_name\s*\}\}/g, '{{ .Email }}')
            .replace(/\{\{\s*website_name\s*\}\}/g, 'DE LAW Electrical & Rewinding Engineering Services');
    }

    window.HFHEmailDefaults = {
        DEFAULT_SETTINGS,
        DEFAULT_TEMPLATES,
        buildEmailHtml,
        toSupabaseAuthTemplate
    };
})(window);
