import { useCallback, useEffect, useRef, useState } from 'react';
import { Download, Sparkles, Check } from 'lucide-react';
import { readableTextOn } from '../lib/color';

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

function drawFallbackArt(ctx, x, y, w, h, accentColor, destination) {
  const grad = ctx.createLinearGradient(x, y, x + w, y + h);
  grad.addColorStop(0, accentColor);
  grad.addColorStop(0.58, '#1B2025');
  grad.addColorStop(1, '#111315');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);

  // Subtle architectural cartographic rings
  ctx.save();
  ctx.strokeStyle = 'rgba(247, 245, 240, 0.14)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.36, 210, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x + w * 0.72, y + h * 0.36, 320, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(x + 48, y + h - 88);
  ctx.lineTo(x + w - 48, y + h - 88);
  ctx.stroke();

  ctx.fillStyle = 'rgba(247, 245, 240, 0.72)';
  ctx.font = '400 22px "Be Vietnam Pro", sans-serif';
  ctx.fillText(`TỌA ĐỘ · ${destination.coordinates}`, x + 48, y + h - 46);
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

export default function PostcardGenerator({ destination }) {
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

    // Canvas does not trigger webfont loading: explicitly load every face/weight used,
    // including the Vietnamese subset, BEFORE drawing.
    const myRender = ++renderIdRef.current;
    const vnSample = `${destination.name || ''} ${destination.quote || ''} ${destination.location || ''} ăâêôơưđạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữự`;
    if (document.fonts?.load) {
      try {
        await Promise.all([
          document.fonts.load('500 78px "Cormorant Garamond"', vnSample),
          document.fonts.load('italic 400 34px "Cormorant Garamond"', vnSample),
          document.fonts.load('400 25px "Be Vietnam Pro"', vnSample),
          document.fonts.load('500 22px "Be Vietnam Pro"', vnSample),
          document.fonts.load('600 13px "Be Vietnam Pro"', vnSample),
        ]);
        await document.fonts.ready;
      } catch {
        // continue with fallback fonts
      }
    }
    if (myRender !== renderIdRef.current) return;

    const W = 1200;
    const H = 1500; // Strictly 4:5 postcard ratio
    canvas.width = W;
    canvas.height = H;

    const ctx = canvas.getContext('2d');
    const accent = destination.accentColor || '#2D6A4F';

    // Archival warm ivory paper background
    ctx.fillStyle = '#F7F5F0';
    ctx.fillRect(0, 0, W, H);

    // Outer accent frame border
    ctx.strokeStyle = accent;
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Fine inner hairline border
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.16)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, W - 104, H - 104);

    // Top archival masthead
    ctx.fillStyle = '#525049';
    ctx.font = '500 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText('DẢI ĐẤT · BƯU THIẾP DI SẢN VIỆT NAM', 84, 108);

    ctx.textAlign = 'right';
    ctx.fillStyle = accent;
    ctx.font = '500 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText(`MIỀN ${String(destination.region || '').toUpperCase()}`, W - 84, 108);
    ctx.textAlign = 'left';

    // Top separator line
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(84, 128);
    ctx.lineTo(W - 84, 128);
    ctx.stroke();

    // Photograph frame (4:3 visual window inside 4:5 card)
    const imgX = 84;
    const imgY = 156;
    const imgW = W - 168;
    const imgH = 740;

    let drewPhoto = false;
    try {
      const img = await loadImageWithCors(destination.heroImage);
      if (myRender !== renderIdRef.current) return;
      ctx.save();
      ctx.beginPath();
      ctx.rect(imgX, imgY, imgW, imgH);
      ctx.clip();
      drawCoverImage(ctx, img, imgX, imgY, imgW, imgH);
      // Verify canvas is not tainted before committing
      canvas.toDataURL('image/png');
      ctx.restore();
      drewPhoto = true;
    } catch {
      ctx.restore?.();
      drawFallbackArt(ctx, imgX, imgY, imgW, imgH, accent, destination);
      setUsedFallbackArt(true);
    }

    if (drewPhoto) {
      // Crisp frame around photo
      ctx.strokeStyle = 'rgba(28, 27, 24, 0.18)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(imgX, imgY, imgW, imgH);
    }

    // Accent indicator bar under photo
    ctx.fillStyle = accent;
    ctx.fillRect(84, imgY + imgH + 34, 72, 4);

    // Coordinates readout
    ctx.fillStyle = '#7B776D';
    ctx.font = '400 22px monospace';
    ctx.fillText(destination.coordinates || '', 176, imgY + imgH + 44);

    // Destination Title in Cormorant Garamond Serif
    ctx.fillStyle = '#1C1B18';
    ctx.font = '500 78px "Cormorant Garamond", Georgia, serif';
    ctx.fillText(destination.name || '', 84, imgY + imgH + 128, W - 168);

    // Location subtitle
    ctx.fillStyle = '#525049';
    ctx.font = '400 25px "Be Vietnam Pro", sans-serif';
    ctx.fillText(destination.location || '', 84, imgY + imgH + 172, W - 168);

    // Editorial quote wrapped neatly
    ctx.fillStyle = '#1C1B18';
    ctx.font = 'italic 400 34px "Cormorant Garamond", Georgia, serif';
    const quoteLines = wrapText(ctx, `“${destination.quote || ''}”`, W - 260).slice(0, 3);
    quoteLines.forEach((line, idx) => {
      ctx.fillText(line, 84, imgY + imgH + 242 + idx * 46);
    });

    // Bottom stamp & best season footer
    const footerY = H - 108;
    ctx.strokeStyle = 'rgba(28, 27, 24, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(84, footerY - 46);
    ctx.lineTo(W - 84, footerY - 46);
    ctx.stroke();

    ctx.fillStyle = '#7B776D';
    ctx.font = '400 20px "Be Vietnam Pro", sans-serif';
    ctx.fillText('Mùa đẹp nhất:', 84, footerY - 8);
    ctx.fillStyle = '#1C1B18';
    ctx.font = '500 22px "Be Vietnam Pro", sans-serif';
    ctx.fillText(destination.bestSeason || '', 84, footerY + 24, W - 320);

    // Circular archival postmark stamp on bottom right
    const stampX = W - 146;
    const stampY = footerY - 4;
    ctx.save();
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(stampX, stampY, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(stampX, stampY, 36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.textAlign = 'center';
    ctx.font = '600 13px "Be Vietnam Pro", sans-serif';
    ctx.fillText('VIỆT NAM', stampX, stampY - 4);
    ctx.font = '400 12px monospace';
    ctx.fillText('ARCHIVE', stampX, stampY + 14);
    ctx.restore();

    setRendering(false);
  }, [destination]);

  useEffect(() => {
    renderPostcard();
  }, [renderPostcard]);

  const handleDownload = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    try {
      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      link.download = `buu-thiep-${destination.slug || 'vietnam'}.png`;
      link.href = dataUrl;
      link.click();
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2600);
    } catch {
      // Final safety net if canvas ever became tainted
      await renderPostcard();
    }
  };

  return (
    <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-6 sm:p-8">
      <div className="grid grid-cols-1 items-center gap-8 md:grid-cols-12">
        {/* Live 4:5 Canvas preview */}
        <div className="md:col-span-5">
          <div className="mx-auto max-w-[300px] border border-[var(--border-hairline)] bg-[#F7F5F0]">
            <canvas
              ref={canvasRef}
              className="block aspect-[4/5] h-auto w-full"
              aria-label={`Bản xem trước bưu thiếp số của ${destination.name}`}
            />
          </div>
        </div>

        {/* Copy & Export controls */}
        <div className="space-y-5 md:col-span-7">
          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
            <Sparkles className="h-4 w-4" strokeWidth={1.5} style={{ color: destination.accentColor }} />
            <span>Bưu thiếp số khổ 4:5 · Độ phân giải 1200 × 1500px</span>
          </div>

          <h3 className="font-editorial text-3xl leading-tight font-medium text-[var(--text-primary)] sm:text-4xl">
            Lưu giữ một khung hình kỷ niệm về {destination.name}
          </h3>

          <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
            Bưu thiếp được dàn trang tự động trên nền giấy ngà tạp chí kèm tọa độ địa lý, câu trích
            dẫn điện ảnh và sắc màu đặc trưng của địa danh để lưu trữ hoặc gửi tặng bạn bè.
          </p>

          {usedFallbackArt && (
            <p className="border-l-2 border-[var(--accent)] pl-3 text-xs text-[var(--text-muted)]">
              Ảnh gốc từ nguồn ngoài bị giới hạn CORS trình duyệt — hệ thống tự động tạo bưu thiếp
              nghệ thuật sắc độ bản địa để đảm bảo tải xuống không lỗi.
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={handleDownload}
              disabled={rendering}
              className="inline-flex min-h-[44px] items-center gap-2.5 px-6 py-3 text-sm font-medium text-[#FAF9F5] transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{
                backgroundColor: destination.accentColor || 'var(--accent)',
                color: readableTextOn(destination.accentColor || '#2D6A4F'),
              }}
            >
              {downloaded ? (
                <>
                  <Check className="h-4 w-4" strokeWidth={1.5} />
                  <span>Đã tải bưu thiếp PNG</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" strokeWidth={1.5} />
                  <span>{rendering ? 'Đang kết xuất bưu thiếp...' : 'Xuất bưu thiếp kỷ niệm'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
