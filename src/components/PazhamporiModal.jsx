import { useEffect, useRef, useState } from 'react'
import QRCode from 'qrcode'
import { buildUpiPaymentUrl, parseValidUpiAmount, UPI_CONFIG } from '../config/upiPayment'
import './PazhamporiModal.css'

function isLikelyMobileDevice() {
  if (typeof navigator === 'undefined') return false
  return /Android|webOS|iPhone|iPad|iPod/i.test(navigator.userAgent || '')
}

export function PazhamporiModal({ onClose, source = 'export' }) {
  const [selectedOption, setSelectedOption] = useState(30)
  const [customInput, setCustomInput] = useState('')
  const [amountError, setAmountError] = useState('')
  const [showFallback, setShowFallback] = useState(() => !isLikelyMobileDevice())
  const [fallbackMessage, setFallbackMessage] = useState('')
  const [qrDataUrl, setQrDataUrl] = useState('')
  const [copied, setCopied] = useState(false)

  const intentTimerRef = useRef(0)

  const activeRawAmount = selectedOption === 'custom' ? customInput : selectedOption
  const validAmountStr = parseValidUpiAmount(activeRawAmount)

  let activeUpiUrl = ''
  if (validAmountStr) {
    try {
      activeUpiUrl = buildUpiPaymentUrl(validAmountStr)
    } catch {
      activeUpiUrl = ''
    }
  }

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      if (intentTimerRef.current) {
        clearTimeout(intentTimerRef.current)
      }
    }
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    if (!showFallback || !activeUpiUrl) {
      return undefined
    }

    QRCode.toDataURL(activeUpiUrl, {
      width: 168,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#080a0c',
        light: '#eef2f1',
      },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url)
      })
      .catch(() => {
        if (!cancelled) setQrDataUrl('')
      })

    return () => {
      cancelled = true
    }
  }, [showFallback, activeUpiUrl])

  const handleSelectPreset = (amt) => {
    setSelectedOption(amt)
    setAmountError('')
    setFallbackMessage('')
  }

  const handleSelectCustom = () => {
    setSelectedOption('custom')
    setAmountError('')
    setFallbackMessage('')
  }

  const handlePayClick = () => {
    setAmountError('')
    setFallbackMessage('')

    let upiUrl
    try {
      upiUrl = buildUpiPaymentUrl(activeRawAmount)
    } catch (err) {
      setAmountError(err.message)
      return
    }

    if (isLikelyMobileDevice()) {
      let leftPage = false
      const onVisibilityChange = () => {
        if (document.visibilityState === 'hidden') {
          leftPage = true
        }
      }
      document.addEventListener('visibilitychange', onVisibilityChange)

      // Launch the OS generic UPI app chooser
      window.location.href = upiUrl

      if (intentTimerRef.current) clearTimeout(intentTimerRef.current)
      intentTimerRef.current = window.setTimeout(() => {
        document.removeEventListener('visibilitychange', onVisibilityChange)
        if (!leftPage && document.visibilityState === 'visible') {
          setShowFallback(true)
          setFallbackMessage(
            'No UPI app opened on this device. Scan the QR code or copy the UPI ID below.'
          )
        }
      }, 1300)
    } else {
      setShowFallback(true)
    }
  }

  const handleCopyUpiId = async () => {
    try {
      await navigator.clipboard.writeText(UPI_CONFIG.upiId)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      setFallbackMessage(`Copy manually: ${UPI_CONFIG.upiId}`)
    }
  }

  const introLine =
    source === 'home'
      ? 'If this studio sparked a smile, a small tip helps keep this creative experiment alive.'
      : 'Your file is ready. If this studio sparked a smile, a small tip helps keep the experiment alive.'

  return (
    <div
      className="pazhampori-backdrop"
      onClick={onClose}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <div
        className="pazhampori-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="pazhampori-title"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pazhampori-head">
          <h2 id="pazhampori-title" className="pazhampori-title">
            Buy me a Pazhampori 🍌
          </h2>
          <button
            type="button"
            className="pazhampori-close"
            aria-label="Close popup"
            onClick={onClose}
          >
            ×
          </button>
        </div>

        <p className="pazhampori-message">{introLine}</p>

        <div className="pazhampori-amounts" role="radiogroup" aria-label="Select support amount">
          {UPI_CONFIG.presetAmounts.map((amt) => {
            const active = selectedOption === amt
            const isSuggested = amt === 30
            return (
              <button
                key={amt}
                type="button"
                role="radio"
                aria-checked={active}
                className={`pazhampori-amount-btn ${active ? 'is-active' : ''}`}
                onClick={() => handleSelectPreset(amt)}
              >
                <span>₹{amt}</span>
                {isSuggested && <span className="pazhampori-suggested">Suggested</span>}
              </button>
            )
          })}
          <button
            type="button"
            role="radio"
            aria-checked={selectedOption === 'custom'}
            className={`pazhampori-amount-btn ${selectedOption === 'custom' ? 'is-active' : ''}`}
            onClick={handleSelectCustom}
          >
            <span>Custom</span>
          </button>
        </div>

        {selectedOption === 'custom' && (
          <div className="pazhampori-custom-wrap">
            <span className="pazhampori-currency" aria-hidden="true">
              ₹
            </span>
            <input
              type="number"
              className="pazhampori-custom-input"
              min={UPI_CONFIG.minAmount}
              max={UPI_CONFIG.maxAmount}
              step="1"
              inputMode="decimal"
              placeholder="Enter amount"
              aria-label="Custom amount in INR"
              value={customInput}
              onChange={(e) => {
                setCustomInput(e.target.value)
                setAmountError('')
              }}
            />
          </div>
        )}

        {amountError && (
          <p className="pazhampori-error" role="alert">
            {amountError}
          </p>
        )}

        {!showFallback && (
          <button
            type="button"
            className="pazhampori-cta"
            onClick={handlePayClick}
          >
            {validAmountStr ? `Buy me a Pazhampori · ₹${validAmountStr}` : 'Buy me a Pazhampori'}
          </button>
        )}

        {showFallback && (
          <div className="pazhampori-fallback">
            {fallbackMessage && (
              <p className="pazhampori-fallback-note">{fallbackMessage}</p>
            )}

            {qrDataUrl && activeUpiUrl ? (
              <div className="pazhampori-qr-box">
                <img
                  src={qrDataUrl}
                  alt={`UPI QR code for ₹${validAmountStr}`}
                  width="144"
                  height="144"
                />
                <span className="pazhampori-qr-caption">
                  Scan with any UPI app · ₹{validAmountStr}
                </span>
              </div>
            ) : (
              <p className="pazhampori-fallback-note">
                Enter an amount to generate a UPI QR code.
              </p>
            )}

            <div className="pazhampori-upi-row">
              <span className="pazhampori-upi-id" title={UPI_CONFIG.upiId}>
                {UPI_CONFIG.upiId}
              </span>
              <button
                type="button"
                className="pazhampori-copy-btn"
                onClick={handleCopyUpiId}
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>

            {activeUpiUrl && (
              <a href={activeUpiUrl} className="pazhampori-intent-link">
                Open UPI app on this device
              </a>
            )}
          </div>
        )}

        <p className="pazhampori-thanks">
          Thanks for keeping the creative juices flowing!
        </p>
      </div>
    </div>
  )
}
