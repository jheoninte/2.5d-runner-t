// Records one attempt of the composed game canvas for saving or sharing.

const MAX_MS = 30_000;
const VIDEO_FPS = 24;
const FRAME_INTERVAL = 1000 / VIDEO_FPS;
const VIDEO_BITRATE = 1_800_000;
const CHUNK_MS = 1000;
const AVC = ['video/mp4;codecs=avc1.42001f', 'video/mp4;codecs=avc1'];
const VP8 = 'video/webm;codecs=vp8';

export type PostRenderHook = (callback: () => void) => () => void;

export class Clip {
  private rec: MediaRecorder | null = null;
  private stopP: Promise<void> | null = null;
  private finishRecording: (() => void) | null = null;
  private unsubscribe?: () => void;
  private paused = false;
  private generation = 0;
  private timer = 0;
  blob: Blob | null = null;

  get supported(): boolean {
    return typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement !== 'undefined'
      && typeof HTMLCanvasElement.prototype.captureStream === 'function';
  }

  get has(): boolean { return !!this.blob && this.blob.size > 0; }

  /** Begin a fresh attempt, optionally sampling only completed frames. */
  start(canvas: HTMLCanvasElement, preferAvc = false, postRender?: PostRenderHook): void {
    if (!this.supported) return;
    void this.stop();
    const generation = ++this.generation;
    this.blob = null;
    this.stopP = null;
    this.finishRecording = null;

    let started = false;
    let manualTrack: CanvasCaptureMediaStreamTrack | undefined;
    let nextFrame = 0;
    const capture = () => {
      if (generation !== this.generation || this.paused) return;
      if (!started) {
        started = true;
        manualTrack = this.beginCapture(canvas, generation, !!postRender, preferAvc);
        // The new stream already requests its first frame when it opens.
        nextFrame = performance.now() + FRAME_INTERVAL;
        if (!manualTrack) this.clearHook();
        return;
      }
      if (!manualTrack || this.rec?.state !== 'recording') return;
      const now = performance.now();
      if (now + 0.5 < nextFrame) return;
      try {
        manualTrack.requestFrame();
        nextFrame += FRAME_INTERVAL;
        if (nextFrame <= now) nextFrame = now + FRAME_INTERVAL;
      } catch {
        // A failing track cannot produce further clips; release it rather than retrying each frame.
        void this.stop();
      }
    };
    if (postRender) this.unsubscribe = postRender(capture);
    else capture();
  }

  private beginCapture(canvas: HTMLCanvasElement, generation: number, manual: boolean, preferAvc: boolean): CanvasCaptureMediaStreamTrack | undefined {
    let stream: MediaStream | undefined;
    let manualTrack: CanvasCaptureMediaStreamTrack | undefined;
    let finish: (() => void) | undefined;
    try {
      if (manual) {
        try {
          stream = canvas.captureStream(0);
          const track = stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack | undefined;
          if (typeof track?.requestFrame === 'function') {
            track.requestFrame();
            manualTrack = track;
          }
        } catch {
          // Some WebKit builds reject manual capture or the first frame request.
        }
        if (!manualTrack) {
          stream?.getTracks().forEach(track => track.stop());
          stream = undefined;
        }
      }
      stream ??= canvas.captureStream(VIDEO_FPS);
      const preferred = preferAvc ? [...AVC, VP8] : [VP8, ...AVC];
      const mime = [...preferred, 'video/webm;codecs=vp9', 'video/webm', 'video/mp4']
        .find(type => MediaRecorder.isTypeSupported(type));
      const rec = new MediaRecorder(stream, { ...(mime ? { mimeType: mime } : {}), videoBitsPerSecond: VIDEO_BITRATE });
      const chunks: Blob[] = [];
      let finished = false;
      let resolve!: () => void;
      const done = new Promise<void>(res => { resolve = res; });
      finish = () => {
        if (finished) return;
        finished = true;
        if (generation === this.generation) {
          this.clearHook();
          window.clearTimeout(this.timer);
          if (this.rec === rec) this.rec = null;
          if (chunks.length) this.blob = new Blob(chunks, { type: rec.mimeType || mime || 'video/webm' });
        }
        stream?.getTracks().forEach(track => track.stop());
        resolve();
      };
      rec.ondataavailable = event => { if (!finished && event.data.size > 0) chunks.push(event.data); };
      rec.onstop = finish;
      rec.onerror = finish;
      this.stopP = done;
      this.finishRecording = finish;
      rec.start(CHUNK_MS);
      this.rec = rec;
      this.timer = window.setTimeout(() => void this.stop(), MAX_MS);
      return manualTrack;
    } catch {
      if (finish) finish();
      else stream?.getTracks().forEach(track => track.stop());
      return undefined;
    }
  }

  private clearHook(): void {
    const unsubscribe = this.unsubscribe;
    this.unsubscribe = undefined;
    unsubscribe?.();
  }

  pause(): void {
    this.paused = true;
    try { if (this.rec?.state === 'recording') this.rec.pause(); } catch { /* ignore */ }
  }

  resume(): void {
    this.paused = false;
    try { if (this.rec?.state === 'paused') this.rec.resume(); } catch { /* ignore */ }
  }

  /** Finish the current recording; resolves once the blob is ready. Safe to call when idle. */
  async stop(): Promise<void> {
    window.clearTimeout(this.timer);
    this.clearHook();
    this.paused = false;
    const rec = this.rec, done = this.stopP, finish = this.finishRecording;
    if (!done) {
      this.generation++;
      return;
    }
    // WebKit may never deliver onstop after interruption.
    const fallback = window.setTimeout(() => finish?.(), 1500);
    this.rec = null;
    try {
      try { if (rec && rec.state !== 'inactive') rec.stop(); } catch { finish?.(); }
      await done;
    } finally {
      window.clearTimeout(fallback);
      if (this.stopP === done) {
        this.stopP = null;
        this.finishRecording = null;
      }
    }
  }

  /** Share through the native sheet when possible (phones), otherwise download the file. */
  async save(name: string, shareText: string): Promise<'shared' | 'saved' | 'fail'> {
    await this.stop();
    if (!this.blob) return 'fail';
    const ext = this.blob.type.includes('mp4') ? 'mp4' : 'webm';
    const file = new File([this.blob], `${name}.${ext}`, { type: this.blob.type });
    try {
      const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await nav.share({ files: [file], text: shareText });
        return 'shared';
      }
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'fail'; // the player closed the share sheet
    }
    try {
      const url = URL.createObjectURL(this.blob);
      const a = document.createElement('a');
      a.href = url; a.download = file.name;
      document.body.appendChild(a); a.click(); a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10_000);
      return 'saved';
    } catch {
      return 'fail';
    }
  }
}

export const clip = new Clip();
