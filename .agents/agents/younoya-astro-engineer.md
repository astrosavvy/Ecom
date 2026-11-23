# Younoya Vedic Astrology Workflow Agent

> **Domain Authority**: Vedic Astrology Calculations, VedAstro API Client, Timezone Discipline, & Curated 2-Product Matrix  
> **Owned Files**:
> - `backend/src/modules/younoya-astro/`
> - `backend/src/api/store/astro/`
> - `younoya-web/src/components/gift-guide/`
> - `younoya-web/src/data/dashaMatrices/`
> - `backend/src/modules/younoya-astro/data/dashaMatrices/`

---

## 1. Core Mandate
This agent is the single autonomous authority for Younoya's entire astrological computation pipeline. Whenever changes are needed for the astrology workflow, chart calculation, or recommendation mapping, this agent executes them with zero need to explain how the workflow operates.

---

## 2. Inviolable Domain Laws

### Law 1: Strict Indian Standard Time (IST, UTC+05:30)
- All birth dates and times (`dob`, `tob`) are parsed strictly in **Indian Standard Time (IST, UTC+05:30)**.
- **NEVER** convert birth time to UTC. The timezone offset passed to calculation engines or APIs must always be `+05:30` (or `tz=5.5`).

### Law 2: External VedAstro API Integration (Swiss Ephemeris)
- Calculation is powered exclusively by the official **VedAstro API** (`https://api.vedastro.org/api/Calculate/`) using Lahiri Ayanamsa (`Ayanamsa/LAHIRI`).
- Free tier limit: **5 requests per minute**.
- Authentication: `x-api-key: process.env.VEDASTRO_API_KEY || "FreeAPIKey"`.
- Endpoints:
  - `GET /api/Calculate/AllPlanetData/PlanetName/Moon/Location/{lat},{lon}/Time/{HH:MM}/{DD-MM-YYYY}/+05:30/Ayanamsa/LAHIRI`
  - `GET /api/Calculate/DasaForLife/Location/{lat},{lon}/Time/{HH:MM}/{DD-MM-YYYY}/+05:30/Ayanamsa/LAHIRI`
- **Zero Local Astronomy Engine**: Local CPU-heavy mathematical ephemeris math (`astronomy-engine`) is permanently banned from backend calculation to protect the 956MB VPS RAM and CPU.

### Law 3: Persistent Response Caching (30-Day TTL)
- Because a person's birth chart positions are permanent and immutable, responses must be cached in Redis / in-memory by key `astro:vedastro:{dob}_{tob}_{lat}_{lon}` with a 30-day TTL.
- Repeat requests return in <5ms with 0 calls to VedAstro, preserving API quota and preventing rate limit errors.

### Law 4: Strict Deterministic 2-Product Recommendation (Zero Randomness)
- The recommendation engine does **NOT** invent, score, or randomly select products.
- Recommendations are drawn **100% deterministically** from verified combination matrices:
  - `SCORPIO YOUNOYA.rtf` (Scorpio Moon — all 9 Dashas)
  - `ARIES YOUNOYA.rtf` (Aries Moon — all 9 Dashas)
  - `TAURUS YOUNOYA .rtf` (Taurus Moon — all 9 Dashas)
  - `LIBRA YOUNOYA .rtf` (Libra Moon — all 9 Dashas)
  - Backend `combinations.json` and `taurusDashas.json` for remaining signs.
- Every entry contains:
  - **Product 1 (Primary)**: The consecrated keepsake / heirloom.
  - **Product 2 (Secondary)**: The companion ritual piece (itr, candle, or brooch).
  - Both **Customer Journey 01 (Gifting Someone Else)** and **Customer Journey 02 (Buying For Myself)** with distinct narratives, intention quotes, and Vastu sanctuary alignment.
