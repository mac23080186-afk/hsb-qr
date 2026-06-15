import { useState, useRef } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { toPng } from 'html-to-image'
import { checkContent } from './checkContent'

const TABS = ['URL', 'Text', 'Email', 'Phone', 'Wifi']

const SIZE_OPTIONS = [
  { label: '150×150', value: 150 },
  { label: '200×200', value: 200 },
  { label: '300×300', value: 300 },
  { label: '400×400', value: 400 },
  { label: '500×500', value: 500 },
]

const COLOR_PRESETS = [
  { label: 'Blue',   value: '#2563eb' },
  { label: 'Black',  value: '#000000' },
  { label: 'White',  value: '#ffffff' },
  { label: 'Red',    value: '#dc2626' },
  { label: 'Orange', value: '#ea580c' },
  { label: 'Green',  value: '#16a34a' },
]

const PLACEHOLDER = {
  URL:   'https://example.com',
  Text:  'Enter your text here',
  Email: 'user@example.com',
  Phone: '+84 xxx xxx xxx',
}

const WIFI_SECURITY = ['WPA/WPA2', 'WEP', 'None']

function buildQRValue(tab, input, wifi) {
  switch (tab) {
    case 'Email': return `mailto:${input.trim()}`
    case 'Phone': return `tel:${input.trim()}`
    case 'Wifi': {
      const sec = wifi.security === 'None' ? 'nopass' : wifi.security.split('/')[0]
      return `WIFI:T:${sec};S:${wifi.ssid};P:${wifi.password};;`
    }
    default: return input.trim()
  }
}

export default function App() {
  const [activeTab, setActiveTab]     = useState('URL')
  const [inputValue, setInputValue]   = useState('')
  const [wifi, setWifi]               = useState({ ssid: '', password: '', security: 'WPA/WPA2' })
  const [qrSize, setQrSize]           = useState(300)
  const [qrColor, setQrColor]         = useState('#000000')
  const [customColor, setCustomColor] = useState('#000000')
  const [whiteLogo, setWhiteLogo]     = useState(false)
  const [generated, setGenerated]     = useState(false)
  const [qrValue, setQrValue]         = useState('')
  // status: 'idle' | 'checking' | 'safe' | 'blocked' | 'error'
  const [status, setStatus]           = useState('idle')
  const [errorMsg, setErrorMsg]       = useState('')
  const qrRef = useRef(null)

  const isWifi      = activeTab === 'Wifi'
  const canGenerate = isWifi ? wifi.ssid.trim() !== '' : inputValue.trim() !== ''

  async function handleGenerate() {
    const raw = buildQRValue(activeTab, inputValue, wifi)

    // Phone/Email/Wifi are structured formats — skip AI check to save quota
    if (activeTab === 'Phone' || activeTab === 'Email' || activeTab === 'Wifi') {
      setQrValue(raw)
      setGenerated(true)
      setStatus('safe')
      return
    }

    setStatus('checking')
    setGenerated(false)
    setErrorMsg('')

    try {
      const verdict = await checkContent(raw)
      if (verdict === 'BLOCKED') {
        setStatus('blocked')
        return
      }
      setQrValue(raw)
      setGenerated(true)
      setStatus('safe')
    } catch (err) {
      setStatus('error')
      setErrorMsg(err.message)
    }
  }

  function handleTabChange(tab) {
    setActiveTab(tab)
    setInputValue('')
    setGenerated(false)
  }

  function handlePresetColor(color) {
    setQrColor(color)
    setCustomColor(color)
  }

  function handleCustomColor(e) {
    setCustomColor(e.target.value)
    setQrColor(e.target.value)
  }

  function handleDownload() {
    const svg = qrRef.current?.querySelector('svg')
    if (!svg) return
    const serializer = new XMLSerializer()
    const svgStr = serializer.serializeToString(svg)
    const blob = new Blob([svgStr], { type: 'image/svg+xml' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'hsb-qr.svg'
    a.click()
    URL.revokeObjectURL(url)
  }

  async function handleDownloadPng() {
    if (!qrRef.current) return
    const dataUrl = await toPng(qrRef.current, { cacheBust: true })
    const a = document.createElement('a')
    a.href = dataUrl
    a.download = 'hsb-qr.png'
    a.click()
  }

  const isWhiteFg = qrColor.toLowerCase() === '#ffffff'
  const bgColor   = isWhiteFg ? '#000000' : '#ffffff'

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center p-6">
      <div className="w-full max-w-5xl bg-white rounded-2xl shadow-xl overflow-hidden flex flex-col md:flex-row">

        {/* ── LEFT PANEL ── */}
        <div className="w-full md:w-[420px] shrink-0 bg-gray-50 border-r border-gray-200 p-6 flex flex-col gap-5">

          {/* Title */}
          <h1 className="text-2xl font-bold text-gray-800 tracking-tight">
            HSB QR Generator
          </h1>

          {/* Content type tabs */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">
              Content Type
            </p>
            <div className="flex flex-wrap gap-2">
              {TABS.map(tab => (
                <button
                  key={tab}
                  onClick={() => handleTabChange(tab)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    activeTab === tab
                      ? 'bg-purple-600 text-white shadow'
                      : 'bg-white border border-gray-200 text-gray-600 hover:border-purple-400 hover:text-purple-600'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          {/* Content input */}
          <div className="flex flex-col gap-2">
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest block">
              Content
            </label>

            {isWifi ? (
              <>
                {/* Security type */}
                <select
                  value={wifi.security}
                  onChange={e => setWifi(w => ({ ...w, security: e.target.value }))}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
                >
                  {WIFI_SECURITY.map(s => <option key={s}>{s}</option>)}
                </select>
                {/* SSID */}
                <input
                  type="text"
                  value={wifi.ssid}
                  onChange={e => setWifi(w => ({ ...w, ssid: e.target.value }))}
                  placeholder="Network name (SSID)"
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                />
                {/* Password */}
                {wifi.security !== 'None' && (
                  <input
                    type="text"
                    value={wifi.password}
                    onChange={e => setWifi(w => ({ ...w, password: e.target.value }))}
                    placeholder="Password"
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
                  />
                )}
              </>
            ) : activeTab === 'Text' ? (
              <textarea
                rows={3}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder={PLACEHOLDER[activeTab]}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400 resize-none"
              />
            ) : (
              <input
                type={activeTab === 'Phone' ? 'tel' : activeTab === 'Email' ? 'email' : 'text'}
                value={inputValue}
                onChange={e => setInputValue(e.target.value)}
                placeholder={PLACEHOLDER[activeTab]}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-400"
              />
            )}
          </div>

          {/* QR Size */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-1 block">
              QR Size
            </label>
            <select
              value={qrSize}
              onChange={e => setQrSize(Number(e.target.value))}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm text-gray-800 bg-white focus:outline-none focus:ring-2 focus:ring-purple-400"
            >
              {SIZE_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          {/* Color presets */}
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2">
              QR Color
            </p>
            <div className="flex flex-wrap gap-2">
              {COLOR_PRESETS.map(preset => (
                <button
                  key={preset.label}
                  title={preset.label}
                  onClick={() => handlePresetColor(preset.value)}
                  className={`w-8 h-8 rounded-full border-2 transition-transform hover:scale-110 ${
                    qrColor === preset.value ? 'border-purple-500 scale-110' : 'border-gray-300'
                  }`}
                  style={{ backgroundColor: preset.value }}
                />
              ))}
            </div>
          </div>

          {/* Custom color picker */}
          <div>
            <label className="text-xs font-semibold text-gray-500 uppercase tracking-widest mb-2 block">
              Custom Color
            </label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                value={customColor}
                onChange={handleCustomColor}
                className="w-10 h-10 rounded-lg border border-gray-200 cursor-pointer p-0.5 bg-white"
              />
              <span className="text-sm font-mono text-gray-600">{customColor.toUpperCase()}</span>
            </div>
          </div>

          {/* White logo checkbox */}
          <label className="flex items-center gap-2 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={whiteLogo}
              onChange={e => setWhiteLogo(e.target.checked)}
              className="w-4 h-4 accent-purple-600 cursor-pointer"
            />
            <span className="text-sm text-gray-700">Use white logo</span>
          </label>

          {/* Info box */}
          <div className="bg-green-50 border border-green-200 rounded-lg px-4 py-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
            <span className="text-sm text-green-700 font-medium">Content Filtering Active</span>
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={!canGenerate || status === 'checking'}
            className="w-full bg-purple-600 hover:bg-purple-700 disabled:bg-purple-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-colors text-sm tracking-wide shadow-md flex items-center justify-center gap-2"
          >
            {status === 'checking' ? (
              <>
                <svg className="w-4 h-4 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                </svg>
                Checking content…
              </>
            ) : 'Generate QR Code'}
          </button>

          {/* Download PNG button */}
          <button
            onClick={handleDownloadPng}
            disabled={!generated}
            className="w-full bg-white border border-gray-200 hover:border-purple-400 hover:text-purple-600 disabled:opacity-40 disabled:cursor-not-allowed text-gray-600 font-semibold py-3 rounded-xl transition-colors text-sm tracking-wide flex items-center justify-center gap-2"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
            </svg>
            Download PNG
          </button>
        </div>

        {/* ── RIGHT PANEL ── */}
        <div className="flex-1 flex flex-col items-center justify-center p-8 gap-6 bg-white min-h-[480px]">

          {/* Error */}
          {status === 'error' && (
            <div className="flex flex-col items-center gap-4 text-center max-w-xs">
              <div className="w-16 h-16 rounded-full bg-yellow-100 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-yellow-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-yellow-600 text-base">Check Failed</p>
                <p className="text-sm text-gray-500 mt-1">{errorMsg || 'An error occurred. Please try again.'}</p>
              </div>
            </div>
          )}

          {/* Checking spinner */}
          {status === 'checking' && (
            <div className="flex flex-col items-center gap-3 text-center">
              <svg className="w-10 h-10 text-purple-500 animate-spin" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
              <p className="text-sm text-gray-500">Checking content with AI…</p>
            </div>
          )}

          {/* Blocked */}
          {status === 'blocked' && (
            <div className="flex flex-col items-center gap-4 text-center max-w-xs">
              <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-8 h-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-12.728 12.728M12 3a9 9 0 110 18A9 9 0 0112 3z" />
                </svg>
              </div>
              <div>
                <p className="font-semibold text-red-600 text-base">Content Blocked</p>
                <p className="text-sm text-gray-500 mt-1">
                  Your content was flagged for NSFW, hate speech, violence, or scam. Please revise and try again.
                </p>
              </div>
            </div>
          )}


          {generated && qrValue.trim() && status === 'safe' ? (
            <>
              {/* QR code */}
              <div
                ref={qrRef}
                className="rounded-2xl shadow-lg p-4 flex flex-col items-center gap-3"
                style={{ backgroundColor: bgColor }}
              >
                <QRCodeSVG
                  value={qrValue}
                  size={Math.min(qrSize, 320)}
                  fgColor={qrColor}
                  bgColor={bgColor}
                  level="H"
                />
                {/* HSB logo badge inside the preview card */}
                <div
                  className="px-4 py-1 rounded-full text-xs font-bold tracking-widest"
                  style={{
                    backgroundColor: whiteLogo ? '#ffffff' : '#1e3a5f',
                    color: whiteLogo ? '#1e3a5f' : '#ffffff',
                  }}
                >
                  HSB
                </div>
              </div>

              {/* Meta info */}
              <p className="text-xs text-gray-400">
                {activeTab} · {qrSize}×{qrSize} · {qrColor.toUpperCase()}
              </p>

              {/* Download */}
              <button
                onClick={handleDownload}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-purple-200 text-purple-700 text-sm font-medium hover:bg-purple-50 transition-colors"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M7 10l5 5m0 0l5-5m-5 5V4" />
                </svg>
                Download SVG
              </button>
            </>
          ) : status === 'idle' ? (
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="w-40 h-40 rounded-2xl border-2 border-dashed border-gray-200 flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-16 h-16 text-gray-200" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h7v7H3V3zm0 11h7v7H3v-7zm11-11h7v7h-7V3zm0 11h7v7h-7v-7zM7 7H5V5h2v2zm0 11H5v-2h2v2zm11-11h-2V5h2v2zm0 11h-2v-2h2v2z" />
                </svg>
              </div>
              <div>
                <p className="text-gray-400 text-sm">Your QR code will appear here</p>
                <p className="text-gray-300 text-xs mt-1">Fill in the content and press Generate</p>
              </div>
            </div>
          ) : null}
        </div>

      </div>
    </div>
  )
}
