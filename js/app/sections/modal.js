/* modal */
export function initModal(ctx) {
  const { ITEMS, PLAY_ICON_SVG, REELS, esc, imgTag, setImg } = ctx;
  // =========================================================
  // 6. ALBUM & VIDEO LIGHTBOX MODAL + REELS GALLERY
  // =========================================================
  const albModal = document.getElementById("album-modal");
  const albSub = document.getElementById("alb-sub");
  const albTitle = document.getElementById("alb-title");
  const albMainImg = document.getElementById("alb-main-img");
  const albMainVid = document.getElementById("alb-main-vid");
  const albPlayBtn = document.getElementById("alb-play-vid");
  const albThumbs = document.getElementById("alb-thumbs");
  let albIdx = 0;
  let albPhotoIdx = 0;
  let albGallery = [];
  let modalMode = "album";
  let activeReelList = REELS;
  let activeReelIdx = 0;

  function highlightThumb(activeIndex) {
    albThumbs.querySelectorAll("button").forEach((btn, i) => {
      btn.classList.toggle("border-[#ff5e1a]", i === activeIndex);
      btn.classList.toggle("border-white/15", i !== activeIndex);
    });
  }

  function stopModalVideo() {
    albMainVid.pause();
    albMainVid.removeAttribute("src");
    albMainVid.removeAttribute("poster");
    albMainVid.load();
    albMainVid.classList.add("hidden");
  }

  function playModalVideo(videoSrc, posterSrc) {
    albMainImg.classList.add("hidden");
    albMainVid.poster = posterSrc || "";
    albMainVid.src = videoSrc;
    albMainVid.classList.remove("hidden");
    albMainVid.play().catch(() => {});
  }

  function showAlbumPhoto(photoIdx) {
    if (!albGallery.length) return;
    albPhotoIdx = ((photoIdx % albGallery.length) + albGallery.length) % albGallery.length;
    const item = ITEMS[albIdx];
    stopModalVideo();
    albMainImg.classList.remove("hidden");
    setImg("alb-main-img", albGallery[albPhotoIdx]);
    albSub.textContent = `${item.code} / ${item.cat} • صورة ${albPhotoIdx + 1} من ${albGallery.length}`;
    albPlayBtn.textContent = item.videoSrc ? "▶ تشغيل الفيديو" : "الصورة التالية ←";
    highlightThumb(albPhotoIdx);
  }

  function showReelVideo(rIdx) {
    if (!activeReelList.length) return;
    activeReelIdx = ((rIdx % activeReelList.length) + activeReelList.length) % activeReelList.length;
    const r = activeReelList[activeReelIdx];
    albTitle.textContent = r.title;
    albSub.textContent =
      activeReelList.length === 1
        ? `${r.cat} • ${r.views}`
        : `${r.cat} • ${r.views} • فيديو ${activeReelIdx + 1} من ${activeReelList.length}`;
    albPlayBtn.textContent = "الفيديو التالي ←";
    playModalVideo(r.video, r.thumb);
    highlightThumb(activeReelIdx);
  }

  function closeAlbum() {
    stopModalVideo();
    albModal.classList.add("hidden");
  }

  function openAlbum(idx) {
    if (!ITEMS[idx]) return;
    modalMode = "album";
    albIdx = idx;
    const item = ITEMS[idx];
    albTitle.textContent = item.title;
    albGallery = item.album && item.album.length > 0 ? item.album : [item.src];

    albPlayBtn.classList.remove("hidden");
    albThumbs.classList.remove("hidden");
    albThumbs.innerHTML = "";
    albGallery.forEach((srcUrl, pIdx) => {
      const b = document.createElement("button");
      b.className = "aspect-video overflow-hidden rounded-[2px] border border-white/15 hover:border-[#ff5e1a] transition-colors";
      b.innerHTML = imgTag({ src: srcUrl, alt: item.title, cls: "w-full h-full object-cover object-top", sizes: "(max-width: 768px) 22vw, 120px", lazy: true });
      b.addEventListener("click", () => showAlbumPhoto(pIdx));
      albThumbs.appendChild(b);
    });

    showAlbumPhoto(0);
    albModal.classList.remove("hidden");
  }

  function openReel(reelIdx, list) {
    modalMode = "reel";
    activeReelList = list || REELS;
    const singleMode = activeReelList.length <= 1;
    albPlayBtn.classList.toggle("hidden", singleMode);
    albThumbs.classList.toggle("hidden", singleMode);
    albThumbs.innerHTML = "";

    if (!singleMode) {
      activeReelList.forEach((r, idx) => {
        const b = document.createElement("button");
        b.className = "relative aspect-video overflow-hidden rounded-[2px] border border-white/15 hover:border-[#ff5e1a] transition-colors text-right";
        b.innerHTML = `
          ${imgTag({ src: r.thumb, alt: "", cls: "w-full h-full object-cover object-top", sizes: "(max-width: 768px) 30vw, 160px", lazy: true })}
          <div class="absolute inset-0 bg-black/40 flex items-end p-1.5">
            <span class="text-[10px] font-bold text-white truncate">${esc(r.title)}</span>
          </div>
          <span class="absolute top-1.5 left-1.5 w-6 h-6 rounded-full bg-[#ff5e1a] text-black flex items-center justify-center">${PLAY_ICON_SVG}</span>
        `;
        b.addEventListener("click", () => showReelVideo(idx));
        albThumbs.appendChild(b);
      });
    }

    showReelVideo(reelIdx);
    albModal.classList.remove("hidden");
  }

  albPlayBtn.addEventListener("click", () => {
    if (modalMode === "reel") {
      if (activeReelList.length > 1) showReelVideo(activeReelIdx + 1);
      return;
    }
    const item = ITEMS[albIdx];
    if (item.videoSrc) {
      if (albMainVid.classList.contains("hidden")) {
        playModalVideo(item.videoSrc, item.src);
        albPlayBtn.textContent = "عودة للصور 📷";
      } else {
        showAlbumPhoto(albPhotoIdx);
      }
    } else {
      showAlbumPhoto(albPhotoIdx + 1);
    }
  });
  document.getElementById("close-album").addEventListener("click", closeAlbum);
  albModal.addEventListener("click", (e) => {
    if (e.target === albModal) closeAlbum();
  });
  window.addEventListener("keydown", (e) => {
    if (albModal.classList.contains("hidden")) return;
    if (e.key === "Escape") closeAlbum();
    else if (e.key === "ArrowLeft") {
      if (modalMode === "reel") {
        if (activeReelList.length > 1) showReelVideo(activeReelIdx + 1);
      } else {
        showAlbumPhoto(albPhotoIdx + 1);
      }
    } else if (e.key === "ArrowRight") {
      if (modalMode === "reel") {
        if (activeReelList.length > 1) showReelVideo(activeReelIdx - 1);
      } else {
        showAlbumPhoto(albPhotoIdx - 1);
      }
    }
  });
  return { openAlbum, openReel };
}
