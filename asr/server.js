'use strict';

/**
 * TinyASR sidecar: ffmpeg converts WhatsApp audio to 16 kHz mono PCM,
 * then the Rust/C TinyASR CLI transcribes it. Optional espeak-ng/Piper TTS.
 */

const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const express = require('express');

const PORT = Number(process.env.ASR_PORT || 3145);
const HOST = process.env.ASR_HOST || '0.0.0.0';
const MODELS = process.env.TINYASR_MODELS || path.resolve(__dirname, 'models');
const CLI = process.env.TINYASR_CLI || path.resolve(__dirname, 'posr-asr');
const MAX_SECONDS = 90;
const MAX_BYTES = 1_200_000;

const app = express();
app.use(express.json({ limit: '4mb' }));

function run(cmd, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ['pipe', 'pipe', 'pipe'], ...options });
    const stdout = [];
    const stderr = [];
    child.stdout.on('data', (chunk) => stdout.push(chunk));
    child.stderr.on('data', (chunk) => stderr.push(chunk));
    child.on('error', reject);
    child.on('close', (code) => {
      const out = Buffer.concat(stdout);
      const err = Buffer.concat(stderr).toString('utf8');
      if (code !== 0) reject(new Error(err.trim() || `${cmd} exited ${code}`));
      else resolve(out);
    });
    if (options.input) child.stdin.end(options.input);
    else child.stdin.end();
  });
}

function which(bin) {
  const paths = String(process.env.PATH || '').split(path.delimiter);
  for (const dir of paths) {
    const candidate = path.join(dir, bin);
    if (fs.existsSync(candidate)) return candidate;
  }
  return '';
}

function ttsEngine() {
  const piper = String(process.env.PIPER_BIN || '').trim() || which('piper');
  if (piper && fs.existsSync(piper)) return { kind: 'piper', bin: piper };
  const espeak = which('espeak-ng') || which('espeak');
  if (espeak) return { kind: 'espeak', bin: espeak };
  return null;
}

async function toPcm(buffer) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'posr-asr-'));
  const input = path.join(dir, 'in.audio');
  const pcm = path.join(dir, 'out.f32');
  fs.writeFileSync(input, buffer);
  try {
    await run('ffmpeg', [
      '-hide_banner', '-loglevel', 'error',
      '-i', input,
      '-ac', '1', '-ar', '16000',
      '-f', 'f32le',
      '-t', String(MAX_SECONDS),
      pcm,
    ]);
    return { dir, pcm, samples: fs.statSync(pcm).size / 4 };
  } catch (err) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw err;
  }
}

app.get('/health', (_req, res) => {
  const cliOk = fs.existsSync(CLI);
  const modelsOk = fs.existsSync(path.join(MODELS, 'silero_vad.onnx'));
  res.json({
    ok: cliOk && modelsOk,
    service: 'posr-asr',
    asr: cliOk && modelsOk,
    tts: Boolean(ttsEngine()),
  });
});

app.post('/transcribe', async (req, res) => {
  let work = null;
  try {
    const raw = String(req.body && req.body.audioBase64 || '').replace(/^data:[^;]+;base64,/, '');
    const buffer = Buffer.from(raw, 'base64');
    if (!buffer.length) return res.status(400).json({ ok: false, error: 'Missing audio' });
    if (buffer.length > MAX_BYTES) return res.status(413).json({ ok: false, error: 'Voice note is too large' });
    work = await toPcm(buffer);
    if (work.samples > MAX_SECONDS * 16000) {
      return res.status(413).json({ ok: false, error: 'Voice note is too long' });
    }
    const language = String(req.body && req.body.language || process.env.TINYASR_LANG || 'en').trim() || 'en';
    const out = await run(CLI, ['--pcm', work.pcm, '--lang', language === 'auto' ? 'auto' : language, '--models', MODELS]);
    const text = out.toString('utf8').trim();
    return res.json({ ok: true, text, language });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  } finally {
    if (work && work.dir) fs.rmSync(work.dir, { recursive: true, force: true });
  }
});

app.post('/tts', async (req, res) => {
  const engine = ttsEngine();
  if (!engine) return res.status(503).json({ ok: false, error: 'No local TTS engine' });
  const text = String(req.body && req.body.text || '').trim().slice(0, 800);
  if (!text) return res.status(400).json({ ok: false, error: 'Missing text' });
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'posr-tts-'));
  const wav = path.join(dir, 'out.wav');
  const ogg = path.join(dir, 'out.ogg');
  try {
    if (engine.kind === 'piper') {
      await run(engine.bin, ['--output_file', wav], { input: Buffer.from(text, 'utf8') });
    } else {
      await run(engine.bin, ['-w', wav, text]);
    }
    await run('ffmpeg', [
      '-hide_banner', '-loglevel', 'error',
      '-i', wav, '-c:a', 'libopus', '-b:a', '24k', ogg,
    ]);
    const audioBase64 = fs.readFileSync(ogg).toString('base64');
    return res.json({ ok: true, audioBase64, mimeType: 'audio/ogg; codecs=opus' });
  } catch (err) {
    return res.status(500).json({ ok: false, error: err.message });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

app.listen(PORT, HOST, () => {
  console.log(`[asr] listening on ${HOST}:${PORT}`);
});
