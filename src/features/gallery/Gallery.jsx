"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import * as THREE from "three";
import Copy from "@/shared/ui/Copy/Copy";
import {
  buildCatalogGrid,
  CATALOG_LAYOUT,
  createImagePlane,
  DRAG_SENSITIVITY,
  MOBILE_BREAKPOINT,
} from "./catalog-scene";

import "./gallery.css";

const mobileGalleryPhotos = [
  {
    src: "/images/about.webp",
    alt: "Szczeniak odpoczywający na trawie",
    layout: "full-portrait",
  },
  {
    src: "/gallery/img1.webp",
    alt: "Husky na spacerze",
    layout: "wide",
  },
  {
    src: "/gallery/img4.webp",
    alt: "Husky odpoczywający na zewnątrz",
    layout: "half-wide",
  },
  {
    src: "/gallery/img5.webp",
    alt: "Zabawa na śniegu",
    layout: "half-wide",
  },
  {
    src: "/gallery/img6.webp",
    alt: "Husky wśród drzew",
    layout: "third-wide",
  },
  {
    src: "/gallery/img7.webp",
    alt: "Psy podczas wspólnego spaceru",
    layout: "third-wide",
  },
  {
    src: "/gallery/img8.webp",
    alt: "Husky na leśnej ścieżce",
    layout: "third-wide",
  },
  {
    src: "/gallery/img9.webp",
    alt: "Zbliżenie na husky",
    layout: "half-wide",
  },
  {
    src: "/gallery/img10.webp",
    alt: "Nasze husky zimą",
    layout: "half-wide",
  },
  {
    src: "/images/featured-1.webp",
    alt: "Szczeniak husky",
    layout: "half-portrait",
  },
  {
    src: "/images/featured-2.webp",
    alt: "Husky w naturalnym otoczeniu",
    layout: "half-portrait",
  },
  {
    src: "/images/featured-3.webp",
    alt: "Portret psa z naszej hodowli",
    layout: "third-portrait",
  },
  {
    src: "/images/featured-4.webp",
    alt: "Husky podczas odpoczynku",
    layout: "third-portrait",
  },
  {
    src: "/images/featured-5.webp",
    alt: "Szczeniak na świeżym powietrzu",
    layout: "third-portrait",
  },
];

export default function CatalogPage() {
  const catalogCanvasRef = useRef(null);
  const catalogHeaderRef = useRef(null);
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  useEffect(() => {
    if (window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches) {
      return;
    }

    const catalogCanvas = catalogCanvasRef.current;
    const catalogHeader = catalogHeaderRef.current;
    if (!catalogCanvas) return;

    const catalogScene = new THREE.Scene();
    const catalogCamera = new THREE.PerspectiveCamera(
      25,
      window.innerWidth / window.innerHeight,
      0.1,
      1000,
    );
    catalogCamera.position.set(0, 0, 40);

    const catalogRenderer = new THREE.WebGLRenderer({
      canvas: catalogCanvas,
      antialias: true,
      alpha: true,
    });
    catalogRenderer.setSize(window.innerWidth, window.innerHeight);
    catalogRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    catalogRenderer.setClearColor(0x000000, 0);
    catalogRenderer.outputColorSpace = THREE.SRGBColorSpace;

    const catalogLoader = new THREE.TextureLoader();
    const catalogAnisotropy = catalogRenderer.capabilities.getMaxAnisotropy();

    const catalogGrid = buildCatalogGrid(
      CATALOG_LAYOUT.rows,
      CATALOG_LAYOUT.columns,
    );
    const catalogPlanes = [];
    const catalogRaycaster = new THREE.Raycaster();
    const catalogPointer = new THREE.Vector2();

    for (let row = 0; row < CATALOG_LAYOUT.rows; row++) {
      for (let col = 0; col < CATALOG_LAYOUT.columns; col++) {
        const plane = createImagePlane(
          row,
          col,
          catalogLoader,
          catalogGrid[row][col],
          catalogAnisotropy,
        );
        catalogPlanes.push(plane);
        catalogScene.add(plane);
      }
    }

    let catalogMouseX = 0;
    let catalogMouseY = 0;
    let catalogTargetX = 0;
    let catalogTargetY = 0;
    const catalogLookAt = new THREE.Vector3(0, 0, 0);

    let catalogHeaderRotX = 0;
    let catalogHeaderRotY = 0;
    let catalogHeaderTransZ = 0;

    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragBaseX = 0;
    let dragBaseY = 0;

    function isMobile() {
      return window.innerWidth < MOBILE_BREAKPOINT;
    }

    function updateFromNormalized(nx, ny) {
      catalogMouseX = Math.max(-1, Math.min(1, nx));
      catalogMouseY = Math.max(-1, Math.min(1, ny));

      catalogHeaderRotX = -catalogMouseY * 30;
      catalogHeaderRotY = catalogMouseX * 30;
      catalogHeaderTransZ = Math.abs(catalogMouseX * catalogMouseY) * 50;
    }

    function catalogOnMouseMove(e) {
      if (isMobile()) return;

      const nx = (e.clientX - window.innerWidth / 2) / (window.innerWidth / 2);
      const ny =
        (e.clientY - window.innerHeight / 2) / (window.innerHeight / 2);
      updateFromNormalized(nx, ny);
    }

    function onTouchStart(e) {
      if (!isMobile()) return;
      const touch = e.touches[0];
      isDragging = true;
      dragStartX = touch.clientX;
      dragStartY = touch.clientY;
      dragBaseX = catalogMouseX;
      dragBaseY = catalogMouseY;
    }

    function onTouchMove(e) {
      if (!isMobile() || !isDragging) return;
      e.preventDefault();

      const touch = e.touches[0];
      const dx = (touch.clientX - dragStartX) / (window.innerWidth / 2);
      const dy = (touch.clientY - dragStartY) / (window.innerHeight / 2);

      updateFromNormalized(
        dragBaseX + dx * DRAG_SENSITIVITY,
        dragBaseY + dy * DRAG_SENSITIVITY,
      );
    }

    function onTouchEnd() {
      isDragging = false;
    }

    function catalogOnResize() {
      catalogCamera.aspect = window.innerWidth / window.innerHeight;
      catalogCamera.updateProjectionMatrix();
      catalogRenderer.setSize(window.innerWidth, window.innerHeight);
    }

    function catalogOnClick(event) {
      const bounds = catalogCanvas.getBoundingClientRect();
      catalogPointer.x = ((event.clientX - bounds.left) / bounds.width) * 2 - 1;
      catalogPointer.y =
        -((event.clientY - bounds.top) / bounds.height) * 2 + 1;
      catalogRaycaster.setFromCamera(catalogPointer, catalogCamera);

      const [hit] = catalogRaycaster.intersectObjects(catalogPlanes, false);
      if (hit?.object.userData.imageSrc) {
        setLightboxPhoto({
          src: hit.object.userData.imageSrc,
          alt: "Zdjęcie z galerii hodowli Syberis",
        });
      }
    }

    window.addEventListener("mousemove", catalogOnMouseMove);
    window.addEventListener("resize", catalogOnResize);
    catalogCanvas.addEventListener("click", catalogOnClick);
    catalogCanvas.addEventListener("touchstart", onTouchStart, {
      passive: true,
    });
    catalogCanvas.addEventListener("touchmove", onTouchMove, {
      passive: false,
    });
    catalogCanvas.addEventListener("touchend", onTouchEnd);

    let catalogRafId;

    function catalogAnimate() {
      catalogRafId = requestAnimationFrame(catalogAnimate);

      if (catalogHeader) {
        catalogHeader.style.transform = `
          translate(-50%, -50%)
          perspective(1000px)
          rotateX(${catalogHeaderRotX}deg)
          rotateY(${catalogHeaderRotY}deg)
          translateZ(${catalogHeaderTransZ}px)
        `;
      }

      catalogTargetX += (catalogMouseX - catalogTargetX) * 0.05;
      catalogTargetY += (catalogMouseY - catalogTargetY) * 0.05;

      catalogLookAt.x = catalogTargetX * CATALOG_LAYOUT.lookAtRange;
      catalogLookAt.y = -catalogTargetY * CATALOG_LAYOUT.lookAtRange;
      catalogLookAt.z =
        (catalogLookAt.x * catalogLookAt.x) /
        (CATALOG_LAYOUT.depth * CATALOG_LAYOUT.curvature);

      const catalogTime = performance.now() * 0.001;

      catalogPlanes.forEach((plane) => {
        const {
          basePosition,
          baseRotation,
          parallaxFactor,
          randomOffset,
          rotationModifier,
          phaseOffset,
        } = plane.userData;

        const mouseDistance = Math.sqrt(
          catalogTargetX * catalogTargetX + catalogTargetY * catalogTargetY,
        );
        const parallaxX = catalogTargetX * parallaxFactor * 3 * randomOffset.x;
        const parallaxY = catalogTargetY * parallaxFactor * 3 * randomOffset.y;
        const oscillation =
          Math.sin(catalogTime + phaseOffset) * mouseDistance * 0.1;

        plane.position.x =
          basePosition.x + parallaxX + oscillation * randomOffset.x;
        plane.position.y =
          basePosition.y + parallaxY + oscillation * randomOffset.y;
        plane.position.z =
          basePosition.z + oscillation * randomOffset.z * parallaxFactor;

        plane.rotation.x =
          baseRotation.x +
          catalogTargetY * rotationModifier.x * mouseDistance +
          oscillation * rotationModifier.x * 0.2;

        plane.rotation.y =
          baseRotation.y +
          catalogTargetX * rotationModifier.y * mouseDistance +
          oscillation * rotationModifier.y * 0.2;

        plane.rotation.z =
          baseRotation.z +
          catalogTargetX * catalogTargetY * rotationModifier.z * 2 +
          oscillation * rotationModifier.z * 0.3;
      });

      catalogCamera.lookAt(catalogLookAt);
      catalogRenderer.render(catalogScene, catalogCamera);
    }

    catalogAnimate();

    return () => {
      cancelAnimationFrame(catalogRafId);
      window.removeEventListener("mousemove", catalogOnMouseMove);
      window.removeEventListener("resize", catalogOnResize);
      catalogCanvas.removeEventListener("click", catalogOnClick);
      catalogCanvas.removeEventListener("touchstart", onTouchStart);
      catalogCanvas.removeEventListener("touchmove", onTouchMove);
      catalogCanvas.removeEventListener("touchend", onTouchEnd);

      catalogPlanes.forEach((plane) => {
        plane.geometry.dispose();
        plane.material.map?.dispose();
        plane.material.dispose();
      });
      catalogRenderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (!lightboxPhoto) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    function closeOnEscape(event) {
      if (event.key === "Escape") setLightboxPhoto(null);
    }

    window.addEventListener("keydown", closeOnEscape);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [lightboxPhoto]);

  useEffect(() => {
    if (
      !window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`).matches ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    const gallery = document.querySelector(".catalog-mobile-grid");
    if (!gallery) return;

    const cards = [...gallery.querySelectorAll(".catalog-mobile-card")].map(
      (card) => ({
        image: card.querySelector("img"),
        current: 0,
        target: 0,
      }),
    );
    let frame = null;

    function animateParallax() {
      let isMoving = false;
      cards.forEach((card) => {
        card.current += (card.target - card.current) * 0.12;
        if (Math.abs(card.target - card.current) > 0.15) isMoving = true;
        else card.current = card.target;
        card.image?.style.setProperty(
          "--parallax-offset",
          `${card.current.toFixed(2)}px`,
        );
      });

      if (isMoving) frame = requestAnimationFrame(animateParallax);
      else frame = null;
    }

    function updateParallaxTargets() {
      const viewportCenter = window.innerHeight / 2;
      cards.forEach((card) => {
        const rect = card.image?.parentElement.getBoundingClientRect();
        if (!rect) return;
        const distance =
          (rect.top + rect.height / 2 - viewportCenter) / viewportCenter;
        card.target = Math.max(-32, Math.min(32, distance * -20));
      });

      if (frame === null) frame = requestAnimationFrame(animateParallax);
    }

    window.addEventListener("scroll", updateParallaxTargets, { passive: true });
    window.addEventListener("resize", updateParallaxTargets);
    updateParallaxTargets();

    return () => {
      if (frame !== null) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateParallaxTargets);
      window.removeEventListener("resize", updateParallaxTargets);
    };
  }, []);

  return (
    <section className="catalog">
      <canvas ref={catalogCanvasRef} className="catalog-canvas" />

      <nav className="catalog-nav">
        <Copy variant="flicker" delay={0.85} animateOnScroll={false}>
          <p className="mono sm">Galeria hodowli</p>
        </Copy>
        <Copy variant="flicker" delay={0.85} animateOnScroll={false}>
          <p className="mono sm">Zdjęcia naszych psów</p>
        </Copy>
      </nav>

      <div ref={catalogHeaderRef} className="catalog-header">
        <Copy animateOnScroll={false} delay={0.65}>
          <h1 className="subheader">Nasze</h1>
        </Copy>
        <Copy animateOnScroll={false} delay={0.65}>
          <h1>Husky</h1>
        </Copy>
      </div>

      <div className="catalog-mobile">
        <header className="catalog-mobile-heading">
          <h1 className="subheader">Nasze</h1>
          <h1>Husky</h1>
        </header>
        <div className="catalog-mobile-grid">
          {mobileGalleryPhotos.map((photo, index) => (
            <button
              type="button"
              className={`catalog-mobile-card catalog-mobile-card--${photo.layout}`}
              key={photo.src}
              onClick={() => setLightboxPhoto(photo)}
              aria-label={`Otwórz zdjęcie: ${photo.alt}`}
            >
              <img
                src={photo.src}
                alt={photo.alt}
                loading={index < 3 ? "eager" : "lazy"}
              />
            </button>
          ))}
        </div>
      </div>

      {lightboxPhoto &&
        createPortal(
          <div
            className="catalog-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label="Podgląd zdjęcia"
            onClick={(event) => {
              if (event.target === event.currentTarget) setLightboxPhoto(null);
            }}
          >
            <button
              type="button"
              className="catalog-lightbox-close"
              onClick={() => setLightboxPhoto(null)}
              aria-label="Zamknij podgląd zdjęcia"
              autoFocus
            >
              ×
            </button>
            <img src={lightboxPhoto.src} alt={lightboxPhoto.alt} />
          </div>,
          document.body,
        )}
    </section>
  );
}
