// The name motion: cafe1941 → studio1941 → dada-studio → the DADA logo, which lands on the header's own logo while a
// sheet of paper lifts off the homepage. index.html loads this file only for visitors from the printed CAFE 1941 QR
// and /booking/ (?from=cafe1941), and keeps the page under paper until it starts.
// Only transform and opacity move, so it stays smooth while the homepage loads underneath.
(() => {
  const root = document.documentElement;
  const PAPER = '#f6f3ec', INK = '#141412', BAR = '#0f0f0e';   // the site's --paper and --ink, and its header
  const OPEN = 'cubic-bezier(.16,1,.3,1)', SHUT = 'cubic-bezier(.6,0,.9,.4)', SLIDE = 'cubic-bezier(.6,0,.3,1)', LAND = 'cubic-bezier(.76,0,.24,1)';

  // Letter outlines: Pretendard at weight 650, 1000 units to the em, measured from the baseline.
  const GLYPH = {
    'c': 'M36 -263.2Q36 -344.2 67.4 -406.2Q98.9 -468.2 156.7 -502.7Q214.6 -537.1 292.4 -537.1Q358.7 -537.1 410.1 -513.1Q461.5 -489.2 491.2 -444.6Q520.9 -400.1 524.5 -341.6H396.7Q392.3 -367.9 378.9 -388.2Q365.5 -408.5 344.2 -419.8Q323 -431.1 294.8 -431.1Q258 -431.1 230.4 -411.3Q202.9 -391.5 187.5 -354.4Q172 -317.4 172 -265.6Q172 -213.4 187.2 -175.8Q202.3 -138.2 229.9 -118.1Q257.5 -98.1 294.8 -98.1Q321.4 -98.1 342.9 -108.4Q364.4 -118.6 378.3 -138.7Q392.2 -158.8 396.7 -186.7H524.5Q520.4 -128.7 491.2 -84.2Q462 -39.7 411.4 -14.7Q360.7 10.3 293.4 10.3Q214.6 10.3 156.2 -24.4Q97.8 -59.1 66.9 -121.1Q36 -183.1 36 -263.2Z',
    'a': 'M300.2 -227.8 251.9 -223.9Q209.8 -220.4 186.1 -201.9Q162.4 -183.4 162.4 -151.6Q162.4 -130.7 173.1 -116Q183.8 -101.4 203.2 -93.7Q222.6 -86 247 -86Q281.8 -86 308.6 -99.9Q335.3 -113.8 350.1 -137.6Q365 -161.4 365 -190.1L364 -360.2Q364 -384.7 353.8 -401.9Q343.7 -419.2 323.3 -427.9Q302.8 -436.7 273.9 -436.7Q235.7 -436.7 211.4 -420.6Q187.1 -404.5 180.5 -376H51.2Q56.1 -422.2 84.2 -458.8Q112.2 -495.4 161.6 -516.3Q210.9 -537.1 277.3 -537.1Q336.6 -537.1 386 -519.1Q435.5 -501 466.8 -460.4Q498.2 -419.8 498.2 -356.1V0H370V-73.2H366.1Q353.6 -49 332.4 -30.4Q311.2 -11.8 280.6 -0.7Q250 10.4 210.2 10.4Q159 10.4 119.1 -8Q79.2 -26.4 56.2 -62.3Q33.2 -98.3 33.2 -148.5Q33.2 -231.6 88.3 -268.5Q143.3 -305.4 230.6 -310.8Q244.5 -312.2 321.6 -315.7L370.8 -317.7L371.8 -231.8Q353.8 -231.4 300.2 -227.8Z',
    'f': 'M333.7 -428.2H14.4V-530.3H333.7ZM261.3 -740.2Q284.7 -740.2 305 -738.3Q325.2 -736.4 344 -732.1V-627.9Q314.6 -631.3 299.2 -631.3Q262.6 -631.3 244.4 -615.7Q226.2 -600.1 226.2 -566.5V0H91.5V-575.8Q91.5 -628.9 112.3 -665.7Q133.2 -702.4 171.3 -721.3Q209.4 -740.2 261.3 -740.2Z',
    'e': 'M36 -262.1Q36 -343.6 67.7 -406.2Q99.3 -468.7 156.7 -502.9Q214.2 -537.1 290.1 -537.1Q359.8 -537.1 415.3 -507.7Q470.7 -478.4 502.9 -417.9Q535.2 -357.4 535.2 -269.2V-229.5H95.1V-316.9H407.4Q407.4 -351.2 392.8 -377.8Q378.2 -404.4 351.9 -419.6Q325.7 -434.8 291.9 -434.8Q256.1 -434.8 228.3 -418.1Q200.5 -401.3 184.9 -372.7Q169.3 -344 168.8 -310.2V-231.5Q168.8 -188.5 184.7 -156.9Q200.6 -125.3 229.9 -108.7Q259.2 -92 297.9 -92Q323.1 -92 343.8 -99.2Q364.5 -106.3 379.1 -118.1Q393.6 -129.9 401.1 -146.1H531Q520.2 -99.2 488.8 -63.8Q457.4 -28.5 408 -9.1Q358.5 10.3 296 10.3Q216.7 10.3 158 -22.9Q99.3 -56.2 67.7 -117.7Q36 -179.2 36 -262.1Z',
    '1': 'M352.8 0H215.1V-575.2H211.2L47.6 -471V-594.9L222.5 -707H352.8Z',
    '9': 'M592.2 -373.5Q592.7 -254.1 557.7 -167.8Q522.7 -81.6 457.8 -35.9Q392.9 9.8 305.2 9.8Q237.3 9.8 183.2 -16.9Q129.1 -43.6 95.7 -90Q62.4 -136.4 55 -195.3H189.8Q196.3 -168.6 211.9 -149Q227.4 -129.4 251.2 -118.9Q275 -108.4 305.2 -108.4Q354.1 -108.4 388.7 -136.5Q423.3 -164.6 441.2 -217.3Q459.1 -270.1 459.1 -343.1H452.1Q434.8 -312.8 407.4 -290.7Q380 -268.6 345 -256.6Q309.9 -244.7 270.9 -244.7Q208.4 -244.7 157.5 -274.3Q106.6 -303.9 77.4 -355.9Q48.2 -408 47.8 -473Q47.8 -543.1 80.8 -598.7Q113.9 -654.3 174 -685.8Q234 -717.3 311.9 -716.8Q389 -716.8 451.9 -683.2Q514.8 -649.7 553.5 -572.9Q592.2 -496.1 592.2 -373.5ZM181.2 -476.8Q181.6 -440.7 198.4 -411Q215.3 -381.4 244.7 -364Q274.2 -346.7 310.8 -346.7Q347.9 -346.7 378.4 -364.8Q408.8 -382.9 426.6 -413.1Q444.5 -443.2 444 -477.8Q444 -512.8 426.7 -542.8Q409.4 -572.7 379.7 -590.3Q350 -607.9 312.4 -607.9Q275.7 -607.9 245.5 -590.3Q215.3 -572.7 198.2 -542.8Q181.2 -512.8 181.2 -476.8Z',
    '4': 'M44.7 -237.1 346.9 -707H438.8V-554.2H382.8L184.1 -245.5V-239.6H609.7V-128.4H44.7ZM387.9 -161.4 389.8 -209.9V-707H518.9V0H387.9Z',
    's': 'M269.6 -439.6Q244.8 -439.6 224.9 -432.3Q205 -425 193.6 -411.6Q182.2 -398.1 182.2 -381.1Q181.7 -361.2 199.1 -346.8Q216.5 -332.4 254.1 -324.4L347 -304.9Q423.4 -289.2 460.6 -253.8Q497.9 -218.4 497.9 -161.3Q497.9 -110.8 469.3 -71.9Q440.7 -33 388.8 -11.4Q336.9 10.3 267.3 10.3Q198.5 10.3 148.4 -9.3Q98.3 -29 69.2 -65.9Q40.1 -102.8 33.7 -153.9H169.5Q175.9 -122.2 200.8 -105.7Q225.7 -89.2 267.2 -89.2Q295.1 -89.2 316.2 -96.2Q337.4 -103.2 349.1 -116.7Q360.7 -130.2 360.7 -148.2Q360.7 -170.5 342.7 -184.7Q324.7 -198.9 286.3 -206.8L199.7 -224.5Q124.9 -239.7 86.4 -277.7Q48 -315.7 48.5 -373Q48.5 -423 75.4 -460Q102.4 -497.1 151.9 -517.1Q201.4 -537.1 267.8 -537.1Q332.1 -537.1 380 -517.4Q427.9 -497.8 455.3 -461.4Q482.8 -425 486.3 -376H360Q354.4 -406.1 330.8 -422.8Q307.2 -439.6 269.6 -439.6Z',
    't': 'M329.7 -428.2H19.2V-530.3H329.7ZM228 -657.2V-161.1Q228 -139 234.8 -126.5Q241.5 -114 253.2 -109.1Q264.9 -104.1 281.7 -103.6Q302.9 -103.2 337 -106.1V2Q305.7 7.3 264.2 7.3Q213.2 7.3 174.7 -9Q136.2 -25.3 114.6 -58.7Q92.9 -92 93.3 -141V-657.2Z',
    'u': 'M397.7 -530.3H531.4V0H402.3V-94.9H396.5Q377.4 -48.3 336.2 -20.7Q295 6.8 236.5 6.8Q183.9 6.8 143.7 -17Q103.5 -40.8 81.1 -86Q58.6 -131.2 58.6 -192.9V-530.3H192.8V-214.9Q192.8 -182.8 204.7 -158.9Q216.6 -134.9 238.6 -121.9Q260.6 -108.8 289.2 -108.8Q317.7 -108.8 342.5 -122.1Q367.3 -135.5 382.5 -162Q397.7 -188.5 397.7 -224.7Z',
    'd': 'M37.4 -264.6Q37.4 -351.7 66.2 -413.3Q95 -474.8 144.2 -506Q193.4 -537.1 254.7 -537.1Q297.5 -537.1 327.8 -522.9Q358.1 -508.7 375.2 -488.8Q392.4 -468.9 405.8 -442.1H410.2V-707H544.9V0H412.7V-83.8H405.8Q391.9 -57.5 374.5 -38.3Q357.1 -19.1 326.8 -5.1Q296.5 8.9 254.7 8.9Q192.9 8.9 143.5 -23.2Q94.1 -55.3 65.7 -117.3Q37.4 -179.3 37.4 -264.6ZM414.1 -265.6Q414.1 -315.5 400.2 -352.1Q386.4 -388.7 359.3 -408.5Q332.3 -428.3 294 -428.3Q255.8 -428.3 229 -408Q202.2 -387.6 188.3 -350.8Q174.4 -314 174.4 -265.6Q174.4 -216.8 188.3 -179.4Q202.2 -142.1 229 -121Q255.8 -99.9 294 -99.9Q331.8 -99.9 358.8 -120.5Q385.8 -141 400 -178.6Q414.1 -216.2 414.1 -265.6Z',
    'i': 'M58.6 -530.3H192.8V0H58.6ZM49.9 -673.4Q49.9 -692.7 60.2 -708.8Q70.6 -725 87.9 -734.4Q105.3 -743.8 125.5 -743.8Q146.2 -743.8 163.6 -734.4Q181 -725 191.1 -708.8Q201.2 -692.7 201.2 -673.4Q201.2 -654.6 191.1 -638.2Q181 -621.8 163.6 -612.4Q146.2 -603 125.5 -603Q105.3 -603 87.9 -612.4Q70.6 -621.8 60.2 -638.2Q49.9 -654.6 49.9 -673.4Z',
    'o': 'M36 -263.2Q36 -345.2 67.4 -407Q98.9 -468.8 157.3 -502.9Q215.7 -537.1 293.4 -537.1Q371.1 -537.1 429.5 -502.9Q487.9 -468.8 519 -407Q550.2 -345.2 550.2 -263.2Q550.2 -182.1 519 -120.1Q487.9 -58.1 429.5 -23.9Q371.1 10.3 293.4 10.3Q215.7 10.3 157.3 -23.9Q98.9 -58.1 67.4 -120.1Q36 -182.1 36 -263.2ZM413.7 -264.1Q413.7 -312.3 400.3 -350.6Q386.9 -388.9 360 -410.9Q333.2 -433 294.3 -433Q255 -433 227.4 -410.9Q199.8 -388.9 185.9 -350.8Q172 -312.8 172 -264.1Q172 -215.4 185.9 -177.4Q199.8 -139.4 227.4 -117.3Q255 -95.3 294.3 -95.3Q333.2 -95.3 360 -117.3Q386.9 -139.4 400.3 -177.6Q413.7 -215.8 413.7 -264.1Z',
    '-': 'M383.1 -238.3H62.9V-346.8H383.1Z',
  };
  // The letters of each name and their left edges, in the same units from the middle of the screen.
  // "1941" keeps one spot through the first two names.
  const CAFE = [['c', -1785], ['a', -1262], ['f', -743], ['e', -436]];
  const YEAR = [['1', 100], ['9', 529], ['4', 1132], ['1', 1739]];
  const STUDIO = [['s', -2621], ['t', -2124], ['u', -1794], ['d', -1240], ['i', -667], ['o', -451]];
  const DADA = [['d', -2675], ['a', -2102], ['d', -1584], ['a', -1011], ['-', -492]];
  const ROOM = 2540;   // how far "studio" moves right to let "dada-" in
  const LOGO = ['M0 0H53.25A35.5 50.875 0 0 1 53.25 101.75H0Z', 'M135 0H154.75L192.75 101.75H96Z',
    'M207 0H259.25A35.5 50.875 0 0 1 259.25 101.75H207Z', 'M341 0H360.75L399.75 101.75H302Z'];

  const box = (parent, css, html = '') => {
    const el = document.createElement('div');
    el.style.cssText = 'position:absolute;' + css;
    el.innerHTML = html;
    return parent.appendChild(el);
  };
  const svg = (view, paths, color) => `<svg viewBox="${view}" fill="${color}" style="display:block;width:100%;height:100%;overflow:visible">${paths.map((d) => `<path d="${d}"/>`).join('')}</svg>`;

  // A letter turns over like a hanging sign: open at one time, shut at another. The delay follows its place on the
  // screen, so a new letter opens only after the old one there has shut.
  const turn = (el, x, open, shut) => {
    const late = (x + 2621) * .0684, long = shut ? shut + 180 - open : 420;
    const frames = [{ transform: 'scaleY(0)', offset: 0, easing: OPEN }, { transform: 'scaleY(1)', offset: 420 / long }];
    if (shut) frames.push({ transform: 'scaleY(1)', offset: 1 - 180 / long, easing: SHUT }, { transform: 'scaleY(0)', offset: 1 });
    el.animate(frames, { duration: long, delay: open + late, fill: 'both' });
  };
  const move = (el, from, to, delay, duration, easing) => el.animate({ transform: [from, to] }, { delay, duration, easing, fill: 'both' });

  function start() {
    const mark = document.querySelector('header .logo svg').getBoundingClientRect();
    const barH = document.querySelector('header').offsetHeight;
    const layer = document.createElement('div');
    layer.setAttribute('aria-hidden', 'true');
    layer.style.cssText = 'position:fixed;inset:0;z-index:9999;touch-action:none';
    document.body.appendChild(layer);
    const W = layer.clientWidth, H = layer.clientHeight;
    const F = Math.min(W * .152, H * .2, 112), em = F / 1000, base = H * .482;   // letter size and baseline

    // The sheet reaches 120px below the screen: nothing shows behind a phone browser's see-through toolbar.
    const sheet = box(layer, `inset:0 0 -120px;background:${PAPER}`);
    move(sheet, 'translateY(0)', `translateY(${barH - H - 120}px)`, 3500, 780, LAND);

    const letters = (parent, list, open, shut, moved = 0) => list.forEach(([ch, x]) => {
      const el = box(parent, `left:${W / 2 + x * em}px;top:${base - .82 * F}px;width:${F}px;height:${1.1 * F}px;transform-origin:0 ${.47 * F}px;will-change:transform`,
        svg('0 -820 1000 1100', [GLYPH[ch]], INK));
      turn(el, x + moved, open, shut);
    });
    letters(layer, CAFE, -20, 760);
    letters(layer, YEAR, -20, 1430);
    const studio = box(layer, 'inset:0;will-change:transform');
    letters(studio, STUDIO, 940, 2700);
    move(studio, 'translateX(0)', `translateX(${ROOM * em}px)`, 1800, 560, SLIDE);
    letters(layer, DADA, 2010, 2700);

    // The logo opens in the middle, then lands on the header's logo. It is drawn twice: in ink on the paper, and in
    // white inside the header bar that comes down over it. The bar's inside moves against the bar, so both stay in line.
    const w = 3.754 * F, h = w * .255, left = (W - w) / 2, top = base - .35 * F - h / 2;
    const logo = (parent, color, parts) => {
      const el = box(parent, `left:${left}px;top:${top}px;width:${w}px;height:${h}px;transform-origin:0 0;will-change:transform`);
      parts.forEach((paths) => box(el, 'inset:0;will-change:transform', svg('0 0 400 102', paths, color)));
      move(el, 'translate(0px,0px) scale(1)', `translate(${mark.left - left}px,${mark.top - top}px) scale(${mark.width / w})`, 3500, 780, LAND);
      return [...el.children];
    };
    logo(layer, INK, LOGO.map((d) => [d])).forEach((el, i) => turn(el, [0, 96, 207, 302][i] * 9.385 - 1877, 2890));
    const bar = box(layer, `inset:0 0 auto;height:${barH}px;overflow:hidden;background:${BAR};will-change:transform`);
    const inside = box(bar, `inset:0 0 auto;height:${H}px;will-change:transform`);
    move(bar, `translateY(${-barH}px)`, 'translateY(0px)', 3820, 460, OPEN);
    move(inside, `translateY(${barH}px)`, 'translateY(0px)', 3820, 460, OPEN);
    logo(inside, '#fff', [LOGO]);

    // The homepage's first words ran their own entrance (lpIn) under the paper: turn it back, so it runs as the paper leaves.
    const words = [...document.querySelectorAll('.lp-mark, .lp-tag')].flatMap((el) => el.getAnimations());
    words.forEach((a) => { a.currentTime = -3950; });

    root.classList.remove('name-motion');   // the sheet above has taken over from the paper that waited
    const off = new AbortController(), listen = { signal: off.signal, passive: true };
    const gone = () => { layer.remove(); off.abort(); };
    const leave = (delay, duration) => { layer.animate({ opacity: [1, 0] }, { delay, duration, fill: 'forwards' }).onfinish = gone; };
    leave(4290, 150);
    setTimeout(gone, 8000);   // never left on the page, whatever happens

    // A tap, a key or the wheel skips it, and so does turning the phone.
    const skip = () => { off.abort(); words.forEach((a) => a.finish()); leave(0, 220); };
    layer.addEventListener('pointerdown', skip, listen);
    addEventListener('keydown', skip, listen);
    addEventListener('wheel', skip, listen);
    addEventListener('resize', () => { if (layer.clientWidth !== W) skip(); }, listen);
  }

  // The header and the first words are near the top of the page: start as soon as they are there.
  (function wait() {
    if (!root.classList.contains('name-motion')) return;   // took too long, and the page is already showing
    if (document.querySelector('.lp-tag')) start(); else requestAnimationFrame(wait);
  })();
})();
