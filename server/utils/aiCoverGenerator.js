import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const PUBLIC_DIR = path.resolve(__dirname, '../../client/public');
export const REGIONS_DIR = path.resolve(PUBLIC_DIR, 'images/regions');

function stripDiacritics(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim();
}

const NOIR_HERITAGE_STYLE_SUFFIX =
  'authentic Vietnamese heritage architecture and natural landscape, wide scenic landscape view, empty tranquil scene, no people, no portraits, moody golden hour lighting, deep shadows, warm bronze and lacquer tones, film grain, 35mm lens, ultra realistic, no text, no watermark';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isValidLocalPublicFile(publicUrl) {
  const clean = String(publicUrl || '').trim();
  if (!clean || !clean.startsWith('/images/')) return false;
  const rel = clean.replace(/^\/+/, '');
  if (rel.includes('..')) return false;
  const abs = path.resolve(PUBLIC_DIR, rel);
  if (!abs.startsWith(`${PUBLIC_DIR}${path.sep}`)) return false;
  try {
    const stat = fs.statSync(abs);
    return stat.isFile() && stat.size >= 4096;
  } catch {
    return false;
  }
}

function isValidImageBuffer(buf) {
  if (!buf || buf.length < 10000) return false;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return true;
  // WebP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return true;
  }
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return true;
  return false;
}

/**
 * Builds the canonical Noir Heritage photography prompt for a province.
 * If customPrompt is omitted, combines 2–3 representative child landmarks + province name.
 */
export function buildProvinceCoverPrompt(province, childDestinations = [], customPrompt = '') {
  const cleanCustom = String(customPrompt || '').trim();
  const provinceNameAscii = stripDiacritics(province?.name || '');

  if (cleanCustom) {
    const customAscii = stripDiacritics(cleanCustom);
    if (customAscii.length > 140 || /cinematic editorial photography/i.test(customAscii)) {
      return /no text/i.test(customAscii) ? customAscii : `${customAscii}, no text, no watermark`;
    }
    return `Cinematic editorial photography of ${customAscii}, ${provinceNameAscii}, Vietnam, ${NOIR_HERITAGE_STYLE_SUFFIX}`;
  }

  const landmarkNames = (Array.isArray(childDestinations) ? childDestinations : [])
    .map((d) => stripDiacritics(d?.name || ''))
    .filter((name) => name && name.toLowerCase() !== provinceNameAscii.toLowerCase())
    .slice(0, 3);

  const subject =
    landmarkNames.length > 0
      ? `${landmarkNames.join(', ')}, ${provinceNameAscii}`
      : provinceNameAscii;

  return `Cinematic editorial photography of ${subject}, Vietnam, ${NOIR_HERITAGE_STYLE_SUFFIX}`;
}

async function generateWithGeminiImagen(prompt, apiKey) {
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      instances: [{ prompt }],
      parameters: {
        sampleCount: 1,
        aspectRatio: '16:9',
        outputMimeType: 'image/jpeg',
      },
    }),
    signal: AbortSignal.timeout(45000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Gemini Imagen HTTP ${res.status}: ${errText.slice(0, 160)}`);
  }

  const data = await res.json();
  const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
  if (!b64) {
    throw new Error('Gemini Imagen không trả về dữ liệu bytesBase64Encoded.');
  }

  const buf = Buffer.from(b64, 'base64');
  if (!isValidImageBuffer(buf)) {
    throw new Error(`Ảnh trả về từ Gemini Imagen không hợp lệ (${buf.length} bytes).`);
  }
  return { buffer: buf, provider: 'gemini-imagen' };
}

async function generateWithPollinations(prompt, { waitOnRateLimit = false, attempt = 1 } = {}) {
  const seed = Math.floor(100000 + Math.random() * 899999);
  const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1280&height=720&nologo=true&seed=${seed}`;
  const pollinationsKey = String(process.env.POLLINATIONS_API_KEY || '').trim();

  const headers = {
    'User-Agent': 'TramDuHanhStudio/2.0 (heritage-editorial-cover)',
    Accept: 'image/jpeg,image/webp,image/*;q=0.8',
    ...(pollinationsKey ? { Authorization: `Bearer ${pollinationsKey}` } : {}),
  };

  try {
    const res = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(60000),
    });

    if (res.status === 402 || res.status === 429) {
      const retryAfterSec = Number(res.headers.get('retry-after')) || 45;
      if (waitOnRateLimit && attempt <= 3) {
        const waitMs = (Math.min(retryAfterSec, 60) + 2) * 1000;
        console.warn(
          `    [Pollinations Rate Limit HTTP ${res.status}] Đợi ${Math.round(waitMs / 1000)}s rồi thử lại...`
        );
        await sleep(waitMs);
        return generateWithPollinations(prompt, { waitOnRateLimit, attempt: attempt + 1 });
      }
      const err = new Error(
        `Pollinations miễn phí đang giới hạn tần suất (chờ ${retryAfterSec}s) — hãy thử lại sau hoặc thêm GEMINI_API_KEY / POLLINATIONS_API_KEY vào server/.env.`
      );
      err.status = 429;
      throw err;
    }

    if (res.status >= 500) {
      if (attempt <= 3) {
        await sleep(attempt * 3500);
        return generateWithPollinations(prompt, { waitOnRateLimit, attempt: attempt + 1 });
      }
      throw new Error(`Pollinations HTTP ${res.status}`);
    }

    if (!res.ok) {
      throw new Error(`Pollinations HTTP ${res.status}`);
    }

    const buf = Buffer.from(await res.arrayBuffer());
    if (!isValidImageBuffer(buf)) {
      if (attempt <= 3) {
        await sleep(attempt * 3000);
        return generateWithPollinations(prompt, { waitOnRateLimit, attempt: attempt + 1 });
      }
      throw new Error(`Payload ảnh từ Pollinations không hợp lệ (${buf.length} bytes)`);
    }

    return { buffer: buf, provider: 'pollinations-ai' };
  } catch (err) {
    if (err?.status === 429) throw err;
    if (attempt <= 3 && !/HTTP 40[0-4]/.test(String(err?.message || ''))) {
      await sleep(attempt * 3000);
      return generateWithPollinations(prompt, { waitOnRateLimit, attempt: attempt + 1 });
    }
    throw err;
  }
}

/**
 * Generates a Noir Heritage 16:9 cover image for a province, writes it atomically to
 * client/public/images/regions/{slug}-cover.jpg, and returns public metadata.
 */
export async function generateProvinceCoverImage({
  province,
  destinations = [],
  customPrompt = '',
  waitOnRateLimit = false,
}) {
  const safeSlug = String(province?.slug || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/(^-|-$)+/g, '');

  if (!safeSlug) {
    throw new Error('Slug tỉnh/thành không hợp lệ.');
  }

  if (!fs.existsSync(REGIONS_DIR)) {
    await fsp.mkdir(REGIONS_DIR, { recursive: true });
  }

  const prompt = buildProvinceCoverPrompt(province, destinations, customPrompt);
  const geminiKey = String(process.env.GEMINI_API_KEY || '').trim();

  let result;
  if (geminiKey) {
    try {
      result = await generateWithGeminiImagen(prompt, geminiKey);
    } catch (geminiErr) {
      console.warn(
        `[AI Cover] Gemini Imagen lỗi cho "${safeSlug}" (${geminiErr.message}) — chuyển sang Pollinations AI.`
      );
      result = await generateWithPollinations(prompt, { waitOnRateLimit });
    }
  } else {
    result = await generateWithPollinations(prompt, { waitOnRateLimit });
  }

  const fileName = `${safeSlug}-cover.jpg`;
  const absPath = path.join(REGIONS_DIR, fileName);
  const tmpPath = `${absPath}.tmp`;
  await fsp.writeFile(tmpPath, result.buffer);
  await fsp.rename(tmpPath, absPath);

  return {
    fileName,
    absPath,
    publicUrl: `/images/regions/${fileName}`,
    prompt,
    provider: result.provider,
    bytes: result.buffer.length,
  };
}
