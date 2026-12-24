// The ?diag readout: what this browser and its GPU are, and how far the page got, in large type
// over the scene so a phone screenshot carries it all. Loaded by the start-up watch in
// index.html (only with ?diag), as a classic script in plain old syntax, so it shows even where
// the page's modules cannot load. It reads window.__gltDiag (errors, warnings, milestones) and
// window.__exp (the scene, once it exists); it changes nothing in the page.
(function () {
  'use strict';
  var D = window.__gltDiag || { events: [], marks: {} };

  function esc(s) {
    return String(s).replace(/[&<>]/g, function (c) {
      return c === '&' ? '&amp;' : c === '<' ? '&lt;' : '&gt;';
    });
  }
  function canParse(src) {
    try {
      new Function(src);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---------- the browser
  // Every probe below can throw in a locked-down webview (a getter that refuses, a missing API).
  // One safe wrapper per probe, so a throw costs one line of the readout, never the readout.
  function probe(fn, fallback) {
    try {
      return fn();
    } catch (e) {
      return (fallback === undefined ? 'threw: ' : fallback) + e;
    }
  }
  function browserInfo() {
    var ua = probe(function () {
      return navigator.userAgent || '';
    }, '');
    var m = function (re) {
      var r = re.exec(ua);
      return r ? r[1] : '';
    };
    var rows = [];
    rows.push(['UA', ua]);
    rows.push(['Chromium', m(/Chrome\/([\d.]+)/) || '(none)']);
    var shells = [
      ['XWeb', m(/XWEB\/(\d+)/)],
      ['MMWEBSDK', m(/MMWEBSDK\/(\d+)/)],
      ['WeChat', m(/MicroMessenger\/([\d.]+)/)],
      ['VivoBrowser', m(/VivoBrowser\/([\d.]+)/)],
      ['Android', m(/Android ([\d.]+)/)],
    ].filter(function (x) {
      return x[1];
    });
    if (shells.length)
      rows.push([
        'shell',
        shells
          .map(function (x) {
            return x[0] + ' ' + x[1];
          })
          .join(' · '),
      ]);
    rows.push([
      'screen',
      probe(function () {
        return screen.width + '×' + screen.height + ' @' + (window.devicePixelRatio || 1) + ' · view ' + innerWidth + '×' + innerHeight;
      }),
    ]);
    rows.push([
      'build',
      probe(function () {
        var build = document.querySelector('meta[name="glt-build"]');
        return (build && build.content) || '?';
      }),
    ]);
    rows.push([
      'service worker',
      probe(function () {
        var sw = navigator.serviceWorker;
        return sw ? (sw.controller ? 'controls this page' : 'not controlling') : 'none';
      }),
    ]);
    // the syntax and features the page needs (three r188 and the page's own modules)
    var feats = [
      ['module', probe(function () { return 'noModule' in document.createElement('script'); }, 'unknown')],
      // (no longer needed: the page imports three by its path, and three's static blocks are
      // lowered by tools/minify-three.mjs; shown because a page built before that needed them)
      ['importmap', probe(function () { return window.HTMLScriptElement && HTMLScriptElement.supports ? HTMLScriptElement.supports('importmap') : 'unknown'; }, 'unknown')],
      ['?. ??', probe(function () { return canParse('var a = null; a?.b ?? 1;'); }, 'unknown')],
      ['||=', probe(function () { return canParse('var a; a ||= 1;'); }, 'unknown')],
      ['#private', probe(function () { return canParse('class A { #x = 1; m() { return this.#x; } }'); }, 'unknown')],
      ['static{}', probe(function () { return canParse('class A { static { this.x = 1; } }'); }, 'unknown')],
      ['WebGL2RenderingContext', probe(function () { return !!window.WebGL2RenderingContext; }, 'unknown')],
    ];
    rows.push([
      'features',
      feats.map(function (f) {
        return (f[1] === 'unknown' ? '? ' : f[1] ? '✓ ' : '✗ ') + f[0];
      }),
    ]);
    return rows;
  }

  // ---------- the GPU, from contexts of our own (lost again right after)
  function glInfo() {
    var rows = [];
    var made = {};
    ['webgl2', 'webgl'].forEach(function (kind) {
      var label = kind === 'webgl2' ? 'WebGL2' : 'WebGL1';
      try {
        var cv = document.createElement('canvas');
        var why = '';
        cv.addEventListener('webglcontextcreationerror', function (e) {
          why = e.statusMessage || '';
        });
        var gl = null;
        try {
          gl = cv.getContext(kind, { failIfMajorPerformanceCaveat: false }) || (kind === 'webgl' ? cv.getContext('experimental-webgl') : null);
        } catch (e) {
          why = String(e);
        }
        made[kind] = gl;
        rows.push([label, gl ? '✓ created' : '✗ failed' + (why ? ': ' + why : '')]);
      } catch (e) {
        rows.push([label, 'probe threw: ' + e]);
      }
    });
    var gl = made.webgl2 || made.webgl;
    if (gl) {
      try {
        var dbg = gl.getExtension('WEBGL_debug_renderer_info');
        rows.push(['UNMASKED_VENDOR', dbg ? gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) : '(no debug_renderer_info) ' + gl.getParameter(gl.VENDOR)]);
        rows.push(['UNMASKED_RENDERER', dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)]);
        rows.push(['VERSION', gl.getParameter(gl.VERSION) + ' · ' + gl.getParameter(gl.SHADING_LANGUAGE_VERSION)]);
      } catch (e) {
        rows.push(['GPU', 'query threw: ' + e]);
      }
      try {
        var names = [
          'MAX_VARYING_VECTORS',
          'MAX_VERTEX_UNIFORM_VECTORS',
          'MAX_FRAGMENT_UNIFORM_VECTORS',
          'MAX_VERTEX_ATTRIBS',
          'MAX_TEXTURE_SIZE',
          'MAX_VERTEX_TEXTURE_IMAGE_UNITS',
          'MAX_TEXTURE_IMAGE_UNITS',
          'MAX_RENDERBUFFER_SIZE',
        ];
        if (made.webgl2) names.push('MAX_SAMPLES', 'MAX_DRAW_BUFFERS');
        var lim = names.map(function (n) {
          return n + ' ' + gl.getParameter(gl[n]);
        });
        var vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
        if (vp) lim.push('MAX_VIEWPORT_DIMS ' + vp[0] + '×' + vp[1]);
        rows.push(['limits', lim]);
      } catch (e) {
        rows.push(['limits', 'query threw: ' + e]);
      }
      try {
        var hp = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
        var hv = gl.getShaderPrecisionFormat(gl.VERTEX_SHADER, gl.HIGH_FLOAT);
        rows.push([
          'highp float',
          'fragment ' + (hp && hp.precision ? 'range ' + hp.rangeMin + '/' + hp.rangeMax + ', precision ' + hp.precision : '✗ none') + ' · vertex precision ' + (hv ? hv.precision : '?'),
        ]);
      } catch (e) {
        rows.push(['highp float', 'query threw: ' + e]);
      }
      try {
        var g2 = made.webgl2;
        var want = ['EXT_color_buffer_float', 'EXT_color_buffer_half_float', 'OES_texture_float_linear', 'EXT_float_blend', 'KHR_parallel_shader_compile', 'WEBGL_multisampled_render_to_texture'];
        var have = (g2 || gl).getSupportedExtensions() || [];
        rows.push([
          'extensions' + (g2 ? ' (WebGL2)' : ''),
          want
            .map(function (e) {
              return (have.indexOf(e) >= 0 ? '✓ ' : '✗ ') + e;
            })
            .concat([have.length + ' in all']),
        ]);
        if (g2) rows.push(['RGBA16F target', halfFloatTarget(g2) ? '✓ complete' : '✗ incomplete']);
      } catch (e) {
        rows.push(['extensions', 'query threw: ' + e]);
      }
    }
    ['webgl2', 'webgl'].forEach(function (k) {
      try {
        var lose = made[k] && made[k].getExtension('WEBGL_lose_context');
        if (lose) lose.loseContext();
      } catch (e) {}
    });
    return rows;
  }
  function halfFloatTarget(gl) {
    try {
      if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return false;
      var tex = gl.createTexture();
      var fb = gl.createFramebuffer();
      if (!tex || !fb) return false;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, 4, 4, 0, gl.RGBA, gl.HALF_FLOAT, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      var ok = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fb);
      gl.deleteTexture(tex);
      return ok;
    } catch (e) {
      return false;
    }
  }

  // ---------- the scene, once main.js has built it
  var pixels = '';
  function samplePixels() {
    // runs right after the scene's own frame (requestAnimationFrame callbacks run in order), so
    // the drawing buffer still holds that frame
    var exp = window.__exp;
    if (!exp || !exp.renderer || !open || document.hidden) return;
    try {
      var gl = exp.renderer.getContext();
      var w = gl.drawingBufferWidth;
      var h = gl.drawingBufferHeight;
      var n = 0;
      var lit = 0;
      var sum = 0;
      var px = new Uint8Array(4);
      for (var i = 1; i < 6; i++)
        for (var j = 1; j < 6; j++) {
          gl.readPixels(Math.floor((w * i) / 6), Math.floor((h * j) / 6), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
          var v = (px[0] + px[1] + px[2]) / 3;
          sum += v;
          n++;
          if (v > 24) lit++;
        }
      pixels = 'screen ' + w + '×' + h + ' · mean ' + (sum / n).toFixed(1) + '/255 · ' + lit + '/' + n + ' samples lit';
    } catch (e) {
      pixels = 'read failed: ' + e;
    }
  }
  function sceneInfo() {
    try {
      return sceneRows();
    } catch (e) {
      return [['scene', 'probe threw: ' + e]];
    }
  }
  function sceneRows() {
    var exp = window.__exp;
    var rows = [];
    var marks = D.marks || {};
    var order = ['module', 'renderer', 'firstframe', 'intro', 'title', 'introdone'];
    var label = { module: '模块加载完', renderer: '渲染器建好', firstframe: '第一帧', intro: '开场开始', title: '标题出现', introdone: '开场结束' };
    rows.push([
      'milestones',
      order.map(function (k) {
        return (marks[k] != null ? '✓ ' : '… ') + label[k] + ' ' + (marks[k] != null ? marks[k] + ' ms' : 'not yet');
      }),
    ]);
    if (!exp) {
      rows.push(['scene', 'not built (window.__exp missing)']);
      return rows;
    }
    var r = exp.renderer;
    var caps = r && r.capabilities;
    rows.push([
      'scene',
      'quality ' + (exp.quality && exp.quality.id) + ' · frames ' + (exp._frames || 0) + ' · intro ' + (exp.introTime || 0).toFixed(1) + ' s · dpr ' + exp._dpr + ' · post ' + (exp.post && exp.post.hdr === false ? '8-bit' : 'half-float'),
    ]);
    if (caps) rows.push(['renderer', 'precision ' + caps.precision + ' · maxSamples ' + caps.maxSamples + ' · lost ' + (r.getContext().isContextLost() ? 'YES' : 'no')]);
    if (r && r.info) {
      var progs = r.info.programs || [];
      var bad = progs.filter(function (p) {
        return p.diagnostics && !p.diagnostics.runnable;
      });
      rows.push(['programs', progs.length + ' compiled' + (bad.length ? ' · ' + bad.length + ' FAILED: ' + bad.map(function (p) { return p.name; }).join(', ') : ' · none failed')]);
    }
    if (pixels) rows.push(['pixels', pixels]);
    return rows;
  }

  // ---------- the overlay
  var box = null;
  var body = null;
  var staticRows = null;
  var open = true;
  function build() {
    if (!document.body) return false;
    box = document.createElement('section');
    box.id = 'glt-diag';
    box.setAttribute('aria-label', '星河灯树诊断');
    box.tabIndex = 0;
    box.style.cssText =
      'position:fixed;top:env(safe-area-inset-top,0px);left:env(safe-area-inset-left,0px);right:env(safe-area-inset-right,0px);bottom:0;z-index:100;overflow:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;background:rgba(4,6,12,.9);color:#f2e6cf;' +
      'font:15px/1.5 ui-monospace,Menlo,Consolas,"Roboto Mono","Noto Sans Mono",monospace;padding:14px 14px 80px;box-sizing:border-box;' +
      'user-select:text;-webkit-user-select:text;touch-action:pan-y;word-break:break-all';
    var bar = document.createElement('div');
    bar.style.cssText = 'position:sticky;top:-14px;margin:-14px -14px 10px;padding:10px 14px;background:rgba(4,6,12,.96);display:flex;gap:10px;align-items:center;border-bottom:1px solid rgba(242,210,155,.3)';
    bar.innerHTML = '<b style="font-size:17px;color:#f2d29b;flex:1">星河灯树 · 诊断</b>';
    var btn = function (text, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.textContent = text;
      b.style.cssText = 'font:inherit;font-size:14px;color:#f2d29b;background:none;border:1px solid rgba(242,210,155,.5);border-radius:14px;padding:4px 12px;min-height:44px';
      b.addEventListener('click', fn);
      bar.appendChild(b);
      return b;
    };
    btn('复制', function () {
      try {
        var text = box.innerText;
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () {});
      } catch (e) {}
    });
    var tg = btn('收起', function () {
      open = !open;
      body.style.display = open ? '' : 'none';
      box.style.background = open ? 'rgba(4,6,12,.9)' : 'transparent';
      box.style.bottom = open ? '0' : 'auto';
      box.style.pointerEvents = open ? '' : 'none';
      bar.style.pointerEvents = 'auto';
      tg.textContent = open ? '收起' : '展开';
      tg.setAttribute('aria-expanded', String(open));
      if (open) tick();
    });
    tg.setAttribute('aria-expanded', 'true');
    tg.setAttribute('aria-controls', 'glt-diag-body');
    box.appendChild(bar);
    body = document.createElement('div');
    body.id = 'glt-diag-body';
    box.appendChild(body);
    document.body.appendChild(box);
    // stop the page's own handlers (no text selection, no long press) from reaching the readout
    ['pointerdown', 'touchstart', 'wheel', 'keydown', 'selectstart', 'contextmenu'].forEach(function (t) {
      box.addEventListener(t, function (e) {
        e.stopPropagation();
      });
    });
    return true;
  }
  function table(title, rows) {
    return (
      '<div style="margin:12px 0 4px;color:#f2d29b;font-weight:bold">' + esc(title) + '</div>' +
      rows
        .map(function (r) {
          var tone = function (t) {
            return /✗|FAIL|INCOMPLETE|YES/.test(t) ? '#ff9c7a' : '#f2e6cf';
          };
          // a list: one item per line under its label, each in its own colour
          if (r[1] && typeof r[1] === 'object')
            return (
              '<div style="margin:2px 0"><span style="color:#9fb0c8">' + esc(r[0]) + '</span>' +
              r[1]
                .map(function (t) {
                  return '<div style="padding-left:1.2em;color:' + tone(t) + '">' + esc(t) + '</div>';
                })
                .join('') +
              '</div>'
            );
          return '<div style="margin:2px 0"><span style="color:#9fb0c8">' + esc(r[0]) + '</span>  <span style="color:' + tone(r[1]) + '">' + esc(r[1]) + '</span></div>';
        })
        .join('')
    );
  }
  // the first screen of a phone screenshot: enough to tell the cause on its own
  function summary(ev) {
    try {
      return summaryRows(ev);
    } catch (e) {
      return [['readout', 'summary threw: ' + e]];
    }
  }
  function summaryRows(ev) {
    var pick = function (rows, key) {
      for (var i = 0; i < rows.length; i++) if (rows[i][0] === key) return rows[i][1];
      return '?';
    };
    var b = staticRows.browser;
    var g = staticRows.gl;
    var marks = D.marks || {};
    var last = ['introdone', 'title', 'intro', 'firstframe', 'renderer', 'module'].filter(function (k) {
      return marks[k] != null;
    })[0];
    var errs = ev.filter(function (e) {
      return /error|rejection|load|fail/.test(e.kind);
    });
    var rows = [
      ['Chromium', pick(b, 'Chromium') + (pick(b, 'shell') !== '?' ? ' · ' + pick(b, 'shell') : '')],
      ['GPU', pick(g, 'UNMASKED_RENDERER')],
      ['WebGL2', pick(g, 'WebGL2')],
      ['reached', last ? last + ' (' + marks[last] + ' ms)' : '✗ nothing (the modules did not run)'],
      ['errors', errs.length ? '✗ ' + errs.length + ' · first: ' + errs[0].text.split('\n')[0].slice(0, 220) : '✓ none'],
    ];
    return rows;
  }
  var COLORS = { error: '#ff8a70', rejection: '#ff8a70', load: '#ff8a70', fail: '#ff8a70', warn: '#ffd27a', mark: '#8fd6a0' };
  function render() {
    if (!box || !open) return;
    if (!staticRows) {
      var gi, bi;
      try {
        gi = glInfo();
      } catch (e) {
        gi = [['WebGL probe', 'threw: ' + e]];
      }
      try {
        bi = browserInfo();
      } catch (e) {
        bi = [['browser probe', 'threw: ' + e]];
      }
      staticRows = { browser: bi, gl: gi };
    }
    var ev = D.events || [];
    var html;
    try {
      html = table('摘要', summary(ev)) + table('启动', sceneInfo()) + table('浏览器', staticRows.browser) + table('WebGL', staticRows.gl);
    } catch (e) {
      html = '<div style="color:#ff9c7a">readout failed: ' + esc(String(e)) + '</div>';
    }
    html += '<div style="margin:12px 0 4px;color:#f2d29b;font-weight:bold">错误与警告（按时间，' + ev.length + ' 条）</div>';
    html += ev.length
      ? ev
          .map(function (e) {
            var text = e.text.length > 900 ? e.text.slice(0, 900) + ' …' : e.text;
            return '<div style="margin:4px 0;white-space:pre-wrap"><span style="color:#9fb0c8">' + e.t + ' ms</span> <span style="color:' + (COLORS[e.kind] || '#f2e6cf') + '">' + esc(e.kind) + '</span> ' + esc(text) + '</div>';
          })
          .join('')
      : '<div>（没有）</div>';
    html += '<div style="margin-top:14px;color:#7d8aa0;font-size:13px">' + esc(location.href) + ' · ' + new Date().toISOString() + '</div>';
    body.innerHTML = html;
  }
  var due = 0;
  function soon() {
    if (due) return;
    due = setTimeout(function () {
      due = 0;
      render();
    }, 200);
  }
  var refresh = 0;
  function tick() {
    clearTimeout(refresh);
    if (!open) return;
    try {
      if (typeof requestAnimationFrame === 'function') requestAnimationFrame(samplePixels);
      else setTimeout(samplePixels, 16);
    } catch (e) {}
    try {
      render();
    } catch (e) {
      try {
        body.innerHTML = '<div style="color:#ff9c7a">readout failed: ' + esc(String(e)) + '</div>';
      } catch (x) {}
    }
    refresh = setTimeout(tick, 2000);
  }
  function start() {
    if (!build()) return false;
    // the start-up watch's plain readout was only a stand-in for this one
    var plain = document.getElementById('glt-plain-diag');
    if (plain && plain.parentNode) plain.parentNode.removeChild(plain);
    D.onevent = soon;
    tick();
    return true;
  }
  var started = false;
  function tryStart() {
    if (started) return;
    try {
      started = start();
    } catch (e) {
      // the overlay could not be built: the start-up watch shows its plain readout instead
      try {
        if (D.push) D.push('error', 'diag overlay failed: ' + e);
      } catch (x) {}
    }
  }
  if (document.body) tryStart();
  else document.addEventListener('readystatechange', tryStart);
  document.addEventListener('DOMContentLoaded', tryStart);
})();
