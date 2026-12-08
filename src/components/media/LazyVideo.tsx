import { useEffect, useRef, useState } from "react";

type Props = {
  src: string;
  poster: string;
  className?: string;
  /** true ise yalnızca 768px ve üzeri ekranlarda yüklenir (mobilde sadece poster görünür). */
  desktopOnly?: boolean;
};

/**
 * Sessiz, döngülü arka plan videosu. Video dosyası sayfa açılır açılmaz değil,
 * yalnızca ekrana yaklaştığında indirilir; veri tasarrufu modunda hiç indirilmez.
 * Böylece büyük video, sayfanın ilk açılış hızını etkilemez.
 */
export function LazyVideo({ src, poster, className, desktopOnly }: Props) {
  const ref = useRef<HTMLVideoElement>(null);
  const [active, setActive] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (desktopOnly && !window.matchMedia("(min-width: 768px)").matches) return;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    if (conn?.saveData) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setActive(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [desktopOnly]);

  useEffect(() => {
    if (active) ref.current?.play().catch(() => {});
  }, [active]);

  return (
    <video
      ref={ref}
      src={active ? src : undefined}
      poster={poster}
      muted
      loop
      playsInline
      preload="none"
      disablePictureInPicture
      disableRemotePlayback
      aria-hidden="true"
      className={className}
    />
  );
}
