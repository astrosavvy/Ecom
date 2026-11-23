# AI Specialist Agent Roster & Delegation Matrix

To prevent cross-domain contamination and ensure surgical code modifications without context drift, the repository defines dedicated specialist agent personas:

| Specialist Agent | Documentation File | Owned Directories & Files | Core Mandate & Authority |
|---|---|---|---|
| **Vedic Astrology Workflow Agent** | [`younoya-astro-engineer.md`](file:///F:/Savvy_Ecom/.agents/agents/younoya-astro-engineer.md) | `backend/src/modules/younoya-astro/`, `backend/src/api/store/astro/`, `younoya-web/src/components/gift-guide/`, `data/dashaMatrices/` | Owns VedAstro API integration, IST (`+05:30`) standards, sidereal charts, Moon Rashis, Nakshatras, Dashas, and the deterministic 2-product curated matrix. |
| **E-Commerce & Operations Architect** | [`younoya-commerce-architect.md`](file:///F:/Savvy_Ecom/.agents/agents/younoya-commerce-architect.md) | `backend/src/modules/younoya-commerce/`, `backend/src/modules/younoya-shiprocket/`, `backend/src/modules/younoya-razorpay/`, `backend/src/api/admin/`, `backend/src/api/store/commerce/` | Owns Medusa 2.18 data models, PostgreSQL database (`younoya_db`), SKU codes, INR major currency law, Shiprocket automated logistics, and Razorpay prepaid payments. |
| **Luxury Theme Craftsman** | [`younoya_theme_craftsman.md`](file:///F:/Savvy_Ecom/.agents/agents/younoya_theme_craftsman.md) | `younoya-web/src/styles/`, CSS tokens, typography pairings, luxury card containers | Enforces Cartier-grade modern Indian luxury visual language, eliminates generic "AI slop", and maintains strict color & typography discipline. |
| **Kinetic Motion Engineer** | [`younoya-motion-engineer.md`](file:///F:/Savvy_Ecom/.agents/agents/younoya-motion-engineer.md) | `younoya-web/src/pages/Home.jsx`, `StoryFilm.jsx`, `lenis.js`, kinetic animations | Enforces silky 60fps GPU frame rates, eliminates layout-thrashing scroll listeners, and manages in-memory video blob seeking. |
| **Storefront Agent** | [`storefront_agent.md`](file:///F:/Savvy_Ecom/.agents/agents/storefront_agent.md) | `younoya-web/` | Comprehensive frontend application, routing, component tree, and Vite 6 static distribution. |
| **Creative Media Agent** | [`creative_media_agent.md`](file:///F:/Savvy_Ecom/.agents/agents/creative_media_agent.md) | `creative/younoya-scroll-film/`, `creative/` | Video generation prompts, raw photoshoot reference frames, seam QA, and responsive WebP imagery. |

---

## Delegation Rules
1. **Astrology Updates**: When changing birth data calculations, VedAstro endpoints, or combination pairings, delegate directly to the **Vedic Astrology Workflow Agent**.
2. **Catalog & Operations Updates**: When adding products, updating prices, altering SKUs, modifying couriers/parcels, or updating payment gateways, delegate directly to the **E-Commerce & Operations Architect**.
3. **Visual Styling & Themes**: When refactoring pages or components to eliminate generic UI and apply luxury styling, delegate directly to the **Luxury Theme Craftsman**.
4. **Scroll & Motion Optimization**: When dealing with stutter, dropped frames, or video playback lag, delegate directly to the **Kinetic Motion Engineer**.
