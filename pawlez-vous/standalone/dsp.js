/* Pawlez-vous — sound analysis.
   Turns a decoded audio clip into vocal "events" (barks, growls, whines…) with
   simple acoustic measures, plus a spectrogram. Runs entirely on the device.
   The labels are rough, rule-based guesses; Claude weighs them alongside the video. */
(function (root) {
  'use strict';

  const TARGET_SR = 16000;
  const N = 1024;          // frame length (64 ms at 16 kHz)
  const H = 256;           // hop (16 ms)
  const SPEC_MAX_HZ = 4000;

  function fft(re, im) {
    const n = re.length;
    for (let i = 1, j = 0; i < n; i++) {
      let bit = n >> 1;
      for (; j & bit; bit >>= 1) j ^= bit;
      j ^= bit;
      if (i < j) {
        let t = re[i]; re[i] = re[j]; re[j] = t;
        t = im[i]; im[i] = im[j]; im[j] = t;
      }
    }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = -2 * Math.PI / len;
      const wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) {
        let cr = 1, ci = 0;
        for (let k = 0; k < len / 2; k++) {
          const a = i + k, b = a + len / 2;
          const tr = re[b] * cr - im[b] * ci;
          const ti = re[b] * ci + im[b] * cr;
          re[b] = re[a] - tr; im[b] = im[a] - ti;
          re[a] += tr; im[a] += ti;
          const ncr = cr * wr - ci * wi;
          ci = cr * wi + ci * wr; cr = ncr;
        }
      }
    }
  }

  function percentile(arr, p) {
    const s = Array.from(arr).sort((a, b) => a - b);
    if (!s.length) return 0;
    return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
  }

  // Mix channels to mono and decimate to ~16 kHz with a boxcar low-pass.
  function toMono16k(channels, sr0, maxSeconds) {
    const len = Math.min(channels[0].length, Math.floor(sr0 * maxSeconds));
    const f = Math.max(1, Math.round(sr0 / TARGET_SR));
    const out = new Float32Array(Math.floor(len / f));
    const nc = channels.length;
    for (let i = 0; i < out.length; i++) {
      let s = 0;
      for (let k = 0; k < f; k++) {
        const idx = i * f + k;
        for (let c = 0; c < nc; c++) s += channels[c][idx];
      }
      out[i] = s / (f * nc);
    }
    return { x: out, sr: sr0 / f };
  }

  // Normalised autocorrelation pitch estimate. Returns {f0, clarity}.
  function pitch(frame, sr) {
    const minLag = Math.floor(sr / 1500), maxLag = Math.min(frame.length - 64, Math.floor(sr / 70));
    let best = 0, bestLag = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let num = 0, e1 = 0, e2 = 0;
      for (let i = 0; i + lag < frame.length; i++) {
        const a = frame[i], b = frame[i + lag];
        num += a * b; e1 += a * a; e2 += b * b;
      }
      const r = num / (Math.sqrt(e1 * e2) + 1e-12);
      if (r > best) { best = r; bestLag = lag; }
    }
    // Prefer the shortest lag that is nearly as strong (avoids octave-down errors).
    if (bestLag) {
      for (let lag = minLag; lag < bestLag; lag++) {
        let num = 0, e1 = 0, e2 = 0;
        for (let i = 0; i + lag < frame.length; i++) {
          const a = frame[i], b = frame[i + lag];
          num += a * b; e1 += a * a; e2 += b * b;
        }
        const r = num / (Math.sqrt(e1 * e2) + 1e-12);
        if (r > 0.9 * best) {
          // local peak check
          bestLag = lag; best = r; break;
        }
      }
    }
    return { f0: bestLag ? sr / bestLag : 0, clarity: Math.max(0, best) };
  }

  function classify(ev) {
    const { dur, f0, clarity, rel, centroid, flatness } = ev;
    if (dur < 0.5) {
      if (rel < 16 && flatness > 0.25) return 'snort or sniff';
      if (clarity >= 0.6 && f0 >= 700) return 'yip';
      return 'bark';
    }
    if (clarity >= 0.65) {
      if (f0 >= 450) return 'whine';
      if (dur >= 0.9) return 'howl';
      return 'grumble';
    }
    if (rel < 15) return 'breathing noise';
    if (centroid < 1800) return 'growl';
    return 'bark';
  }

  function analyse(channels, sampleRate, opts) {
    opts = opts || {};
    const { x, sr } = toMono16k(channels, sampleRate, opts.maxSeconds || 30);
    const duration = x.length / sr;
    const nFrames = Math.max(0, Math.floor((x.length - N) / H) + 1);
    const binHz = sr / N;
    const specBins = Math.min(N / 2, Math.floor(SPEC_MAX_HZ / binHz));
    const lo = Math.max(1, Math.floor(80 / binHz)), hi = Math.min(N / 2 - 1, Math.floor(7900 / binHz));
    const win = new Float32Array(N);
    for (let i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / (N - 1));

    const db = new Float32Array(nFrames);
    const cent = new Float32Array(nFrames);
    const flat = new Float32Array(nFrames);
    const spec = new Float32Array(nFrames * specBins);
    const re = new Float32Array(N), im = new Float32Array(N);

    for (let f = 0; f < nFrames; f++) {
      const s = f * H;
      let e = 0;
      for (let i = 0; i < N; i++) { const v = x[s + i]; e += v * v; re[i] = v * win[i]; im[i] = 0; }
      db[f] = 10 * Math.log10(e / N + 1e-12);
      fft(re, im);
      let ps = 0, pw = 0, logSum = 0, cnt = 0;
      for (let k = 1; k < N / 2; k++) {
        const p = re[k] * re[k] + im[k] * im[k];
        if (k < specBins) spec[f * specBins + k] = 10 * Math.log10(p + 1e-12);
        if (k >= lo && k <= hi) { ps += p; pw += p * k * binHz; logSum += Math.log(p + 1e-12); cnt++; }
      }
      cent[f] = ps > 0 ? pw / ps : 0;
      flat[f] = ps > 0 ? Math.exp(logSum / cnt) / (ps / cnt) : 0;
    }

    const floor = percentile(db, 0.2);
    const peak = percentile(db, 0.995);
    const range = peak - floor;
    const thr = Math.max(floor + 10, peak - 28);
    const events = [];
    if (nFrames && range >= 9) {
      let start = -1, gap = 0;
      const maxGap = Math.round(0.06 * sr / H);
      for (let f = 0; f <= nFrames; f++) {
        const on = f < nFrames && db[f] >= thr;
        if (on) { if (start < 0) start = f; gap = 0; }
        else if (start >= 0) {
          gap++;
          if (gap > maxGap || f === nFrames) {
            const end = f - gap + 1;
            if ((end - start) * H / sr >= 0.04) events.push({ a: start, b: end });
            start = -1; gap = 0;
          }
        }
      }
    }

    const out = [];
    for (const e of events) {
      let pk = -1e9, cs = 0, fs = 0, n = 0, f0s = [], cl = [];
      for (let f = e.a; f < e.b; f++) {
        pk = Math.max(pk, db[f]); cs += cent[f]; fs += flat[f]; n++;
        const s = f * H;
        const p = pitch(x.subarray(s, s + N), sr);
        cl.push(p.clarity);
        if (p.clarity > 0.5) f0s.push(p.f0);
      }
      const ev = {
        start: +(e.a * H / sr).toFixed(2),
        dur: +((e.b - e.a) * H / sr + N / sr / 2).toFixed(2),
        f0: f0s.length ? Math.round(percentile(f0s, 0.5)) : 0,
        clarity: +percentile(cl, 0.5).toFixed(2),
        rel: Math.round(pk - floor),
        centroid: Math.round(cs / n),
        flatness: +(fs / n).toFixed(2)
      };
      ev.type = classify(ev);
      out.push(ev);
    }

    // Bout statistics for barks/yips (rhythm carries context information).
    const barks = out.filter(e => e.type === 'bark' || e.type === 'yip');
    const iois = [];
    for (let i = 1; i < barks.length; i++) iois.push(barks[i].start - barks[i - 1].start);
    const mean = a => a.reduce((s, v) => s + v, 0) / (a.length || 1);
    const ioiMean = mean(iois);
    const ioiSd = Math.sqrt(mean(iois.map(v => (v - ioiMean) ** 2)));
    const counts = {};
    for (const e of out) counts[e.type] = (counts[e.type] || 0) + 1;

    return {
      duration: +duration.toFixed(1),
      quiet: out.length === 0,
      dynamicRange: Math.round(range),
      counts,
      events: out,
      barkRatePerSec: duration ? +(barks.length / duration).toFixed(2) : 0,
      barkGapMean: iois.length ? +ioiMean.toFixed(2) : null,
      barkGapRegularity: iois.length > 1 ? +(1 - Math.min(1, ioiSd / (ioiMean || 1))).toFixed(2) : null,
      spec: { data: spec, frames: nFrames, bins: specBins, maxHz: specBins * binHz, hopSec: H / sr }
    };
  }

  // Short text summary for the prompt (no spectrogram data).
  function summary(a) {
    if (!a) return null;
    return {
      clip_seconds: a.duration,
      quiet: a.quiet,
      event_counts: a.counts,
      bark_rate_per_sec: a.barkRatePerSec,
      mean_gap_between_barks_s: a.barkGapMean,
      bark_rhythm_regularity_0to1: a.barkGapRegularity,
      events: a.events.slice(0, 24).map(e => ({
        at_s: e.start, guess: e.type, dur_s: e.dur, pitch_hz: e.f0 || null,
        tonality_0to1: e.clarity, harshness_0to1: e.flatness,
        brightness_hz: e.centroid, loudness_above_background_db: e.rel
      }))
    };
  }

  const api = { analyse, summary, fft, pitch, classify };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DSP = api;
})(typeof self !== 'undefined' ? self : this);
