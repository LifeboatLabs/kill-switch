/* Kill Switch: the page. Reads the folder you pick, in your browser, and shows what core.js finds. Sends nothing anywhere. */
(function () {
  'use strict';
  var core = window.KillSwitch;
  var MAX_FILES = 400000;
  var $ = function (id) { return document.getElementById(id); };

  var state = { stop: false, running: false, games: [] };

  // ------------------------------------------------------------------ small DOM helpers

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function link(href, text) {
    var a = el('a', null, text);
    a.href = href;
    if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function sources(list) {
    var p = el('p', 'source', list.length > 1 ? 'Sources: ' : 'Source: ');
    list.forEach(function (s, i) { if (i) p.appendChild(document.createTextNode(', ')); p.appendChild(link(s[1], s[0])); });
    return p;
  }
  function reduceMotion() { return window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches; }

  // ------------------------------------------------------------------ what it looks for

  function renderDirectory() {
    var body = $('directory-rows');
    core.SERVICES.forEach(function (s) {
      var tr = el('tr', 'row-' + s.kind);
      var name = el('th', 'dir-name');
      name.scope = 'row';
      name.appendChild(el('span', 'dymo' + (s.kind === 'ended' ? ' dymo-red' : ''), s.name));
      name.appendChild(el('span', 'dir-by', s.by));
      tr.appendChild(name);
      var what = el('td', 'dir-what');
      what.appendChild(el('p', null, s.what));
      if (s.ended) what.appendChild(el('p', null, s.ended));
      if (s.note) what.appendChild(el('p', null, s.note));
      what.appendChild(sources(s.sources));
      tr.appendChild(what);
      tr.appendChild(el('td', 'dir-holds', s.kind === 'ended' ? s.status + '.' : s.holds));
      body.appendChild(tr);
    });
  }

  // ------------------------------------------------------------------ getting the files

  // Each entry: { path: 'Folder/sub/file.dll', size: number or null, get: () => Promise<File> }
  function fromFileList(list) {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      (function (f) {
        out.push({ path: f.webkitRelativePath || f.name, size: f.size, get: function () { return Promise.resolve(f); } });
      })(list[i]);
    }
    return Promise.resolve(out);
  }

  function fromEntries(entries) {
    var out = [];
    function readAll(reader) {
      return new Promise(function (resolve, reject) {
        var all = [];
        (function more() {
          reader.readEntries(function (batch) {
            if (!batch.length) resolve(all);
            else { all = all.concat(batch); more(); }
          }, reject);
        })();
      });
    }
    function walk(entry) {
      if (out.length > MAX_FILES) return Promise.resolve();
      if (entry.isFile) {
        out.push({ path: entry.fullPath.replace(/^\//, ''), size: null, get: function () { return new Promise(function (res, rej) { entry.file(res, rej); }); } });
        return Promise.resolve();
      }
      return readAll(entry.createReader()).then(function (children) {
        return children.reduce(function (p, c) { return p.then(function () { return walk(c); }); }, Promise.resolve());
      });
    }
    return entries.reduce(function (p, e) { return p.then(function () { return walk(e); }); }, Promise.resolve()).then(function () {
      // Several folders dropped at once: treat them as a library under one made-up name.
      var tops = {};
      out.forEach(function (e) { tops[e.path.split('/')[0]] = true; });
      if (Object.keys(tops).length > 1) out.forEach(function (e) { e.path = 'Your games/' + e.path; });
      return out;
    });
  }

  // ------------------------------------------------------------------ scanning

  function readPiece(file) {
    return function (from, to) { return file.slice(from, to).arrayBuffer().then(function (b) { return new Uint8Array(b); }); };
  }

  function setStatus(text, done, total) {
    $('scan-status').textContent = text;
    $('meter-fill').style.width = (total ? Math.min(100, Math.round(done / total * 100)) : 0) + '%';
  }

  function scanGame(game, index, count, tally) {
    var found = core.newFindings();
    game.entries.forEach(function (e) { core.noteFile(found, e.rel); });
    var todo = game.entries.filter(function (e) { return core.roleOf(e.path) !== 'skip'; });
    var label = count > 1 ? 'Checking ' + game.name + ' (' + (index + 1) + ' of ' + count + ')' : 'Checking ' + game.name;
    return todo.reduce(function (p, e) {
      return p.then(function () {
        if (state.stop) return;
        setStatus(label + ': ' + core.baseName(e.path), tally.done, tally.total);
        return e.get().then(function (file) {
          var role = core.roleOf(e.path, file.size);
          if (role === 'skip') return;
          var go = role === 'maybe'
            ? readPiece(file)(0, 4).then(function (head) { return core.isExecutableStart(head); })
            : Promise.resolve(true);
          return go.then(function (ok) {
            if (ok) return core.scanFile(found, e.rel, file.size, readPiece(file));
          });
        }).catch(function () { found.errors.push(e.rel); })
          .then(function () { tally.done++; });
      });
    }, Promise.resolve()).then(function () {
      var summary = core.summarize(game.name, found);
      summary.stopped = state.stop;
      return summary;
    });
  }

  function run(getEntries) {
    if (state.running) return;
    state.running = true;
    state.stop = false;
    state.games = [];
    $('results').hidden = true;
    $('game-list').textContent = '';
    $('share-status').textContent = '';
    $('share-fallback').hidden = true;
    $('scan').hidden = false;
    $('scan-title').textContent = 'Checking…';
    setStatus('Looking through the folder…', 0, 0);
    $('scan').scrollIntoView({ block: 'center', behavior: reduceMotion() ? 'auto' : 'smooth' });

    getEntries().then(function (entries) {
      if (entries.length > MAX_FILES) throw new Error('too-many');
      if (!entries.length) throw new Error('empty');
      var grouping = core.groupGames(entries.map(function (e) { return e.path; }));
      var games = grouping.games.map(function (g) { return { name: g.name, prefix: g.prefix, entries: [] }; });
      entries.forEach(function (e) {
        for (var i = 0; i < games.length; i++) {
          if (e.path.indexOf(games[i].prefix) === 0) { e.rel = e.path.slice(games[i].prefix.length); games[i].entries.push(e); return; }
        }
      });
      var tally = { done: 0, total: 0 };
      games.forEach(function (g) { tally.total += g.entries.filter(function (e) { return core.roleOf(e.path) !== 'skip'; }).length; });
      $('results').hidden = false;
      $('results-summary').textContent = grouping.library ? 'Checking ' + core.count(games.length, 'game', 'games') + '. Results appear here as each one finishes.' : '';
      return games.reduce(function (p, g, i) {
        return p.then(function () {
          if (state.stop) return;
          return scanGame(g, i, games.length, tally).then(function (summary) {
            state.games.push(summary);
            addPanel(summary);
          });
        });
      }, Promise.resolve()).then(function () { finish(grouping); });
    }).catch(function (err) {
      $('scan').hidden = true;
      $('results').hidden = false;
      $('results-summary').textContent = err && err.message === 'too-many'
        ? 'That folder holds a huge number of files. Pick one game’s folder, or your Steam library’s steamapps\\common folder.'
        : err && err.message === 'empty'
          ? 'That folder looks empty. Pick the folder the game is installed in.'
          : 'Your browser couldn’t open that folder. Try another way: drag the folder onto the box, or use the Choose a folder button.';
      $('copy-share').hidden = true;
      state.running = false;
    });
  }

  function finish(grouping) {
    state.running = false;
    $('scan').hidden = true;
    var games = state.games;
    var line;
    if (!games.length) line = 'Stopped before any game was checked.';
    else if (games.length === 1) line = games[0].files === 0 ? 'We couldn’t find any programs in that folder. Is it the folder the game is installed in?' : games[0].line;
    else line = librarySummary(games);
    if (state.stop && games.length) line += ' You stopped the check, so some games weren’t checked.';
    $('results-summary').textContent = line;
    $('copy-share').hidden = !games.some(function (g) { return g.files > 0; });
    $('results').focus({ preventScroll: true });
    $('results').scrollIntoView({ block: 'start', behavior: reduceMotion() ? 'auto' : 'smooth' });
  }

  function librarySummary(games) {
    var c = { ended: 0, held: 0, others: 0, store: 0, clear: 0 };
    games.forEach(function (g) { c[g.verdict]++; });
    var out = ['Checked ' + core.count(games.length, 'game', 'games') + '.'];
    if (c.ended) out.push(c.ended + (c.ended === 1 ? ' used a service that has already been switched off.' : ' used services that have already been switched off.'));
    if (c.held) out.push(c.held + (c.held === 1 ? ' depends on services someone else can switch off.' : ' depend on services someone else can switch off.'));
    if (c.others) out.push(c.others + (c.others === 1 ? ' has no switches we know of, but has addresses that look like servers.' : ' have no switches we know of, but have addresses that look like servers.'));
    if (c.store) out.push(c.store + (c.store === 1 ? ' only uses a store’s own features.' : ' only use a store’s own features.'));
    if (c.clear) out.push(c.clear + (c.clear === 1 ? ' had no switches at all.' : ' had no switches at all.'));
    return out.join(' ');
  }

  // ------------------------------------------------------------------ showing a game

  var RANK = { ended: 0, held: 1, others: 2, store: 3, clear: 4 };
  var STATE_TEXT = {
    held: 'On. Someone else holds this switch: ',
    cloud: 'On. Someone else holds this switch: ',
    store: 'A store’s own features. Run by '
  };

  function evidenceLine(seen) {
    var p = el('p', 'evidence');
    seen.forEach(function (s, i) {
      if (i) p.appendChild(el('br'));
      if (s.text === core.baseName(s.file)) {
        p.appendChild(document.createTextNode('Found the file '));
        p.appendChild(el('code', null, s.file));
      } else {
        p.appendChild(el('code', null, s.text));
        p.appendChild(document.createTextNode(' in '));
        p.appendChild(el('code', null, s.file));
      }
    });
    return p;
  }

  function breaker(x) {
    var s = x.service;
    var li = el('li', 'breaker kind-' + s.kind);
    var sw = el('span', 'switch', null);
    sw.setAttribute('aria-hidden', 'true');
    sw.appendChild(el('span', 'lever'));
    li.appendChild(sw);
    li.appendChild(el('span', 'lamp'));
    var body = el('div', 'breaker-body');
    var name = el('p', 'breaker-name');
    name.appendChild(el('span', 'dymo' + (s.kind === 'ended' ? ' dymo-red' : ''), s.name));
    name.appendChild(el('span', 'breaker-by', s.by));
    body.appendChild(name);
    var who = s.holds ? s.holds.replace(/^The /, 'the ').replace(/\.$/, '') : '';
    body.appendChild(el('p', 'breaker-state', s.kind === 'ended' ? s.status + '.' : STATE_TEXT[s.kind] + who + '.'));
    var more = el('details', 'breaker-more');
    more.appendChild(el('summary', null, 'What it is, and where we found it'));
    more.appendChild(el('p', null, s.what));
    if (s.ended) more.appendChild(el('p', null, s.ended));
    if (s.note) more.appendChild(el('p', null, s.note));
    more.appendChild(evidenceLine(x.seen));
    more.appendChild(sources(s.sources));
    body.appendChild(more);
    li.appendChild(body);
    return li;
  }

  // An address we don't know that looks like a server: shown as a switch too, but plainly marked as unknown.
  function unknownBreaker(o) {
    var li = el('li', 'breaker kind-unknown');
    var sw = el('span', 'switch');
    sw.setAttribute('aria-hidden', 'true');
    sw.appendChild(el('span', 'lever'));
    li.appendChild(sw);
    li.appendChild(el('span', 'lamp'));
    var body = el('div', 'breaker-body');
    var name = el('p', 'breaker-name');
    name.appendChild(el('span', 'dymo dymo-plain', o.site));
    name.appendChild(el('span', 'breaker-by', 'Not a service we know'));
    body.appendChild(name);
    body.appendChild(el('p', 'breaker-state', 'Looks like a server, not a website. We can’t tell who runs it: often it’s the game’s developer.'));
    var more = el('details', 'breaker-more');
    more.appendChild(el('summary', null, 'Where we found it'));
    more.appendChild(evidenceLine(o.seen));
    body.appendChild(more);
    li.appendChild(body);
    return li;
  }

  function addPanel(g) {
    var li = el('li', 'panel verdict-' + g.verdict);
    li.dataset.rank = RANK[g.verdict];
    li.dataset.name = g.name;
    var head = el('div', 'panel-head');
    var h3 = el('h3', 'panel-title');
    h3.appendChild(el('span', 'dymo dymo-big', g.name));
    head.appendChild(h3);
    head.appendChild(el('p', 'panel-line', g.files === 0 ? 'No programs found in this folder, so there was nothing to check.' : g.line));
    li.appendChild(head);

    if (g.services.length || g.servers.length) {
      var ul = el('ul', 'breakers');
      g.services.forEach(function (x) { ul.appendChild(breaker(x)); });
      g.servers.forEach(function (o) { ul.appendChild(unknownBreaker(o)); });
      li.appendChild(ul);
    } else if (g.files > 0) {
      li.appendChild(el('p', 'panel-empty', g.verdict === 'clear'
        ? 'Nothing here we know of. That’s a good sign, but not a promise: some games hide how they connect.'
        : 'None of the services we know of.'));
    }

    if (g.links.length) {
      var box = el('details', 'others');
      box.appendChild(el('summary', null, core.count(g.links.length, 'other web address', 'other web addresses') + ' (usually links to websites)'));
      box.appendChild(el('p', 'others-note', 'These look like links to websites, such as the developer’s home page or help pages, rather than servers the game needs.'));
      var list = el('ul', 'others-list');
      g.links.forEach(function (o) {
        var item = el('li');
        item.appendChild(el('strong', null, o.site));
        if (o.hosts.length > 1 || o.hosts[0] !== o.site) {
          item.appendChild(document.createTextNode(': '));
          o.hosts.forEach(function (h, i) { if (i) item.appendChild(document.createTextNode(', ')); item.appendChild(el('code', null, h)); });
        }
        item.appendChild(el('span', 'others-where', ' in ' + o.seen[0].file));
        list.appendChild(item);
      });
      box.appendChild(list);
      li.appendChild(box);
    }

    if (g.next.length) {
      var next = el('div', 'next');
      next.appendChild(el('p', 'next-title', 'What you can do'));
      var nl = el('ul', 'next-list');
      g.next.forEach(function (id) {
        var n = core.NEXT[id];
        var item = el('li');
        item.appendChild(link(n.url, n.label));
        item.appendChild(document.createTextNode(': ' + n.text));
        nl.appendChild(item);
      });
      next.appendChild(nl);
      li.appendChild(next);
    }

    var meta = el('p', 'panel-meta', 'Read ' + core.count(g.files, 'file', 'files') + ' (' + core.formatBytes(g.bytes) + ').' +
      (g.errors.length ? ' Couldn’t read ' + core.count(g.errors.length, 'file', 'files') + '.' : '') +
      (g.stopped ? ' Stopped before the end.' : '') + ' ');
    if (g.files > 0) meta.appendChild(link(core.reportUrl(g), 'Tell us about this game'));
    li.appendChild(meta);

    // Keep the list in order: switched off first, then held, then the rest; by name within each.
    var list2 = $('game-list'), before = null;
    for (var i = 0; i < list2.children.length; i++) {
      var c = list2.children[i];
      if (+c.dataset.rank > RANK[g.verdict] || (+c.dataset.rank === RANK[g.verdict] && c.dataset.name.localeCompare(g.name) > 0)) { before = c; break; }
    }
    list2.insertBefore(li, before);
    if (!reduceMotion()) {
      li.classList.add('arriving');
      requestAnimationFrame(function () { requestAnimationFrame(function () { li.classList.remove('arriving'); }); });
    }
  }

  // ------------------------------------------------------------------ sharing

  function copyShare() {
    var text = core.shareText(state.games.filter(function (g) { return g.files > 0; }));
    var done = function () { $('share-status').textContent = 'Copied. Paste it wherever you like.'; };
    var fallback = function () {
      var t = $('share-fallback');
      t.value = text;
      t.hidden = false;
      t.focus();
      t.select();
      $('share-status').textContent = 'Select the text below and copy it.';
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback);
    else fallback();
  }

  // ------------------------------------------------------------------ wiring

  // The classic folder input, not showDirectoryPicker: Chrome's newer picker refuses every folder inside
  // Program Files ("contains system files"), and that's where Steam and Epic install games by default.
  function choose() {
    if (state.running) return;
    $('folder-input').click();
  }

  function wire() {
    renderDirectory();
    // The breaker beside the headline switches itself off, once.
    var hb = $('hero-breaker');
    if (hb) { if (reduceMotion()) hb.classList.add('is-off'); else setTimeout(function () { hb.classList.add('is-off'); }, 900); }
    $('choose').addEventListener('click', choose);
    $('folder-input').addEventListener('change', function () {
      var files = this.files;
      if (files && files.length) run(function () { return fromFileList(files); });
      this.value = '';
    });
    $('stop').addEventListener('click', function () { state.stop = true; $('scan-title').textContent = 'Stopping…'; });
    $('copy-share').addEventListener('click', copyShare);
    $('again').addEventListener('click', function () {
      $('results').hidden = true;
      window.scrollTo({ top: 0, behavior: reduceMotion() ? 'auto' : 'smooth' });
      $('choose').focus({ preventScroll: true });
    });

    var zone = $('dropzone'), depth = 0;
    document.addEventListener('dragenter', function (e) { if (hasFiles(e)) { depth++; zone.classList.add('is-over'); } });
    document.addEventListener('dragleave', function () { depth = Math.max(0, depth - 1); if (!depth) zone.classList.remove('is-over'); });
    document.addEventListener('dragover', function (e) { if (hasFiles(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
    document.addEventListener('drop', function (e) {
      if (!hasFiles(e)) return;
      e.preventDefault();
      depth = 0;
      zone.classList.remove('is-over');
      var entries = [];
      var items = e.dataTransfer.items || [];
      for (var i = 0; i < items.length; i++) {
        var entry = items[i].webkitGetAsEntry && items[i].webkitGetAsEntry();
        if (entry) entries.push(entry);
      }
      if (entries.length) run(function () { return fromEntries(entries); });
      else if (e.dataTransfer.files.length) { var files = e.dataTransfer.files; run(function () { return fromFileList(files); }); }
    });
  }
  function hasFiles(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0; }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wire);
  else wire();
})();
