(function () {
  'use strict';
  angular.module('nikkahApp', [])

  /* ---- EDIT YOUR DETAILS HERE ---- */
  .constant('INVITE', {
    groom: 'Ayan',
    bride: 'Ghazal',
    // Couple photos (groom + bride together). Leave src '' for placeholders; use data: URIs on hosted pages.
    photos: [
      { src: 'https://raw.githubusercontent.com/zaynjilani/Ayan_Nikkah/main/WhatsApp%20Image%202026-12-01%20at%209.31.11%20PM.jpeg', caption: 'Where it began',   bg: '#f6e6e1', a: '#d9c49b', b: '#e5c3ba' },
      { src: 'https://raw.githubusercontent.com/zaynjilani/Ayan_Nikkah/main/WhatsApp%20Image%202026-12-01%20at%209.33.58%20PM.jpeg', caption: 'Our promise',      bg: '#efe2cb', a: '#cdb184', b: '#ddb5aa' },
      { src: 'https://raw.githubusercontent.com/zaynjilani/Ayan_Nikkah/main/WhatsApp%20Image%202026-12-01%20at%209.33.59%20PM.jpeg', caption: 'Forever begins',   bg: '#f3ece0', a: '#d4bb8c', b: '#e9cbc2' }
    ],
    song: '',                     // optional: data: URI of an mp3. Empty = built-in soft synthesized melody
    date: '2026-12-22T16:00:00+05:00',
    venue: 'The Grand Pavilion',
    address: 'Clifton Block 5, Karachi, Sindh, Pakistan'
  })

  /* ---- Controller: envelope sequence, countdown, helpers ---- */
  .controller('InviteCtrl', ['INVITE', '$timeout', '$interval', '$window', '$document', 'Music',
    function (INVITE, $timeout, $interval, $window, $document, Music) {
      var vm = this;
      vm.cfg = INVITE;
      vm.dateObj = new Date(INVITE.date);
      vm.mapUrl = 'https://www.google.com/maps/dir/?api=1&destination=' +
                  encodeURIComponent(INVITE.venue + ', ' + INVITE.address);
      vm.breaking = vm.flapOpen = vm.cardOut = vm.opened = false;
      vm.left = { d: '00', h: '00', m: '00', s: '00' };
      vm.music = Music;
      vm.photos = INVITE.photos; vm.slide = 0; vm.revealed = false;
      vm.reveal = function () { vm.revealed = true; };
      // Gallery: manual + auto advance
      var auto;
      function resetAuto() { if (auto) $interval.cancel(auto); auto = $interval(function () { vm.slide = (vm.slide + 1) % vm.photos.length; }, 5000); }
      vm.go = function (n) { vm.slide = (vm.slide + n + vm.photos.length) % vm.photos.length; resetAuto(); };
      resetAuto();

      // Seal breaks -> flap folds up -> card slides out -> welcome + arrow appear
      vm.open = function () {
        if (vm.breaking) return;
        vm.breaking = true;
        Music.start();   // must run inside the tap so browsers allow audio
        $timeout(function () { vm.flapOpen = true; }, 550);
        $timeout(function () { vm.cardOut = true; }, 1500);
        $timeout(function () { vm.opened = true; }, 2800);
      };

      vm.scrollTo = function (id) {
        var el = $document[0].getElementById(id);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      };

      var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
      function tick() {
        var diff = Math.max(0, vm.dateObj - Date.now()) / 1000;
        vm.left = { d: pad(Math.floor(diff / 86400)), h: pad(Math.floor(diff % 86400 / 3600)),
                    m: pad(Math.floor(diff % 3600 / 60)), s: pad(Math.floor(diff % 60)) };
      }
      tick();
      var timer = $interval(tick, 1000);
      angular.element($window).on('$destroy', function () { $interval.cancel(timer); });
    }])

  /* ---- Music: optional song file, otherwise a gentle synthesized melody (Web Audio) ---- */
  .factory('Music', ['INVITE', function (INVITE) {
    var ctx, master, timer, audio, step = 0, svc = { playing: false, started: false };
    var chords = [[261.63,329.63,392,493.88],[220,261.63,329.63,392],[174.61,220,261.63,329.63],[196,246.94,293.66,392]]; // Cmaj7 Am7 Fmaj7 G
    function note(f, t, d, type, g) {
      var o = ctx.createOscillator(), v = ctx.createGain();
      o.type = type; o.frequency.value = f;
      v.gain.setValueAtTime(0.0001, t); v.gain.exponentialRampToValueAtTime(g, t + 0.05); v.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(v); v.connect(master); o.start(t); o.stop(t + d + 0.1);
    }
    function tick() {
      var t = ctx.currentTime + 0.05, ch = chords[Math.floor(step / 8) % 4], i = step % 8;
      note(ch[[0,1,2,3,2,1,2,3][i]] * 2, t, 2.6, 'triangle', 0.10);
      if (i === 0) { ch.forEach(function (f) { note(f, t, 5.6, 'sine', 0.05); }); note(ch[0] / 2, t, 5.6, 'sine', 0.09); }
      step++;
    }
    svc.start = function () {
      if (svc.started) return; svc.started = true;
      try {
        if (INVITE.song) { audio = new Audio(INVITE.song); audio.loop = true; audio.volume = 0.6; audio.play(); }
        else {
          var AC = window.AudioContext || window.webkitAudioContext; ctx = new AC();
          master = ctx.createGain(); master.gain.setValueAtTime(0, ctx.currentTime); master.gain.linearRampToValueAtTime(0.5, ctx.currentTime + 3);
          var delay = ctx.createDelay(); delay.delayTime.value = 0.4; var fb = ctx.createGain(); fb.gain.value = 0.38;
          master.connect(ctx.destination); master.connect(delay); delay.connect(fb); fb.connect(delay); delay.connect(ctx.destination);
          if (ctx.resume) ctx.resume(); tick(); timer = setInterval(tick, 650);
        }
        svc.playing = true;
      } catch (e) { svc.playing = false; }
    };
    svc.toggle = function () {
      if (!svc.started) return svc.start();
      if (svc.playing) { audio ? audio.pause() : ctx.suspend(); svc.playing = false; }
      else { audio ? audio.play() : ctx.resume(); svc.playing = true; }
    };
    // pause while the tab is hidden
    document.addEventListener('visibilitychange', function () {
      if (!svc.started || !svc.playing) return;
      if (document.hidden) { audio ? audio.pause() : ctx.suspend(); } else { audio ? audio.play() : ctx.resume(); }
    });
    return svc;
  }])

  /* ---- Directive: swipe-left / swipe-right on touch screens ---- */
  .directive('swipeLeft', function () { return swipe('swipeLeft', -1); })
  .directive('swipeRight', function () { return swipe('swipeRight', 1); })

  /* ---- Directive: scratch-card canvas (reveals what is underneath) ---- */
  .directive('scratch', ['$window', function ($window) {
    return {
      restrict: 'A',
      link: function (scope, el, attrs) {
        var c = el[0], ctx = c.getContext('2d'), w, h, dpr, down = false, last, moves = 0, done = false;
        function paint() {
          dpr = Math.min(2, $window.devicePixelRatio || 1);
          w = c.parentNode.offsetWidth; h = c.parentNode.offsetHeight;
          c.width = w * dpr; c.height = h * dpr; c.style.width = w + 'px'; c.style.height = h + 'px';
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalCompositeOperation = 'source-over';
          var g = ctx.createLinearGradient(0, 0, w, h);
          g.addColorStop(0, '#e9d9b0'); g.addColorStop(.35, '#c9ab6b'); g.addColorStop(.6, '#efe0ba'); g.addColorStop(1, '#bb9a58');
          ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
          for (var i = 0; i < 160; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (Math.random() * .35) + ')'; ctx.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
          ctx.strokeStyle = 'rgba(255,250,235,.7)'; ctx.lineWidth = 1; ctx.strokeRect(8, 8, w - 16, h - 16);
          ctx.fillStyle = 'rgba(80,60,25,.75)'; ctx.textAlign = 'center'; ctx.font = 'italic 24px "Cormorant Garamond",Georgia,serif';
          ctx.fillText('Scratch here to reveal', w / 2, h / 2 - 2);
          ctx.font = '16px "Cormorant Garamond",Georgia,serif'; ctx.fillText('✦  ✦  ✦', w / 2, h / 2 + 26);
        }
        function pos(e) { var r = c.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
        function cleared() {
          var d = ctx.getImageData(0, 0, c.width, c.height).data, n = 0, t = 0;
          for (var i = 3; i < d.length; i += 64) { t++; if (d[i] < 20) n++; }
          return n / t;
        }
        function finish() { if (done) return; done = true; scope.$apply(function () { scope.$eval(attrs.onDone); }); }
        c.addEventListener('pointerdown', function (e) { if (done) return; down = true; last = pos(e); c.setPointerCapture(e.pointerId); scratchTo(last); });
        c.addEventListener('pointermove', function (e) { if (down && !done) scratchTo(pos(e)); });
        function end() { down = false; }
        c.addEventListener('pointerup', end); c.addEventListener('pointercancel', end);
        function scratchTo(p) {
          ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'round'; ctx.lineWidth = 46;
          ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x + .01, p.y); ctx.stroke(); last = p;
          if (++moves % 6 === 0 && cleared() > 0.5) finish();
        }
        scope.$watch(attrs.scratch, function (v) { if (v) done = true; });
        setTimeout(paint, 120);
        $window.addEventListener('resize', function () { if (!done && !down) paint(); });
      }
    };
  }])

  /* ---- Directive: fade/slide elements in as they scroll into view ---- */
  .directive('reveal', ['$window', function ($window) {
    return {
      restrict: 'A',
      link: function (scope, el) {
        var node = el[0];
        if (!('IntersectionObserver' in $window)) { node.classList.add('in'); return; }
        var io = new IntersectionObserver(function (entries) {
          entries.forEach(function (e) {
            if (e.isIntersecting) { node.classList.add('in'); io.disconnect(); }
          });
        }, { threshold: 0.15 });
        io.observe(node);
        scope.$on('$destroy', function () { io.disconnect(); });
      }
    };
  }]);
  function swipe(name, dir) {
    return { restrict: 'A', link: function (scope, el, attrs) {
      var x0 = null;
      el.on('touchstart', function (e) { x0 = e.touches[0].clientX; });
      el.on('touchend', function (e) {
        if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
        if (Math.abs(dx) > 40 && (dx < 0) === (dir < 0)) scope.$apply(attrs[name]);
      });
    } };
  }
})();
