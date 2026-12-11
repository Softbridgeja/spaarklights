# Lyfelynk Integration & Softbridge SSO Implementation Guide

Use this guide directly in the **Lyfelynk (`Softbridgeja/Lyfelynk`, Odoo 20 + Flutter `netlife`)** session to connect SPAARK Lights Electric (`https://spaarklights.com`) with Lyfelynk under a shared Softbridge Account sign-on.

---

## 1. Copy-Paste Prompt for the Lyfelynk Session

> Implement SPAARK Lights Electric (`spaarklights.com`) as a partnered provider vertical on Lyfelynk (Odoo 20 backend + Flutter `netlife` app), behind an off-by-default feature switch so existing Lyfelynk flows are unaffected. Do not merge, deploy, or flip switches in production without confirmation; test only against a local Odoo 20 Docker DB.
>
> Build the following four parts:
>
> 1. **Softbridge Account SSO (OIDC + PKCE)**
>    - Add `sb_global_customer_id` (indexed `Char`, unique where set) to `res.partner` and `res.users` in `lyfelynk_core`.
>    - Configure an OAuth2/OIDC provider pointing to `https://spaarklights.com/api/sso/openid-configuration` (configurable in Lyfelynk Settings via `ir.config_parameter`: `softbridge.sso.issuer`, `softbridge.sso.client_id`, `softbridge.sso.client_secret`).
>    - Support `client_id = lyfelynk-odoo` (web) and `client_id = lyfelynk-flutter` (mobile PKCE S256).
>    - On login, link by `global_customer_id` first, then verified email with explicit consent prompt; never silently merge unverified emails.
>    - Record user consent scopes (`openid profile email spaark:quotes lyfelynk:schedule`) and timestamp on `res.partner`.
>
> 2. **SPAARK Provider Entity & Energy Storefront**
>    - Register **SPAARK Lights Electric** (`provider_code = spaark_lights_electric`) as a dedicated provider record with its own branded storefront card and Energy & Home Services vertical (Solar, Electrical, Air Conditioning).
>    - Ensure quotes, site visits, bookings, projects, and accounting documents for SPAARK remain scoped to SPAARK's provider entity.
>
> 3. **Site Visit Scheduling & Project Sync API (`lyfelynk_api`)**
>    - Add authenticated endpoints under `/api/v1/partners/spaark/`:
>      - `POST /site-visits` — receives `{ referenceCode, globalCustomerId, customerName, customerPhone, parish, preferredDate, preferredWindow, buildingType, panelsCount }` from SPAARK, creates a Lyfelynk technician booking, and returns `{ bookingRef, technicianName, status }`.
>      - `GET /customers/<global_customer_id>/projects` — returns SPAARK-linked appointments and statuses for display in the Flutter `netlife` app.
>    - Emit HMAC-SHA256 signed webhooks (`X-Softbridge-Signature` header using shared `LYFELYNK_WEBHOOK_SECRET`) to `https://spaarklights.com/api/integrations/lyfelynk/webhook` on:
>      - `schedule.confirmed` (technician assigned / time confirmed)
>      - `schedule.rescheduled`
>      - `survey.completed`
>      - `installation.scheduled`
>
> 4. **Flutter App (`netlife`) Customer Visibility (Optional, Not Mandatory)**
>    - Add a "Continue with Softbridge Account" sign-in option using PKCE.
>    - Show a read/track "SPAARK Energy Projects" section in the customer dashboard displaying synced provisional/final quotes, site visit appointment details, and deep-link to `https://spaarklights.com/customer?ref=<referenceCode>`.
>    - Customers who never install Lyfelynk continue using the SPAARK web portal normally.

---

## 2. What You Need to Set Up for Single Sign-On (Checklist)

1. **VPS Deployment & TLS for `spaarklights.com`**
   - Point DNS `A` record for `spaarklights.com` (and `www.spaarklights.com`) from OrangeHost to your VPS IP; keep OrangeHost MX/SPF/DKIM records for `hello@spaarklights.com`.
   - Terminate HTTPS via Nginx + Let's Encrypt on the VPS, proxying `https://spaarklights.com` to the Next.js Node server (e.g. `127.0.0.1:3200`).
2. **Shared Secrets (Store in `.env.production` on VPS and Lyfelynk Settings)**
   - `SOFTBRIDGE_SSO_SECRET`: 64-byte random hex string.
   - `LYFELYNK_WEBHOOK_SECRET`: shared HMAC-SHA256 secret configured on both SPAARK and Lyfelynk.
3. **Allowed OAuth Redirect URIs**
   - `https://spaarklights.com/api/sso/callback` (`client_id: spaark-web`)
   - `https://lyfelynk.odoo.com/auth_oauth/signin` (`client_id: lyfelynk-odoo`)
   - `netlife://auth/callback` (`client_id: lyfelynk-flutter`)
   - `https://softbooks.softbridgegbl.com/api/auth/callback/softbridge` (`client_id: softbooks-web`, Phase 2)
4. **Data Boundaries & Permissions**
   - **SPAARK** owns: appliance surveys, solar/roof/electrical sizing, provisional & final quotes, site survey readings, supplier RFQs, and consolidated PO allocations.
   - **Lyfelynk** owns: marketplace discovery, SPAARK provider storefront, technician scheduling/dispatch, and optional mobile customer tracking.
   - **Accounting**: handled inside Lyfelynk Odoo for v1; Phase 2 syncs finalized customer deposits, invoices, supplier bills, and payment status to **Softbooks** using `global_customer_id`.
