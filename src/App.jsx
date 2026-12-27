import { useMemo, useState } from 'react'
import {
  AudioLines,
  ChevronDown,
  Clock3,
  Download,
  FolderKanban,
  Image,
  LayoutGrid,
  MoreHorizontal,
  Play,
  Plus,
  Search,
  Sparkles,
  Upload,
  Video,
  WandSparkles,
} from 'lucide-react'
import './App.css'

const projects = [
  { title: 'Космічний кліп', count: '12 результатів', tone: 'violet' },
  { title: 'Літня кампанія', count: '8 результатів', tone: 'orange' },
  { title: 'Подкаст #04', count: '5 результатів', tone: 'blue' },
]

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
          <div className="brand-mark"><Sparkles size={18} /></div>
          <span>Forma AI</span>
        </div>

        <nav className="main-nav" aria-label="Основна навігація">
          <button className="nav-item active"><LayoutGrid size={18} /><span>Студія</span></button>
          <button className="nav-item"><Clock3 size={18} /><span>Історія</span></button>
          <button className="nav-item"><FolderKanban size={18} /><span>Проєкти</span></button>
        </nav>

        <div className="project-list">
          <div className="section-heading">
            <span>Проєкти</span>
            <button aria-label="Додати проєкт"><Plus size={16} /></button>
          </div>
          {projects.map((project) => (
            <button className="project-item" key={project.title}>
              <span className={`project-dot ${project.tone}`} />
              <span>
                <strong>{project.title}</strong>
                <small>{project.count}</small>
              </span>
            </button>
          ))}
        </div>

        <div className="sidebar-footer">
          <div className="usage-label"><span>Кредити</span><strong>72%</strong></div>
          <div className="usage-bar"><span /></div>
          <button className="upgrade">Оновити план</button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <p className="eyebrow">Студія генерації</p>
            <h1>Створюй без меж</h1>
          </div>
          <div className="top-actions">
            <button className="icon-button" aria-label="Пошук"><Search size={18} /></button>
            <button className="avatar">AM</button>
          </div>
        </header>

        <section className="workspace">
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
              <button className="enhance-button" aria-label="Покращити промпт"><WandSparkles size={16} /> Покращити</button>
            </div>

            <div className="creator-controls">
              <div className="control-group">
                <button className="control-button"><Upload size={16} /> Референс</button>
                {activeTab === 'image' && <button className="control-button">1:1 <ChevronDown size={14} /></button>}
                {activeTab === 'video' && <button className="control-button">16:9 <ChevronDown size={14} /></button>}
                {activeTab === 'audio' && <button className="control-button">0:30 <ChevronDown size={14} /></button>}
                <button className="control-button">Формат <ChevronDown size={14} /></button>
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
                  <button className="card-menu" aria-label="Меню"><MoreHorizontal size={18} /></button>
                </div>
                <div className="result-meta">
                  <div>
                    <h3>{item.title}</h3>
                    <p>{item.time}</p>
                  </div>
                  <button aria-label="Завантажити"><Download size={17} /></button>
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
