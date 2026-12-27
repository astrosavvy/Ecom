import React, { useState } from 'react'
import { Sparkles, Share2, MessageCircle } from 'lucide-react'
import { generateProphecy } from '../../lib/prophecyGenerator'
import SocialShareModal from './SocialShareModal'
import '../../styles/SocialShareCard.css'

const ZODIAC_SYMBOLS = {
  Aries: '♈',
  Taurus: '♉',
  Gemini: '♊',
  Cancer: '♋',
  Leo: '♌',
  Virgo: '♍',
  Libra: '♎',
  Scorpio: '♏',
  Sagittarius: '♐',
  Capricorn: '♑',
  Aquarius: '♒',
  Pisces: '♓',
}

export default function SocialShareCard({ values, result }) {
  const [modalOpen, setModalOpen] = useState(false)

  const rawSign = result?.guide?.moonSign || result?.combination?.sign || ''
  const sign = rawSign || null
  const signSymbol = sign ? (result?.combination?.signSymbol || ZODIAC_SYMBOLS[sign] || '✦') : '✦'
  const name = values?.name || 'You'
  const category = values?.intention || result?.primaryCategory?.intention || 'career'
  const chapterName = result?.primaryCategory?.categoryName || 'Curated Intention'
  const anchorPiece = result?.primaryOffer?.title || result?.combination?.keepsake?.name?.split('—')[0]?.trim() || 'Sacred Keepsake'

  const prophecy = result?.intentionStatement || generateProphecy({ name, sign: sign || 'your chapter', category })
  const citation = result?.intentionHeading
    ? `${result.intentionHeading} • ${chapterName}`
    : (sign ? `Drawn from lunar transit • ${chapterName}` : `Intention-led edit • ${chapterName}`)

  const shareData = {
    name,
    sign: sign || chapterName,
    signSymbol,
    chapter: chapterName,
    prophecy,
    anchorPiece,
  }

  function handleQuickWhatsApp() {
    const label = sign ? `${sign} ${signSymbol}` : chapterName
    const text = `✦ Aster revealed my chapter note for ${label}:\n\n"${prophecy}"\n\nCurated at: https://younoya.com/find-a-gift?utm_source=whatsapp_share&utm_medium=chat&utm_campaign=prophecy`
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`
    window.open(url, '_blank', 'noopener,noreferrer')
  }

  return (
    <>
      <section className="guide-prophecy-folio" aria-label="Personal chapter prophecy">
        <div className="guide-prophecy-folio__frame">
          <div className="guide-prophecy-folio__head">
            <span className="guide-prophecy-folio__badge">
              <Sparkles size={12} />
              <span>{sign ? `Chapter Folio • ${sign} ${signSymbol}` : `Chapter Folio • ${chapterName}`}</span>
            </span>
          </div>

          <blockquote className="guide-prophecy-folio__quote">
            "{prophecy}"
          </blockquote>

          <footer className="guide-prophecy-folio__footer">
            <span className="guide-prophecy-folio__citation">
              {citation}
            </span>

            <div className="guide-prophecy-folio__actions">
              <button
                type="button"
                className="guide-prophecy-folio__btn-open"
                onClick={() => setModalOpen(true)}
              >
                <Share2 size={15} />
                <span>Share Keepsake</span>
              </button>

              <button
                type="button"
                className="guide-prophecy-folio__btn-wa"
                onClick={handleQuickWhatsApp}
                title="Share directly via WhatsApp"
              >
                <MessageCircle size={15} className="guide-prophecy-folio__btn-wa-icon" />
                <span>Share via WhatsApp</span>
              </button>
            </div>
          </footer>
        </div>
      </section>

      {modalOpen && (
        <SocialShareModal
          data={shareData}
          onClose={() => setModalOpen(false)}
        />
      )}
    </>
  )
}
