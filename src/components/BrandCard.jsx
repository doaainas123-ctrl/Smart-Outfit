/**
 * BrandCard — one brand as a white card: its logo big, its name under it.
 * Clicking opens the shop's own website in a new tab. Used by the sliding
 * line on Home and by the grid on the Brands page.
 *
 * The logo is the shop's own site icon, loaded live from its domain
 * (nothing is copied into the project); until it loads, or if it fails,
 * the brand's first letter shows instead.
 */
const logo = (shop) => `https://www.google.com/s2/favicons?domain=${new URL(shop.url).hostname}&sz=256`;

export default function BrandCard({ shop, ar, hidden = false, style }) {
  const name = ar ? shop.ar : shop.name;
  return (
    <a className="card brand-card" href={shop.url} target="_blank" rel="noopener noreferrer" title={name}
      aria-hidden={hidden || undefined} tabIndex={hidden ? -1 : undefined} style={style}>
      <span className="shop-logo brand-card-logo">
        <span className="shop-mono" aria-hidden="true">{shop.name.replace(/[^A-Za-z]/g, '').slice(0, 1)}</span>
        {/* hidden until it has loaded, so a slow or blocked image never shows as broken */}
        <img src={logo(shop)} alt="" loading="lazy" style={{ opacity: 0 }}
          onLoad={(event) => { event.currentTarget.style.opacity = 1; }}
          onError={(event) => { event.currentTarget.style.display = 'none'; }} />
      </span>
      <span className="brand-card-name">{name}</span>
    </a>
  );
}
