import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  reviewDestinationImage,
  setProvinceCover,
  uploadDestinationImage,
} from '../../services/api';
import SmartImage from '../SmartImage';
import ProvinceCoverPanel from './ProvinceCoverPanel';

const PAGE_SIZE = 24;

function normalizeSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function getNormalizedImageStatus(dest) {
  const hasHero = Boolean(String(dest?.heroImage || '').trim());
  if (dest?.imageStatus === 'verified' && hasHero) return 'verified';
  if (dest?.imageStatus === 'pending_review' && hasHero) return 'pending_review';
  if (dest?.imageStatus === 'missing' || !hasHero) return 'missing';
  return dest?.isFeatured ? 'verified' : 'pending_review';
}

function extractViWikiArticleTitle(sourceNote) {
  const raw = String(sourceNote || '').trim();
  const match = raw.match(/^Wikipedia\s*\(vi\)\s*:\s*([^(]+?)(?:\s*\(.*\))?$/i);
  return match ? match[1].trim() : '';
}

const STATUS_META = {
  pending_review: {
    label: 'Chờ duyệt',
    badgeClass: 'border-[#C9A66B]/60 bg-[#C9A66B]/15 text-[#C9A66B]',
    icon: Clock,
  },
  missing: {
    label: 'Thiếu ảnh',
    badgeClass: 'border-[#8C3B2B] bg-[#8C3B2B]/20 text-[#E07A5F]',
    icon: AlertTriangle,
  },
  verified: {
    label: 'Đã chuẩn xác',
    badgeClass: 'border-[#2D6A4F] bg-[#2D6A4F]/25 text-[#74C69D]',
    icon: CheckCircle2,
  },
};

function ImageReviewCard({
  dest,
  parentProvince,
  pin,
  onMutated,
  onCoverUpdated,
  onStatus,
  onAuthExpired,
}) {
  const fileInputRef = useRef(null);
  const [busyAction, setBusyAction] = useState(''); // '' | 'verify' | 'upload' | 'reject' | 'cover'
  const [selectedThumbIdx, setSelectedThumbIdx] = useState(0);
  const [cacheBust, setCacheBust] = useState(0);

  const effectiveStatus = getNormalizedImageStatus(dest);
  const isMissing = effectiveStatus === 'missing';
  const allowAdminPendingPreview = effectiveStatus === 'pending_review';
  const isProvinceCover = Boolean(
    parentProvince && parentProvince.coverDestinationSlug === dest.slug
  );
  const statusInfo = STATUS_META[effectiveStatus];
  const StatusIcon = statusInfo.icon;

  const galleryImages = useMemo(() => {
    if (isMissing) return [];
    const list = [];
    const seen = new Set();
    const pushUrl = (url, caption) => {
      const clean = String(url || '').trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      list.push({ url: clean, caption: caption || dest.name });
    };
    pushUrl(dest.heroImage, dest.name);
    if (Array.isArray(dest.gallery)) {
      dest.gallery.forEach((g) => pushUrl(g?.url, g?.caption));
    }
    return list;
  }, [dest, isMissing]);

  const activePreview = galleryImages[selectedThumbIdx] || galleryImages[0] || null;
  const wikiTitle = extractViWikiArticleTitle(dest.imageSourceNote);
  const targetId = dest._id || dest.slug;

  const handleApiError = (err, fallbackMsg) => {
    if (err?.status === 401) {
      onAuthExpired?.();
    } else {
      onStatus?.('error', err?.message || fallbackMsg);
    }
  };

  const handleVerify = async () => {
    if (isMissing || busyAction) return;
    setBusyAction('verify');
    try {
      const res = await reviewDestinationImage(targetId, 'verify', pin);
      onStatus?.('success', res?.message || `Đã duyệt chuẩn ảnh cho "${dest.name}".`);
      await onMutated?.();
    } catch (err) {
      handleApiError(err, 'Không thể duyệt ảnh địa danh.');
    } finally {
      setBusyAction('');
    }
  };

  const handleReject = async () => {
    if (isMissing || busyAction) return;
    setBusyAction('reject');
    try {
      const res = await reviewDestinationImage(targetId, 'reject', pin);
      setSelectedThumbIdx(0);
      onStatus?.(
        'success',
        res?.message || `Đã xóa ảnh sai và chuyển "${dest.name}" sang Thiếu ảnh.`
      );
      await onMutated?.();
    } catch (err) {
      handleApiError(err, 'Không thể gỡ ảnh địa danh.');
    } finally {
      setBusyAction('');
    }
  };

  const handleFileChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || busyAction) return;

    const extOk = /\.(jpe?g|webp)$/i.test(file.name);
    const mimeOk = ['image/jpeg', 'image/jpg', 'image/webp'].includes(
      String(file.type || '').toLowerCase()
    );
    if (!extOk && !mimeOk) {
      onStatus?.('error', 'Chỉ chấp nhận file ảnh định dạng .jpg, .jpeg hoặc .webp.');
      return;
    }

    setBusyAction('upload');
    try {
      const res = await uploadDestinationImage(targetId, file, pin);
      setSelectedThumbIdx(0);
      setCacheBust(Date.now());
      onStatus?.(
        'success',
        res?.message || `Đã tải ảnh chuẩn cho "${dest.name}" và chuyển sang Đã chuẩn xác.`
      );
      await onMutated?.();
    } catch (err) {
      handleApiError(err, 'Tải ảnh thay thế thất bại.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSetAsProvinceCover = async () => {
    if (isMissing || !dest.provinceSlug || busyAction) return;
    setBusyAction('cover');
    try {
      const res = await setProvinceCover(
        dest.provinceSlug,
        { destinationSlug: dest.slug, destinationId: dest._id },
        pin
      );
      await onCoverUpdated?.(dest.provinceSlug, Date.now());
      onStatus?.(
        'success',
        res?.message || `Đã đặt "${dest.name}" làm ảnh bìa chính thức cho ${dest.provinceName || dest.provinceSlug}.`
      );
    } catch (err) {
      handleApiError(err, 'Không thể đặt làm ảnh bìa tỉnh.');
    } finally {
      setBusyAction('');
    }
  };

  const withCacheBust = (url) => {
    if (!url || !cacheBust) return url;
    return `${url}${url.includes('?') ? '&' : '?'}v=${cacheBust}`;
  };

  return (
    <article className="flex flex-col justify-between border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 transition-colors hover:border-[var(--border-strong)]">
      <div>
        {/* Card Header: Name, Province, Status */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              {dest.provinceCode && (
                <span className="tabular-meta text-[10.5px] tracking-[0.16em] text-[#C9A66B]">
                  {dest.provinceCode}
                </span>
              )}
              <span className="text-[11px] text-[var(--text-secondary)]">
                {dest.provinceName || dest.location || 'Chưa gắn tỉnh'}
              </span>
              {dest.isFeatured && (
                <span className="inline-flex items-center gap-1 bg-[#C9A66B]/20 px-1.5 py-0.5 text-[9.5px] tracking-[0.08em] text-[#C9A66B] uppercase">
                  <Sparkles className="h-2.5 w-2.5" strokeWidth={2} />
                  Hồ sơ gốc
                </span>
              )}
              {isProvinceCover && (
                <span className="inline-flex items-center gap-1 border border-[#C9A66B] bg-[#C9A66B] px-1.5 py-0.5 text-[9.5px] font-medium tracking-[0.06em] text-[#0B0A09] uppercase">
                  <Star className="h-2.5 w-2.5 fill-current" strokeWidth={1.6} />
                  <span>★ Ảnh bìa tỉnh</span>
                </span>
              )}
            </div>

            <h3 className="font-editorial mt-1.5 truncate text-xl font-normal text-[#EDE8DF]">
              {dest.name}
            </h3>

            <p className="tabular-meta mt-0.5 truncate text-[10.5px] text-[var(--text-muted)]">
              {dest.coordinates || dest.location} · <span className="font-mono">{dest.slug}</span>
            </p>
          </div>

          <span
            className={`inline-flex shrink-0 items-center gap-1.5 border px-2.5 py-1 text-[10.5px] font-medium tracking-[0.06em] uppercase ${statusInfo.badgeClass}`}
          >
            <StatusIcon className="h-3.5 w-3.5" strokeWidth={1.6} />
            <span>{statusInfo.label}</span>
          </span>
        </div>

        {/* Main Preview Frame (Admin can preview pending_review; public pages remain strictly Verified-Only) */}
        <div className="mt-4 overflow-hidden border border-[var(--border-hairline)] bg-[#161412]">
          <SmartImage
            src={isMissing ? '' : withCacheBust(activePreview?.url || '')}
            imageStatus={effectiveStatus}
            allowUnverified={allowAdminPendingPreview}
            coordinates={dest.coordinates}
            alt={dest.name}
            fallbackTitle={dest.name}
            fallbackSubtitle={dest.provinceName || dest.location}
            aspectClass="aspect-[16/9]"
            compact
            instantReveal
          />
        </div>

        {/* Multi-image Thumbnail Strip (when article returned 2–3 images) */}
        {galleryImages.length > 1 && (
          <div className="mt-2.5 grid grid-cols-3 gap-2">
            {galleryImages.slice(0, 3).map((img, idx) => {
              const active = idx === selectedThumbIdx;
              return (
                <button
                  key={`${img.url}-${idx}`}
                  type="button"
                  onClick={() => setSelectedThumbIdx(idx)}
                  aria-pressed={active}
                  className={`relative aspect-[16/9] overflow-hidden border transition-all ${
                    active
                      ? 'border-[#C9A66B] opacity-100 ring-1 ring-[#C9A66B]/60'
                      : 'border-[var(--border-hairline)] opacity-60 hover:opacity-100'
                  }`}
                >
                  <SmartImage
                    src={withCacheBust(img.url)}
                    imageStatus={effectiveStatus}
                    allowUnverified={allowAdminPendingPreview}
                    alt={`${dest.name} ${idx + 1}`}
                    fallbackTitle={dest.name}
                    aspectClass="h-full w-full"
                    compact
                    instantReveal
                  />
                  <span className="tabular-meta pointer-events-none absolute right-1 bottom-0.5 bg-[#0B0A09]/80 px-1 text-[9px] text-[#C9A66B]">
                    0{idx + 1}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Source Attribution Note (imageSourceNote) */}
        <div className="mt-3.5 border-l-2 border-[#C9A66B]/55 bg-[var(--bg-canvas)] px-3 py-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="label-mono !text-[9.5px] text-[#968E82]">
              Nguồn gốc ảnh (imageSourceNote)
            </span>
            {wikiTitle && (
              <a
                href={`https://vi.wikipedia.org/wiki/${encodeURIComponent(wikiTitle.replace(/\s+/g, '_'))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[10.5px] text-[#C9A66B] hover:underline"
              >
                <span>Mở Wikipedia</span>
                <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
              </a>
            )}
          </div>
          <p className="mt-1 break-words text-xs leading-relaxed text-[#EDE8DF]/90">
            {dest.imageSourceNote ||
              (isMissing
                ? 'Chưa có ảnh chuẩn — hãy tải trực tiếp tệp .jpg/.webp thực tế từ máy tính.'
                : 'Chưa ghi nhận nguồn gốc cụ thể.')}
          </p>
          {!isMissing && activePreview?.url && (
            <p className="mt-1 truncate font-mono text-[10px] text-[var(--text-muted)]">
              {activePreview.url}
            </p>
          )}
        </div>
      </div>

      {/* 3 Quick Action Buttons */}
      <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[var(--border-hairline)] pt-4 sm:grid-cols-3">
        {/* 1. Duyệt chuẩn (verified) */}
        <button
          type="button"
          onClick={handleVerify}
          disabled={Boolean(busyAction) || isMissing || effectiveStatus === 'verified'}
          className={`inline-flex min-h-[40px] items-center justify-center gap-1.5 border px-3 text-[11px] font-medium transition-colors ${
            effectiveStatus === 'verified'
              ? 'cursor-default border-[#2D6A4F]/60 bg-[#2D6A4F]/20 text-[#74C69D]'
              : isMissing
                ? 'cursor-not-allowed border-[var(--border-hairline)] text-[var(--text-muted)] opacity-45'
                : 'border-[#C9A66B] bg-[#C9A66B] text-[#0B0A09] hover:opacity-90 disabled:opacity-50'
          }`}
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.7} />
          <span>
            {busyAction === 'verify'
              ? 'Đang duyệt...'
              : effectiveStatus === 'verified'
                ? 'Đã chuẩn'
                : 'Duyệt chuẩn'}
          </span>
        </button>

        {/* 2. Tải ảnh thay thế từ máy */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={Boolean(busyAction)}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3 text-[11px] font-medium text-[#EDE8DF] transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B] disabled:opacity-50"
        >
          <Upload className="h-3.5 w-3.5 shrink-0 text-[#C9A66B]" strokeWidth={1.6} />
          <span>{busyAction === 'upload' ? 'Đang tải lên...' : 'Tải ảnh từ máy'}</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".jpg,.jpeg,.webp,image/jpeg,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {/* 3. Xóa ảnh sai (đưa về missing) */}
        <button
          type="button"
          onClick={handleReject}
          disabled={Boolean(busyAction) || isMissing}
          className="inline-flex min-h-[40px] items-center justify-center gap-1.5 border border-[#8C3B2B]/80 px-3 text-[11px] font-medium text-[#E07A5F] transition-colors hover:bg-[#8C3B2B] hover:text-[#EDE8DF] disabled:cursor-not-allowed disabled:opacity-35"
        >
          <Trash2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.6} />
          <span>{busyAction === 'reject' ? 'Đang gỡ...' : 'Xóa ảnh sai'}</span>
        </button>

        {/* 4. Đặt làm ảnh bìa tỉnh (hiển thị cho mọi địa danh có ảnh và trực thuộc 1 tỉnh) */}
        {!isMissing && dest.provinceSlug && (
          <button
            type="button"
            onClick={handleSetAsProvinceCover}
            disabled={Boolean(busyAction) || isProvinceCover}
            className={`sm:col-span-3 inline-flex min-h-[38px] items-center justify-center gap-1.5 border px-3 text-[11px] font-medium tracking-[0.06em] uppercase transition-colors ${
              isProvinceCover
                ? 'cursor-default border-[#C9A66B]/60 bg-[#C9A66B]/15 text-[#C9A66B]'
                : 'border-[#C9A66B]/55 bg-[#0B0A09] text-[#C9A66B] hover:bg-[#C9A66B] hover:text-[#0B0A09] disabled:opacity-50'
            }`}
          >
            <Star
              className={`h-3.5 w-3.5 shrink-0 ${isProvinceCover ? 'fill-current' : ''}`}
              strokeWidth={1.6}
            />
            <span>
              {busyAction === 'cover'
                ? 'Đang cập nhật ảnh bìa tỉnh...'
                : isProvinceCover
                  ? `★ Đang là ảnh bìa tỉnh ${parentProvince?.name || ''}`
                  : `Đặt làm ảnh bìa tỉnh ${parentProvince?.name || ''}`}
            </span>
          </button>
        )}
      </div>
    </article>
  );
}

// Tab "Kiểm duyệt ảnh" inside /admin with 3-status filter (Chờ duyệt / Thiếu ảnh / Đã chuẩn xác)
export default function ImageReviewTab({
  destinations = [],
  provinces = [],
  pin,
  coverCacheMap = {},
  onCoverUpdated,
  onRefresh,
  onStatus,
  onAuthExpired,
}) {
  const [statusFilter, setStatusFilter] = useState('pending_review'); // 'pending_review' | 'missing' | 'verified'
  const [provinceFilter, setProvinceFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  const provinceBySlug = useMemo(
    () => new Map(provinces.map((p) => [p.slug, p])),
    [provinces]
  );

  const selectedProvinceObj =
    provinceFilter !== 'all' ? provinceBySlug.get(provinceFilter) || null : null;

  const counts = useMemo(() => {
    const res = { pending_review: 0, missing: 0, verified: 0 };
    destinations.forEach((d) => {
      const st = getNormalizedImageStatus(d);
      res[st] = (res[st] || 0) + 1;
    });
    return res;
  }, [destinations]);

  const filteredList = useMemo(() => {
    const q = normalizeSearch(query);
    return destinations.filter((d) => {
      if (getNormalizedImageStatus(d) !== statusFilter) return false;
      if (provinceFilter !== 'all' && d.provinceSlug !== provinceFilter) return false;
      if (!q) return true;
      const hay = normalizeSearch(
        `${d.name} ${d.provinceName || ''} ${d.provinceCode || ''} ${d.location || ''} ${d.imageSourceNote || ''} ${d.slug}`
      );
      return hay.includes(q);
    });
  }, [destinations, statusFilter, provinceFilter, query]);

  const displayedList = useMemo(
    () => filteredList.slice(0, visibleLimit),
    [filteredList, visibleLimit]
  );

  const handleSelectStatus = (nextStatus) => {
    setStatusFilter(nextStatus);
    setVisibleLimit(PAGE_SIZE);
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Header Summary Banner */}
      <div className="flex flex-col justify-between gap-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 lg:flex-row lg:items-center">
        <div>
          <p className="label-mono flex items-center gap-2 text-[#C9A66B]">
            <ShieldCheck className="h-4 w-4" strokeWidth={1.6} />
            <span>CƠ CHẾ KIỂM SOÁT HÌNH ẢNH CHUẨN XÁC 100% — TRẠM DU HÀNH</span>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            <strong className="font-medium text-[#EDE8DF]">Khóa cứng Verified-Only:</strong> Trang
            khách chỉ hiển thị ảnh ở trạng thái <code className="text-[#74C69D]">Đã chuẩn xác</code>;
            mọi mục <code className="text-[#C9A66B]">Chờ duyệt</code> hoặc{' '}
            <code className="text-[#E07A5F]">Thiếu ảnh</code> đều hiển thị khung Hồi văn Noir
            Heritage. Tại đây bạn có thể xem trước ảnh chờ duyệt để <strong>Duyệt chuẩn</strong>,{' '}
            <strong>Upload ảnh từ máy</strong> (lưu thẳng{' '}
            <code className="text-[#C9A66B]">/images/regions/{'{slug}'}.jpg</code> và tự đồng bộ{' '}
            <code className="text-[#C9A66B]">Province.coverImage</code>), hoặc{' '}
            <strong>Xóa ảnh sai</strong> (xóa sạch file trên ổ cứng).
          </p>
        </div>

        <div className="grid shrink-0 grid-cols-3 gap-2.5 text-center">
          <div className="border border-[#C9A66B]/40 bg-[#0B0A09]/70 px-3.5 py-2">
            <p className="tabular-meta text-lg font-medium text-[#C9A66B]">
              {counts.pending_review}
            </p>
            <p className="text-[10px] tracking-[0.08em] text-[var(--text-muted)] uppercase">
              Chờ duyệt
            </p>
          </div>
          <div className="border border-[#8C3B2B]/60 bg-[#0B0A09]/70 px-3.5 py-2">
            <p className="tabular-meta text-lg font-medium text-[#E07A5F]">{counts.missing}</p>
            <p className="text-[10px] tracking-[0.08em] text-[var(--text-muted)] uppercase">
              Thiếu ảnh
            </p>
          </div>
          <div className="border border-[#2D6A4F]/60 bg-[#0B0A09]/70 px-3.5 py-2">
            <p className="tabular-meta text-lg font-medium text-[#74C69D]">{counts.verified}</p>
            <p className="text-[10px] tracking-[0.08em] text-[var(--text-muted)] uppercase">
              Đã chuẩn xác
            </p>
          </div>
        </div>
      </div>

      {/* 3-Status Filter Bar + Province & Search Controls */}
      <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-5 lg:flex-row lg:items-center">
        <div role="tablist" aria-label="Lọc trạng thái kiểm duyệt ảnh" className="flex flex-wrap gap-2">
          {[
            { id: 'pending_review', label: 'Chờ duyệt', count: counts.pending_review, icon: Clock },
            { id: 'missing', label: 'Thiếu ảnh', count: counts.missing, icon: AlertTriangle },
            { id: 'verified', label: 'Đã chuẩn xác', count: counts.verified, icon: CheckCircle2 },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleSelectStatus(tab.id)}
                className={`inline-flex min-h-[42px] items-center gap-2 border px-4 text-xs tracking-[0.08em] uppercase transition-colors ${
                  active
                    ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                    : 'border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-secondary)] hover:border-[#C9A66B] hover:text-[#EDE8DF]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>
                  {tab.label} ({tab.count})
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <select
            value={provinceFilter}
            onChange={(e) => {
              setProvinceFilter(e.target.value);
              setVisibleLimit(PAGE_SIZE);
            }}
            aria-label="Lọc theo Tỉnh/Thành"
            className="min-h-[40px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none sm:w-56"
          >
            <option value="all">Tất cả 64 Tỉnh/Thành</option>
            {provinces.map((prov) => (
              <option key={prov.slug} value={prov.slug}>
                {prov.code} — {prov.name}
              </option>
            ))}
          </select>

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#C9A66B]/70"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setVisibleLimit(PAGE_SIZE);
              }}
              placeholder="Tìm địa danh, tỉnh hoặc nguồn..."
              className="min-h-[40px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-8 pl-9 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa từ khóa tìm kiếm"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[#EDE8DF]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Province AI Cover Studio Panel when filtering a specific province */}
      {selectedProvinceObj ? (
        <ProvinceCoverPanel
          province={selectedProvinceObj}
          pin={pin}
          coverCacheTs={coverCacheMap[selectedProvinceObj.slug] || 0}
          onCoverUpdated={onCoverUpdated}
          onStatus={onStatus}
          onAuthExpired={onAuthExpired}
        />
      ) : (
        <div className="flex items-center justify-between gap-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2.5 text-[11px] text-[var(--text-muted)]">
          <span>
            Chọn 1 tỉnh ở bộ lọc <strong className="text-[#EDE8DF]">Tỉnh/Thành</strong> phía trên để
            xem ảnh bìa hiện tại của tỉnh và mở khu vực{' '}
            <strong className="text-[#C9A66B]">✨ AI Tạo Ảnh Bìa</strong>.
          </span>
        </div>
      )}

      {/* Cards Grid */}
      {displayedList.length === 0 ? (
        <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] py-16 text-center">
          <p className="font-editorial text-2xl text-[#EDE8DF]">
            Không có địa danh nào trong mục &ldquo;{STATUS_META[statusFilter].label}&rdquo;
          </p>
          <p className="mt-2 text-xs text-[var(--text-muted)]">
            {query || provinceFilter !== 'all'
              ? 'Thử xóa từ khóa hoặc chọn lại Tỉnh/Thành để xem toàn bộ danh sách.'
              : 'Mọi mục ở trạng thái này đều đã được xử lý gọn gàng.'}
          </p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {displayedList.map((dest) => (
              <ImageReviewCard
                key={dest._id || dest.slug}
                dest={dest}
                parentProvince={provinceBySlug.get(dest.provinceSlug) || null}
                pin={pin}
                onMutated={onRefresh}
                onCoverUpdated={onCoverUpdated}
                onStatus={onStatus}
                onAuthExpired={onAuthExpired}
              />
            ))}
          </div>

          {filteredList.length > displayedList.length && (
            <div className="flex flex-col items-center gap-2 pt-2">
              <p className="tabular-meta text-xs text-[var(--text-muted)]">
                Đang hiển thị {displayedList.length} / {filteredList.length} địa danh
              </p>
              <button
                type="button"
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
                className="inline-flex min-h-[44px] items-center gap-2 border border-[#C9A66B] px-6 text-xs tracking-[0.14em] text-[#EDE8DF] uppercase transition-colors hover:bg-[#C9A66B] hover:text-[#0B0A09]"
              >
                <span>
                  Tải thêm ({Math.min(PAGE_SIZE, filteredList.length - displayedList.length)} mục)
                </span>
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
