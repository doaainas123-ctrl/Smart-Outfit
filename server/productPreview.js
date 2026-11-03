/**
 * Product preview — POST /api/product   { url }
 *
 * Opens a shop's product page and reads the product from the information
 * shops publish for Google and social media:
 *   1. JSON-LD  <script type="application/ld+json"> { "@type": "Product", … }
 *   2. Open Graph / meta tags  og:title, og:image, product:price:amount, …
 * Then downloads the main photo, so the browser can read its colour and the
 * try-on can use it even if the shop's image link changes later.
 *
 * The browser extension (and, later, a partner shop's button) may also send
 * the product details itself: { url, image, name, brand, price, currency, category }.
 * With image + name the page is not read at all; otherwise the details it
 * sends win over what the page says.
 *
 * Returns { name, brand, price, currency, category, url, imageUrl, image }
 * (image = data URL). Errors: 400 bad link, 502 page could not be opened,
 * 422 no product photo found.
 */

const MAX_HTML = 4 * 1024 * 1024;     // 4 MB
const MAX_IMAGE = 8 * 1024 * 1024;    // 8 MB
const TIMEOUT = 15000;

const HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36',
  'Accept-Language': 'en;q=0.9,ar;q=0.8'
};

/* ------------------------------------------------------------ safety */

/** Never let the server be used to open addresses inside your own network. */
function isPrivateHost(hostname) {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (host === 'localhost' || host.endsWith('.localhost') || host.endsWith('.local') || host.endsWith('.internal')) return true;
  if (host === '::1' || host === '::' || host.startsWith('fc') || host.startsWith('fd') || host.startsWith('fe80')) return true;
  const ip = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (!ip) return false;
  const [a, b] = [Number(ip[1]), Number(ip[2])];
  return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
}

/** A public http(s) URL, or null. */
export function checkUrl(raw) {
  try {
    const url = new URL(raw);
    if (!['http:', 'https:'].includes(url.protocol) || isPrivateHost(url.hostname)) return null;
    return url;
  } catch {
    return null;
  }
}

/** Read a response body, refusing anything larger than `limit` bytes. */
async function readLimited(response, limit) {
  const declared = Number(response.headers.get('content-length') || 0);
  if (declared > limit) throw new Error('too large');
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > limit) throw new Error('too large');
  return buffer;
}

/* ----------------------------------------------------------- parsing */

function decode(text = '') {
  return String(text)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/&quot;/g, '"').replace(/&apos;|&#39;/g, "'")
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .trim();
}

/** All <meta> tags as { 'og:title': '…', 'product:price:amount': '…', … }. */
function metaTags(html) {
  const tags = {};
  for (const [tag] of html.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = {};
    for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
      attrs[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4] ?? '';
    }
    const key = (attrs.property || attrs.name || attrs.itemprop || '').toLowerCase();
    if (key && attrs.content && !(key in tags)) tags[key] = decode(attrs.content);
  }
  return tags;
}

const asArray = (value) => (Array.isArray(value) ? value : value == null ? [] : [value]);
const typesOf = (node) => asArray(node && node['@type']).map(String);

/** First schema.org Product (or ProductGroup) in the page's JSON-LD blocks. */
function jsonLdProduct(html) {
  const found = [];
  const walk = (node, depth = 0) => {
    if (!node || typeof node !== 'object' || depth > 6) return;
    if (Array.isArray(node)) { node.forEach((child) => walk(child, depth + 1)); return; }
    if (typesOf(node).some((type) => type === 'Product' || type === 'ProductGroup')) found.push(node);
    ['@graph', 'mainEntity', 'itemListElement', 'item'].forEach((key) => walk(node[key], depth + 1));
  };
  for (const [, body] of html.matchAll(/<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try { walk(JSON.parse(body.trim().replace(/[\u0000-\u001f]+/g, ' '))); } catch { /* broken block: skip */ }
  }
  return found[0] || null;
}

function firstImage(image) {
  const first = asArray(image)[0];
  if (!first) return '';
  return typeof first === 'string' ? first : first.url || first.contentUrl || '';
}

function firstPrice(offers) {
  const offer = asArray(offers)[0];
  if (!offer || typeof offer !== 'object') return { price: '', currency: '' };
  const spec = asArray(offer.priceSpecification)[0] || {};
  return {
    price: String(offer.price ?? offer.lowPrice ?? spec.price ?? ''),
    currency: String(offer.priceCurrency ?? spec.priceCurrency ?? '')
  };
}

/** "Zara" from www.zara.com, "Next" from www.next.co.uk. */
function brandFromHost(hostname) {
  const parts = hostname.replace(/^www\d*\./, '').split('.');
  let label = parts.length >= 3 && ['co', 'com', 'net', 'org'].includes(parts[parts.length - 2])
    ? parts[parts.length - 3]
    : parts[parts.length - 2] || parts[0];
  label = label || hostname;
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** "Linen shirt - ZARA Saudi Arabia" -> "Linen shirt" when the tail is the shop's name. */
function stripShopName(name, brand, hostBrand) {
  const parts = name.split(/\s+[|–—-]\s+/);
  if (parts.length < 2) return name;
  const tail = parts[parts.length - 1].toLowerCase();
  const shop = [brand, hostBrand].filter(Boolean).map((b) => b.toLowerCase());
  return shop.some((b) => tail.includes(b)) ? parts.slice(0, -1).join(' - ') : name;
}

/**
 * Read the product from a page's HTML. Pure function — easy to test.
 * @returns {{name: string, brand: string, imageUrl: string, price: string, currency: string, category: string}}
 */
export function extractProduct(html, pageUrl) {
  const meta = metaTags(html);
  const product = jsonLdProduct(html) || {};
  const host = new URL(pageUrl).hostname;
  const hostBrand = brandFromHost(host);

  const brandField = asArray(product.brand)[0];
  const brand = decode((brandField && (brandField.name || (typeof brandField === 'string' ? brandField : ''))) ||
    meta['og:brand'] || meta['product:brand'] || meta['og:site_name'] || hostBrand);

  const title = (html.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '';
  const rawName = decode(product.name || meta['og:title'] || meta['twitter:title'] || title);
  const name = stripShopName(rawName, brand, hostBrand);

  const image = firstImage(product.image) || meta['og:image'] || meta['og:image:url'] || meta['og:image:secure_url'] || meta['twitter:image'] || '';
  let imageUrl = '';
  try { imageUrl = image ? new URL(decode(image), pageUrl).href : ''; } catch { imageUrl = ''; }

  const offer = firstPrice(product.offers);
  const price = offer.price || meta['product:price:amount'] || meta['og:price:amount'] || '';
  const currency = offer.currency || meta['product:price:currency'] || meta['og:price:currency'] || '';

  const categoryField = asArray(product.category)[0];
  const category = decode(typeof categoryField === 'string' ? categoryField : (categoryField && categoryField.name) || '');

  return { name, brand, imageUrl, price, currency, category };
}

/* ----------------------------------------------------------- the route */

/** Download the product photo as a data URL (JPEG/PNG/WebP preferred over AVIF). */
async function downloadImage(imageUrl, pageUrl) {
  const url = checkUrl(imageUrl);
  if (!url) throw new Error('bad image url');
  const response = await fetch(url, {
    headers: { ...HEADERS, Accept: 'image/webp,image/jpeg,image/png,image/*;q=0.8', Referer: pageUrl },
    signal: AbortSignal.timeout(TIMEOUT)
  });
  if (!response.ok) throw new Error('image HTTP ' + response.status);
  const type = (response.headers.get('content-type') || '').split(';')[0].trim();
  if (!type.startsWith('image/')) throw new Error('not an image: ' + type);
  const buffer = await readLimited(response, MAX_IMAGE);
  return `data:${type};base64,${buffer.toString('base64')}`;
}

export async function productPreview(req, res) {
  const body = req.body || {};
  const url = checkUrl(String(body.url || '').trim());
  const imageHint = body.image ? checkUrl(String(body.image).trim()) : null;
  /** A detail sent by the shop's button (short text only). */
  const hint = (key) => (['string', 'number'].includes(typeof body[key]) ? String(body[key]).trim().slice(0, 300) : '');

  // The shop's button sent the product itself (name + photo): no need to read the page.
  if (imageHint && hint('name')) {
    try {
      const image = await downloadImage(imageHint.href, url ? url.href : imageHint.href);
      return res.json({
        name: hint('name'), brand: hint('brand') || brandFromHost((url || imageHint).hostname),
        price: hint('price'), currency: hint('currency'), category: hint('category'),
        url: url ? url.href : '', imageUrl: imageHint.href, image
      });
    } catch (error) {
      console.warn('[product] could not download the photo', imageHint.href, '-', error.message);
      return res.status(422).json({ error: 'No product photo found on that page. Upload a screenshot instead.', code: 'NOT_FOUND' });
    }
  }

  if (!url) return res.status(400).json({ error: 'Paste the full link of a product page (starting with https://).', code: 'BAD_URL' });

  let html;
  let pageUrl = url.href;
  try {
    const page = await fetch(url, {
      headers: { ...HEADERS, Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8' },
      redirect: 'follow',
      signal: AbortSignal.timeout(TIMEOUT)
    });
    if (!page.ok) throw new Error('HTTP ' + page.status);
    pageUrl = page.url || url.href;                       // where redirects ended
    if (!checkUrl(pageUrl)) throw new Error('redirected to a private address');
    html = (await readLimited(page, MAX_HTML)).toString('utf8');
  } catch (error) {
    console.warn('[product] could not open', url.href, '-', error.message);
    return res.status(502).json({ error: 'Could not open that page — the shop may block it. Upload a screenshot instead.', code: 'BLOCKED' });
  }

  const product = extractProduct(html, pageUrl);
  // Details sent by the shop's button win over what the page says.
  ['name', 'brand', 'price', 'currency', 'category'].forEach((key) => { if (hint(key)) product[key] = hint(key); });
  if (imageHint) product.imageUrl = imageHint.href;
  if (!product.imageUrl) {
    return res.status(422).json({ error: 'No product photo found on that page. Upload a screenshot instead.', code: 'NOT_FOUND' });
  }
  try {
    const image = await downloadImage(product.imageUrl, pageUrl);
    res.json({ ...product, url: pageUrl, image });
  } catch (error) {
    console.warn('[product] could not download the photo', product.imageUrl, '-', error.message);
    res.status(422).json({ error: 'No product photo found on that page. Upload a screenshot instead.', code: 'NOT_FOUND' });
  }
}