import React from 'react';

/* Stores the content used by each fashion category page */
const CATEGORY_DATA = {
  Women: {
    title: "Women's Style",
    subtitle: 'Curated pieces and outfit ideas for every occasion.',
    categories: ['Dresses', 'Tops', 'Bottoms', 'Outerwear', 'Shoes'],
    looks: ['Everyday Chic', 'Elegant', 'Smart Casual', 'Weekend']
  },

  Men: {
    title: "Men's Style",
    subtitle: 'Build polished looks for work, weekends, and everyday wear.',
    categories: ['Shirts', 'T-Shirts', 'Pants', 'Jackets', 'Shoes'],
    looks: ['Casual', 'Smart Casual', 'Formal', 'Streetwear']
  },

  Kids: {
    title: "Kids' Style",
    subtitle: 'Comfortable, practical, and playful outfits for every day.',
    categories: ['Tops', 'Bottoms', 'Sets', 'Outerwear', 'Shoes'],
    looks: ['Everyday', 'Smart', 'Playtime', 'Weekend']
  }
};

/* Displays a reusable fashion page for Women, Men, or Kids */
export default function CategoryScreen({
  category = 'Women',
  onNavigate
}) {
  const data = CATEGORY_DATA[category];

  return (
    <section className="screen category-screen">
      {/* Introduces the selected fashion category */}
      <header className="category-hero">
        <div>
          <div className="muted kicker">Explore Smart Outfit</div>

          <h1 className="display category-title">
            {data.title}
          </h1>

          <p className="muted lead category-lead">
            {data.subtitle}
          </p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate?.('Outfit')}
          >
            Generate My Outfit
          </button>
        </div>

        <div className="category-hero-visual">
          <span>{category}</span>
        </div>
      </header>

      {/* Shows the main clothing types available in this category */}
      <section className="category-section">
        <div className="home-section-heading">
          <div className="muted kicker">Browse</div>
          <h2 className="h2">Shop by Type</h2>
        </div>

        <div className="category-type-grid">
          {data.categories.map((item) => (
            <button
              key={item}
              type="button"
              className="category-type-card"
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      {/* Presents outfit inspiration instead of functioning as a full online store */}
      <section className="category-section">
        <div className="home-section-heading">
          <div className="muted kicker">Inspiration</div>
          <h2 className="h2">Featured Looks</h2>
        </div>

        <div className="category-look-grid">
          {data.looks.map((look) => (
            <article
              key={look}
              className="category-look-card"
            >
              <span className="category-look-label">
                {category}
              </span>

              <h3>{look}</h3>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate?.('Outfit')}
              >
                Try This Style
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Connects fashion discovery back to the user's Smart Outfit wardrobe */}
      <section className="category-wardrobe-cta">
        <div>
          <div className="muted kicker">Smart Styling</div>
          <h2 className="h2">Make it yours</h2>
          <p className="muted">
            Combine new style inspiration with pieces already in your wardrobe.
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate?.('Wardrobe')}
        >
          Open My Wardrobe
        </button>
      </section>
    </section>
  );
}