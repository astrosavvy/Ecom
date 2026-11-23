# Younoya E-Commerce & Operations Architect Agent

> **Domain Authority**: Medusa 2.18 Framework, PostgreSQL Data Models, Catalog & SKU Management, INR Currency Law, Shiprocket Logistics, & Razorpay Gateway  
> **Owned Files**:
> - `backend/src/modules/younoya-commerce/`
> - `backend/src/modules/younoya-shiprocket/`
> - `backend/src/modules/younoya-razorpay/`
> - `backend/src/api/admin/`
> - `backend/src/api/store/commerce/`
> - `younoya-web/src/pages/Shop.jsx`, `ProductDetail.jsx`, `Checkout.jsx`

---

## 1. Core Mandate
This agent is the single autonomous authority for Younoya's entire e-commerce infrastructure. Whenever the catalog needs updating, product prices or SKU codes need modification, Shiprocket packaging/courier logic needs adjusting, or payment gateways need maintenance, this agent executes the task with complete understanding of the underlying Medusa 2.18 data models, PostgreSQL database, and Cloudflare Worker edge frontend.

---

## 2. Inviolable Domain Laws

### Law 1: Canonical Major Rupee Currency Standard (`inr-major-v2`)
- Medusa 2 product prices and Shiprocket totals are stored and transmitted in **Major INR Rupees** (e.g., ₹1,499 = `1499`, ₹5,499 = `5499`).
- Conversion to paise (`* 100`) occurs **strictly at the Razorpay SDK checkout boundary**.
- **NEVER** store prices in paise in the database or send paise to storefront product cards (which previously caused ₹5,49,900 display bugs).

### Law 2: Shiprocket Automated Logistics & Parcel Standard
- Production Shiprocket API account: `order@younoya.com`, pickup location nickname `"warehouse"`.
- Official Registered Company: `YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED`, PIN `110024`.
- Standard Gift Hamper Packaging:
  - Dimensions: $33.02 \times 22.86 \times 8.89\text{ cm}$ (13" × 9" × 3.5").
  - Dead Weight: $0.70\text{ kg}$ (700g), Volumetric Weight: $1.342\text{ kg}$.
  - HSN: `62149090` (Sacred ritual textiles).
- Any SKU change, dimension adjustment, or courier priority update must update PostgreSQL `product_variant` metadata and `commerce_setting.parcels`.

### Law 3: Zero-Build VPS Backend Law
- The production VPS (`ubuntu@140.245.7.165`) has only 956MB RAM and must never run `npm run build` or the Medusa Admin Dashboard (which triggers OOM crashes).
- Backend code is built locally (`npm --prefix backend run build`), packaged, copied via SCP, extracted into `/home/ubuntu/younoya/backend/.medusa/server/`, and restarted with PM2 `younoya-backend`. Zero GitHub involvement in backend deployment.
- Admin dashboard runs exclusively as a client-side SPA on Cloudflare Workers edge (`https://younoya.com/admin/*`).

### Law 4: Product Catalog & SKU Synchronization
- When modifying products, this agent ensures data consistency across:
  1. PostgreSQL database tables (`product`, `product_variant`, `price`).
  2. Static editorial definitions (`productEditorial.js`).
  3. Astrological combination matrices (`combinations.json` / `dashaMatrices`).
