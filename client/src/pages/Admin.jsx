import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Download,
  Images,
  Layers,
  Lock,
  LogOut,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { useDestinations } from '../context/DestinationsContext';
import { useTheme } from '../context/ThemeContext';
import {
  CATEGORY_OPTIONS,
  MOOD_OPTIONS,
  MONTH_LABELS,
  REGION_OPTIONS,
  SOUNDSCAPE_LABELS,
} from '../data/fallbackDestinations';
import { CULTURAL_REGION_LIST } from '../data/vietnam64Regions';
import {
  API_BASE_URL,
  createDestination,
  deleteDestination,
  importDestinations,
  setProvinceCover,
  updateDestination,
  verifyAdminPin,
} from '../services/api';
import CurtainTransition from '../components/CurtainTransition';
import DestinationCard from '../components/DestinationCard';
import VietnamAtlas from '../components/VietnamAtlas';
import RegionImagesVault from '../components/admin/RegionImagesVault';
import ImageReviewTab from '../components/admin/ImageReviewTab';
import ProvinceCoverPanel from '../components/admin/ProvinceCoverPanel';

const ADMIN_SESSION_KEY = 'editorial-admin-pin';

const CURATED_SWATCHES = ['#C9A66B', '#8C3B2B', '#2D6A4F', '#B85A3A', '#1D4E89', '#C49A45', '#6B7280'];

function slugifyVietnamese(str) {
  return String(str || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function createEmptyForm(defaultProvince = null) {
  return {
    _id: null,
    slug: '',
    name: '',
    provinceSlug: defaultProvince?.slug || '',
    provinceName: defaultProvince?.name || '',
    category: 'Di sản',
    location: defaultProvince?.name || '',
    region: defaultProvince?.region || 'Trung',
    provinceCode: defaultProvince?.code || '',
    culturalRegion: defaultProvince?.culturalRegion || 'mien-trung',
    isFeatured: false,
    coordinates: defaultProvince?.coordinates || '16°00\'00"N 108°00\'00"E',
    mapPosition: defaultProvince?.mapPosition
      ? { x: defaultProvince.mapPosition.x ?? 46, y: defaultProvince.mapPosition.y ?? 48 }
      : { x: 46, y: 48 },
    accentColor: '#C9A66B',
    bestSeason: defaultProvince?.bestSeason || 'Mùa xuân & đầu hạ (Tháng 2 – Tháng 5)',
    bestMonths: [2, 3, 4, 5],
    moods: ['Sông nước & Thiên nhiên'],
    soundscapeType: defaultProvince?.soundscapeType || 'heritage',
    heroImage: '',
    dayImage: '',
    nightImage: '',
    imageStatus: 'missing',
    imageSourceNote: '',
    quote: '',
    summary: '',
    story: [''],
    gallery: [{ url: '', caption: '', cameraSpec: '', credit: '' }],
    localTips: [{ title: '', detail: '' }],
    landmarks: [],
    signatureExperience: '',
    goldenMoment: { time: '', title: '', description: '', climateNote: '' },
    threeExperiences: { scenery: '', culture: '', cuisine: '' },
    nearbyDestinations: [],
  };
}

function mapDestinationToForm(dest) {
  return {
    _id: dest._id || dest.slug,
    slug: dest.slug || '',
    name: dest.name || '',
    provinceSlug: dest.provinceSlug || '',
    provinceName: dest.provinceName || '',
    category: dest.category || 'Di sản',
    location: dest.location || '',
    region: dest.region || 'Trung',
    provinceCode: dest.provinceCode || '',
    culturalRegion: dest.culturalRegion || 'mien-trung',
    isFeatured: Boolean(dest.isFeatured),
    coordinates: dest.coordinates || '',
    mapPosition: {
      x: dest.mapPosition?.x ?? 50,
      y: dest.mapPosition?.y ?? 50,
    },
    accentColor: dest.accentColor || '#2D6A4F',
    bestSeason: dest.bestSeason || '',
    bestMonths: Array.isArray(dest.bestMonths) ? [...dest.bestMonths] : [],
    moods: Array.isArray(dest.moods) ? [...dest.moods] : [],
    soundscapeType: dest.soundscapeType || 'forest',
    heroImage: dest.heroImage || '',
    dayImage: dest.dayImage || '',
    nightImage: dest.nightImage || '',
    imageStatus: dest.imageStatus || (dest.heroImage ? (dest.isFeatured ? 'verified' : 'pending_review') : 'missing'),
    imageSourceNote: dest.imageSourceNote || '',
    quote: dest.quote || '',
    summary: dest.summary || '',
    story: Array.isArray(dest.story) && dest.story.length ? [...dest.story] : [''],
    gallery:
      Array.isArray(dest.gallery) && dest.gallery.length
        ? dest.gallery.map((g) => ({
            url: g.url || '',
            caption: g.caption || '',
            cameraSpec: g.cameraSpec || '',
            credit: g.credit || '',
          }))
        : [{ url: '', caption: '', cameraSpec: '', credit: '' }],
    localTips:
      Array.isArray(dest.localTips) && dest.localTips.length
        ? dest.localTips.map((t) => ({
            title: t.title || '',
            detail: t.detail || '',
          }))
        : [{ title: '', detail: '' }],
    landmarks: Array.isArray(dest.landmarks) ? dest.landmarks.map((l) => ({ ...l })) : [],
    signatureExperience: dest.signatureExperience || '',
    goldenMoment: {
      time: dest.goldenMoment?.time || '',
      title: dest.goldenMoment?.title || dest.goldenMoment?.description || '',
      description: dest.goldenMoment?.description || dest.goldenMoment?.title || '',
      climateNote: dest.goldenMoment?.climateNote || '',
    },
    threeExperiences: {
      scenery: dest.threeExperiences?.scenery || '',
      culture: dest.threeExperiences?.culture || '',
      cuisine: dest.threeExperiences?.cuisine || '',
    },
    nearbyDestinations: Array.isArray(dest.nearbyDestinations)
      ? dest.nearbyDestinations.map((n) => ({ ...n }))
      : [],
  };
}

export default function Admin() {
  const { provinces, destinations, refreshDestinations, isFallback } = useDestinations();
  const { setAccentColor, resetAccentColor } = useTheme();

  const [pin, setPin] = useState(() => {
    try {
      return sessionStorage.getItem(ADMIN_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });
  const [pinInput, setPinInput] = useState('');
  const [authenticated, setAuthenticated] = useState(Boolean(pin));
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [selectedSlug, setSelectedSlug] = useState(null);
  const [activeTab, setActiveTab] = useState('dossiers'); // 'dossiers' | 'imageReview' | 'images64'
  const [listFilter, setListFilter] = useState('all'); // 'all' | 'featured' | 'regional'
  const [provinceFilter, setProvinceFilter] = useState('all'); // 'all' | province.slug
  const [listQuery, setListQuery] = useState('');
  const [form, setForm] = useState(() => createEmptyForm());
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [settingCoverSlug, setSettingCoverSlug] = useState('');
  const [coverCacheMap, setCoverCacheMap] = useState({});
  const [statusMsg, setStatusMsg] = useState({ type: '', text: '' });

  const fileInputRef = useRef(null);

  const provinceBySlug = useMemo(
    () => new Map(provinces.map((p) => [p.slug, p])),
    [provinces]
  );

  const activeCoverProvince = useMemo(() => {
    if (provinceFilter !== 'all') {
      return provinceBySlug.get(provinceFilter) || null;
    }
    if (form.provinceSlug) {
      return provinceBySlug.get(form.provinceSlug) || null;
    }
    return null;
  }, [provinceFilter, form.provinceSlug, provinceBySlug]);

  const featuredCount = useMemo(
    () => destinations.filter((d) => d.isFeatured === true).length,
    [destinations]
  );

  const imageNeedsAttentionCount = useMemo(
    () =>
      destinations.filter(
        (d) => d.imageStatus !== 'verified' || !String(d.heroImage || '').trim()
      ).length,
    [destinations]
  );

  const provinceCountMap = useMemo(() => {
    const map = new Map();
    destinations.forEach((d) => {
      if (d.provinceSlug) {
        map.set(d.provinceSlug, (map.get(d.provinceSlug) || 0) + 1);
      }
    });
    return map;
  }, [destinations]);

  const filteredAdminDestinations = useMemo(() => {
    const q = slugifyVietnamese(listQuery).replace(/-/g, ' ');
    return destinations.filter((dest) => {
      if (provinceFilter !== 'all' && dest.provinceSlug !== provinceFilter) return false;
      if (listFilter === 'featured' && !dest.isFeatured) return false;
      if (listFilter === 'regional' && dest.isFeatured) return false;
      if (!q) return true;
      const hay = slugifyVietnamese(
        `${dest.name} ${dest.provinceName || ''} ${dest.provinceSlug || ''} ${dest.category || ''} ${dest.location} ${dest.provinceCode || ''} ${dest.slug}`
      ).replace(/-/g, ' ');
      return hay.includes(q);
    });
  }, [destinations, provinceFilter, listFilter, listQuery]);

  // Sync live preview accent color to page CSS accent while editing
  useEffect(() => {
    if (authenticated && form.accentColor) {
      setAccentColor(form.accentColor);
    }
    return () => resetAccentColor();
  }, [authenticated, form.accentColor, setAccentColor, resetAccentColor]);

  // Select first destination once authenticated
  useEffect(() => {
    if (authenticated && !selectedSlug && destinations.length > 0 && !form.name) {
      setSelectedSlug(destinations[0].slug);
      setForm(mapDestinationToForm(destinations[0]));
    }
  }, [authenticated, selectedSlug, destinations, form.name]);

  const showStatus = (type, text) => {
    setStatusMsg({ type, text });
    setTimeout(() => {
      setStatusMsg((prev) => (prev.text === text ? { type: '', text: '' } : prev));
    }, 5000);
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    setAuthBusy(true);
    try {
      await verifyAdminPin(pinInput.trim());
      const validPin = pinInput.trim();
      setPin(validPin);
      setAuthenticated(true);
      try {
        sessionStorage.setItem(ADMIN_SESSION_KEY, validPin);
      } catch {
        // ignore storage error
      }
    } catch (err) {
      if (err.status === 401) {
        setAuthError('Mã PIN không chính xác. Vui lòng kiểm tra biến ADMIN_PIN trên máy chủ.');
      } else if (err.name === 'AbortError' || /failed to fetch/i.test(err.message || '')) {
        setAuthError(
          `Không thể kết nối tới API (${API_BASE_URL}). Hãy đảm bảo server đang chạy (npm run dev trong thư mục server) và mở web qua http://localhost:5173.`
        );
      } else {
        setAuthError(err.message || 'Không thể kết nối máy chủ API để xác thực.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    setPin('');
    setPinInput('');
    setAuthenticated(false);
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const handleCoverUpdated = async (provSlug, cacheTs = Date.now()) => {
    if (provSlug) {
      setCoverCacheMap((prev) => ({ ...prev, [provSlug]: cacheTs }));
    }
    await refreshDestinations();
  };

  const handleSetDestinationAsProvinceCover = async (dest) => {
    if (!dest?.provinceSlug || !String(dest?.heroImage || '').trim() || settingCoverSlug) return;
    setSettingCoverSlug(dest.slug);
    try {
      const res = await setProvinceCover(
        dest.provinceSlug,
        { destinationSlug: dest.slug, destinationId: dest._id },
        pin
      );
      await handleCoverUpdated(dest.provinceSlug, Date.now());
      showStatus(
        'success',
        res?.message || `Đã đặt "${dest.name}" làm ảnh bìa chính thức cho ${dest.provinceName || dest.provinceSlug}.`
      );
    } catch (err) {
      if (err?.status === 401) {
        handleLogout();
        setAuthError('Phiên mã PIN đã hết hạn hoặc không hợp lệ.');
      } else {
        showStatus('error', err?.message || 'Không thể đặt làm ảnh bìa tỉnh.');
      }
    } finally {
      setSettingCoverSlug('');
    }
  };

  const handleSelectExisting = (dest) => {
    setSelectedSlug(dest.slug);
    setForm(mapDestinationToForm(dest));
    setStatusMsg({ type: '', text: '' });
  };

  const handleCreateNew = () => {
    const presetProvince =
      provinceFilter !== 'all'
        ? provinces.find((p) => p.slug === provinceFilter) || null
        : null;
    setSelectedSlug('__new__');
    setForm(createEmptyForm(presetProvince));
    setStatusMsg({ type: '', text: '' });
  };

  const handleProvinceChange = (newSlug) => {
    const prov = provinces.find((p) => p.slug === newSlug);
    setForm((prev) => {
      if (!prov) {
        return { ...prev, provinceSlug: '', provinceName: '' };
      }
      const isCreating = selectedSlug === '__new__';

      return {
        ...prev,
        provinceSlug: prov.slug,
        provinceName: prov.name,
        provinceCode: prov.code || prev.provinceCode,
        region: prov.region || prev.region,
        culturalRegion: prov.culturalRegion || prev.culturalRegion,
        ...(isCreating
          ? {
              location: prev.location && prev.location !== prev.provinceName ? prev.location : prov.name,
              coordinates: prov.coordinates || prev.coordinates,
              mapPosition: prov.mapPosition
                ? { x: prov.mapPosition.x ?? 50, y: prov.mapPosition.y ?? 50 }
                : prev.mapPosition,
              soundscapeType: prov.soundscapeType || prev.soundscapeType,
              bestSeason: prov.bestSeason || prev.bestSeason,
            }
          : {}),
      };
    });
  };

  const updateField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === 'name' && selectedSlug === '__new__') {
        next.slug = slugifyVietnamese(value);
      }
      return next;
    });
  };

  const toggleMonth = (monthNum) => {
    setForm((prev) => {
      const exists = prev.bestMonths.includes(monthNum);
      const nextMonths = exists
        ? prev.bestMonths.filter((m) => m !== monthNum)
        : [...prev.bestMonths, monthNum].sort((a, b) => a - b);
      return { ...prev, bestMonths: nextMonths };
    });
  };

  const toggleMood = (mood) => {
    setForm((prev) => {
      const exists = prev.moods.includes(mood);
      const nextMoods = exists
        ? prev.moods.filter((m) => m !== mood)
        : [...prev.moods, mood];
      return { ...prev, moods: nextMoods };
    });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.provinceSlug) {
      showStatus('error', 'Vui lòng chọn Tỉnh/Thành trực thuộc (provinceSlug) trước khi lưu.');
      return;
    }

    setSaving(true);
    try {
      const parentProvince = provinces.find((p) => p.slug === form.provinceSlug);
      const payload = {
        slug: form.slug.trim() || slugifyVietnamese(form.name),
        name: form.name.trim(),
        provinceSlug: form.provinceSlug.trim(),
        provinceName: (form.provinceName || parentProvince?.name || '').trim(),
        category: form.category || 'Di sản',
        location: form.location.trim(),
        region: form.region,
        provinceCode: (form.provinceCode || parentProvince?.code || '').trim(),
        culturalRegion: form.culturalRegion || parentProvince?.culturalRegion || 'mien-trung',
        isFeatured: Boolean(form.isFeatured),
        coordinates: form.coordinates.trim(),
        mapPosition: {
          x: Number(form.mapPosition.x) || 50,
          y: Number(form.mapPosition.y) || 50,
        },
        accentColor: form.accentColor,
        bestSeason: form.bestSeason.trim(),
        bestMonths: form.bestMonths,
        moods: form.moods,
        soundscapeType: form.soundscapeType,
        heroImage: form.heroImage.trim(),
        dayImage: form.dayImage.trim() || form.heroImage.trim(),
        nightImage: form.nightImage.trim() || form.heroImage.trim(),
        imageStatus: form.heroImage.trim()
          ? form.imageStatus || (form.isFeatured ? 'verified' : 'pending_review')
          : 'missing',
        imageSourceNote: (form.imageSourceNote || '').trim(),
        quote: form.quote.trim(),
        summary: form.summary.trim(),
        story: form.story.map((s) => s.trim()).filter(Boolean),
        gallery: form.gallery
          .map((g) => ({
            url: g.url.trim(),
            caption: g.caption.trim(),
            cameraSpec: (g.cameraSpec || '').trim(),
            credit: (g.credit || '').trim(),
          }))
          .filter((g) => g.url && g.caption),
        localTips: form.localTips
          .map((t) => ({
            title: t.title.trim(),
            detail: t.detail.trim(),
          }))
          .filter((t) => t.title && t.detail),
        landmarks: Array.isArray(form.landmarks) ? form.landmarks : [],
        signatureExperience: (form.signatureExperience || '').trim(),
        goldenMoment: {
          time: (form.goldenMoment?.time || '').trim(),
          title: (form.goldenMoment?.title || '').trim(),
          description: (form.goldenMoment?.title || form.goldenMoment?.description || '').trim(),
          climateNote: (form.goldenMoment?.climateNote || '').trim(),
        },
        threeExperiences: {
          scenery: (form.threeExperiences?.scenery || '').trim(),
          culture: (form.threeExperiences?.culture || '').trim(),
          cuisine: (form.threeExperiences?.cuisine || '').trim(),
        },
        nearbyDestinations: Array.isArray(form.nearbyDestinations) ? form.nearbyDestinations : [],
      };

      let saved;
      if (selectedSlug === '__new__' || !form._id) {
        saved = await createDestination(payload, pin);
        showStatus('success', `Đã thêm địa danh "${saved.name}" thành công.`);
      } else {
        saved = await updateDestination(form._id, payload, pin);
        showStatus('success', `Đã cập nhật hồ sơ "${saved.name}".`);
      }

      await refreshDestinations();
      setSelectedSlug(saved.slug);
      setForm(mapDestinationToForm(saved));
    } catch (err) {
      if (err.status === 401) {
        handleLogout();
        setAuthError('Phiên mã PIN đã hết hạn hoặc không hợp lệ.');
      } else {
        showStatus('error', err.message || 'Không thể lưu địa danh.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!form._id || selectedSlug === '__new__') return;
    const confirmed = window.confirm(
      `Bạn chắc chắn muốn xóa hồ sơ "${form.name}"? Hành động này không thể hoàn tác.`
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      await deleteDestination(form._id, pin);
      showStatus('success', `Đã xóa địa danh "${form.name}".`);
      await refreshDestinations();
      setSelectedSlug('__new__');
      setForm(createEmptyForm());
    } catch (err) {
      showStatus('error', err.message || 'Xóa địa danh thất bại.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportJson = () => {
    const cleanData = destinations.map(({ _id, __v, createdAt, updatedAt, ...rest }) => rest);
    const blob = new Blob([JSON.stringify(cleanData, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `vietnam-destinations-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showStatus('success', `Đã xuất bản sao lưu ${cleanData.length} địa danh (.json).`);
  };

  const handleImportFile = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed) ? parsed : parsed?.destinations;
      if (!Array.isArray(list) || list.length === 0) {
        showStatus('error', 'Tệp JSON phải chứa một mảng địa danh hợp lệ.');
        return;
      }
      const result = await importDestinations(list, pin, 'upsert');
      await refreshDestinations();
      showStatus('success', result.message || `Đã nhập ${list.length} địa danh thành công.`);
    } catch (err) {
      showStatus('error', err.message || 'Lỗi đọc hoặc nhập tệp JSON.');
    }
  };

  // PIN GATE SCREEN
  if (!authenticated) {
    return (
      <CurtainTransition>
        <div className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 pt-20 pb-12">
          <div className="border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8">
            <div className="mb-6 flex h-11 w-11 items-center justify-center border border-[var(--border-hairline)] text-[var(--accent)]">
              <Lock className="h-5 w-5" strokeWidth={1.5} />
            </div>

            <p className="text-xs text-[var(--text-muted)]">Phòng biên tập · Trạm Du Hành</p>
            <h1 className="font-editorial mt-1 text-3xl font-medium text-[var(--text-primary)]">
              Xác thực mã PIN quản trị
            </h1>
            <p className="mt-2 text-xs leading-relaxed text-[var(--text-secondary)]">
              Mọi thao tác thêm, chỉnh sửa, xóa và nhập dữ liệu đều được bảo vệ phía máy chủ bằng
              header <code className="text-[var(--text-primary)]">x-admin-pin</code>.
            </p>

            <form onSubmit={handleLogin} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="admin-pin-input"
                  className="mb-1.5 block text-xs text-[var(--text-secondary)]"
                >
                  Mã PIN biên tập
                </label>
                <input
                  id="admin-pin-input"
                  type="password"
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Nhập mã PIN (mặc định 2026)"
                  required
                  className="min-h-[44px] w-full border border-[var(--border-strong)] bg-[var(--bg-canvas)] px-3.5 text-sm text-[var(--text-primary)] focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {authError && (
                <p className="border-l-2 border-[#8C3B2B] pl-3 text-xs text-[#E07A5F]">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                disabled={authBusy}
                className="flex min-h-[46px] w-full items-center justify-center bg-[var(--accent)] px-5 text-sm font-medium text-[#0B0A09] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                {authBusy ? 'Đang xác thực...' : 'Mở khóa phòng biên tập'}
              </button>
            </form>
          </div>
        </div>
      </CurtainTransition>
    );
  }

  return (
    <CurtainTransition>
      <div className="mx-auto min-h-screen max-w-7xl px-6 pt-28 pb-24 md:px-12">
        {/* Top Toolbar */}
        <div className="flex flex-col justify-between gap-4 border-b border-[var(--border-hairline)] pb-6 lg:flex-row lg:items-end">
          <div>
            <p className="label-mono text-[#C9A66B]">TRẠM DU HÀNH // EDITORIAL STUDIO</p>
            <h1 className="font-editorial mt-2 text-3xl font-normal text-[var(--text-primary)] sm:text-4xl">
              Hồ sơ Địa danh Việt Nam
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleCreateNew}
              className="inline-flex min-h-[44px] items-center gap-2 bg-[var(--accent)] px-4 text-xs font-medium text-[#0B0A09] transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" strokeWidth={1.5} />
              <span>Thêm địa danh mới</span>
            </button>

            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              <Download className="h-4 w-4" strokeWidth={1.5} />
              <span>Xuất JSON</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 border border-[var(--border-strong)] px-4 text-xs font-medium text-[var(--text-primary)] transition-colors hover:border-[var(--accent)]"
            >
              <Upload className="h-4 w-4" strokeWidth={1.5} />
              <span>Nhập JSON</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImportFile}
              className="hidden"
            />

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] items-center gap-1.5 border border-[var(--border-hairline)] px-3.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
              <span>Khóa phiên</span>
            </button>
          </div>
        </div>

        {/* Offline/fallback warning: edits need the live API */}
        {isFallback && (
          <div className="mt-5 border-l-2 border-[var(--accent)] bg-[var(--bg-surface)] px-4 py-3 text-xs text-[var(--text-secondary)]">
            Đang hiển thị dữ liệu dự phòng cục bộ vì chưa kết nối được API ({API_BASE_URL}). Thêm,
            sửa, xóa sẽ chỉ hoạt động khi máy chủ phản hồi — hãy kiểm tra server rồi tải lại trang.
          </div>
        )}

        {/* Status banner */}
        {statusMsg.text && (
          <div
            className={`mt-5 flex items-center gap-2 border px-4 py-3 text-xs ${
              statusMsg.type === 'error'
                ? 'border-[#8C3B2B] bg-[#8C3B2B]/15 text-[#E07A5F]'
                : 'border-[var(--accent)]/40 bg-[var(--bg-surface)] text-[var(--text-primary)]'
            }`}
          >
            {statusMsg.type === 'success' && <Check className="h-4 w-4 text-[var(--accent)]" />}
            <span>{statusMsg.text}</span>
          </div>
        )}

        {/* Workspace Mode Tabs: Featured Dossiers vs Image Review vs 64-Region Image Vault */}
        <div
          role="tablist"
          aria-label="Khu vực quản trị"
          className="mt-6 flex flex-wrap items-center gap-2 border-b border-[var(--border-hairline)] pb-4"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'dossiers'}
            onClick={() => setActiveTab('dossiers')}
            className={`inline-flex min-h-[44px] items-center gap-2 border px-4 text-xs tracking-[0.12em] uppercase transition-colors ${
              activeTab === 'dossiers'
                ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[#C9A66B] hover:text-[#EDE8DF]'
            }`}
          >
            <Layers className="h-4 w-4" strokeWidth={1.5} />
            <span>Hồ sơ Chi tiết ({destinations.length})</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'imageReview'}
            onClick={() => setActiveTab('imageReview')}
            className={`inline-flex min-h-[44px] items-center gap-2 border px-4 text-xs tracking-[0.12em] uppercase transition-colors ${
              activeTab === 'imageReview'
                ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[#C9A66B] hover:text-[#EDE8DF]'
            }`}
          >
            <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
            <span>Kiểm duyệt ảnh</span>
            {imageNeedsAttentionCount > 0 && (
              <span
                className={`tabular-meta px-1.5 py-0.5 text-[10px] ${
                  activeTab === 'imageReview'
                    ? 'bg-[#0B0A09]/20 text-[#0B0A09]'
                    : 'bg-[#8C3B2B]/35 text-[#E07A5F]'
                }`}
              >
                {imageNeedsAttentionCount}
              </span>
            )}
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'images64'}
            onClick={() => setActiveTab('images64')}
            className={`inline-flex min-h-[44px] items-center gap-2 border px-4 text-xs tracking-[0.12em] uppercase transition-colors ${
              activeTab === 'images64'
                ? 'border-[#C9A66B] bg-[#C9A66B] font-medium text-[#0B0A09]'
                : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[#C9A66B] hover:text-[#EDE8DF]'
            }`}
          >
            <Images className="h-4 w-4" strokeWidth={1.5} />
            <span>Kho ảnh 64 Vùng Miền</span>
          </button>
        </div>

        {activeTab === 'imageReview' ? (
          <ImageReviewTab
            destinations={destinations}
            provinces={provinces}
            pin={pin}
            coverCacheMap={coverCacheMap}
            onCoverUpdated={handleCoverUpdated}
            onRefresh={refreshDestinations}
            onStatus={showStatus}
            onAuthExpired={() => {
              handleLogout();
              setAuthError('Phiên mã PIN đã hết hạn hoặc không hợp lệ.');
            }}
          />
        ) : activeTab === 'images64' ? (
          <RegionImagesVault onStatus={showStatus} />
        ) : (
          <>
        {/* Existing destination strip selector (2-Tier: filter by 64 Provinces + Featured + Search) */}
        <div className="mt-6 space-y-3 border-b border-[var(--border-hairline)] pb-6">
          <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { id: 'all', label: `Tất cả (${destinations.length})` },
                { id: 'featured', label: `Chuyên sâu (${featuredCount})` },
                { id: 'regional', label: `Điểm tiêu biểu (${destinations.length - featuredCount})` },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setListFilter(opt.id)}
                  className={`min-h-[38px] border px-3 text-xs transition-colors ${
                    listFilter === opt.id
                      ? 'border-[#C9A66B] bg-[#161412] text-[#C9A66B]'
                      : 'border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[#EDE8DF]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <select
                value={provinceFilter}
                onChange={(e) => setProvinceFilter(e.target.value)}
                aria-label="Lọc danh sách theo Tỉnh/Thành"
                className="min-h-[38px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none sm:w-64"
              >
                <option value="all">Tất cả 64 Tỉnh/Thành ({destinations.length})</option>
                {provinces.map((prov) => (
                  <option key={prov.slug} value={prov.slug}>
                    {prov.code} — {prov.name} ({provinceCountMap.get(prov.slug) || 0})
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-60">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#C9A66B]/70"
                  strokeWidth={1.5}
                />
                <input
                  type="text"
                  value={listQuery}
                  onChange={(e) => setListQuery(e.target.value)}
                  placeholder="Tìm tên điểm đến / tỉnh..."
                  className="min-h-[38px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] pr-8 pl-9 text-xs text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
                />
                {listQuery && (
                  <button
                    type="button"
                    onClick={() => setListQuery('')}
                    aria-label="Xóa lọc"
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-[var(--text-muted)] hover:text-[#EDE8DF]"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          <div
            data-lenis-prevent
            className="noir-thin-scroll flex max-h-[212px] flex-wrap gap-2 overflow-y-auto pr-2"
          >
            {filteredAdminDestinations.map((dest) => {
              const active = selectedSlug === dest.slug;
              const parentProv = provinceBySlug.get(dest.provinceSlug);
              const isProvCover = Boolean(
                parentProv && parentProv.coverDestinationSlug === dest.slug
              );
              const hasPhoto = Boolean(String(dest.heroImage || '').trim());
              const canPinCover = hasPhoto && Boolean(dest.provinceSlug);

              return (
                <div
                  key={dest.slug}
                  className={`flex min-h-[40px] items-stretch border transition-colors ${
                    active
                      ? 'border-[var(--accent)] bg-[var(--bg-surface)] text-[var(--text-primary)]'
                      : 'border-[var(--border-hairline)] text-[var(--text-secondary)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => handleSelectExisting(dest)}
                    className={`flex items-center gap-2 px-3 py-1.5 text-xs ${
                      active ? 'font-medium text-[var(--text-primary)]' : ''
                    }`}
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: dest.isFeatured ? '#C9A66B' : dest.accentColor }}
                    />
                    <span>{dest.name}</span>
                    {dest.provinceName && (
                      <span className="text-[10px] text-[var(--text-muted)]">
                        · {dest.provinceName}
                      </span>
                    )}
                    {dest.isFeatured && (
                      <span className="bg-[#C9A66B]/20 px-1.5 py-0.5 text-[9px] tracking-[0.08em] text-[#C9A66B] uppercase">
                        Chuyên sâu
                      </span>
                    )}
                    {isProvCover && (
                      <span className="inline-flex items-center gap-0.5 bg-[#C9A66B] px-1.5 py-0.5 text-[9px] font-medium tracking-[0.04em] text-[#0B0A09] uppercase">
                        ★ Ảnh bìa tỉnh
                      </span>
                    )}
                  </button>

                  {canPinCover && !isProvCover && (
                    <button
                      type="button"
                      onClick={() => handleSetDestinationAsProvinceCover(dest)}
                      disabled={Boolean(settingCoverSlug)}
                      title={`Đặt "${dest.name}" làm ảnh bìa tỉnh ${dest.provinceName || ''}`}
                      className="inline-flex items-center gap-1 border-l border-[var(--border-hairline)] px-2.5 text-[10px] text-[#C9A66B] transition-colors hover:bg-[#C9A66B] hover:text-[#0B0A09] disabled:opacity-45"
                    >
                      <Star className="h-3 w-3 shrink-0" strokeWidth={1.6} />
                      <span className="hidden sm:inline">
                        {settingCoverSlug === dest.slug ? 'Đang đặt...' : 'Đặt làm ảnh bìa tỉnh'}
                      </span>
                    </button>
                  )}
                </div>
              );
            })}
            {filteredAdminDestinations.length === 0 && (
              <p className="py-3 text-xs text-[var(--text-muted)]">
                Không có địa danh trùng khớp bộ lọc hiện tại.
              </p>
            )}
          </div>
        </div>

        {/* Province AI Cover Studio Panel for the filtered or currently edited province */}
        {activeCoverProvince && (
          <div className="mt-6">
            <ProvinceCoverPanel
              province={activeCoverProvince}
              pin={pin}
              coverCacheTs={coverCacheMap[activeCoverProvince.slug] || 0}
              onCoverUpdated={handleCoverUpdated}
              onStatus={showStatus}
              onAuthExpired={() => {
                handleLogout();
                setAuthError('Phiên mã PIN đã hết hạn hoặc không hợp lệ.');
              }}
            />
          </div>
        )}

        {/* SPLIT-SCREEN WORKSPACE: Editor Form (Left 7 cols) + Live Card Preview (Right 5 cols) */}
        <div className="mt-8 grid grid-cols-1 items-start gap-10 xl:grid-cols-12">
          {/* EDITOR FORM */}
          <form onSubmit={handleSave} className="space-y-8 xl:col-span-7">
            {/* 1. Core identity & 2-Tier Province Relationship */}
            <fieldset className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
              <legend className="px-2 text-xs font-medium text-[var(--text-primary)]">
                Thông tin cơ bản & Liên kết Tỉnh/Thành (1–Nhiều)
              </legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-medium text-[#C9A66B]">
                    Thuộc Tỉnh/Thành (provinceSlug) *
                  </label>
                  <select
                    required
                    value={form.provinceSlug}
                    onChange={(e) => handleProvinceChange(e.target.value)}
                    className="min-h-[44px] w-full border border-[#C9A66B]/50 bg-[var(--bg-canvas)] px-3 text-sm text-[#EDE8DF] focus:border-[#C9A66B] focus:outline-none"
                  >
                    <option value="">-- Chọn 1 trong 64 Tỉnh/Thành & Biển đảo --</option>
                    {provinces.map((prov) => (
                      <option key={prov.slug} value={prov.slug}>
                        {prov.code} — {prov.name} ({prov.slug})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Phân loại (category) *
                  </label>
                  <select
                    required
                    value={form.category}
                    onChange={(e) => updateField('category', e.target.value)}
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  >
                    {CATEGORY_OPTIONS.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Tên địa danh *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => updateField('name', e.target.value)}
                    placeholder="Vd: Ao Bà Om"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Slug URL *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.slug}
                    onChange={(e) => updateField('slug', e.target.value)}
                    placeholder="vd: ao-ba-om-tra-vinh"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Vị trí hành chính *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => updateField('location', e.target.value)}
                    placeholder="Vd: Phường 8, Thành phố Trà Vinh"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Vùng miền *
                  </label>
                  <select
                    value={form.region}
                    onChange={(e) => updateField('region', e.target.value)}
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  >
                    {REGION_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        Miền {r}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Mã vùng 64 (provinceCode, vd: 54/64)
                  </label>
                  <input
                    type="text"
                    value={form.provinceCode}
                    onChange={(e) => updateField('provinceCode', e.target.value)}
                    placeholder="54/64"
                    className="tabular-meta min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Vùng văn hóa – địa lý (7 vùng)
                  </label>
                  <select
                    value={form.culturalRegion}
                    onChange={(e) => updateField('culturalRegion', e.target.value)}
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  >
                    {CULTURAL_REGION_LIST.map((cr) => (
                      <option key={cr.id} value={cr.id}>
                        {cr.labelVi}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center gap-3 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={Boolean(form.isFeatured)}
                  onChange={(e) => updateField('isFeatured', e.target.checked)}
                  className="h-4 w-4 accent-[#C9A66B]"
                />
                <span>
                  Gắn nhãn <strong className="font-medium text-[#C9A66B]">Hồ sơ chuyên sâu (isFeatured)</strong> — ưu tiên xuất hiện trên Hero &amp; Tuyển tập mặc định Trang Chủ
                </span>
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Tọa độ GPS *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.coordinates}
                    onChange={(e) => updateField('coordinates', e.target.value)}
                    placeholder='9°55&#39;27"N 106°18&#39;12"E'
                    className="tabular-meta min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Âm thanh môi trường (Web Audio)
                  </label>
                  <select
                    value={form.soundscapeType}
                    onChange={(e) => updateField('soundscapeType', e.target.value)}
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  >
                    {Object.entries(SOUNDSCAPE_LABELS).map(([key, info]) => (
                      <option key={key} value={key}>
                        {info.label} ({key})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Dynamic Accent Color */}
              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                  Màu nhấn bản sắc (accentColor)
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    type="color"
                    value={form.accentColor}
                    onChange={(e) => updateField('accentColor', e.target.value)}
                    className="h-11 w-14 cursor-pointer border border-[var(--border-hairline)] bg-transparent p-1"
                  />
                  <input
                    type="text"
                    value={form.accentColor}
                    onChange={(e) => updateField('accentColor', e.target.value)}
                    className="min-h-[44px] w-28 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 font-mono text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                  <div className="flex items-center gap-1.5">
                    {CURATED_SWATCHES.map((swatch) => (
                      <button
                        key={swatch}
                        type="button"
                        onClick={() => updateField('accentColor', swatch)}
                        aria-label={`Chọn sắc độ ${swatch}`}
                        className="h-7 w-7 border border-[var(--border-gold)] transition-transform hover:scale-110"
                        style={{ backgroundColor: swatch }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </fieldset>

            {/* 2. Season, Months, Moods & Map Position Picker */}
            <fieldset className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
              <legend className="px-2 text-xs font-medium text-[var(--text-primary)]">
                Mùa đẹp, Cảm xúc & Tọa độ bản đồ SVG
              </legend>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                  Mô tả mùa đẹp nhất *
                </label>
                <input
                  type="text"
                  required
                  value={form.bestSeason}
                  onChange={(e) => updateField('bestSeason', e.target.value)}
                  className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <span className="mb-2 block text-xs text-[var(--text-secondary)]">
                  Tháng đẹp trong năm (bestMonths)
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {MONTH_LABELS.map((m) => {
                    const active = form.bestMonths.includes(m.num);
                    return (
                      <button
                        key={m.num}
                        type="button"
                        onClick={() => toggleMonth(m.num)}
                        className={`tabular-meta h-10 min-w-[44px] border text-xs transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--accent)] font-medium text-[#0B0A09]'
                            : 'border-[var(--border-hairline)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {m.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <span className="mb-2 block text-xs text-[var(--text-secondary)]">
                  Nhóm cảm xúc (moods)
                </span>
                <div className="flex flex-wrap gap-2">
                  {MOOD_OPTIONS.map((mood) => {
                    const active = form.moods.includes(mood);
                    return (
                      <button
                        key={mood}
                        type="button"
                        onClick={() => toggleMood(mood)}
                        className={`min-h-[40px] border px-3 text-xs transition-colors ${
                          active
                            ? 'border-[var(--accent)] bg-[var(--bg-surface)] font-medium text-[var(--text-primary)]'
                            : 'border-[var(--border-hairline)] text-[var(--text-muted)]'
                        }`}
                      >
                        {mood}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive SVG map coordinate picker */}
              <div className="grid grid-cols-1 items-center gap-6 border-t border-[var(--border-hairline)] pt-5 md:grid-cols-12">
                <div className="space-y-3 md:col-span-5">
                  <p className="text-xs font-medium text-[var(--text-primary)]">
                    Vị trí chấm trên bản đồ SVG (0–100)
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    Bấm trực tiếp lên bản đồ bên cạnh hoặc nhập tọa độ X, Y.
                  </p>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-muted)]">X</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={form.mapPosition.x}
                        onChange={(e) =>
                          updateField('mapPosition', {
                            ...form.mapPosition,
                            x: Number(e.target.value),
                          })
                        }
                        className="tabular-meta min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-[var(--text-muted)]">Y</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        step="0.1"
                        value={form.mapPosition.y}
                        onChange={(e) =>
                          updateField('mapPosition', {
                            ...form.mapPosition,
                            y: Number(e.target.value),
                          })
                        }
                        className="tabular-meta min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
                      />
                    </div>
                  </div>
                </div>
                <div className="md:col-span-7">
                  <VietnamAtlas
                    destinations={destinations}
                    pickerMode
                    pickedPosition={form.mapPosition}
                    onPickPosition={(pos) => updateField('mapPosition', pos)}
                    className="max-w-[260px]"
                  />
                </div>
              </div>
            </fieldset>

            {/* 3. Images & Editorial Text */}
            <fieldset className="space-y-4 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
              <legend className="px-2 text-xs font-medium text-[var(--text-primary)]">
                Hình ảnh cục bộ & Nội dung kể chuyện
              </legend>

              <div className="flex flex-wrap items-center justify-between gap-2 border-l-2 border-[#C9A66B]/60 bg-[var(--bg-canvas)] px-3.5 py-2.5 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                <span>
                  Chỉ sử dụng ảnh đúng thực tế địa danh trong{' '}
                  <code className="text-[#C9A66B]">/images/...</code> hoặc{' '}
                  <code className="text-[#C9A66B]">/images/regions/...</code>. Nếu chưa có ảnh chuẩn,
                  để trống (hệ thống sẽ hiển thị khung Noir Heritage chờ biên tập).
                </span>
                <button
                  type="button"
                  onClick={() => setActiveTab('imageReview')}
                  className="shrink-0 border border-[#C9A66B]/60 px-2.5 py-1 text-[10.5px] text-[#C9A66B] transition-colors hover:bg-[#C9A66B] hover:text-[#0B0A09]"
                >
                  Mở tab Kiểm duyệt &amp; Tải ảnh
                </button>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Ảnh chính (heroImage)
                  </label>
                  <input
                    type="text"
                    value={form.heroImage}
                    onChange={(e) => updateField('heroImage', e.target.value)}
                    placeholder="Để trống nếu chưa có ảnh chuẩn"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Ảnh ban ngày (dayImage)
                  </label>
                  <input
                    type="text"
                    value={form.dayImage}
                    onChange={(e) => updateField('dayImage', e.target.value)}
                    placeholder="Tùy chọn"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Ảnh về đêm (nightImage)
                  </label>
                  <input
                    type="text"
                    value={form.nightImage}
                    onChange={(e) => updateField('nightImage', e.target.value)}
                    placeholder="Tùy chọn"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Trạng thái kiểm duyệt ảnh
                  </label>
                  <select
                    value={form.heroImage.trim() ? form.imageStatus || 'pending_review' : 'missing'}
                    onChange={(e) => updateField('imageStatus', e.target.value)}
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs text-[#EDE8DF] focus:border-[var(--accent)] focus:outline-none"
                  >
                    <option value="verified">Đã chuẩn xác (verified)</option>
                    <option value="pending_review">Chờ duyệt (pending_review)</option>
                    <option value="missing">Thiếu ảnh (missing)</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Nguồn gốc ảnh (imageSourceNote)
                  </label>
                  <input
                    type="text"
                    value={form.imageSourceNote}
                    onChange={(e) => updateField('imageSourceNote', e.target.value)}
                    placeholder="Vd: Wikipedia (vi): Chùa Thiên Mụ hoặc Ảnh tải lên trực tiếp"
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-xs focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                  Trích dẫn điện ảnh (in lên Bưu thiếp số) *
                </label>
                <input
                  type="text"
                  required
                  value={form.quote}
                  onChange={(e) => updateField('quote', e.target.value)}
                  className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                  Tóm tắt ngắn (summary) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.summary}
                  onChange={(e) => updateField('summary', e.target.value)}
                  className="w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              {/* Story paragraphs */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Các đoạn văn kể chuyện ({form.story.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => updateField('story', [...form.story, ''])}
                    className="text-xs text-[var(--accent)] hover:underline"
                  >
                    + Thêm đoạn
                  </button>
                </div>
                {form.story.map((para, idx) => (
                  <div key={idx} className="flex gap-2">
                    <textarea
                      rows={3}
                      value={para}
                      onChange={(e) => {
                        const next = [...form.story];
                        next[idx] = e.target.value;
                        updateField('story', next);
                      }}
                      placeholder={`Đoạn ${idx + 1}...`}
                      className="flex-1 border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                    />
                    {form.story.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'story',
                            form.story.filter((_, i) => i !== idx)
                          )
                        }
                        aria-label="Xóa đoạn văn"
                        className="flex h-11 w-11 shrink-0 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[#8C3B2B] hover:text-[#E07A5F]"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </fieldset>

            {/* 3B. Noir Heritage Optional Metadata: Golden Moment & 3 Experiences */}
            <fieldset className="space-y-5 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
              <legend className="px-2 text-xs font-medium text-[var(--text-primary)]">
                Khoảnh khắc Vàng &amp; 3 Trải nghiệm Tinh túy (tùy chọn)
              </legend>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Khung giờ vàng (goldenMoment.time)
                  </label>
                  <input
                    type="text"
                    value={form.goldenMoment.time}
                    onChange={(e) =>
                      updateField('goldenMoment', { ...form.goldenMoment, time: e.target.value })
                    }
                    placeholder="17:15 – 18:10"
                    className="tabular-meta min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    Tên khoảnh khắc (goldenMoment.title)
                  </label>
                  <input
                    type="text"
                    value={form.goldenMoment.title}
                    onChange={(e) =>
                      updateField('goldenMoment', { ...form.goldenMoment, title: e.target.value })
                    }
                    placeholder="Chạng vạng rọi qua tán cổ thụ..."
                    className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                  Ghi chú khí hậu (goldenMoment.climateNote)
                </label>
                <input
                  type="text"
                  value={form.goldenMoment.climateNote}
                  onChange={(e) =>
                    updateField('goldenMoment', {
                      ...form.goldenMoment,
                      climateNote: e.target.value,
                    })
                  }
                  placeholder="Gió biển dịu mát, ít mưa từ tháng 11 đến tháng 3..."
                  className="min-h-[44px] w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[var(--border-hairline)] pt-4">
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    01 · Không gian &amp; Cảnh sắc (threeExperiences.scenery)
                  </label>
                  <textarea
                    rows={2}
                    value={form.threeExperiences.scenery}
                    onChange={(e) =>
                      updateField('threeExperiences', {
                        ...form.threeExperiences,
                        scenery: e.target.value,
                      })
                    }
                    className="w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    02 · Nhịp sống &amp; Văn hóa (threeExperiences.culture)
                  </label>
                  <textarea
                    rows={2}
                    value={form.threeExperiences.culture}
                    onChange={(e) =>
                      updateField('threeExperiences', {
                        ...form.threeExperiences,
                        culture: e.target.value,
                      })
                    }
                    className="w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs text-[var(--text-secondary)]">
                    03 · Hương vị Vùng miền (threeExperiences.cuisine)
                  </label>
                  <textarea
                    rows={2}
                    value={form.threeExperiences.cuisine}
                    onChange={(e) =>
                      updateField('threeExperiences', {
                        ...form.threeExperiences,
                        cuisine: e.target.value,
                      })
                    }
                    className="w-full border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>
            </fieldset>

            {/* 4. Gallery & Local Tips */}
            <fieldset className="space-y-6 border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6">
              <legend className="px-2 text-xs font-medium text-[var(--text-primary)]">
                Thư viện ảnh & Kinh nghiệm bản địa
              </legend>

              {/* Gallery editor */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Thư viện ảnh EXIF ({form.gallery.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField('gallery', [
                        ...form.gallery,
                        { url: '', caption: '', cameraSpec: '' },
                      ])
                    }
                    className="text-xs text-[var(--accent)] hover:underline"
                  >
                    + Thêm ảnh
                  </button>
                </div>
                {form.gallery.map((g, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 border border-[var(--border-hairline)] p-3 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      placeholder="URL ảnh"
                      value={g.url}
                      onChange={(e) => {
                        const next = [...form.gallery];
                        next[idx] = { ...next[idx], url: e.target.value };
                        updateField('gallery', next);
                      }}
                      className="min-h-[40px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs sm:col-span-4"
                    />
                    <input
                      type="text"
                      placeholder="Chú thích ảnh"
                      value={g.caption}
                      onChange={(e) => {
                        const next = [...form.gallery];
                        next[idx] = { ...next[idx], caption: e.target.value };
                        updateField('gallery', next);
                      }}
                      className="min-h-[40px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs sm:col-span-4"
                    />
                    <input
                      type="text"
                      placeholder="Thông số ống kính (24mm f/2.8)"
                      value={g.cameraSpec}
                      onChange={(e) => {
                        const next = [...form.gallery];
                        next[idx] = { ...next[idx], cameraSpec: e.target.value };
                        updateField('gallery', next);
                      }}
                      className="min-h-[40px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs sm:col-span-3"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'gallery',
                          form.gallery.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Xóa ảnh khỏi thư viện"
                      className="flex h-10 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[#8C3B2B] hover:text-[#E07A5F] sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>

              {/* Local tips editor */}
              <div className="space-y-3 border-t border-[var(--border-hairline)] pt-5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-primary)]">
                    Kinh nghiệm bản địa ({form.localTips.length})
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateField('localTips', [...form.localTips, { title: '', detail: '' }])
                    }
                    className="text-xs text-[var(--accent)] hover:underline"
                  >
                    + Thêm lưu ý
                  </button>
                </div>
                {form.localTips.map((tip, idx) => (
                  <div
                    key={idx}
                    className="grid grid-cols-1 gap-2 border border-[var(--border-hairline)] p-3 sm:grid-cols-12"
                  >
                    <input
                      type="text"
                      placeholder="Tiêu đề lưu ý"
                      value={tip.title}
                      onChange={(e) => {
                        const next = [...form.localTips];
                        next[idx] = { ...next[idx], title: e.target.value };
                        updateField('localTips', next);
                      }}
                      className="min-h-[40px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs sm:col-span-4"
                    />
                    <input
                      type="text"
                      placeholder="Nội dung chi tiết..."
                      value={tip.detail}
                      onChange={(e) => {
                        const next = [...form.localTips];
                        next[idx] = { ...next[idx], detail: e.target.value };
                        updateField('localTips', next);
                      }}
                      className="min-h-[40px] border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-2.5 text-xs sm:col-span-7"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateField(
                          'localTips',
                          form.localTips.filter((_, i) => i !== idx)
                        )
                      }
                      aria-label="Xóa lưu ý"
                      className="flex h-10 items-center justify-center border border-[var(--border-hairline)] text-[var(--text-muted)] hover:border-[#8C3B2B] hover:text-[#E07A5F] sm:col-span-1"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                    </button>
                  </div>
                ))}
              </div>
            </fieldset>

            {/* Submit & Delete Actions */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex min-h-[46px] items-center gap-2 bg-[var(--accent)] px-6 text-sm font-medium text-[#0B0A09] transition-opacity hover:opacity-90 disabled:opacity-50"
              >
                <Save className="h-4 w-4" strokeWidth={1.5} />
                <span>
                  {saving
                    ? 'Đang lưu hồ sơ...'
                    : selectedSlug === '__new__'
                      ? 'Tạo địa danh mới'
                      : 'Lưu thay đổi'}
                </span>
              </button>

              {selectedSlug !== '__new__' && form._id && (
                <button
                  type="button"
                  onClick={handleDelete}
                  disabled={deleting}
                  className="inline-flex min-h-[46px] items-center gap-2 border border-[#8C3B2B] px-5 text-xs font-medium text-[#E07A5F] transition-colors hover:bg-[#8C3B2B] hover:text-[#EDE8DF] disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                  <span>{deleting ? 'Đang xóa...' : 'Xóa địa danh này'}</span>
                </button>
              )}
            </div>
          </form>

          {/* LIVE CARD PREVIEW PANEL (Sticky on Desktop) */}
          <aside className="space-y-6 xl:sticky xl:top-28 xl:col-span-5">
            <div className="border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-5">
              <div className="mb-4 flex items-center justify-between border-b border-[var(--border-hairline)] pb-3">
                <div>
                  <p className="label-mono !text-[10px] text-[#C9A66B]">Xem trước thời gian thực</p>
                  <h2 className="font-editorial mt-1 text-2xl font-normal text-[var(--text-primary)]">
                    Live Museum Card
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[var(--text-muted)]">
                    {form.accentColor}
                  </span>
                  <span
                    className="h-5 w-5 border border-[var(--border-gold)]"
                    style={{ backgroundColor: form.accentColor }}
                  />
                </div>
              </div>

              <DestinationCard destination={form} previewOnly index={0} />

              {selectedSlug !== '__new__' && form.provinceSlug && String(form.heroImage || '').trim() && (
                <div className="mt-4">
                  {provinceBySlug.get(form.provinceSlug)?.coverDestinationSlug === form.slug ? (
                    <div className="flex min-h-[42px] items-center justify-center gap-2 border border-[#C9A66B] bg-[#C9A66B]/15 px-4 text-xs font-medium tracking-[0.08em] text-[#C9A66B] uppercase">
                      <Star className="h-3.5 w-3.5 fill-current" strokeWidth={1.6} />
                      <span>
                        ★ Ảnh bìa tỉnh {provinceBySlug.get(form.provinceSlug)?.name || form.provinceName}
                      </span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSetDestinationAsProvinceCover(form)}
                      disabled={Boolean(settingCoverSlug)}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 border border-[#C9A66B]/65 bg-[#0B0A09] px-4 text-xs font-medium tracking-[0.08em] text-[#C9A66B] uppercase transition-colors hover:bg-[#C9A66B] hover:text-[#0B0A09] disabled:opacity-50"
                    >
                      <Star className="h-3.5 w-3.5" strokeWidth={1.6} />
                      <span>
                        {settingCoverSlug === form.slug
                          ? 'Đang đặt làm ảnh bìa tỉnh...'
                          : `Đặt làm ảnh bìa tỉnh ${provinceBySlug.get(form.provinceSlug)?.name || form.provinceName}`}
                      </span>
                    </button>
                  )}
                </div>
              )}

              {/* Live Quote Preview Strip */}
              <div
                className="mt-5 border-l-2 bg-[var(--bg-elevated)] p-4"
                style={{ borderColor: form.accentColor }}
              >
                <p className="text-[11px] text-[var(--text-muted)]">
                  Trích dẫn trên Bưu thiếp số
                </p>
                <p className="font-editorial mt-1.5 text-lg text-[var(--text-primary)] italic">
                  “{form.quote || 'Câu trích dẫn điện ảnh sẽ hiển thị tại đây...'}”
                </p>
              </div>
            </div>
          </aside>
        </div>
          </>
        )}
      </div>
    </CurtainTransition>
  );
}
