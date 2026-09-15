/**
 * Home — the welcome statement beside a collage of the user's own wardrobe,
 * then four counters. The collage stands in for item photographs: each cell
 * is the item's palette colour.
 */
export default function Home({ data, onNavigate }) {
  const { state, stats } = data;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const collage = state.clothingItems.slice(0, 9);

  const counters = [
    { label: 'Items', value: stats.items, hint: 'in your wardrobe' },
    { label: 'Favourites', value: stats.favourites, hint: 'outfits you liked' },
    { label: 'Planned', value: stats.planned, hint: 'days with a look' },
    { label: 'Shared', value: data.myPosts.length, hint: 'posts in community' }
  ];

  return (
    <section className="screen">
      <div className="split">
        <div className="plate" style={{ padding: 10 }}>
          <div className="collage">
            {collage.map((item) => (
              <div key={item.id} title={item.name} style={{ background: data.hex(item.color) }} />
            ))}
          </div>
          <div className="muted kicker" style={{ marginTop: 10, textAlign: 'center' }}>Your wardrobe</div>
        </div>

        <div>
          <div className="muted kicker">{greeting}, {state.user.name}</div>
          <h1 className="display">Same clothes<br />New possibilities</h1>
          <p className="muted" style={{ fontSize: 15, lineHeight: 1.8, maxWidth: '40ch', margin: '18px 0 24px' }}>
            Your {stats.items} saved pieces make far more looks than you think. Smart Outfit scores the
            combinations against your {state.user.undertone.toLowerCase()} undertone.
          </p>
          <div className="row">
            <button type="button" className="btn btn-primary" onClick={() => onNavigate('Outfit')}>Generate an outfit</button>
            <button type="button" className="btn btn-secondary" onClick={() => onNavigate('Wardrobe')}>Open wardrobe</button>
          </div>
        </div>
      </div>

      <hr className="hr" />
      <div className="grid">
        {counters.map((counter) => (
          <article className="card" key={counter.label}>
            <div className="card-kicker">{counter.label}</div>
            <div className="big">{counter.value}</div>
            <div className="muted">{counter.hint}</div>
          </article>
        ))}
      </div>
    </section>
  );
}
