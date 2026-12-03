import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Download, Sparkles } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useSound } from '../context/SoundContext';

const BRASS = '#C9A66B';
const VERMILION = '#8C3B2B';

// Canvas 2D square vermilion 2x2 Triện Seal Stamp matching TrienSealStamp.jsx ("TRẠM DU HÀNH")
function drawTrienSealStamp(ctx, cx, cy, size = 96) {
  const s = size / 64;
  ctx.save();
  ctx.translate(cx - size / 2, cy - size / 2);
  ctx.scale(s, s);

  // Subtle dark obsidian backing under seal
  ctx.fillStyle = 'rgba(14, 13, 12, 0.94)';
  ctx.fillRect(1, 1, 62, 62);

  // Double vermilion outer seal frame
  ctx.strokeStyle = VERMILION;
  ctx.lineCap = 'square';
  ctx.lineWidth = 1.9;
  ctx.strokeRect(2, 2, 60, 60);
  ctx.lineWidth = 0.85;
  ctx.strokeRect(6, 6, 52, 52);

  // 2x2 internal seal grid hairlines
  ctx.strokeStyle = 'rgba(140, 59, 43, 0.58)';
  ctx.lineWidth = 0.7;
  ctx.beginPath();
  ctx.moveTo(32, 8.5);
  ctx.lineTo(32, 55.5);
  ctx.moveTo(8.5, 32);
  ctx.lineTo(55.5, 32);
  ctx.stroke();

  // Decorative Triện top/bottom strokes
  ctx.strokeStyle = 'rgba(140, 59, 43, 0.75)';
  ctx.lineWidth = 0.85;
  ctx.beginPath();
  ctx.moveTo(12, 11.5);
  ctx.lineTo(26, 11.5);
  ctx.moveTo(38, 11.5);
  ctx.lineTo(52, 11.5);
  ctx.moveTo(12, 52.5);
  ctx.lineTo(26, 52.5);
  ctx.stroke();

  // 2x2 Balanced Seal Typography: TRẠM | DU / HÀNH | ẤN
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = VERMILION;

  ctx.font = '700 7.2px "Playfair Display", Georgia, serif';
  ctx.fillText('TRẠM', 19, 21.8, 22);

  ctx.font = '700 10px "Playfair Display", Georgia, serif';
  ctx.fillText('DU', 45, 21.8, 22);

  ctx.font = '700 7.2px "Playfair Display", Georgia, serif';
  ctx.fillText('HÀNH', 19, 43.2, 22);

  // Bottom-right carved vermilion quadrant (âm văn "ẤN")
  ctx.fillStyle = VERMILION;
  ctx.fillRect(35, 35, 20.5, 20.5);
  ctx.fillStyle = '#0E0D0C';
  ctx.font = '700 9.4px "Playfair Display", Georgia, serif';
  ctx.fillText('ẤN', 45.25, 45.6, 18);

  ctx.restore();
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text || '').split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = test;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const imgRatio = img.naturalWidth / img.naturalHeight;
  const targetRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;

  if (imgRatio > targetRatio) {
    sw = img.naturalHeight * targetRatio;
    sx = (img.naturalWidth - sw) / 2;
  } else {
    sh = img.naturalWidth / targetRatio;
    sy = (img.naturalHeight - sh) / 2;
  }
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

// Archival Noir Lacquer & Brass fallback artwork if external CORS restricts canvas reading
function drawLacquerFallback(ctx, x, y, w, h, destination) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, '#1B1714');
  grad.addColorStop(0.55, '#12100E');
  grad.addColorStop(1, '#0B0A09');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Soft golden lacquer halo
  const halo = ctx.createRadialGradient(
    x + w * 0.68,
    y + h * 0.36,
    10,
    x + w * 0.68,
    y + h * 0.36,
    340
  );
  halo.addColorStop(0, 'rgba(201, 166, 107, 0.22)');
  halo.addColorStop(0.6, 'rgba(140, 59, 43, 0.08)');
  halo.addColorStop(1, 'rgba(11, 10, 9, 0)');
  ctx.fillStyle = halo;
  ctx.fillRect(x, y, w, h);

  // Fine antique-brass cartographic rings
  ctx.save();
  ctx.strokeStyle = 'rgba(201, 166, 107, 0.28)';
  ctx.lineWidth = 1.5;
  [140, 230, 320].forEach((radius) => {
    ctx.beginPath();
    ctx.arc(x + w * 0.68, y + h * 0.36, radius, 0, Math.PI * 2);
    ctx.stroke();
  });

  ctx.beginPath();
  ctx.moveTo(x + 48, y + h - 88);
  ctx.lineTo(x + w - 48, y + h - 88);
  ctx.stroke();

  ctx.fillStyle = BRASS;
  ctx.font = '400 20px "JetBrains Mono", monospace';
  ctx.fillText(`NOIR ARCHIVE // ${destination.coordinates || ''}`, x + 48, y + h - 46);
  ctx.restore();
}

function loadImageWithCors(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Image load or CORS error'));
    img.src = url;
  });
}

// 4:5 Lacquer Noir Heritage Digital Postcard (1200 x 1500px PNG)
export default function PostcardGenerator({ destination }) {
  const { t } = useLanguage();
  const { playMicroSfx } = useSound();
  const canvasRef = useRef(null);
  const renderIdRef = useRef(0);
  const [rendering, setRendering] = useState(false);
  const [usedFallbackArt, setUsedFallbackArt] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const renderPostcard = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !destination) return;

    setRendering(true);
    setUsedFallbackArt(false);

    const myRender = ++renderIdRef.current;
    const vnSample = `${destination.name || ''} ${destination.quote || ''} ${destination.location || ''} TRẠM DU HÀNH ẤN ăâêôơưđạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữự`;
    if (document.fonts?.load) {
      try {
        await Promise.all([
          document.fonts.load('500 68px "Playfair Display"', vnSample),
          document.fonts.load('700 24px "Playfair Display"', vnSample),
          document.fonts.load('italic 400 31px "Playfair Display"', vnSample),
          document.fonts.load('400 24px "Be Vietnam Pro"', vnSample),
          document.fonts.load('500 21px "Be Vietnam Pro"', vnSample),
          document.fonts.load('400 20px "JetBrains Mono"', vnSample),
        ]);
        await document.fonts.ready;
      } catch {
        // continue with fallback fonts
      }
    }
    if (myRender !== renderIdRef.current) return;

    const W = 1200;
    const H = 1500;
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');

    // Deep obsidian lacquer background
    ctx.fillStyle = '#0E0D0C';
    ctx.fillRect(0, 0, W, H);

    // Subtle warm radial lacquer glow
    const bgGlow = ctx.createRadialGradient(W * 0.5, H * 0.25, 40, W * 0.5, H * 0.25, W * 0.9);
    bgGlow.addColorStop(0, 'rgba(201, 166, 107, 0.07)');
    bgGlow.addColorStop(1, 'rgba(11, 10, 9, 0)');
    ctx.fillStyle = bgGlow;
    ctx.fillRect(0, 0, W, H);

    // Double antique-brass border frame
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    ctx.strokeStyle = 'rgba(212, 175, 118, 0.28)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Top archival masthead
    ctx.fillStyle = BRASS;
    ctx.font = '400 18px "JetBrains Mono", monospace';
    ctx.fillText('TRẠM DU HÀNH // NOIR HERITAGE ARCHIVE', 84, 106);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#968E82';
    ctx.font = '400 18px "JetBrains Mono", monospace';
    const regionBadge = destination.provinceCode
      ? `${destination.provinceCode} · MIỀN ${String(destination.region || '').toUpperCase()}`
      : `MIỀN ${String(destination.region || '').toUpperCase()}`;
    ctx.fillText(regionBadge, W - 84, 106);
    ctx.textAlign = 'left';

    ctx.strokeStyle = 'rgba(212, 175, 118, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(84, 128);
    ctx.lineTo(W - 84, 128);
    ctx.stroke();

    // Photograph window (object-cover crop)
    const imgX = 84;
    const imgY = 156;
    const imgW = W - 168;
    const imgH = 736;

    const postcardPhotoUrl =
      destination.imageStatus === 'verified'
        ? String(destination.nightImage || destination.heroImage || '').trim()
        : '';

    if (!postcardPhotoUrl) {
      drawLacquerFallback(ctx, imgX, imgY, imgW, imgH, destination);
    } else {
      try {
        const img = await loadImageWithCors(postcardPhotoUrl);
        if (myRender !== renderIdRef.current) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(imgX, imgY, imgW, imgH);
        ctx.clip();
        drawCoverImage(ctx, img, imgX, imgY, imgW, imgH);
        canvas.toDataURL('image/png');
        ctx.restore();
      } catch {
        ctx.restore?.();
        drawLacquerFallback(ctx, imgX, imgY, imgW, imgH, destination);
        setUsedFallbackArt(true);
      }
    }

    // Crisp brass hairline around photo
    ctx.strokeStyle = 'rgba(212, 175, 118, 0.32)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(imgX, imgY, imgW, imgH);

    // Brass indicator bar + GPS coordinates
    ctx.fillStyle = BRASS;
    ctx.fillRect(84, imgY + imgH + 38, 64, 3);

    ctx.fillStyle = BRASS;
    ctx.font = '400 20px "JetBrains Mono", monospace';
    ctx.fillText(destination.coordinates || '', 168, imgY + imgH + 46);

    // Destination Title (Ivory giấy dó)
    ctx.fillStyle = '#EDE8DF';
    ctx.font = '500 68px "Playfair Display", Georgia, serif';
    ctx.fillText(destination.name || '', 84, imgY + imgH + 128, W - 168);

    // Location subtitle
    ctx.fillStyle = '#968E82';
    ctx.font = '400 24px "Be Vietnam Pro", sans-serif';
    ctx.fillText(destination.location || '', 84, imgY + imgH + 172, W - 168);

    // Italic Serif Quote
    ctx.fillStyle = '#EDE8DF';
    ctx.font = 'italic 400 30px "Playfair Display", Georgia, serif';
    const quoteLines = wrapText(ctx, `“${destination.quote || ''}”`, W - 220).slice(0, 4);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, 84, imgY + imgH + 240 + idx * 43);
    });

    // Footer divider & best season
    const footerY = H - 108;
    ctx.strokeStyle = 'rgba(212, 175, 118, 0.22)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(84, footerY - 46);
    ctx.lineTo(W - 84, footerY - 46);
    ctx.stroke();

    ctx.fillStyle = '#968E82';
    ctx.font = '400 18px "JetBrains Mono", monospace';
    ctx.fillText('MÙA ĐẸP NHẤT', 84, footerY - 12);
    ctx.fillStyle = '#EDE8DF';
    ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText(destination.bestSeason || '', 84, footerY + 22, W - 320);

    // Square vermilion 2x2 Triện Seal Stamp ("TRẠM DU HÀNH")
    const stampX = W - 134;
    const stampY = footerY + 2;
    drawTrienSealStamp(ctx, stampX, stampY, 96);

    setRendering(false);
  }, [destination]);

  useEffect(() => {
    renderPostcard();
  }, [renderPostcard]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    playMicroSfx('khanh');
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `tram-du-hanh-${destination.slug || 'vietnam'}.png`;
      link.href = dataUrl;
      link.click();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2600);
    } catch {
      await renderPostcard();
    }
  };

  return (
    <div className="border border-[var(--border-gold)] bg-[#161412] p-6 sm:p-10">
      <div className="grid grid-cols-1 items-center gap-10 md:grid-cols-12">
        {/* Live 4:5 Lacquer Canvas preview */}
        <div className="md:col-span-5">
          <div className="mx-auto max-w-[300px] border border-[var(--border-gold-strong)] bg-[#0E0D0C] shadow-2xl">
            <canvas
              ref={canvasRef}
              className="block aspect-[4/5] h-auto w-full"
              aria-label={`Postcard preview — ${destination.name}`}
            />
          </div>
        </div>

        {/* Copy & Export controls */}
        <div className="space-y-5 md:col-span-7">
          <div className="label-mono flex items-center gap-2 text-[#C9A66B]">
            <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>{t.postcardTag}</span>
          </div>

          <h3 className="font-editorial text-3xl leading-[1.16] font-normal text-[#EDE8DF] sm:text-4xl">
            {t.postcardTitlePrefix} <em className="italic">{destination.name}</em>
          </h3>

          <p className="text-sm leading-[1.85] text-[#968E82]">{t.postcardDesc}</p>

          {usedFallbackArt && (
            <p className="border-l border-[#C9A66B] pl-3.5 text-xs leading-relaxed text-[#968E82]">
              {t.postcardCorsNote}
            </p>
          )}

          <div className="pt-2">
            <button
              type="button"
              onClick={handleDownload}
              disabled={rendering}
              className="inline-flex min-h-[48px] items-center gap-2.5 border border-[#C9A66B] bg-[#C9A66B] px-6 py-3 text-xs font-medium tracking-[0.12em] text-[#0B0A09] uppercase transition-colors duration-500 hover:bg-[#EDE8DF] hover:border-[#EDE8DF] disabled:opacity-50"
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={1.5} />
                  <span>{t.postcardDownloaded}</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span>{rendering ? t.postcardRendering : t.postcardDownload}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
