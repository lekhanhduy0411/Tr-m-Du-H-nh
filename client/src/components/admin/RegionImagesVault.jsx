import { useEffect, useMemo, useState } from 'react';
import { Check, Download, RotateCcw, Save, Search, X } from 'lucide-react';
import {
  CULTURAL_REGION_LIST,
  CULTURAL_REGION_MAP,
  HERITAGE_SYSTEM_TITLE,
  VIETNAM_64_REGIONS,
} from '../../data/vietnam64Regions';
import {
  buildMergedImagesExport,
  getEffectiveRegionImages,
  readRegionImageOverrides,
  REGION_IMAGES_EVENT,
  resetAllRegionImageOverrides,
  resetRegionImageOverride,
  saveRegionImageOverride,
} from '../../utils/regionImageStore';
import SmartImage from '../SmartImage';

function normalizeSearch(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function RegionVaultCard({ region, isOverridden, images, onSaved, onReset }) {
  const [editing, setEditing] = useState(false);
  const [drafts, setDrafts] = useState([]);
  const [justSaved, setJustSaved] = useState(false);

  const openEditor = () => {
    const base = images.length
      ? images.map((img) => ({
          url: img.url || '',
          caption: img.caption || '',
          credit: img.credit || '',
        }))
      : [{ url: '', caption: `${region.name}`, credit: 'Wikimedia Commons' }];
    while (base.length < 3) {
      base.push({
        url: '',
        caption: `${region.landmarks?.[base.length]?.name || region.name} — ${region.name}`,
        credit: 'Trạm Du Hành Archive',
      });
    }
    setDrafts(base.slice(0, 3));
    setEditing(true);
  };

  const handleSave = (e) => {
    e.preventDefault();
    saveRegionImageOverride(region.code, drafts);
    setEditing(false);
    setJustSaved(true);
    onSaved?.();
    setTimeout(() => setJustSaved(false), 2000);
  };

  const culturalLabel = CULTURAL_REGION_MAP[region.culturalRegion]?.labelVi || '';

  return (
    <article className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-hairline)] pb-3.5">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="tabular-meta text-[11px] tracking-[0.18em] text-[#C9A66B]">
              {region.code}
            </span>
            <span className="text-[11px] text-[var(--text-muted)]">· {culturalLabel}</span>
            {isOverridden && (
              <span className="border border-[#C9A66B]/50 bg-[#8C3B2B]/30 px-1.5 py-0.5 text-[10px] text-[#EDE8DF]">
                Đã tùy chỉnh
              </span>
            )}
            {justSaved && (
              <span className="inline-flex items-center gap-1 text-[10px] text-[#C9A66B]">
                <Check className="h-3 w-3" /> Đã lưu
              </span>
            )}
          </div>
          <h3 className="font-editorial mt-1 text-xl font-normal text-[var(--text-primary)]">
            {region.name}
          </h3>
        </div>

        <div className="flex items-center gap-2">
          {isOverridden && (
            <button
              type="button"
              onClick={() => {
                resetRegionImageOverride(region.code);
                setEditing(false);
                onReset?.();
              }}
              className="inline-flex min-h-[36px] items-center gap-1 border border-[var(--border-hairline)] px-2.5 text-[11px] text-[var(--text-muted)] transition-colors hover:border-[#C9A66B] hover:text-[#EDE8DF]"
            >
              <RotateCcw className="h-3 w-3" strokeWidth={1.5} />
              <span>Gốc</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => (editing ? setEditing(false) : openEditor())}
            className="inline-flex min-h-[36px] items-center border border-[var(--border-strong)] px-3 text-[11px] text-[var(--text-primary)] transition-colors hover:border-[#C9A66B] hover:text-[#C9A66B]"
          >
            {editing ? 'Đóng' : 'Thay URL ảnh'}
          </button>
        </div>
      </div>

      {/* 3-Column Visual Preview Grid */}
      <div className="mt-4 grid grid-cols-3 gap-2.5">
        {images.slice(0, 3).map((img, idx) => (
          <figure key={`${region.code}-${idx}-${img.url}`} className="min-w-0 space-y-1.5">
            <div className="overflow-hidden border border-[var(--border-hairline)] bg-[#0B0A09]">
              <SmartImage
                src={img.url}
                imageStatus="verified"
                allowUnverified
                alt={img.caption || region.name}
                fallbackTitle={region.name}
                aspectClass="aspect-[16/9]"
                compact
                instantReveal
              />
            </div>
            <figcaption className="line-clamp-2 text-[10px] leading-snug text-[var(--text-muted)]">
              {img.caption}
            </figcaption>
          </figure>
        ))}
        {images.length === 0 && (
          <p className="col-span-3 py-4 text-center text-xs text-[var(--text-muted)]">
            Chưa có ảnh — bấm &ldquo;Thay URL ảnh&rdquo; hoặc chạy script thu thập ảnh.
          </p>
        )}
      </div>

      {/* Inline URL Replacement Editor */}
      {editing && (
        <form
          onSubmit={handleSave}
          className="mt-4 space-y-3 border-t border-[var(--border-hairline)] pt-4"
        >
          {drafts.map((slot, idx) => (
            <div
              key={idx}
              className="space-y-1.5 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3"
            >
              <p className="tabular-meta text-[10px] tracking-[0.16em] text-[#C9A66B]">
                ẢNH 0{idx + 1}
              </p>
              <input
                type="url"
                placeholder="Dán URL ảnh HTTPS thay thế (bỏ trống nếu không dùng slot này)"
                value={slot.url}
                onChange={(e) => {
                  const next = [...drafts];
                  next[idx] = { ...next[idx], url: e.target.value };
                  setDrafts(next);
                }}
                className="min-h-[38px] w-full border border-[var(--border-hairline)] bg-[#161412] px-2.5 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
              />
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Chú thích ảnh (caption)"
                  value={slot.caption}
                  onChange={(e) => {
                    const next = [...drafts];
                    next[idx] = { ...next[idx], caption: e.target.value };
                    setDrafts(next);
                  }}
                  className="min-h-[36px] border border-[var(--border-hairline)] bg-[#161412] px-2.5 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Nguồn ảnh (credit)"
                  value={slot.credit}
                  onChange={(e) => {
                    const next = [...drafts];
                    next[idx] = { ...next[idx], credit: e.target.value };
                    setDrafts(next);
                  }}
                  className="min-h-[36px] border border-[var(--border-hairline)] bg-[#161412] px-2.5 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
                />
              </div>
            </div>
          ))}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="min-h-[38px] border border-[var(--border-hairline)] px-4 text-xs text-[var(--text-muted)] hover:text-[#EDE8DF]"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[38px] items-center gap-1.5 bg-[#C9A66B] px-4 text-xs font-medium text-[#0B0A09] hover:opacity-90"
            >
              <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Lưu thay đổi</span>
            </button>
          </div>
        </form>
      )}
    </article>
  );
}

// Visual curation & override vault for all 64 Heritage Lands & Sea Islands inside /admin
export default function RegionImagesVault({ onStatus }) {
  const [regionFilter, setRegionFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [onlyOverridden, setOnlyOverridden] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const sync = () => setRevision((n) => n + 1);
    window.addEventListener(REGION_IMAGES_EVENT, sync);
    return () => window.removeEventListener(REGION_IMAGES_EVENT, sync);
  }, []);

  const overrides = useMemo(() => {
    void revision;
    return readRegionImageOverrides();
  }, [revision]);

  const overrideCount = Object.keys(overrides).length;

  const filteredRegions = useMemo(() => {
    const q = normalizeSearch(query);
    return VIETNAM_64_REGIONS.filter((reg) => {
      if (regionFilter !== 'all' && reg.culturalRegion !== regionFilter) return false;
      if (onlyOverridden && !overrides[reg.code]) return false;
      if (!q) return true;
      return (
        normalizeSearch(reg.name).includes(q) ||
        normalizeSearch(reg.code).includes(q) ||
        normalizeSearch(reg.signatureLandmark).includes(q)
      );
    });
  }, [regionFilter, query, onlyOverridden, overrides]);

  const totalPhotoCount = useMemo(() => {
    void revision;
    return VIETNAM_64_REGIONS.reduce(
      (sum, reg) => sum + getEffectiveRegionImages(reg.code, reg.images).length,
      0
    );
  }, [revision]);

  const handleExportMergedJson = () => {
    const merged = buildMergedImagesExport(VIETNAM_64_REGIONS.map((r) => r.code));
    const blob = new Blob([`${JSON.stringify(merged, null, 2)}\n`], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vietnam64Images.json';
    a.click();
    URL.revokeObjectURL(url);
    onStatus?.(
      'success',
      `Đã xuất vietnam64Images.json (${totalPhotoCount} ảnh · ${overrideCount} vùng tùy chỉnh).`
    );
  };

  const handleResetAll = () => {
    const ok = window.confirm(
      'Khôi phục toàn bộ ảnh 64 vùng miền về bộ gốc từ vietnam64Images.json?'
    );
    if (!ok) return;
    resetAllRegionImageOverrides();
    setRevision((n) => n + 1);
    onStatus?.('success', 'Đã khôi phục toàn bộ ảnh 64 vùng miền về bản gốc.');
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Vault Summary & Export Toolbar */}
      <div className="flex flex-col justify-between gap-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5 lg:flex-row lg:items-center">
        <div>
          <p className="label-mono text-[#C9A66B]">
            {HERITAGE_SYSTEM_TITLE} · {totalPhotoCount} ẢNH THỰC ĐỊA
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            Kiểm duyệt nhanh 2–3 ảnh mỗi vùng miền. Thay URL trực tiếp sẽ lưu tức thì trên trình
            duyệt (localStorage) và đồng bộ ngay với Bản đồ 64 vùng; bấm Xuất JSON để chép đè vào{' '}
            <code className="text-[#C9A66B]">client/src/data/vietnam64Images.json</code>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {overrideCount > 0 && (
            <button
              type="button"
              onClick={handleResetAll}
              className="inline-flex min-h-[42px] items-center gap-1.5 border border-[var(--border-hairline)] px-3.5 text-xs text-[var(--text-muted)] hover:border-[#8C3B2B] hover:text-[#E07A5F]"
            >
              <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
              <span>Khôi phục gốc ({overrideCount})</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportMergedJson}
            className="inline-flex min-h-[42px] items-center gap-2 bg-[#C9A66B] px-4 text-xs font-medium text-[#0B0A09] hover:opacity-90"
          >
            <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
            <span>Xuất vietnam64Images.json</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col justify-between gap-3 border-b border-[var(--border-hairline)] pb-5 lg:flex-row lg:items-center">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setRegionFilter('all')}
            className={`min-h-[38px] shrink-0 border px-3 text-xs transition-colors ${
              regionFilter === 'all'
                ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[#EDE8DF]'
            }`}
          >
            Tất cả (64)
          </button>
          {CULTURAL_REGION_LIST.map((cr) => (
            <button
              key={cr.id}
              type="button"
              onClick={() => setRegionFilter(cr.id)}
              className={`min-h-[38px] shrink-0 border px-3 text-xs transition-colors ${
                regionFilter === cr.id
                  ? 'border-[#C9A66B] bg-[var(--bg-surface)] text-[#C9A66B]'
                  : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[#EDE8DF]'
              }`}
            >
              {cr.labelVi}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {overrideCount > 0 && (
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[var(--text-secondary)]">
              <input
                type="checkbox"
                checked={onlyOverridden}
                onChange={(e) => setOnlyOverridden(e.target.checked)}
                className="accent-[#C9A66B]"
              />
              <span>Đã tùy chỉnh ({overrideCount})</span>
            </label>
          )}

          <div className="relative w-full sm:w-64">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#C9A66B]/70"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tỉnh hoặc mã (vd: 36/64)..."
              className="min-h-[40px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-8 pl-9 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Xóa tìm kiếm"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[#EDE8DF]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* 64-Region Visual Inspection Grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {filteredRegions.map((region) => (
          <RegionVaultCard
            key={region.code}
            region={region}
            isOverridden={Boolean(overrides[region.code])}
            images={getEffectiveRegionImages(region.code, region.images)}
            onSaved={() => {
              setRevision((n) => n + 1);
              onStatus?.('success', `Đã lưu ảnh thay thế cho ${region.code} ${region.name}.`);
            }}
            onReset={() => {
              setRevision((n) => n + 1);
              onStatus?.('success', `Đã khôi phục ảnh gốc cho ${region.code} ${region.name}.`);
            }}
          />
        ))}
      </div>

      {filteredRegions.length === 0 && (
        <p className="py-12 text-center text-sm text-[var(--text-muted)]">
          Không tìm thấy vùng miền khớp bộ lọc hiện tại.
        </p>
      )}
    </div>
  );
}
