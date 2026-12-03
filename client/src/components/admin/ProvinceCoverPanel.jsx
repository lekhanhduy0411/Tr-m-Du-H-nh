import { useEffect, useState } from 'react';
import { Loader2, Sparkles, Star } from 'lucide-react';
import { generateProvinceCoverAI } from '../../services/api';
import SmartImage from '../SmartImage';

// Reusable Noir Heritage AI Cover Studio panel for any selected/filtered province inside /admin
export default function ProvinceCoverPanel({
  province,
  pin,
  coverCacheTs = 0,
  onCoverUpdated,
  onStatus,
  onAuthExpired,
}) {
  const [customPrompt, setCustomPrompt] = useState('');
  const [generating, setGenerating] = useState(false);

  // Reset custom prompt when switching provinces
  useEffect(() => {
    setCustomPrompt('');
  }, [province?.slug]);

  if (!province) return null;

  const hasCover = Boolean(String(province.coverImage || '').trim());
  const isAiCover = province.coverDestinationSlug === 'ai-generated';
  const previewSrc = hasCover
    ? `${province.coverImage}${coverCacheTs ? `${province.coverImage.includes('?') ? '&' : '?'}t=${coverCacheTs}` : ''}`
    : '';

  const handleGenerate = async (e) => {
    e?.preventDefault?.();
    if (generating || !province?.slug) return;

    setGenerating(true);
    try {
      const res = await generateProvinceCoverAI(province.slug, customPrompt.trim(), pin);
      const bustTs = Date.now();
      await onCoverUpdated?.(province.slug, bustTs);
      onStatus?.(
        'success',
        res?.message || `Đã tạo ảnh bìa AI Noir Heritage cho ${province.name}.`
      );
    } catch (err) {
      if (err?.status === 401) {
        onAuthExpired?.();
      } else {
        onStatus?.('error', err?.message || `Tạo ảnh bìa AI cho ${province.name} thất bại.`);
      }
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section className="border border-[#C9A66B]/45 bg-[#161412] p-5">
      <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12">
        {/* Left: Live 16:9 Province Cover Preview */}
        <div className="lg:col-span-5">
          <div className="relative overflow-hidden border border-[var(--border-brass-strong)] bg-[#0B0A09]">
            <SmartImage
              key={`${province.slug}-${province.coverImage}-${coverCacheTs}`}
              src={previewSrc}
              imageStatus={hasCover ? 'verified' : 'missing'}
              coordinates={province.coordinates}
              alt={`Ảnh bìa ${province.name}`}
              fallbackTitle={province.name}
              fallbackSubtitle={province.coordinates}
              aspectClass="aspect-[16/9]"
              compact
              instantReveal
            />

            {generating && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2 bg-[#0B0A09]/80 backdrop-blur-xs">
                <Loader2 className="h-6 w-6 animate-spin text-[#C9A66B]" strokeWidth={1.6} />
                <span className="label-mono !text-[10px] text-[#EDE8DF]">
                  Đang khởi tạo ảnh bìa AI Noir Heritage...
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Current Cover Source Metadata + Custom Prompt + AI Generate Button */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3">
            <div>
              <p className="label-mono flex items-center gap-2 text-[#C9A66B]">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>ẢNH BÌA ĐẠI DIỆN TỈNH/THÀNH · {province.code}</span>
              </p>
              <h3 className="font-editorial mt-1 text-2xl font-normal text-[#EDE8DF]">
                {province.name}
              </h3>
            </div>

            {hasCover ? (
              isAiCover ? (
                <span className="inline-flex items-center gap-1.5 border border-[#C9A66B]/60 bg-[#C9A66B]/15 px-2.5 py-1 text-[10.5px] font-medium tracking-[0.06em] text-[#C9A66B] uppercase">
                  <Sparkles className="h-3 w-3" strokeWidth={1.7} />
                  <span>Ảnh bìa AI</span>
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 border border-[#C9A66B]/65 bg-[#C9A66B] px-2.5 py-1 text-[10.5px] font-medium tracking-[0.06em] text-[#0B0A09] uppercase">
                  <Star className="h-3 w-3 fill-current" strokeWidth={1.6} />
                  <span>
                    Ảnh bìa tỉnh
                    {province.coverDestinationSlug ? ` · ${province.coverDestinationSlug}` : ''}
                  </span>
                </span>
              )
            ) : (
              <span className="border border-[#8C3B2B] bg-[#8C3B2B]/20 px-2.5 py-1 text-[10.5px] text-[#E07A5F] uppercase">
                Chưa có ảnh bìa
              </span>
            )}
          </div>

          <p className="truncate font-mono text-[11px] text-[var(--text-muted)]">
            Đường dẫn hiện tại: <span className="text-[#EDE8DF]/85">{province.coverImage || '—'}</span>
          </p>

          <form onSubmit={handleGenerate} className="space-y-3">
            <div>
              <label
                htmlFor={`ai-cover-prompt-${province.slug}`}
                className="mb-1.5 block text-xs text-[var(--text-secondary)]"
              >
                Mô tả tùy chỉnh ngắn cho AI (tùy chọn — bỏ trống AI sẽ tự ghép 2–3 địa danh tiêu biểu của {province.name})
              </label>
              <input
                id={`ai-cover-prompt-${province.slug}`}
                type="text"
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                disabled={generating}
                placeholder={`Vd: Bình minh sương mờ trên cảnh sắc di sản ${province.name}...`}
                className="min-h-[42px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 text-xs text-[#EDE8DF] placeholder:text-[var(--text-muted)]/70 focus:border-[#C9A66B] focus:outline-none disabled:opacity-50"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-[var(--text-muted)]">
                Lưu cục bộ tại{' '}
                <code className="text-[#C9A66B]">/images/regions/{province.slug}-cover.jpg</code> &amp;
                tự động khóa không bị ghi đè.
              </p>

              <button
                type="submit"
                disabled={generating}
                className="inline-flex min-h-[42px] shrink-0 items-center gap-2 border border-[#C9A66B] bg-[#C9A66B] px-5 text-xs font-medium tracking-[0.08em] text-[#0B0A09] uppercase transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-60"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" strokeWidth={1.8} />
                    <span>Đang tạo ảnh bìa AI...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" strokeWidth={1.8} />
                    <span>✨ AI Tạo Ảnh Bìa</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
