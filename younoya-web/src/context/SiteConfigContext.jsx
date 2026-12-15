import { createContext, useContext, useEffect, useState } from 'react'
import { storeRequest } from '../lib/giftGuideApi'
export const initialSiteConfig = { storefrontMode: 'shop', checkoutEnabled: true, policiesPublished: false, policyRevision: null,
  shippingFee: 0, currency: 'INR', country: 'IN', business: { legalName: 'YOUNOYA HOUSE OF ASTRO PRIVATE LIMITED',
    supportEmail: 'support@younoya.com', supportPhone: '+91 9953312457', grievancePhone: '+91 9953312457', dispatchHours: 24, deliveryMinDays: 3, deliveryMaxDays: 5 } }
const Context = createContext({ ...initialSiteConfig, loading: true })
export function SiteConfigProvider({ children }) {
  const [config, setConfig] = useState(initialSiteConfig)
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let active = true
    const refresh = () => storeRequest('/store/site-config', { signal: AbortSignal.timeout(10000) }).then(data => { if (active) setConfig(data) })
      .catch(() => { /* Keep the current mode; first-load failures use the confirmed defaults. */ }).finally(() => { if (active) setLoading(false) })
    refresh(); window.addEventListener('younoya-settings', refresh)
    return () => { active = false; window.removeEventListener('younoya-settings', refresh) }
  }, [])
  return <Context.Provider value={{ ...config, loading }}>{children}</Context.Provider>
}
export const useSiteConfig = () => useContext(Context)
