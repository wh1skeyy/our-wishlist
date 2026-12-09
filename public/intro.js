/* ==========================================================================
   INTRO START
   Two giant words hold in the centre, split to opposite corners, and a solid
   curtain slides down and away to reveal the page.

   Plain JS, no dependencies, no build step. Pair with intro.css.

   Drop-in usage — put this in <head>, above your stylesheet link is fine:
     <link rel="stylesheet" href="/intro.css">
     <script src="/intro.js"></script>

   …and put this markup as the FIRST thing inside <body>:
     <div id="intro" aria-hidden="true"></div>
     <div id="intro-title" aria-hidden="true">
       <span class="intro-word intro-word--left">4 OF</span>
       <span class="intro-word intro-word--right">A KIND</span>
     </div>

   The words above are only a fallback: the two variables below are the source
   of truth and are written into the markup as soon as this file runs, so you
   only ever edit them here. Because the markup is already in the HTML, the
   curtain and both words are painted with the page — nothing is injected and
   nothing flashes.

   Delete this block and its intro.css block plus the two lines of markup and
   the page is exactly as it was. It touches no other element, no other style.
   ========================================================================== */

(function () {
  'use strict'

  /* -- the title, in two words ------------------------------------------- */
  var LEFT_WORD = '4 OF'
  var RIGHT_WORD = 'A KIND'

  /* -- fallback timings, used only if intro.css did not load -------------- */
  var FALLBACK = {
    hold: 560,
    split: 1300,
    curtainDelay: 400,
    curtain: 1000,
  }

  var SAFETY_NET = 2500 /* ms — only if fonts/the image never resolve      */
  var SEEN_KEY = 'four-of-a-kind:intro-seen'

  var doc = document
  var root = doc.documentElement

  if (root.classList.contains('intro-boot')) return /* double include guard */
  root.classList.add('intro-boot')

  /* -----------------------------------------------------------------------
     1. Decide, synchronously, before the body paints.

     This file sits in <head>, so it runs before anything is painted. Adding
     the class here is what makes a repeat visit or a reduced-motion visit
     start straight in the finished state instead of flashing the centre
     layout first.
     --------------------------------------------------------------------- */

  function prefersReducedMotion() {
    return (
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    )
  }

  function alreadySeen() {
    try {
      return window.sessionStorage.getItem(SEEN_KEY) === '1'
    } catch (error) {
      return false /* private mode, storage disabled — just play it */
    }
  }

  var reduced = prefersReducedMotion()

  if (reduced || alreadySeen()) {
    /* Land on the resting state: words in their corners, curtain gone. */
    root.classList.add('intro-skip')
    whenReady(bootResting)
  } else {
    root.classList.add('intro-lock') /* no scroll while the intro runs */
    whenReady(bootPlaying)
  }

  /* ----------------------------------------------------------------------
     2a. Nothing to play: just make sure the words are where they belong.
     ---------------------------------------------------------------------- */

  function bootResting() {
    var title = doc.getElementById('intro-title')
    if (!title) return
    writeWords(title)
    title.classList.add('is-instant', 'is-resting')
  }

  /* ----------------------------------------------------------------------
     2b. Play it once.
     ---------------------------------------------------------------------- */

  function bootPlaying() {
    var curtain = doc.getElementById('intro')
    var title = doc.getElementById('intro-title')
    if (!title) {
      root.classList.remove('intro-lock')
      return
    }

    writeWords(title)

    var timings = readTimings(curtain)

    gate().then(function () {
      /* The intro is committed now: a reload mid-way must not replay it. */
      try {
        window.sessionStorage.setItem(SEEN_KEY, '1')
      } catch (error) {
        /* storage unavailable — it will simply play again next visit */
      }

      /* Centre hold, then the words leave for their corners. */
      window.setTimeout(function () {
        title.classList.add('is-split')

        /* The curtain follows shortly after the words have set off, and
           uncovers the page while they are still travelling. */
        window.setTimeout(function () {
          if (curtain) {
            curtain.classList.add('is-lifting')
            window.setTimeout(finish, timings.curtain)
          } else {
            finish()
          }
        }, timings.curtainDelay)
      }, timings.hold)

      function finish() {
        title.classList.remove('is-split')
        title.classList.add('is-resting')
        if (curtain) curtain.classList.add('is-gone')
        root.classList.remove('intro-lock')
      }
    })
  }

  /* ----------------------------------------------------------------------
     3. When to start: fonts ready AND the first polaroid decoded.
        Two sources may never settle on a phone in airplane mode, so a
        single 2.5s safety net releases the intro regardless.
     ---------------------------------------------------------------------- */

  function gate() {
    return Promise.race([
      Promise.all([fontsReady(), heroReady()]).catch(noop),
      new Promise(function (resolve) {
        window.setTimeout(resolve, SAFETY_NET)
      }),
    ])
  }

  function fontsReady() {
    if (!doc.fonts || typeof doc.fonts.ready !== 'object') {
      return Promise.resolve()
    }
    return doc.fonts.ready.catch(noop)
  }

  function heroReady() {
    /* The first slide's character, inside the 3D polaroid. Falls back to any
       image in the polaroid, then to nothing at all.

       The image may not be in the DOM yet: on a client-rendered page it is
       mounted after this file runs. So wait for it briefly instead of
       declaring victory early — the safety net still caps the wait. */
    return waitForHero().then(function (image) {
      if (!image) return

      /* decode() is the real readiness signal: it settles only once the bytes
         are decoded, which is what stops the reveal uncovering a half-painted
         polaroid. Older browsers just wait for load. */
      if (typeof image.decode !== 'function') return loaded(image)

      return image.decode().catch(function () {
        /* Rejects while the image is still fetching — wait for load, then ask
           again. If it fails a second time we go anyway rather than hang. */
        return loaded(image).then(function () {
          return image.decode().catch(noop)
        })
      })
    })
  }

  function waitForHero() {
    var SELECTOR = '[data-polaroid] img, .polaroid-stage img, main img, img'
    var found = doc.querySelector(SELECTOR)
    if (found) return Promise.resolve(found)

    return new Promise(function (resolve) {
      var observer = null
      var timer = window.setTimeout(stop, SAFETY_NET)

      function stop() {
        window.clearTimeout(timer)
        if (observer) observer.disconnect()
        resolve(doc.querySelector(SELECTOR)) /* whatever is there, or null */
      }

      if (typeof window.MutationObserver !== 'function') return

      observer = new window.MutationObserver(function () {
        var image = doc.querySelector(SELECTOR)
        if (image) {
          window.clearTimeout(timer)
          observer.disconnect()
          resolve(image)
        }
      })

      observer.observe(doc.documentElement, { childList: true, subtree: true })
    })
  }

  function loaded(image) {
    if (image.complete) return Promise.resolve()
    return new Promise(function (resolve) {
      image.addEventListener('load', function () { resolve() }, { once: true })
      image.addEventListener('error', function () { resolve() }, { once: true })
    })
  }

  /* ----------------------------------------------------------------------
     helpers
     ---------------------------------------------------------------------- */

  function writeWords(title) {
    var left = title.querySelector('.intro-word--left')
    var right = title.querySelector('.intro-word--right')
    if (left) left.textContent = LEFT_WORD
    if (right) right.textContent = RIGHT_WORD
  }

  function readTimings(curtain) {
    var out = {}
    var style = window.getComputedStyle(curtain || root)
    var map = {
      hold: '--intro-hold',
      split: '--intro-split',
      curtainDelay: '--intro-curtain-delay',
      curtain: '--intro-curtain',
    }
    for (var key in map) {
      var raw = style.getPropertyValue(map[key])
      var ms = parseTime(raw)
      out[key] = typeof ms === 'number' ? ms : FALLBACK[key]
    }
    return out
  }

  function parseTime(value) {
    if (!value) return null
    var trimmed = value.trim()
    if (!trimmed) return null
    if (trimmed.slice(-2) === 'ms') return parseFloat(trimmed)
    if (trimmed.slice(-1) === 's') return parseFloat(trimmed) * 1000
    var number = parseFloat(trimmed)
    return isNaN(number) ? null : number
  }

  function whenReady(fn) {
    if (doc.readyState === 'loading') {
      doc.addEventListener('DOMContentLoaded', fn, { once: true })
    } else {
      fn()
    }
  }

  function wait(ms) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, ms)
    })
  }

  function noop() {}
})()

/* INTRO END */
