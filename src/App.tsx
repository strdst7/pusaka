import { useState, useEffect, useRef } from 'react'
import {
  AudioLines, Download, BookOpen, Upload, Play, Pause, Volume2, VolumeX,
  Maximize, Minimize, Repeat, SkipBack, SkipForward, X, ArrowUpRight, Check,
  Film, Music2, Sparkles, Clapperboard, SlidersHorizontal, Waves, ExternalLink,
} from 'lucide-react'
import { scenes, initial, analyze, render, music, chapter, pics } from './film'

const DURATION = 53
const pad = (n: number) => String(n).padStart(2, '0')

function Logo() {
  return (
    <svg width="42" height="42" viewBox="-25 -25 50 50" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <g key={i} transform={`rotate(${45 * i})`}>
          <path d="M0-4 Q-9-11 0-23 Q9-11 0-4Z" />
          <path fill="currentColor" d="M0-9L-1-13L0-17L1-13Z" />
        </g>
      ))}
      <circle r="3" />
    </svg>
  )
}

type FilmState = {
  ctx?: AudioContext
  track?: AudioBuffer
  guide?: AudioBuffer
  gain?: GainNode
  source?: AudioBufferSourceNode
  rec?: MediaRecorder
  start: number
  pos: number
  raf: number
  cuts: number[]
  energy: number[][]
  timer: number
  loop: boolean
}

export default function App() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const input = useRef<HTMLInputElement>(null)
  const [time, setTime] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [muted, setMuted] = useState(false)
  const [loop, setLoop] = useState(false)
  const [full, setFull] = useState(false)
  const [theater, setTheater] = useState(false)
  const [panel, setPanel] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [exporting, setExport] = useState(false)
  const [exportUrl, setExportUrl] = useState('')
  const [hidden, hide] = useState(false)
  const [speed, rate] = useState(1)

  const state = useRef<FilmState>({
    start: 0, pos: 0, raf: 0, cuts: initial, energy: [], timer: 0, loop: false,
  }).current

  const idx = chapter(time, state.cuts)

  function draw(t: number) {
    state.pos = t
    setTime(t)
    const c = canvas.current?.getContext('2d')
    if (c) render(c, t, state.cuts, state.energy)
  }

  function stop() {
    cancelAnimationFrame(state.raf)
    try { state.source?.stop() } catch { /* not started yet */ }
    state.source?.disconnect()
    state.source = undefined
    setPlaying(false)
    hide(false)
  }

  function wake() {
    hide(false)
    clearTimeout(state.timer)
    state.timer = window.setTimeout(() => { if (state.source) hide(true) }, 2600)
  }

  function play(t = state.pos, record = false, s = speed) {
    stop()
    if (t >= DURATION) t = 0
    const ac = (state.ctx ??= new AudioContext())
    void ac.resume()
    const node = (state.source = ac.createBufferSource())
    node.buffer = state.track ?? (state.guide ??= music(ac))
    node.playbackRate.value = s
    const gain = (state.gain = ac.createGain())
    gain.gain.value = muted ? 0 : 1
    node.connect(gain)
    gain.connect(ac.destination)
    draw(t)

    if (record) {
      const stream = canvas.current!.captureStream(30)
      const out = ac.createMediaStreamDestination()
      node.connect(out)
      stream.addTrack(out.stream.getAudioTracks()[0])
      const mimeType = ['video/webm;codecs=vp9,opus', 'video/webm', 'video/mp4']
        .find(x => MediaRecorder.isTypeSupported(x))
      const rec = (state.rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 9000000 }))
      const chunks: Blob[] = []
      rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data) }
      rec.onstop = () => {
        stream.getTracks().forEach(track => track.stop())
        if (state.rec !== rec) return
        const blob = new Blob(chunks, { type: rec.mimeType })
        const url = URL.createObjectURL(blob)
        setExportUrl(url)
        const a = document.createElement('a')
        a.href = url
        a.download = 'Pesona-Kelantan.' + (rec.mimeType.includes('mp4') ? 'mp4' : 'webm')
        a.click()
        state.rec = undefined
        setExport(false)
        draw(0)
      }
      rec.start()
      setExport(true)
      setExportUrl('')
    }

    state.start = ac.currentTime
    node.start(0, t + 2, DURATION - t)
    setPlaying(true)

    function run() {
      const now = t + (ac.currentTime - state.start) * s
      if (now >= DURATION) {
        stop()
        if (record) {
          draw(DURATION)
          state.rec?.stop()
        } else if (state.loop) play(0, false, s)
        else draw(DURATION)
        return
      }
      draw(now)
      state.raf = requestAnimationFrame(run)
    }
    run()
  }

  function seek(t: number) {
    if (state.source) play(t)
    else draw(t)
  }

  function jump(i: number) {
    seek(state.cuts[i] + (i ? 0.88 : 0))
  }

  function toggle() {
    if (state.source) stop()
    else {
      play()
      wake()
    }
  }

  function open(p: string) {
    stop()
    setError('')
    setPanel(p)
    dialog.current?.showModal()
  }

  function cancel() {
    if (exporting) {
      stop()
      state.rec?.stop()
      state.rec = undefined
      setExport(false)
      draw(0)
    }
    dialog.current?.close()
  }

  function toggleFull() {
    if (full || theater) {
      if (document.fullscreenElement) void document.exitFullscreen()
      setTheater(false)
      return
    }
    const el = box.current
    if (el?.requestFullscreen) {
      el.requestFullscreen().catch(() => setTheater(true))
    } else {
      setTheater(true)
    }
  }

  async function upload(f: File) {
    setBusy(true)
    setError('')
    try {
      const ac = (state.ctx ??= new AudioContext())
      const b = await ac.decodeAudioData(await f.arrayBuffer())
      if (b.duration < 55) {
        setError('Audio perlu berdurasi sekurang-kurangnya 55 saat.')
        return
      }
      Object.assign(state, analyze(b))
      state.track = b
      setName(f.name)
      draw(0)
      dialog.current?.close()
    } catch {
      setError('Fail tidak dapat dibaca. Cuba audio MP3 atau WAV.')
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    Promise.all([
      ...pics.map(i => i.decode()),
      document.fonts.load('italic 500 158px "Cormorant Garamond"'),
      document.fonts.load('500 218px "Cormorant Garamond"'),
      document.fonts.load('600 26px "DM Sans"'),
    ]).then(() => draw(state.pos))
    const change = () => setFull(!!document.fullscreenElement)
    document.addEventListener('fullscreenchange', change)
    return () => {
      document.removeEventListener('fullscreenchange', change)
      cancelAnimationFrame(state.raf)
      clearTimeout(state.timer)
      void state.ctx?.close()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (dialog.current?.open || e.target instanceof HTMLInputElement || e.target instanceof HTMLButtonElement) return
      if (e.code === 'Space') {
        e.preventDefault()
        toggle()
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        seek(Math.max(0, Math.min(DURATION, state.pos + (e.key === 'ArrowRight' ? 5 : -5))))
      }
      if (e.key === 'Escape' && theater) setTheater(false)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theater])

  function watch() {
    box.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    if (!state.source) play(0)
  }

  const refUrl = (url: string) => (url.startsWith('http') ? url : `https://pemetaanbudaya.jkkn.gov.my/senibudaya/detail/${url}`)
  const isTheater = theater || full

  return (
    <>
      <header className="site-header">
        <a className="brand" href="#atas" aria-label="Pusaka — kembali ke atas">
          <Logo />
          <span className="brand-name">Pusaka</span>
          <span className="brand-sub">Pesona Kelantan</span>
        </a>
        <nav aria-label="Navigasi utama">
          <a href="#filem">Filem</a>
          <a href="#babak">Babak</a>
          <a href="#rujukan">Rujukan</a>
          <button className="bordered" title="Muat naik audio" onClick={() => open('Trek audio')}>
            <Upload />
            <span>Muat naik audio</span>
          </button>
          <button className="primary" onClick={() => open('Eksport video')}>
            <Download />
            Eksport<span> video</span>
          </button>
        </nav>
      </header>

      <main id="atas">
        <section className="hero">
          <img className="hero-bg" src="./senja.jpg" alt="" aria-hidden="true" crossOrigin="anonymous" />
          <div className="hero-copy">
            <p className="eyebrow"><Sparkles /> Filem gerak budaya · Kelantan</p>
            <h1><em>Pesona</em><span>Kelantan</span></h1>
            <p className="lead">
              Tujuh babak warisan Kelantan dalam filem gerak 53 saat — daripada Wayang Kulit dan Mak Yong
              hingga Batik Canting, Peranakan dan Menora. Ilustrasi artistik, muzik panduan, dan gerakan
              yang mengikut rentak bunyi.
            </p>
            <div className="hero-actions">
              <button className="primary big" onClick={watch}><Play /> Tonton filem</button>
              <a className="bordered big" href="#rujukan"><BookOpen /> Rujukan budaya</a>
            </div>
            <dl className="stats">
              <div><dt>7</dt><dd>Babak</dd></div>
              <div><dt>53<span>s</span></dt><dd>Durasi</dd></div>
              <div><dt>1080<span>p</span></dt><dd>1920 × 1080</dd></div>
              <div><dt>∞</dt><dd>Muzik sendiri</dd></div>
            </dl>
          </div>
        </section>

        <section id="filem" className="film">
          <div className="section-head">
            <p className="kicker">Filem</p>
            <h2>Tonton <em>Pesona Kelantan</em></h2>
            <p>Tekan main, seret garis masa, atau pilih mana-mana babak di bawah. Gerakan dan peralihan
              menyesuaikan diri dengan rentak audio.</p>
          </div>

          <div
            className={'player ' + (hidden ? 'hiddenControls ' : '') + (theater ? 'theater' : '')}
            ref={box}
            onPointerMove={wake}
            onPointerLeave={() => playing && hide(true)}
          >
            <canvas width="1920" height="1080" ref={canvas} onClick={toggle} aria-label="Pesona Kelantan" />
            <div className="controls">
              <div className="rail">
                <div className="fill" style={{ width: `${100 * time / DURATION}%` }} />
                {state.cuts.slice(1, -1).map(x => <i key={x} style={{ left: `${100 * x / DURATION}%` }} />)}
                <input
                  type="range" aria-label="Masa video" max={DURATION} step="0.01" value={time}
                  onChange={e => seek(+e.target.value)}
                />
              </div>
              <div className="bar">
                <button title={playing ? 'Jeda' : 'Main'} className="play" onClick={toggle}>
                  {playing ? <Pause /> : <Play />}
                </button>
                <button title="Babak sebelumnya" onClick={() => jump(Math.max(0, idx - 1))}><SkipBack /></button>
                <button title="Babak seterusnya" onClick={() => jump((idx + 1) % 7)}><SkipForward /></button>
                <button
                  title={muted ? 'Bunyikan' : 'Senyap'}
                  onClick={() => {
                    if (state.gain) state.gain.gain.value = muted ? 1 : 0
                    setMuted(!muted)
                  }}
                >
                  {muted ? <VolumeX /> : <Volume2 />}
                </button>
                <div className="clock">00:{pad(Math.floor(time) + 2)} <span>/</span> 00:55</div>
                <div className="grow" />
                <button
                  className="speed" title="Kelajuan pratonton"
                  onClick={() => {
                    const s = speed === 2 ? 0.5 : speed + 0.25
                    rate(s)
                    if (playing) play(time, false, s)
                  }}
                >
                  {speed}×
                </button>
                <button
                  className={loop ? 'gold' : ''} title="Ulang" aria-pressed={loop}
                  onClick={() => { state.loop = !loop; setLoop(!loop) }}
                >
                  <Repeat />
                </button>
                <button title="Skrin penuh" onClick={toggleFull}>
                  {isTheater ? <Minimize /> : <Maximize />}
                </button>
              </div>
            </div>
          </div>

          <p className="shortcuts">
            <span><kbd>Space</kbd> main / jeda</span>
            <span><kbd>←</kbd> <kbd>→</kbd> lompat 5 saat</span>
            <span>klik kanvas untuk main</span>
          </p>
        </section>

        <section id="babak" className="chapters">
          <div className="heading">
            <h2><Film /> Urutan babak</h2>
            <button onClick={() => open('Trek audio')} title="Tukar trek audio">
              <AudioLines /> {name || 'Muzik panduan'}
            </button>
          </div>
          <div className="strip">
            {scenes.map(([id, title], i) => (
              <button className={idx === i ? 'active' : ''} key={id} onClick={() => jump(i)}>
                <div>
                  <img src={`./${id}.jpg`} alt="" crossOrigin="anonymous" />
                  <small>{pad(i + 1)}</small>
                  {idx === i && <AudioLines />}
                </div>
                {title}
              </button>
            ))}
          </div>
        </section>

        <section className="features" aria-label="Ciri-ciri">
          <article className="feature">
            <div className="feature-icon"><Waves /></div>
            <h3>Gerak mengikut bunyi</h3>
            <p>Muat naik lagu sendiri (≥ 55 saat). Rentak dan kekuatan bunyi menentukan waktu peralihan
              serta gerakan zarah dan tekstur filem.</p>
          </article>
          <article className="feature">
            <div className="feature-icon"><Clapperboard /></div>
            <h3>Tujuh babak budaya</h3>
            <p>Wayang Kulit, Mak Yong, Batik Canting, Peranakan, Menora dan lainnya — setiap babak dengan
              tipografi, warna dan gerak yang tersendiri.</p>
          </article>
          <article className="feature">
            <div className="feature-icon"><SlidersHorizontal /></div>
            <h3>Kawalan penuh</h3>
            <p>Kelajuan 0.5× – 2×, ulang, skrin penuh, lompat babak dan garis masa boleh seret — semuanya
              berfungsi dengan papan kekunci.</p>
          </article>
          <article className="feature">
            <div className="feature-icon"><Download /></div>
            <h3>Eksport video</h3>
            <p>Rakam filem 53 saat lengkap dengan audio sebagai fail WebM terus dalam pelayar — tiada
              pelayan, tiada muat naik.</p>
          </article>
        </section>

        <section id="rujukan" className="refs">
          <div className="section-head">
            <p className="kicker">Rujukan budaya</p>
            <h2>Tujuh <em>warisan</em>, satu cerita</h2>
            <p>Setiap babak berpaut pada rujukan budaya sebenar. Ilustrasi adalah artistik berbantu AI,
              bukan rakaman dokumentari atau gambaran upacara sebenar.</p>
          </div>
          <div className="ref-grid">
            {scenes.map(([id, title, , , , desc, url], i) => (
              <article key={id} className="ref-card">
                <a href={refUrl(url)} target="_blank" rel="noreferrer">
                  <img src={`./${id}.jpg`} alt="" loading="lazy" crossOrigin="anonymous" />
                  <span className="ref-no">{pad(i + 1)}</span>
                </a>
                <h3>
                  <a href={refUrl(url)} target="_blank" rel="noreferrer">{title} <ArrowUpRight /></a>
                </h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="cta">
          <div>
            <p className="kicker">Eksport</p>
            <h2>Sedia untuk <em>rakam</em> filem ini?</h2>
            <p>Eksport merakam 53 saat penuh pada 1920 × 1080 dengan audio pada 30 fps. Biarkan tab ini
              aktif sehingga selesai; fail WebM akan dimuat turun secara automatik.</p>
          </div>
          <button className="primary big" onClick={() => open('Eksport video')}>
            <Download /> Eksport video
          </button>
        </section>
      </main>

      <footer className="site-footer">
        <div className="brand">
          <Logo />
          <span className="brand-name">Pusaka</span>
        </div>
        <p>Pesona Kelantan — filem gerak budaya. Ilustrasi artistik berbantu AI; rujukan budaya daripada
          JKKN Pemetaan Budaya dan sumber awam lain.</p>
        <p className="foot-meta">
          <span>React · Vite · Canvas 2D</span>
          <span aria-hidden="true">·</span>
          <a href="https://github.com/strdst7/pusaka" target="_blank" rel="noreferrer">
            <ExternalLink /> Sumber
          </a>
        </p>
      </footer>

      <dialog ref={dialog} onCancel={e => { e.preventDefault(); if (!busy) cancel() }}>
        <div className="heading">
          <h2>{panel}</h2>
          <button disabled={busy} title="Tutup" onClick={cancel}><X /></button>
        </div>
        {panel === 'Trek audio' ? (
          <>
            <p>Gunakan bahagian 00:02 – 00:55 daripada lagu anda. Rentak dan kekuatan bunyi akan
              mempengaruhi waktu peralihan dan gerakan visual.</p>
            <button
              className="option"
              onClick={() => {
                state.track = undefined
                state.cuts = initial
                state.energy = []
                setName('')
                draw(0)
                dialog.current?.close()
              }}
              disabled={busy}
            >
              <Music2 /> Muzik panduan {!name && <Check />}
            </button>
            {name && <p>{name}</p>}
            <input
              hidden type="file" accept="audio/*" ref={input}
              onChange={e => {
                const file = e.target.files?.[0]
                if (file) void upload(file)
                e.target.value = ''
              }}
            />
            <button disabled={busy} className="primary wide" onClick={() => input.current?.click()}>
              <Upload />{busy ? 'Menganalisis…' : 'Pilih fail audio'}
            </button>
          </>
        ) : (
          <>
            <p>Pesona Kelantan · 1920 × 1080 · 53 saat<br />Audio: {name || 'Muzik panduan'}</p>
            <p>Biarkan tab ini aktif selama 53 saat. Video dengan audio akan dimuat turun secara
              automatik selepas rakaman selesai.</p>
            {exporting ? (
              <>
                <progress max={DURATION} value={time} />
                <button className="option" onClick={cancel}>
                  Batalkan eksport · {Math.floor(time / DURATION * 100)}%
                </button>
              </>
            ) : exportUrl ? (
              <div className="export-result">
                <p role="status" className="export-done"><Check /> Eksport selesai — video 53 saat dengan audio.</p>
                <video src={exportUrl} controls playsInline />
                <p className="export-hint">Jika muat turun automatik disekat, klik kanan video dan pilih “Simpan video sebagai…”, atau guna butang di bawah.</p>
                <a className="option wide" href={exportUrl} download="Pesona-Kelantan.webm" target="_blank" rel="noreferrer">
                  <Download /> Muat turun semula video
                </a>
                <button
                  className="bordered wide"
                  onClick={() => {
                    setExportUrl('')
                    try {
                      play(0, true, 1)
                    } catch {
                      stop()
                      setError('Rakaman tidak disokong. Cuba pelayar Chrome terkini.')
                    }
                  }}
                >
                  <Download /> Rakam semula
                </button>
              </div>
            ) : (
              <button
                className="primary wide"
                onClick={() => {
                  try {
                    play(0, true, 1)
                  } catch {
                    stop()
                    setError('Rakaman tidak disokong. Cuba pelayar Chrome terkini.')
                  }
                }}
              >
                <Download /> Mulakan eksport
              </button>
            )}
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </dialog>
    </>
  )
}
