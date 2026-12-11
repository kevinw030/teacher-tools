// Builds the search landing pages (edsidekick.com/classroom-timer and friends), plus sitemap.xml
// and robots.txt. These are plain static pages (no sign-in, no app code), so search engines can read
// them and visitors land on a fast page that sends them to the real tool.
//
// Content lives in scripts/landing-pages.js. Run after changing it:   node scripts/make-landing.js
// They are NOT in the main navigation (Kevin, 2026-12-11), only linked from each other and the sitemap.
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const pages = require('./landing-pages.js');
const SITE = 'https://edsidekick.com';
const MARK = '<!-- Made by scripts/make-landing.js from scripts/landing-pages.js. Edit those, not this file. -->';
const V = 'lp1211';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arrow = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14"/><path d="m13 6 6 6-6 6"/></svg>';
const check = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12.5 4.5 4.5L19 7.5"/></svg>';

function shortName(p) { return p.eyebrow; }

function page(p) {
  const url = SITE + '/' + p.slug;
  const others = pages.filter((o) => o.slug !== p.slug);
  const ld = [
    {
      '@context': 'https://schema.org', '@type': 'WebApplication', name: 'ED Sidekick ' + p.toolName,
      url: url, applicationCategory: 'EducationalApplication', operatingSystem: 'Any (runs in a web browser)',
      description: p.description, image: SITE + '/assets/landing/' + p.slug + '.webp',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
      audience: { '@type': 'EducationalAudience', educationalRole: 'teacher' },
      publisher: { '@type': 'Organization', name: 'ED Sidekick', url: SITE + '/' },
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
  ];
  return `<!doctype html>
${MARK}
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="ED Sidekick">
<meta property="og:title" content="${esc(p.title.replace(/ \| ED Sidekick$/, ''))}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/landing/${p.slug}-share.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(p.alt)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#24166B">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" type="image/png" sizes="96x96" href="/assets/icons/icon-96.png">
<link rel="icon" type="image/png" sizes="192x192" href="/assets/icons/icon-192.png">
<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Gabarito:wght@400..900&family=Atkinson+Hyperlegible+Next:wght@400..800&display=swap">
<link rel="preload" as="image" href="/assets/landing/${p.slug}.webp">
<link rel="stylesheet" href="/assets/styles.css?v=${V}">
<link rel="stylesheet" href="/assets/theme.css?v=${V}">
<link rel="stylesheet" href="/assets/landing.css?v=${V}">
<script>try{var t=(JSON.parse(localStorage.getItem('tt:settings'))||{}).theme;if(t==='light'||t==='dark')document.documentElement.setAttribute('data-theme',t)}catch(e){}</script>
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head>
<body class="lp c-${p.color}">
<header class="lp-top"><div class="lp-top-in">
  <a class="brand" href="/" aria-label="ED Sidekick, Home"><span class="logo logo-ed" aria-hidden="true">ED</span><span class="brand-name" aria-hidden="true">Sidekick</span></a>
  <nav class="lp-top-links" aria-label="ED Sidekick">
    <a class="lp-top-link" href="/games">Games</a>
    <a class="lp-top-link" href="/account">Log In</a>
    <a class="lp-top-cta" href="/account?signup=1">Sign Up Free</a>
  </nav>
</div></header>

<main>
  <section class="lp-hero" aria-labelledby="lpTitle">
    <div class="lp-hero-text">
      <p class="lp-eyebrow"><img src="${p.icon}" alt="" width="28" height="28">${esc(p.eyebrow)}</p>
      <h1 id="lpTitle">${esc(p.h1)}</h1>
      <p class="lp-lead">${esc(p.lead)}</p>
      <div class="lp-actions">
        <a class="lp-btn lp-main" href="${p.tool}"><span>${esc(p.cta)}</span>${arrow}</a>
        <a class="lp-btn lp-ghost" href="/">See Every Tool</a>
      </div>
      <ul class="lp-trust">
        <li>${check}Free Account</li>
        <li>${check}No Ads</li>
        <li>${check}Nothing to Install</li>
      </ul>
    </div>
    <figure class="lp-shot">
      <div class="lp-slab" aria-hidden="true"></div>
      <div class="lp-window">
        <div class="lp-window-bar" aria-hidden="true"><i></i><i></i><i></i><span>edsidekick.com${p.tool}</span></div>
        <img src="/assets/landing/${p.slug}.webp" width="1440" height="900" alt="${esc(p.alt)}">
      </div>
    </figure>
  </section>

  <section class="lp-sec lp-steps-sec" aria-labelledby="lpHow">
    <h2 id="lpHow">How It Works</h2>
    <ol class="lp-steps">
${p.steps.map(([t, d], i) => `      <li><span class="lp-num" aria-hidden="true">${i + 1}</span><h3>${esc(t)}</h3><p>${esc(d)}</p></li>`).join('\n')}
    </ol>
  </section>

  <section class="lp-sec" aria-labelledby="lpWhy">
    <div class="lp-sec-head">
      <h2 id="lpWhy">Built for Real Classrooms</h2>
      <p>Made by an active classroom teacher, for the way a school day actually goes.</p>
    </div>
    <div class="lp-features">
${p.features.map(([t, d]) => `      <div class="lp-feature"><h3>${esc(t)}</h3><p>${esc(d)}</p></div>`).join('\n')}
    </div>
  </section>

  <section class="lp-sec lp-faq-sec" aria-labelledby="lpFaq">
    <h2 id="lpFaq">Questions Teachers Ask</h2>
    <div class="lp-faq">
${p.faq.map(([q, a], i) => `      <details${i === 0 ? ' open' : ''}><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
    </div>
  </section>

  <section class="lp-band" aria-labelledby="lpBand">
    <img class="lp-band-mascot" src="/assets/mascot/wave.webp" width="420" height="576" alt="" loading="lazy">
    <div class="lp-band-text">
      <h2 id="lpBand">One Site Instead of Ten Tabs</h2>
      <p>The ${esc(p.toolName)} is one of dozens of tools in ED Sidekick: a Classroom Board, Morning Meeting, class games and more, all in one place.</p>
    </div>
    <div class="lp-band-actions">
      <a class="lp-btn lp-main" href="${p.tool}"><span>${esc(p.cta)}</span>${arrow}</a>
    </div>
  </section>

  <section class="lp-sec" aria-labelledby="lpMore">
    <h2 id="lpMore">More Classroom Tools</h2>
    <ul class="lp-more">
${others.map((o) => `      <li class="c-${o.color}"><a href="/${o.slug}"><img src="${o.icon}" alt="" width="48" height="48" loading="lazy"><span><b>${esc(shortName(o))}</b><small>${esc(o.h1)}</small></span>${arrow}</a></li>`).join('\n')}
    </ul>
  </section>
</main>

<footer class="lp-foot"><div class="lp-foot-in">
  <span>© ${new Date().getFullYear()} ED Sidekick</span>
  <a href="/">Home</a>
  <a href="/help/">Help</a>
  <a href="/privacy/">Privacy Policy</a>
  <a href="/terms/">Terms of Service</a>
</div></footer>
</body>
</html>
`;
}

for (const p of pages) fs.writeFileSync(path.join(root, p.slug + '.html'), page(p));

// Sitemap: the pages anyone can open without signing in, plus the landing pages.
const today = new Date().toISOString().slice(0, 10);
const urls = [
  ['/', '1.0'], ['/games', '0.8'],
  ...pages.map((p) => ['/' + p.slug, '0.9']),
  ['/help/', '0.5'], ['/privacy/', '0.3'], ['/terms/', '0.3'],
];
fs.writeFileSync(path.join(root, 'sitemap.xml'), '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map(([u, pr]) => `  <url><loc>${SITE}${u}</loc><lastmod>${today}</lastmod><priority>${pr}</priority></url>`).join('\n') + '\n</urlset>\n');
fs.writeFileSync(path.join(root, 'robots.txt'), 'User-agent: *\nAllow: /\nDisallow: /owner\n\nSitemap: ' + SITE + '/sitemap.xml\n');
console.log('Made ' + pages.length + ' landing pages, sitemap.xml and robots.txt');
