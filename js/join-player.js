/* Join-page 16:9 promo player. Owns #join-promo so site.js leaves it alone. */
(function () {
  var video = document.getElementById("join-promo");
  var frame = document.getElementById("join-player");
  if (!video || !frame) return;

  var playBtn = document.getElementById("join-play");
  var pauseBtn = document.getElementById("join-pause");
  var soundBtn = document.getElementById("join-sound");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var userPaused = false;
  var inView = true;
  var soundOn = false;

  video.controls = false;
  video.removeAttribute("controls");
  video.muted = true;
  video.defaultMuted = true;
  video.playsInline = true;
  video.loop = true;
  video.setAttribute("muted", "");
  video.setAttribute("playsinline", "");
  video.setAttribute("webkit-playsinline", "");
  video.setAttribute("loop", "");
  video.setAttribute("disablepictureinpicture", "");
  video.setAttribute("disableremoteplayback", "");
  if (video.disablePictureInPicture !== undefined) video.disablePictureInPicture = true;

  function setPausedUi(paused) {
    frame.classList.toggle("is-paused", paused);
    frame.classList.toggle("is-playing", !paused);
    if (playBtn) playBtn.hidden = !paused;
    if (pauseBtn) {
      pauseBtn.hidden = paused;
      pauseBtn.setAttribute("aria-label", "Pause video");
    }
  }

  function syncSound() {
    if (!soundBtn) return;
    if (soundOn && !video.muted) {
      soundBtn.textContent = "Mute";
      soundBtn.setAttribute("aria-label", "Mute video");
      soundBtn.setAttribute("aria-pressed", "false");
    } else {
      soundBtn.textContent = "Tap for sound";
      soundBtn.setAttribute("aria-label", "Tap for sound");
      soundBtn.setAttribute("aria-pressed", "true");
    }
  }

  function playMuted() {
    if (!soundOn) {
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute("muted", "");
    }
    var result = video.play();
    if (result && result.then) {
      result.then(function () {
        setPausedUi(false);
      }).catch(function () {
        setPausedUi(true);
      });
    } else {
      setPausedUi(video.paused);
    }
  }

  function playFromStartWithSound() {
    soundOn = true;
    userPaused = false;
    video.muted = false;
    video.defaultMuted = false;
    video.removeAttribute("muted");
    try { video.currentTime = 0; } catch (e) {}
    var result = video.play();
    function fail() {
      soundOn = false;
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute("muted", "");
      syncSound();
      setPausedUi(true);
    }
    if (result && result.then) result.then(function () {
      syncSound();
      setPausedUi(false);
    }).catch(fail);
    else {
      syncSound();
      setPausedUi(video.paused);
    }
  }

  function pauseVideo(fromUser) {
    if (fromUser) userPaused = true;
    try { video.pause(); } catch (e) {}
    setPausedUi(true);
  }

  if (playBtn) {
    playBtn.addEventListener("click", function () {
      userPaused = false;
      if (soundOn) {
        video.muted = false;
        video.defaultMuted = false;
        video.removeAttribute("muted");
        var result = video.play();
        if (result && result.catch) result.catch(function () { setPausedUi(true); });
        else setPausedUi(false);
      } else {
        playMuted();
      }
    });
  }

  if (pauseBtn) {
    pauseBtn.addEventListener("click", function () {
      pauseVideo(true);
    });
  }

  if (soundBtn) {
    soundBtn.addEventListener("click", function () {
      if (!soundOn || video.muted) playFromStartWithSound();
      else {
        soundOn = false;
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute("muted", "");
        syncSound();
      }
    });
  }

  video.addEventListener("play", function () { setPausedUi(false); });
  video.addEventListener("pause", function () { setPausedUi(true); });
  video.addEventListener("ended", function () {
    if (!video.loop) setPausedUi(true);
  });

  function startIfAllowed() {
    if (reduceMotion.matches) {
      pauseVideo(false);
      setPausedUi(true);
      return;
    }
    if (userPaused || !inView) return;
    playMuted();
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (ents) {
      var vis = ents[0] && ents[0].isIntersecting;
      inView = !!vis;
      if (!vis) {
        if (!video.paused) {
          try { video.pause(); } catch (e) {}
        }
        setPausedUi(true);
        return;
      }
      if (userPaused || reduceMotion.matches) {
        setPausedUi(true);
        return;
      }
      if (soundOn) {
        video.muted = false;
        var result = video.play();
        if (result && result.catch) result.catch(function () { setPausedUi(true); });
      } else {
        playMuted();
      }
    }, { threshold: 0.35 });
    io.observe(frame);
  }

  syncSound();
  setPausedUi(true);
  if (reduceMotion.matches) {
    setPausedUi(true);
  } else {
    startIfAllowed();
  }

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", function () {
      if (reduceMotion.matches) pauseVideo(false);
    });
  }
})();
