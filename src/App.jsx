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

const gallery = [
  {
    id: 1,
    type: 'image',
    title: 'Футуристичний портрет',
    time: 'Щойно',
    image: '/art-portrait.svg',
  },
  {
    id: 2,
    type: 'video',
    title: 'Міський літній ритм',
    time: '12 хв тому',
    image: '/art-city.svg',
  },
  {
    id: 3,
    type: 'audio',
    title: 'Неврівноважений синт',
    time: '34 хв тому',
    image: '/art-music.svg',
  },
  {
    id: 4,
    type: 'image',
    title: 'Архітектура майбутнього',
    time: '1 год тому',
    image: '/art-architecture.svg',
  },
]

const tabs = [
  { id: 'image', label: 'Фото', icon: Image },
  { id: 'video', label: 'Відео', icon: Video },
  { id: 'audio', label: 'Музика', icon: AudioLines },
]

function App() {
  const [activeTab, setActiveTab] = useState('image')
  const [prompt, setPrompt] = useState('')
  const [results, setResults] = useState(gallery)
  const [generating, setGenerating] = useState(false)

  const active = useMemo(() => tabs.find((tab) => tab.id === activeTab), [activeTab])

  const generate = () => {
    if (!prompt.trim() || generating) return
    setGenerating(true)
    window.setTimeout(() => {
      setResults((items) => [
        {
          id: Date.now(),
          type: activeTab,
          title: prompt.trim(),
          time: 'Щойно',
          image:
            activeTab === 'audio'
              ? '/art-music.svg'
              : activeTab === 'video'
                ? '/art-city.svg'
                : '/art-portrait.svg',
        },
        ...items,
      ])
      setGenerating(false)
      setPrompt('')
    }, 900)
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
                  <img src={item.image} alt="" />
                  {item.type === 'video' && (
                    <button className="play-button" aria-label="Відтворити"><Play size={20} fill="currentColor" /></button>
                  )}
                  {item.type === 'audio' && (
                    <div className="waveform" aria-hidden="true">
                      {[22, 38, 28, 52, 34, 58, 44, 64, 30, 48, 24, 56, 40, 62, 34, 46].map((height, index) => (
                        <span key={index} style={{ height }} />
                      ))}
                    </div>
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
