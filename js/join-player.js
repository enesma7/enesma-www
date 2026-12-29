/* Join-page 16:9 promo player. Owns #join-promo so site.js leaves it alone. */
(function () {
  var video = document.getElementById("join-promo");
  var frame = document.getElementById("join-player");
  if (!video || !frame) return;

  var playIcon = document.getElementById("join-play");
  var soundBtn = document.getElementById("join-sound");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  var userPaused = false;
  var inView = true;
  var soundOn = false;
  var soundStarted = false;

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
    frame.setAttribute("aria-label", paused ? "Play video" : "Pause video");
    if (playIcon) playIcon.hidden = !paused;
  }

  function syncSound() {
    if (!soundBtn) return;
    var on = soundOn && !video.muted;
    soundBtn.classList.toggle("is-on", on);
    soundBtn.setAttribute("aria-pressed", on ? "true" : "false");
    soundBtn.setAttribute("aria-label", on ? "Turn sound off" : "Turn sound on");
  }

  function playCurrent() {
    if (soundOn) {
      video.muted = false;
      video.defaultMuted = false;
      video.removeAttribute("muted");
    } else {
      video.muted = true;
      video.defaultMuted = true;
      video.setAttribute("muted", "");
    }
    var result = video.play();
    if (result && result.then) {
      result.then(function () { setPausedUi(false); }).catch(function () { setPausedUi(true); });
    } else {
      setPausedUi(video.paused);
    }
  }

  function playFromStartWithSound() {
    soundOn = true;
    soundStarted = true;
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

  function togglePlayback() {
    if (video.paused) {
      userPaused = false;
      playCurrent();
    } else {
      pauseVideo(true);
    }
  }

  frame.addEventListener("click", function (event) {
    if (event.target.closest && event.target.closest("#join-sound")) return;
    togglePlayback();
  });
  frame.addEventListener("keydown", function (event) {
    if (event.target !== frame) return;
    if (event.key !== " " && event.key !== "Enter" && event.key !== "Spacebar") return;
    event.preventDefault();
    togglePlayback();
  });

  if (soundBtn) {
    soundBtn.addEventListener("click", function (event) {
      event.preventDefault();
      event.stopPropagation();
      if (!soundStarted) {
        playFromStartWithSound();
        return;
      }
      if (soundOn && !video.muted) {
        soundOn = false;
        video.muted = true;
        video.defaultMuted = true;
        video.setAttribute("muted", "");
      } else {
        soundOn = true;
        video.muted = false;
        video.defaultMuted = false;
        video.removeAttribute("muted");
      }
      syncSound();
    });
    soundBtn.addEventListener("keydown", function (event) {
      event.stopPropagation();
    });
  }

  video.addEventListener("play", function () { setPausedUi(false); });
  video.addEventListener("pause", function () { setPausedUi(true); });

  function startIfAllowed() {
    if (reduceMotion.matches) {
      pauseVideo(false);
      setPausedUi(true);
      return;
    }
    if (userPaused || !inView) return;
    playCurrent();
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
      playCurrent();
    }, { threshold: 0.35 });
    io.observe(frame);
  }

  syncSound();
  setPausedUi(true);
  if (!reduceMotion.matches) startIfAllowed();

  if (reduceMotion.addEventListener) {
    reduceMotion.addEventListener("change", function () {
      if (reduceMotion.matches) pauseVideo(false);
    });
  }
})();
