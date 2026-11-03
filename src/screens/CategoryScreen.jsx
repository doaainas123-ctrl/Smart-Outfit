import React from 'react';
import { useLang } from '../i18n/LanguageContext.jsx';

/*
 * Stores the content used by each fashion category page.
 * Every text has its English and Arabic version: [English, Arabic].
 */
const CATEGORY_DATA = {
  Women: {
    title: ["Women's Style", 'ستايل النساء'],
    subtitle: ['Curated pieces and outfit ideas for every occasion.', 'قطع مختارة وأفكار إطلالات لكل مناسبة.'],
    categories: [['Dresses', 'فساتين'], ['Tops', 'بلوزات'], ['Bottoms', 'تنانير وبناطيل'], ['Outerwear', 'جاكيتات ومعاطف'], ['Shoes', 'أحذية']],
    looks: [['Everyday Chic', 'أناقة يومية'], ['Elegant', 'راقية'], ['Smart Casual', 'كاجوال أنيق'], ['Weekend', 'عطلة نهاية الأسبوع']]
  },

  Men: {
    title: ["Men's Style", 'ستايل الرجال'],
    subtitle: ['Build polished looks for work, weekends, and everyday wear.', 'نسّق إطلالات مرتبة للعمل والعطلة وكل يوم.'],
    categories: [['Shirts', 'قمصان'], ['T-Shirts', 'تيشيرتات'], ['Pants', 'بناطيل'], ['Jackets', 'جاكيتات'], ['Shoes', 'أحذية']],
    looks: [['Casual', 'كاجوال'], ['Smart Casual', 'كاجوال أنيق'], ['Formal', 'رسمي'], ['Streetwear', 'ستريت وير']]
  },

  Kids: {
    title: ["Kids' Style", 'ستايل الأطفال'],
    subtitle: ['Comfortable, practical, and playful outfits for every day.', 'إطلالات مريحة وعملية ومرحة لكل يوم.'],
    categories: [['Tops', 'بلوزات'], ['Bottoms', 'بناطيل وشورتات'], ['Sets', 'أطقم'], ['Outerwear', 'جاكيتات ومعاطف'], ['Shoes', 'أحذية']],
    looks: [['Everyday', 'يومي'], ['Smart', 'مرتب'], ['Playtime', 'وقت اللعب'], ['Weekend', 'عطلة نهاية الأسبوع']]
  }
};

/* Displays a reusable fashion page for Women, Men, or Kids */
export default function CategoryScreen({
  category = 'Women',
  onNavigate
}) {
  const { t, ar } = useLang();
  const data = CATEGORY_DATA[category];
  // picks the English or the Arabic text of a pair
  const pick = ([en, arabic]) => (ar ? arabic : en);

  return (
    <section className="screen category-screen">
      {/* Introduces the selected fashion category */}
      <header className="category-hero">
        <div>
          <div className="muted kicker">{t('cs.kicker')}</div>

          <h1 className="display category-title">
            {pick(data.title)}
          </h1>

          <p className="muted lead category-lead">
            {pick(data.subtitle)}
          </p>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => onNavigate?.('Outfit')}
          >
            {t('cs.generate')}
          </button>
        </div>

        <div className="category-hero-visual">
          <span>{t(`cat.${category}`)}</span>
        </div>
      </header>

      {/* Shows the main clothing types available in this category */}
      <section className="category-section">
        <div className="home-section-heading">
          <div className="muted kicker">{t('cs.browse')}</div>
          <h2 className="h2">{t('cs.byType')}</h2>
        </div>

        <div className="category-type-grid">
          {data.categories.map((item) => (
            <button
              key={item[0]}
              type="button"
              className="category-type-card"
            >
              {pick(item)}
            </button>
          ))}
        </div>
      </section>

      {/* Presents outfit inspiration instead of functioning as a full online store */}
      <section className="category-section">
        <div className="home-section-heading">
          <div className="muted kicker">{t('cs.inspo')}</div>
          <h2 className="h2">{t('cs.featured')}</h2>
        </div>

        <div className="category-look-grid">
          {data.looks.map((look) => (
            <article
              key={look[0]}
              className="category-look-card"
            >
              <span className="category-look-label">
                {t(`cat.${category}`)}
              </span>

              <h3>{pick(look)}</h3>

              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => onNavigate?.('Outfit')}
              >
                {t('cs.tryStyle')}
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Connects fashion discovery back to the user's Smart Outfit wardrobe */}
      <section className="category-wardrobe-cta">
        <div>
          <div className="muted kicker">{t('cs.smart')}</div>
          <h2 className="h2">{t('cs.makeYours')}</h2>
          <p className="muted">
            {t('cs.combine')}
          </p>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => onNavigate?.('Wardrobe')}
        >
          {t('cs.openWardrobe')}
        </button>
      </section>
    </section>
  );
}
