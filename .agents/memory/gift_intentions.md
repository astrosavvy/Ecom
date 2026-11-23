# Gift Intentions, Hampers & Keepsake Specification

> **Source of Truth**: Younoya Website Identity Document (Updated 2026-09-20)

---

## 1. Core Offering: Curated Gift Hampers (2–3 Products)

The primary commercial offering of Younoya is the **Curated Gift Hamper**:
- **Format**: 2–3 products arranged inside a handcrafted luxury basket or dark woven tray with brushed gold/brass trim, resting on ink navy or deep plum satin velvet.
- **Composition**:
  1. **Aromatherapy / Ritual Candle**: (e.g., Signature metallic ruby-red apple candle `1A8A2284.JPG` with pure botanical wax blend).
  2. **Raw Crystal Talisman in Sacred Vessel**: (e.g., Ornate carved brass urn crowned with a raw purple amethyst cluster `1A8A2075.JPG` or citrine cluster `1A8A2050.JPG`).
  3. **Consecrated Ceremonial Keepsake / Heirloom**: (e.g., Hand-carved brass/gold sacred Jhula swing altar `1A8A2150.JPG` with peacock motif and ceremonial sindoor cups, or 108× consecrated gold yantra talisman).
- **Presentation**: Accompanied by a personalized Vedic astrological intention card on handmade paper, sealed with authentic hot wax.

---

## 2. The Eight Primary Collections (By Intention)

### 01. For Love & Connection
- **Core Theme**: Emotional presence, affection, deepening bonds, marital harmony, and genuine companionship.
- **Key Symbols & Stones**: Rose quartz, carnelian, consecrated Venus/Shukra talismans, signature ruby-red apple keepsake.
- **Tone**: Warm, intimate, romantic, tender.

### 02. For Prosperity & Growth
- **Core Theme**: Financial stability, abundance mindset, career breakthroughs, and material auspiciousness.
- **Key Symbols & Stones**: Pyrite, green jade, citrine clusters in carved brass vessels, consecrated Kubera yantras, sacred Lakshmi motifs.
- **Tone**: Grounded, luminous, expansive, confident.

### 03. For Career & Confidence
- **Core Theme**: Willpower, authentic self-expression, leadership, public recognition, and navigating major transitions.
- **Key Symbols & Stones**: Tiger eye, golden sunstone, Surya solar talismans, carved lion/leopard keepsakes.
- **Tone**: Bold, clarifying, empowering, resolute.

### 04. For Calm & Balance
- **Core Theme**: Restoring inner peace, nervous system grounding, emotional clarity, stress release, and meditative space.
- **Key Symbols & Stones**: Raw amethyst clusters, clear quartz geodes, sandalwood and vetiver aromatherapy, botanical essences.
- **Tone**: Serene, soothing, spacious, restorative.

### 05. For Home & New Beginnings
- **Core Theme**: Space clearing, housewarmings, bridal thresholds, new ventures, and domestic harmony.
- **Key Symbols & Stones**: Vastu brass tortoise lamp (`1A8A2210.JPG`), consecrated brass bell, ceremonial camphor/incense urns.
- **Tone**: Auspicious, welcoming, protective, sacred.

### 06. Meaningful Gifts
- **Core Theme**: Curated selections tailored by recipient relationship: gifts for her, gifts for him, gifts for couples, parents, siblings, and valued collaborators.
- **Tone**: Thoughtful, elegant, deeply personal.

### 07. Limited Seasonal Collections
- **Core Theme**: Consecrated festival and astronomical milestones (Raksha Bandhan, Diwali, Autumn Equinox, Solar Ingresses).
- **Offerings**: Intention-led rakhis (*Mangalam*, *Anant Aashish*, *Samriddhi Kavach*), consecrated festive diya sets, sacred altar ensembles.

### 08. Rituals & Keepsakes
- **Core Theme**: Standalone sacred heirlooms, 108× consecrated yantras, ceremonial brass vessels, and individual gemstone talismans meant to be treasured across generations.

---

## 3. The Five Sacred Sanctums (`FlowShowcase.jsx`)

The live interactive 3D spatial showcase on the storefront presents five flagship consecrated offerings:

| Chapter | Badge | Title | Subtitle / Offerings | Price | Image Asset | Handle |
|---|---|---|---|---|---|---|
| **01** | `SANKALPA I` | Love & Connection | Signature Ruby Apple Candle & Consecrated Brass Urn | ₹ 4,800 | `/media/love-connection.webp` | `love-connection` |
| **02** | `SANKALPA II` | Confidence & Power | Solar Radiance • Hand-Carved Brass • Citrine | ₹ 5,400 | `/media/confidence-personal-power.webp` | `confidence-personal-power` |
| **03** | `SANKALPA III` | Vitality & Balance | Raw Amethyst Cluster • Botanical Herbarium | ₹ 4,200 | `/media/vitality-inner-balance.webp` | `vitality-inner-balance` |
| **04** | `SANKALPA IV` | Wealth & Prosperity | Kubera Yantra • Pyrite • Burnished Gold Altar | ₹ 6,200 | `/media/wealth-prosperity.webp` | `wealth-prosperity` |
| **05** | `SANCTUARY` | Sacred Threshold | 108× Consecrated Grand Hamper • Vedic Dasha | ₹ 7,500 | `/media/hero-threshold.webp` | `hero-threshold` |

---

## 4. Personalised Toolkit Architecture (5 Steps)

The Toolkit Flow is Younoya's flagship interactive discovery engine:
1. **Intention Discovery**: Shopper chooses primary life domain (Love, Career, Prosperity, Wellbeing, Home, Gifting).
2. **Context & Relevance**: Nuanced focus area (e.g., Career -> Direction, Confidence, Transition, Recognition).
3. **Recipient Selection**: Self, Partner, Parent, Friend, Sibling, Colleague.
4. **Personal Astrology Profile (Optional)**: Name, Date of Birth, Time of Birth, Place of Birth. Computed in background (Moon Sign / Nakshatra / Dasha) without exposing deterministic formulas.
5. **Curation Engine Output (Single-Product Recommendation Law & Dual Experience)**:
   - **Single Curated Hero**: Exactly ONE curated piece or hamper assembled with intentional focus. Secondary companion products are permanently deprecated and excised (Single-Product Law).
   - **Dual Experience Mode**:
     - *Gifting Someone Else*: Experience 01 manuscript presentation ("A Chapter Worth Celebrating", "Why this was chosen for them", "The Giver's Intention" with celebratory blessing).
     - *Buying For Myself*: Experience 02 manuscript presentation ("The Chapter You're In", "Why this was chosen for you", "Your Personal Intention" with self-permission statement & contemplation prompt).
   - **Sacred Spatial Alignment (Vastu)**: Authentic orientation guidelines (East, North, Northeast, Southwest, South) and room placement instructions.
   - One-click "Order this selection" with private recommendation token security.

---

## 5. Authentic 4-Rashi 9-Dasha Ensembles (Aries, Taurus, Libra, Scorpio)

Decoupled into modular JSON matrices under `younoya-web/src/data/dashaMatrices/` and `backend/.../data/dashaMatrices/`:

### ♈ ARIES MOON (9 Dashas)
| Dasha | Collection Title | Curated Keepsake | Daily Sensory Ritual | Vastu Direction |
|:---|:---|:---|:---|:---|
| **Ketu** | The Art of Renewal Set | Red Phoenix Brooch | Selenite Tower Glass Bottle | Northeast |
| **Venus** | The Art of Affection Set | Red Flamingo Brooch | Rose Quartz Crystal Attar | Southwest / Dressing area |
| **Sun** | The Art of Self-Belief Set | Lotus Elephant Brooch | Heart-Shaped Bismuth Bowl | East |
| **Moon** | The Art of Inner Harmony Set | Crystal Cat Brooch | Scented Candle | Southwest |
| **Mars** | The Art of Courage Set | Metallic Toucan Brooch | Heart-Shaped Bismuth Bowl | South |
| **Rahu** | The Art of Ambition Set | Running Jaguar Brooch | Tiger Eye Tower Bottle | North |
| **Jupiter** | The Art of Prosperity Set | Golden Flying Eagle Brooch | Citrine Brass Cup | Northeast |
| **Saturn** | The Art of Resilience Set | Black Stone Walking Lion Brooch | Amethyst Attar | West |
| **Mercury** | The Art of Possibility Set | Green Phoenix Brooch | Moon-Shaped Bismuth Sculpture | North |

### ♉ TAURUS MOON (9 Dashas)
| Dasha | Collection Title | Curated Keepsake | Daily Sensory Ritual | Vastu Placement |
|:---|:---|:---|:---|:---|
| **Ketu** | The Beauty of Enough Set | Golden 7 Running Horses on Rose Quartz | Pink Scented Candle | Northeast |
| **Venus** | The Art of Adoration Set | Multicoloured Crystal Cufflinks | Rose Quartz Crystal-Infused Itr | Dressing sanctuary |
| **Sun** | The Dignity & Protection Set | Rose Quartz Hamsa Hand | Black Walking Lion Brooch | East |
| **Moon** | The Belonging & Serenity Set | Rose Quartz Hamsa with Ducks | Selenite Tower Glass Bottle | Southwest |
| **Mars** | The Courage & Transformation Set | Crescent Bismuth Sculpture | White Scented Candle | South |
| **Rahu** | The Instinct & Tactical Ambition Set | Crocodile Pocket Brooch | Garnet Crystal-Infused Attar | North |
| **Jupiter** | The Wisdom & New Horizons Set | Turquoise Hamsa with Oyster Shell | White Scented Candle | Northeast |
| **Saturn** | The Endurance & Abundance Set | Amethyst Crystal Brass Cup | Blue Scented Candle | North |
| **Mercury** | The Focus & Time Wisdom Set | Seven-Chakra Crystal Clock | Sun-Moonstone Crystal Attar | North or Northeast |

### ♎ LIBRA MOON (9 Dashas)
| Dasha | Collection Title | Curated Keepsake | Daily Sensory Ritual | Vastu Direction |
|:---|:---|:---|:---|:---|
| **Ketu** | The Art of Clarity Set | Clear Quartz Tower Bottle | Fluorite-Infused Itr | Northeast |
| **Venus** | The Art of Charm Set | Round Crystal Cufflinks | Apple-Aroma Candle | Southwest / Dressing area |
| **Sun** | The Art of Presence Set | Golden Striding Lion Brooch | Rose Quartz Hamsa Hand | Southwest / East |
| **Moon** | The Art of Togetherness Set | Pair of Rose Quartz Ducks | Selenite Tower Glass Bottle | Southwest |
| **Mars** | The Art of Equilibrium Set | Moon-Shaped Bismuth Keepsake | Soft White Candle | Northeast / South |
| **Rahu** | The Art of Strategy Set | Metallic Crocodile Brooch | Garnet Itr | North |
| **Jupiter** | The Art of Elevation Set | Aura Quartz Prosperity Tortoise | Turquoise Hamsa Hand | North / Northeast |
| **Saturn** | The Art of Poise Set | Amethyst Cluster Brass Cup | Soft Blue Candle | West / Northeast |
| **Mercury** | The Art of Intellect Set | Green Elephant Face Brooch | Sun Moonstone Itr | North |

### ♏ SCORPIO MOON (9 Dashas)
| Dasha | Collection Title | Curated Keepsake | Daily Sensory Ritual | Vastu Direction |
|:---|:---|:---|:---|:---|
| **Ketu** | The Art of Rebirth Set | Red Phoenix Brooch | Scented Candle | Northeast |
| **Venus** | The Art of Devotion Set | Red Flamingo Brooch | Rose Quartz Hamsa with Lotus | Southwest |
| **Sun** | The Art of Distinction Set | Lotus Elephant Brooch | Amethyst Brass Cup | East |
| **Moon** | The Art of Harmony Set | Crystal Cat Brooch | Clear Quartz Tower Bottle | Northeast / Southwest |
| **Mars** | The Art of Purpose Set | Toucan Brooch | Scented Candle | Southeast / South |
| **Rahu** | The Art of Instinct Set | Running Jaguar Brooch | Tiger Eye Protection Bracelet | North |
| **Jupiter** | The Art of Vision Set | Golden Flying Eagle Brooch | Citrine Brass Cup | North / Northeast |
| **Saturn** | The Art of Perseverance Set | Striding Lion Brooch | Garnet Crystal Itr | West |
| **Mercury** | The Art of Discovery Set | Green Phoenix Brooch | Green Aventurine Tower Bottle | North |

> [!NOTE]
> All 9 Dashas are strictly scoped to **Aries, Taurus, Libra, and Scorpio Moon**. Other signs retain their canonical Mercury and Ketu matrices. Hamper price is strictly **₹5,499**. Local calculation fallback guarantees 100% calculation uptime without external API dependency.
