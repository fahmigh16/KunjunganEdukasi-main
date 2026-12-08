import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

const SmoothScroll = () => {
  const lenisRef = useRef(null);
  const location = useLocation();

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
      allowNestedScroll: true,
      prevent: (node) => {
        if (!(node instanceof HTMLElement)) return false;
        const role = node.getAttribute('role');
        if (role === 'dialog' || role === 'alertdialog') return true;
        if (node.classList.contains('fixed') && node.classList.contains('inset-0')) return true;
        return false;
      },
    });

    lenisRef.current = lenis;
    window.__lenis = lenis;

    // Kunci scroll halaman belakang otomatis saat ada modal/dialog terbuka
    const syncModalScrollLock = () => {
      const hasOpenModal = Boolean(
        document.querySelector('[role="dialog"], [role="alertdialog"], .fixed.inset-0')
      );
      if (hasOpenModal) {
        lenis.stop();
        document.documentElement.style.overflow = 'hidden';
        document.body.style.overflow = 'hidden';
      } else {
        document.documentElement.style.overflow = '';
        document.body.style.overflow = '';
        lenis.start();
      }
    };

    const observer = new MutationObserver(syncModalScrollLock);
    observer.observe(document.body, { childList: true, subtree: true });
    syncModalScrollLock();

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      observer.disconnect();
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
      delete window.__lenis;
    };
  }, []);

  useEffect(() => {
    const lenis = lenisRef.current;
    if (location.hash) {
      const target = document.querySelector(location.hash);
      if (target) {
        if (lenis) {
          lenis.scrollTo(target, { offset: -72 });
        } else {
          target.scrollIntoView();
        }
      }
      return;
    }

    if (lenis) {
      lenis.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo(0, 0);
    }
  }, [location.pathname, location.hash]);

  return null;
};

export default SmoothScroll;
