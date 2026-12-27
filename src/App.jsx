import { useMemo, useState } from 'react'
import {
  AudioLines,
  Image,
  Menu,
  Play,
  Sparkles,
  Video,
  Grid2X2,
  Images,
  Star,
  Bell,
} from 'lucide-react'
import './App.css'

const assetUrl = (path) => `${import.meta.env.BASE_URL}${path}`

const gallery = [
  {
    id: 1,
    type: 'image',
    title: 'Футуристичний портрет',
    time: 'Щойно',
    image: assetUrl('art-portrait.svg'),
  },
  {
    id: 2,
    type: 'video',
    title: 'Міський літній ритм',
    time: '12 хв тому',
    image: assetUrl('art-city.svg'),
  },
  {
    id: 3,
    type: 'audio',
    title: 'Неврівноважений синт',
    time: '34 хв тому',
    image: assetUrl('art-music.svg'),
  },
  {
    id: 4,
    type: 'image',
    title: 'Архітектура майбутнього',
    time: '1 год тому',
    image: assetUrl('art-architecture.svg'),
  },
]

const tabs = [
  { id: 'image', label: 'Фото', icon: Image },
  { id: 'video', label: 'Відео', icon: Video },
  { id: 'audio', label: 'Музика', icon: AudioLines },
]

function hashPrompt(text) {
  let hash = 2166136261
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return Math.abs(hash)
}

function seededRandom(seed) {
  let value = seed % 2147483647
  return () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
}

function drawArtwork(canvas, prompt, time = 0) {
  const ctx = canvas.getContext('2d')
  const width = canvas.width
  const height = canvas.height
  const random = seededRandom(hashPrompt(prompt))
  const palettes = [
    ['#17182e', '#684ea7', '#ef9fbd', '#ffd09a'],
    ['#10253d', '#287a89', '#74c5aa', '#f1d18b'],
    ['#38255a', '#9d5bb8', '#f49ba7', '#6d9ed1'],
  ]
  const palette = palettes[random() * palettes.length | 0]

  const gradient = ctx.createLinearGradient(0, 0, width, height)
  gradient.addColorStop(0, palette[0])
  gradient.addColorStop(0.55, palette[1])
  gradient.addColorStop(1, palette[2])
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, width, height)

  const glow = ctx.createRadialGradient(width * (0.72 + Math.sin(time) * 0.04), height * 0.28, 0, width * 0.72, height * 0.28, width * 0.38)
  glow.addColorStop(0, `${palette[3]}ee`)
  glow.addColorStop(0.28, `${palette[2]}88`)
  glow.addColorStop(1, `${palette[0]}00`)
  ctx.fillStyle = glow
  ctx.fillRect(0, 0, width, height)

  for (let i = 0; i < 15; i += 1) {
    const x = random() * width
    const y = random() * height
    const radius = 25 + random() * 110
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fillStyle = palette[i % 3]
    ctx.globalAlpha = 0.12 + random() * 0.16
    ctx.fill()
  }

  ctx.globalAlpha = 1
  ctx.fillStyle = 'rgba(255,255,255,.78)'
  ctx.font = `700 ${Math.round(width * 0.045)}px Arial`
  ctx.textAlign = 'center'
  ctx.fillText(prompt.slice(0, 42).toUpperCase(), width / 2, height * 0.84)
}

function canvasToBlob(canvas) {
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png', 0.92))
}

function makeVideo(prompt) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 360
    const stream = canvas.captureStream(30)
    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : 'video/webm'
    const recorder = new MediaRecorder(stream, { mimeType })
    const chunks = []
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data)
    }
    recorder.onerror = () => reject(new Error('Не вдалося записати відео'))
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }))

    const started = performance.now()
    const animate = (now) => {
      drawArtwork(canvas, prompt, (now - started) / 700)
      if (now - started < 2600) {
        requestAnimationFrame(animate)
      } else {
        recorder.stop()
        stream.getTracks().forEach((track) => track.stop())
      }
    }
    recorder.start()
    requestAnimationFrame(animate)
  })
}

function makeWavBlob(prompt) {
  const sampleRate = 44100
  const duration = 5
  const samples = sampleRate * duration
  const buffer = new ArrayBuffer(44 + samples * 2)
  const view = new DataView(buffer)
  const writeText = (offset, text) => {
    for (let i = 0; i < text.length; i += 1) view.setUint8(offset + i, text.charCodeAt(i))
  }
  writeText(0, 'RIFF')
  view.setUint32(4, 36 + samples * 2, true)
  writeText(8, 'WAVE')
  writeText(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  writeText(36, 'data')
  view.setUint32(40, samples * 2, true)

  const seed = hashPrompt(prompt)
  const random = seededRandom(seed)
  const frequencies = [110, 130.81, 146.83, 164.81, 196]
  const base = frequencies[seed % frequencies.length]

  for (let i = 0; i < samples; i += 1) {
    const t = i / sampleRate
    const envelope = Math.min(1, t * 4) * Math.min(1, (duration - t) * 2)
    const tone = Math.sin(2 * Math.PI * base * t) * 0.45
      + Math.sin(2 * Math.PI * base * 1.25 * t) * 0.22
      + Math.sin(2 * Math.PI * base * 1.5 * t) * 0.12
      + (random() * 2 - 1) * 0.018
    const sample = Math.max(-1, Math.min(1, tone * envelope))
    view.setInt16(44 + i * 2, sample * 32767, true)
  }
  return new Blob([view], { type: 'audio/wav' })
}

function App() {
  const [activeTab, setActiveTab] = useState('image')
  const [prompt, setPrompt] = useState('')
  const [results, setResults] = useState(gallery)
  const [generating, setGenerating] = useState(false)

  const active = useMemo(() => tabs.find((tab) => tab.id === activeTab), [activeTab])

  const generate = async () => {
    if (!prompt.trim() || generating) return
    setGenerating(true)
    try {
      let mediaUrl
      let poster
      if (activeTab === 'image') {
        const canvas = document.createElement('canvas')
        canvas.width = 800
        canvas.height = 800
        drawArtwork(canvas, prompt.trim())
        const blob = await canvasToBlob(canvas)
        mediaUrl = URL.createObjectURL(blob)
        poster = mediaUrl
      } else if (activeTab === 'video') {
        if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
          throw new Error('Запис відео не підтримується цим браузером')
        }
        const blob = await makeVideo(prompt.trim())
        mediaUrl = URL.createObjectURL(blob)
      } else {
        const blob = makeWavBlob(prompt.trim())
        mediaUrl = URL.createObjectURL(blob)
        poster = assetUrl('art-music.svg')
      }
      setResults((items) => [{
        id: Date.now(),
        type: activeTab,
        title: prompt.trim(),
        time: 'Щойно',
        image: poster || assetUrl('art-portrait.svg'),
        mediaUrl,
      }, ...items])
    } catch (error) {
      window.alert(error.message)
    } finally {
      setGenerating(false)
      setPrompt('')
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span className="brand-dots"><i /><i /><i /></span>
          <span>Creativo</span>
        </div>
        <nav className="main-nav" aria-label="Основна навігація">
          <button className="nav-item active"><Grid2X2 size={16} /><span>Студія</span></button>
          <button className="nav-item"><Images size={16} /><span>Моя галерея</span></button>
          <button className="nav-item"><Star size={16} /><span>Обране</span></button>
        </nav>
        <div className="sidebar-footer">
          <div className="credits">
            <div><span>Кредити</span><strong>940 / 1000</strong></div>
            <div className="usage-bar"><span /></div>
          </div>
          <button className="upgrade">Поповнити кредити</button>
          <div className="profile">
            <div className="profile-avatar">O</div>
            <div><strong>Олексій</strong><span>Профіль</span></div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" aria-label="Меню"><Menu size={23} /></button>
          <div className="top-actions">
            <button className="icon-button" aria-label="Сповіщення"><Bell size={18} /></button>
            <button className="create-top"><span>＋</span> Створити</button>
          </div>
        </header>

        <section className="workspace">
          <p className="eyebrow">AI-креативна студія</p>
          <h1>Що хочете створити?</h1>
          <div className="mode-tabs" role="tablist">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                className={activeTab === id ? 'mode-tab active' : 'mode-tab'}
                onClick={() => setActiveTab(id)}
                role="tab"
                aria-selected={activeTab === id}
              >
                <Icon size={17} />
                {label}
              </button>
            ))}
          </div>

          <div className="creator-card">
            <div className="prompt-wrap">
              <textarea
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder={
                  activeTab === 'image'
                    ? 'Опиши зображення, яке хочеш створити...'
                    : activeTab === 'video'
                      ? 'Опиши сюжет і рух для відео...'
                      : 'Опиши настрій, жанр і темп композиції...'
                }
              />
            </div>

            <div className="creator-controls">
              <div className="control-group">
                <button className="control-button"><span className="ratio-mark" />1:1</button>
                <button className="control-button"><Sparkles size={15} />Стиль</button>
              </div>
              <button className="generate-button" onClick={generate} disabled={!prompt.trim() || generating}>
                {generating ? <span className="spinner" /> : <Sparkles size={17} />}
                {generating ? 'Створюю...' : `Створити ${active.label.toLowerCase()}`}
              </button>
            </div>
          </div>

          <div className="gallery-heading">
            <div>
              <h2>Недавні створення</h2>
              <p>{results.length} елементів</p>
            </div>
            <button className="view-all">Усі роботи</button>
          </div>

          <div className="gallery-grid">
            {results.map((item) => (
              <article className="result-card" key={item.id}>
                <div className="result-image">
                  {item.type === 'video' && item.mediaUrl ? (
                    <>
                      <video src={item.mediaUrl} muted loop playsInline />
                      <button
                        className="play-button"
                        aria-label="Відтворити"
                        onClick={(event) => event.currentTarget.parentElement.querySelector('video')?.play()}
                      >
                        <Play size={20} fill="currentColor" />
                      </button>
                    </>
                  ) : item.type === 'audio' && item.mediaUrl ? (
                    <>
                      <img src={item.image} alt="" />
                      <audio src={item.mediaUrl} />
                      <button
                        className="play-button"
                        aria-label="Відтворити"
                        onClick={(event) => event.currentTarget.parentElement.querySelector('audio')?.play()}
                      >
                        <Play size={20} fill="currentColor" />
                      </button>
                    </>
                  ) : (
                    <img src={item.mediaUrl || item.image} alt={item.title} />
                  )}
                  {item.type === 'audio' && !item.mediaUrl && (
                    <div className="waveform" aria-hidden="true">
                      {[22, 38, 28, 52, 34, 58, 44, 64, 30, 48, 24, 56, 40, 62, 34, 46].map((height, index) => (
                        <span key={index} style={{ height }} />
                      ))}
                    </div>
                  )}
                  {item.mediaUrl && (
                    <a
                      className="download-button"
                      href={item.mediaUrl}
                      download={`creativo-${item.type}-${item.id}.${item.type === 'audio' ? 'wav' : item.type === 'video' ? 'webm' : 'png'}`}
                      aria-label="Завантажити"
                    >
                      ↓
                    </a>
                  )}
                  {!item.mediaUrl && (
                    <span className="media-label">
                      {item.type === 'image' ? 'Фото' : item.type === 'video' ? 'Відео' : 'Музика'}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
