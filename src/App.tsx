import { useCallback, useEffect, useRef, useState } from 'react';
import { W, H } from './reel/utils';
import { renderFrame, TOTAL, SCENE_NAMES, SCENE_STARTS, sceneIndexAt } from './reel/scenes';
import { ReelAudio } from './reel/audio';

const POSTER_T = 3.3;

function pickMime() {
  const list = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4',
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
  ];
  if (typeof MediaRecorder === 'undefined') return null;
  return list.find((m) => MediaRecorder.isTypeSupported(m)) ?? null;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<ReelAudio | null>(null);
  const rafRef = useRef(0);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const modeRef = useRef<{ loop: boolean; record: boolean }>({ loop: true, record: false });
  const mutedRef = useRef(false);

  const [ready, setReady] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [recording, setRecording] = useState(false);
  const [time, setTime] = useState(POSTER_T);
  const [file, setFile] = useState<{ url: string; name: string } | null>(null);

  const draw = useCallback((t: number) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (ctx) renderFrame(ctx, t);
  }, []);

  // Load fonts then draw poster
  useEffect(() => {
    let alive = true;
    Promise.all([
      document.fonts.load('100px Anton'),
      document.fonts.load('700 40px "Space Grotesk"'),
    ])
      .catch(() => undefined)
      .then(() => {
        if (!alive) return;
        setReady(true);
        draw(POSTER_T);
      });
    return () => {
      alive = false;
    };
  }, [draw]);

  const stop = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    audioRef.current?.close();
    audioRef.current = null;
    setPlaying(false);
  }, []);

  const finishRecording = useCallback(() => {
    const r = recorderRef.current;
    if (r && r.state !== 'inactive') r.stop();
  }, []);

  const play = useCallback(
    (opts: { loop: boolean; record: boolean }) => {
      cancelAnimationFrame(rafRef.current);
      audioRef.current?.close();
      modeRef.current = opts;

      const audio = new ReelAudio();
      audio.speaker.gain.value = mutedRef.current ? 0 : 1;
      audioRef.current = audio;
      audio.start();
      setPlaying(true);

      if (opts.record) {
        const canvas = canvasRef.current!;
        const mime = pickMime();
        const stream = canvas.captureStream(30);
        audio.dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
        const chunks: BlobPart[] = [];
        const rec = new MediaRecorder(stream, {
          ...(mime ? { mimeType: mime } : {}),
          videoBitsPerSecond: 12_000_000,
        });
        rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
        rec.onstop = () => {
          const type = rec.mimeType || 'video/webm';
          const ext = type.includes('mp4') ? 'mp4' : 'webm';
          const blob = new Blob(chunks, { type });
          const url = URL.createObjectURL(blob);
          const name = `gpt-astra-reel-tejax.${ext}`;
          setFile({ url, name });
          setRecording(false);
          const a = document.createElement('a');
          a.href = url;
          a.download = name;
          a.click();
        };
        recorderRef.current = rec;
        rec.start(250);
        setRecording(true);
        setFile(null);
      }

      const tick = () => {
        const a = audioRef.current;
        if (!a) return;
        const t = a.time;
        if (t >= TOTAL) {
          if (modeRef.current.record) {
            finishRecording();
            stop();
            draw(0);
            setTime(0);
            return;
          }
          if (modeRef.current.loop) {
            play({ loop: true, record: false });
            return;
          }
          stop();
          return;
        }
        const tt = Math.max(0, t);
        draw(tt);
        setTime(tt);
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [draw, finishRecording, stop]
  );

  useEffect(() => {
    mutedRef.current = muted;
    if (audioRef.current) audioRef.current.speaker.gain.value = muted ? 0 : 1;
  }, [muted]);

  useEffect(
    () => () => {
      cancelAnimationFrame(rafRef.current);
      audioRef.current?.close();
    },
    []
  );

  const toggle = () => {
    if (!ready) return;
    if (recording) return;
    if (playing) stop();
    else play({ loop: true, record: false });
  };

  const scrub = (v: number) => {
    if (playing) return;
    setTime(v);
    draw(v);
  };

  const canRecord = typeof MediaRecorder !== 'undefined';
  const scene = sceneIndexAt(time);

  return (
    <div className="min-h-screen w-full bg-[#07070d] text-white font-[Space_Grotesk,sans-serif] flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-16 p-4 lg:p-10">
      {/* Info panel */}
      <div className="w-full max-w-md order-2 lg:order-1 space-y-6">
        <div>
          <p className="text-xs tracking-[0.4em] text-[#C6FF3D] font-bold">TEJAX · REEL STUDIO</p>
          <h1 className="mt-3 text-6xl lg:text-7xl leading-[0.9] font-[Anton,Impact,sans-serif] uppercase">
            GPT <span className="text-[#C6FF3D]">Astra</span>
            <br />
            motion reel
          </h1>
          <p className="mt-4 text-white/60 text-sm leading-relaxed">
            A 28-second, 9:16 motion-graphics showreel — kinetic typography, wipe transitions, models, reactions and a
            beat-synced soundtrack. Everything renders live at 1080×1920.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <button
            onClick={toggle}
            disabled={!ready || recording}
            className="px-6 py-3 rounded-full bg-[#C6FF3D] text-black font-bold hover:scale-105 active:scale-95 transition disabled:opacity-40"
          >
            {playing ? '❚❚ Pause' : '▶ Play reel'}
          </button>
          <button
            onClick={() => setMuted((m) => !m)}
            className="px-5 py-3 rounded-full border border-white/20 font-bold hover:bg-white/10 transition"
          >
            {muted ? '🔇 Muted' : '🔊 Sound on'}
          </button>
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-5 space-y-3">
          <p className="font-bold">Export for Instagram</p>
          <button
            onClick={() => canRecord && play({ loop: false, record: true })}
            disabled={!ready || recording || !canRecord}
            className="w-full px-6 py-3 rounded-full bg-[#FF2E88] font-bold hover:scale-[1.02] active:scale-95 transition disabled:opacity-50"
          >
            {recording ? `● Recording… ${Math.round((time / TOTAL) * 100)}%` : '⬇ Render & download video'}
          </button>
          {file && (
            <a href={file.url} download={file.name} className="block text-center text-sm text-[#C6FF3D] underline">
              Saved! Click to download again ({file.name})
            </a>
          )}
          <p className="text-xs text-white/50 leading-relaxed">
            Records in real time (28s) — keep this tab open and in focus. Chrome/Edge export MP4 or WebM with
            sound; if you get a .webm, convert to MP4 (e.g. CapCut / Cloudconvert) before uploading to Instagram.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {SCENE_NAMES.map((n, i) => (
            <button
              key={n}
              disabled={playing}
              onClick={() => scrub(SCENE_STARTS[i] + 1.4 > TOTAL ? SCENE_STARTS[i] : SCENE_STARTS[i] + (i < 2 ? 1.2 : 2.6))}
              className={`px-3 py-1.5 rounded-full text-xs font-bold transition ${
                scene === i ? 'bg-white text-black' : 'bg-white/10 text-white/70 hover:bg-white/20'
              } disabled:cursor-default`}
            >
              {String(i + 1).padStart(2, '0')} {n}
            </button>
          ))}
        </div>
      </div>

      {/* Phone / canvas */}
      <div className="order-1 lg:order-2 flex flex-col items-center gap-3">
        <div
          className="relative rounded-[28px] overflow-hidden border-2 border-white/10 shadow-[0_0_80px_-10px_rgba(124,58,237,0.6)] bg-black"
          style={{ height: 'min(82vh, 860px)', aspectRatio: '9 / 16', maxWidth: '92vw' }}
        >
          <canvas ref={canvasRef} width={W} height={H} className="w-full h-full block" onClick={toggle} />
          {!playing && !recording && (
            <button
              onClick={toggle}
              disabled={!ready}
              className="absolute inset-0 flex items-center justify-center bg-black/25 hover:bg-black/10 transition"
              aria-label="Play"
            >
              <span className="w-24 h-24 rounded-full bg-[#C6FF3D] text-black text-4xl flex items-center justify-center pl-1 shadow-2xl">
                {ready ? '▶' : '…'}
              </span>
            </button>
          )}
        </div>
        <div className="w-full flex items-center gap-3 px-1" style={{ maxWidth: 'min(46vh, 484px)' }}>
          <input
            type="range"
            min={0}
            max={TOTAL}
            step={0.01}
            value={time}
            disabled={playing}
            onChange={(e) => scrub(parseFloat(e.target.value))}
            className="flex-1 accent-[#C6FF3D]"
          />
          <span className="text-xs tabular-nums text-white/60 w-20 text-right">
            {time.toFixed(1)} / {TOTAL}s
          </span>
        </div>
      </div>
    </div>
  );
}
