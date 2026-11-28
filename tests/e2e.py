"""
Browser tests for Kill Switch, in real Chrome.

Run from the repository:  python3 tests/e2e.py
Needs Python Playwright (pip install playwright) and Node (to make the pretend games).
Uses Chrome at /usr/bin/google-chrome, or set CHROME. Screenshots go to tests/shots/ (ignored by git).
"""
import os, subprocess, sys, tempfile, time, shutil
from html.parser import HTMLParser
from playwright.sync_api import sync_playwright

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.dirname(HERE)
CHROME = os.environ.get('CHROME') or ('/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None)
SHOTS = os.path.join(HERE, 'shots')
os.makedirs(SHOTS, exist_ok=True)
PORT = 8771
BASE = f'http://localhost:{PORT}/'

results = []
def check(name, cond, extra=''):
    results.append((name, bool(cond), extra))
    print(('  ok   ' if cond else '  FAIL ') + name + (('  -- ' + str(extra)) if (extra and not cond) else ''))

# ------------------------------------------------ A. the HTML on its own
class Collect(HTMLParser):
    def __init__(self):
        super().__init__(); self.links = []; self.ids = []; self.inline = 0
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if 'id' in a: self.ids.append(a['id'])
        if tag == 'a' and 'href' in a: self.links.append(a['href'])
        if 'style' in a: self.inline += 1
        if tag == 'script' and 'src' not in a: self.inline += 1

html = open(os.path.join(SITE, 'index.html'), encoding='utf-8').read()
c = Collect(); c.feed(html)
print('A. the HTML')
check('A ids are unique', len(c.ids) == len(set(c.ids)), [i for i in c.ids if c.ids.count(i) > 1])
check('A no inline scripts or styles', c.inline == 0)
outside = [h for h in c.links if h.startswith('http')]
check('A every outside link is https', all(h.startswith('https://') for h in outside), [h for h in outside if not h.startswith('https://')])
check('A the page may not connect to anything', "connect-src 'none'" in html)
check('A fragment links point at real sections', all(h[1:] in c.ids for h in c.links if h.startswith('#')))

# ------------------------------------------------ B. in the browser
tmp = tempfile.mkdtemp(prefix='ks-e2e-')
lib = subprocess.check_output(['node', os.path.join(HERE, 'make-fixtures.js'), tmp], text=True).strip()
server = subprocess.Popen([sys.executable, '-m', 'http.server', str(PORT), '--bind', '127.0.0.1', '--directory', SITE],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(0.8)

def watch(page, bag):
    page.on('console', lambda m: bag.append(('console.' + m.type, m.text)) if m.type in ('error', 'warning') else None)
    page.on('pageerror', lambda e: bag.append(('pageerror', str(e))))

def no_outside_requests(ctx, bag):
    def handle(route, request):
        if request.url.startswith(BASE): route.continue_()
        else: bag.append(request.url); route.abort()
    ctx.route('**/*', handle)

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
        errors, outside_calls = [], []

        print('B. opening the page')
        ctx = browser.new_context(viewport={'width': 1280, 'height': 900}, permissions=['clipboard-read', 'clipboard-write'])
        no_outside_requests(ctx, outside_calls)
        page = ctx.new_page(); watch(page, errors)
        page.goto(BASE + '?input')
        page.wait_for_function('() => document.querySelectorAll("#directory-rows tr").length > 0')
        rows = page.locator('#directory-rows tr').count()
        check('B the list of services is drawn from core.js', rows == 15, rows)
        check('B every service in the list has a source link', page.locator('#directory-rows tr').evaluate_all(
            'rows => rows.every(r => r.querySelector(".source a[href^=\'https://\']"))'))
        page.wait_for_selector('#hero-breaker.is-off', timeout=4000)
        check('B the breaker beside the headline switches itself off', True)
        page.screenshot(path=os.path.join(SHOTS, 'top-desktop.png'))
        page.keyboard.press('Tab'); page.keyboard.press('Tab')
        focused = page.evaluate('document.activeElement && document.activeElement.textContent.trim()')
        check('B the skip link and header links come first for keyboards', focused in ('Kill Switch', 'Find your game’s folder'), focused)

        print('C. checking a pretend Steam library')
        page.set_input_files('#folder-input', lib)
        page.wait_for_function('() => document.querySelector("#scan").hidden && /Checked 5 games/.test(document.querySelector("#results-summary").textContent)', timeout=30000)
        summary = page.inner_text('#results-summary')
        check('C the summary counts the games', summary.startswith('Checked 5 games. 2 used services that have already been switched off. 2 depend on services someone else can switch off. 1 had no switches at all.'), summary)
        names = page.locator('.panel .panel-title').all_inner_texts()
        check('C games that were switched off come first, then held, then clear', [n.lower() for n in names] == ['bee league', 'old arena', 'sky racers', 'star haul', 'quiet garden'], names)
        sky = page.locator('.panel', has=page.locator('.panel-title', has_text='Sky Racers'))
        breakers = sky.locator('.breaker .breaker-name .dymo').all_inner_texts()
        check('C Sky Racers shows PlayFab, Steam, and its own server as an unknown switch', [b.lower() for b in breakers] == ['playfab', 'steam', 'skyracers-game.com'], breakers)
        check('C the unknown switch is marked as unknown', 'Not a service we know' in sky.locator('.kind-unknown').inner_text())
        check('C Sky Racers points to Keep Playing for PlayFab', sky.locator('.next a', has_text='Keep Playing').count() == 1)
        sky.locator('.breaker-more summary').first.click()
        ev = sky.locator('.breaker-more .evidence').first.inner_text()
        check('C the evidence says where it was found', '*.playfabapi.com' in ev and 'Assembly-CSharp.dll' in ev, ev)
        report = sky.locator('.panel-meta a').get_attribute('href') or ''
        check('C the report link opens a GitHub issue', report.startswith('https://github.com/LifeboatLabs/kill-switch/issues/new?'), report[:80])
        old = page.locator('.panel', has=page.locator('.panel-title', has_text='Old Arena'))
        check('C Old Arena says GameSpy was switched off', 'Switched off on 31 May 2014' in old.inner_text())
        quiet = page.locator('.panel', has=page.locator('.panel-title', has_text='Quiet Garden'))
        check('C Quiet Garden is clear, with a caveat', 'not a promise' in quiet.inner_text())
        check('C nothing from skipped libraries or text files', 'skipped-game' not in page.inner_text('#results') and 'not-a-service-readme' not in page.inner_text('#results'))
        page.click('#copy-share')
        page.wait_for_function('() => document.querySelector("#share-status").textContent.length > 0')
        clip = page.evaluate('navigator.clipboard.readText()')
        check('C the shared summary is copied, with no file paths', clip.startswith('I checked 5 games with Kill Switch:') and 'common/' not in clip and clip.endswith('https://lifeboatlabs.github.io/kill-switch/'), clip)
        page.locator('#results').screenshot(path=os.path.join(SHOTS, 'results-desktop.png'))

        print('D. one game on its own')
        page.click('#again')
        page.set_input_files('#folder-input', os.path.join(lib, 'Star Haul'))
        page.wait_for_function('() => document.querySelector("#scan").hidden && document.querySelectorAll(".panel").length === 1', timeout=30000)
        check('D one game gets one sentence', page.inner_text('#results-summary') == 'Star Haul has 2 switches someone else holds.', page.inner_text('#results-summary'))
        held = page.locator('.panel .breaker-state').all_inner_texts()
        check('D it says who holds each switch', any('Epic Games' in h for h in held) and any('Amazon' in h for h in held), held)

        print('E. a folder with no programs')
        empty = os.path.join(tmp, 'Pictures'); os.makedirs(empty, exist_ok=True)
        open(os.path.join(empty, 'holiday.jpg'), 'wb').write(b'\xff\xd8\xff' + b'\0' * 2000)
        page.click('#again')
        page.set_input_files('#folder-input', empty)
        page.wait_for_function('() => document.querySelector("#scan").hidden && document.querySelector("#results-summary").textContent.length > 0', timeout=30000)
        check('E it says there was nothing to check', 'couldn’t find any programs' in page.inner_text('#results-summary'), page.inner_text('#results-summary'))
        check('E nothing to share', page.locator('#copy-share').is_hidden())

        check('B no outside requests', not outside_calls, outside_calls[:5])
        check('B no errors in the console', not errors, errors[:5])
        ctx.close()

        print('F. on a phone, with reduced motion')
        ctx = browser.new_context(viewport={'width': 390, 'height': 844}, device_scale_factor=2, reduced_motion='reduce')
        no_outside_requests(ctx, outside_calls)
        page = ctx.new_page(); watch(page, errors)
        page.goto(BASE + '?input')
        page.wait_for_selector('#directory-rows tr')
        check('F the big breaker is hidden on small screens', page.locator('#hero-breaker').is_hidden())
        check('F nothing is wider than the screen', page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'),
              page.evaluate('document.documentElement.scrollWidth'))
        page.screenshot(path=os.path.join(SHOTS, 'top-phone.png'))
        page.set_input_files('#folder-input', lib)
        page.wait_for_function('() => document.querySelector("#scan").hidden && document.querySelectorAll(".panel").length === 5', timeout=30000)
        check('F results fit the screen too', page.evaluate('document.documentElement.scrollWidth <= window.innerWidth'))
        page.locator('.panel').first.screenshot(path=os.path.join(SHOTS, 'panel-phone.png'))
        page.locator('#legend').screenshot(path=os.path.join(SHOTS, 'legend-phone.png'))
        check('F still no outside requests', not outside_calls, outside_calls[:5])
        check('F still no errors', not errors, errors[:5])
        ctx.close()
        browser.close()
finally:
    server.terminate()
    shutil.rmtree(tmp, ignore_errors=True)

failed = [r for r in results if not r[1]]
print(f'\n{len(results) - len(failed)} passed, {len(failed)} failed')
sys.exit(1 if failed else 0)
