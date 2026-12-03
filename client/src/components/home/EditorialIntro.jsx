import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useLanguage } from '../../context/LanguageContext';
import { useMotionCapability } from '../../hooks/useMotionCapability';
import { EASE_NOIR } from '../../utils/motion';
import SmartImage from '../SmartImage';
import SplitTextReveal from '../motion/SplitTextReveal';
import ThuyBaDivider from '../motifs/ThuyBaDivider';
import VerticalCoTuWatermark from '../motifs/VerticalCoTuWatermark';
import TrienSealStamp from '../motifs/TrienSealStamp';
import HoiVanCornerFrame from '../motifs/HoiVanCornerFrame';

// Section 2: Prologue & Wanderlust Reflection
// Separated by ThuyBaDivider, flanked by faint Vertical Cổ Tự watermarks, Triện seal stamp,
// Hồi văn corner frame on the 4:3 detail plate, 3:4 architectural plate, and slow dual parallax.
export default function EditorialIntro({ destinations = [] }) {
  const { t } = useLanguage();
  const { pinned } = useMotionCapability();
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start end', 'end start'],
  });

  const leftPhotoY = useTransform(scrollYProgress, [0, 1], [-22, 22]);
  const rightPhotoY = useTransform(scrollYProgress, [0, 1], [34, -34]);

  const verifiedFeatured = destinations.filter((d) => d.imageStatus === 'verified' && d.heroImage);
  const detailDest = verifiedFeatured[2] || verifiedFeatured[0] || null;
  const archDest = verifiedFeatured[5] || verifiedFeatured[3] || verifiedFeatured[0] || null;

  const detailSrc = detailDest?.gallery?.[1]?.url || '/images/co-do-hue-detail.jpg';
  const archSrc = archDest?.nightImage || archDest?.heroImage || '/images/pho-co-hoi-an-night.jpg';

  return (
    <section
      id="loi-tu-su"
      ref={sectionRef}
      className="relative bg-[#0B0A09] pt-10 pb-28 text-[#EDE8DF] md:pt-14 md:pb-40"
    >
      <ThuyBaDivider className="mb-20 md:mb-28" />

      {/* Subtle Vertical Cổ Tự watermarks on wide desktop margins (>= 1280px) */}
      <VerticalCoTuWatermark variant="sonHa" side="left" />
      <VerticalCoTuWatermark variant="vanHien" side="right" />

      <div className="mx-auto max-w-7xl px-6 md:px-12">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-12">
          {/* Left Column (5 cols): Narrative + Triện Seal + 4:3 Detail Study in Hồi Văn Frame */}
          <div className="space-y-12 lg:col-span-5">
            <div>
              <p className="label-mono mb-6 text-[#C9A66B]">{t.introEyebrow}</p>
              <SplitTextReveal
                as="h2"
                text={t.introTitle}
                className="font-editorial block font-normal leading-[1.15] tracking-[-0.02em] text-[#EDE8DF]"
                style={{ fontSize: 'clamp(2.5rem, 5vw, 4.4rem)' }}
              />
            </div>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 'some' }}
              transition={{ duration: 0.9, ease: EASE_NOIR }}
              className="space-y-6 text-base leading-[1.85] font-light text-[#968E82] sm:text-[17px]"
            >
              <p className="text-[#EDE8DF]/88">{t.introP1}</p>
              <div className="flex items-end justify-between gap-6">
                <p>{t.introP2}</p>
                <TrienSealStamp size={46} className="mb-1 opacity-85" />
              </div>
            </motion.div>

            {/* 4:3 Material Study framed by Hồi văn corners */}
            <motion.figure
              style={pinned ? { y: leftPhotoY } : undefined}
              className="pt-2 will-change-transform"
            >
              <HoiVanCornerFrame>
                <div className="border border-[var(--border-brass)] bg-[#161412]">
                  <SmartImage
                    src={detailSrc}
                    imageStatus="verified"
                    coordinates={detailDest?.coordinates || ''}
                    alt={detailDest?.name || t.introDetailCaption}
                    fallbackTitle={detailDest?.name || 'Di sản Việt Nam'}
                    aspectClass="aspect-[4/3]"
                  />
                </div>
              </HoiVanCornerFrame>
              <figcaption className="mt-3 flex items-center justify-between gap-4 px-2.5">
                <span className="label-mono !text-[10px] text-[#968E82]">
                  {detailDest?.name ? `${detailDest.name} — ${t.introDetailCaption}` : t.introDetailCaption}
                </span>
                {detailDest?.provinceCode && (
                  <span className="tabular-meta shrink-0 text-[10px] tracking-[0.16em] text-[#C9A66B]">
                    {detailDest.provinceCode}
                  </span>
                )}
              </figcaption>
            </motion.figure>
          </div>

          {/* Right Column (6 cols offset): Monumental 3:4 Architectural Plate */}
          <div className="lg:col-span-6 lg:col-start-7 lg:mt-20">
            <motion.figure
              style={pinned ? { y: rightPhotoY } : undefined}
              className="will-change-transform"
            >
              <div className="border border-[var(--border-brass)] bg-[#161412]">
                <SmartImage
                  src={archSrc}
                  imageStatus="verified"
                  coordinates={archDest?.coordinates || ''}
                  alt={archDest?.name || t.introArchCaption}
                  fallbackTitle={archDest?.name || 'Kiến trúc Di sản'}
                  aspectClass="aspect-[3/4]"
                />
              </div>
              <figcaption className="mt-4 flex items-center justify-between gap-4 border-t border-[var(--border-brass)] pt-3.5">
                <span className="label-mono !text-[10px] text-[#968E82]">
                  {archDest?.name ? `${archDest.name} — ${t.introArchCaption}` : t.introArchCaption}
                </span>
                <span className="tabular-meta text-[10px] tracking-[0.18em] text-[#C9A66B]">
                  {archDest?.provinceCode || '33/64'}
                </span>
              </figcaption>
            </motion.figure>
          </div>
        </div>
      </div>
    </section>
  );
}
