/**
 * Profile — the user's photo (initial), name, email and undertone, the five
 * counters (items, favourite outfits, days planned, likes, followers) and
 * "My community": the outfits this user has published to the feed.
 */
// Provides local state so profile edits wait for the Save button
import { useState } from 'react';
import { STYLES, UNDERTONES } from '../models/index.js';
import { COLOR_KEYS } from '../services/colourMatchingService.js';
import { Swatch } from './Onboarding.jsx';
import ItemImage from '../components/ItemImage.jsx';
import { CountUp } from '../components/Motion.jsx';
import { useLang } from '../i18n/LanguageContext.jsx';

export default function ProfileScreen({ data, onSignOut }) {
  const { state, actions, stats, myPosts } = data;
  const initial = (state.user.name || '?').slice(0, 1).toUpperCase();
  const { t, label } = useLang();
  // Keeps profile edits local until the user chooses to save them
  const [draftUser, setDraftUser] = useState(() => ({
    ...state.user,
    preferences: {
      ...(state.user.preferences || {}),
      favouriteColors: [
        ...(state.user.preferences?.favouriteColors || []),
      ],
    },
  }));
  // Shows confirmation after profile changes are saved successfully
  const [profileSaved, setProfileSaved] = useState(false);

  // Saves the editable profile details to the application data
  const saveProfile = () => {
    actions.updateUser({
      name: draftUser.name,
      undertone: draftUser.undertone,
      preferences: draftUser.preferences,
    });
    // Confirms the save action and hides the message automatically
    setProfileSaved(true);

    setTimeout(() => {
      setProfileSaved(false);
    }, 2500);
  };

  const counters = [
    { label: t('pr.items'), value: stats.items },
    { label: t('pr.favs'), value: stats.favourites },
    { label: t('pr.days'), value: stats.planned },
    { label: t('pr.likes'), value: stats.likes },
    { label: t('pr.followers'), value: stats.followers }
  ];

  return (
    <section className="screen">
      {/* Shows the user's identity clearly at the top of the profile page */}
      <section className="profile-hero">
        <div className="profile-identity">
          <span className="avatar avatar-lg profile-avatar">
            {initial}
          </span>

          <div className="profile-identity-text">
            <div className="kicker">{t('nav.Profile')}</div>

            <h1 className="h1 profile-name">
              {state.user.name || t('name')}
            </h1>

            <p className="muted profile-email">
              {state.user.email}
            </p>
          </div>
        </div>
      </section>

      {/* Keeps personal details and style preferences together in one settings card */}
      <section className="card profile-settings-card">
        <div className="profile-settings-grid">
          <div className="field">
            <label htmlFor="p-name">{t('name')}</label>

            {/* Updates the draft name without saving it immediately */}
            <input
              id="p-name"
              className="input"
              value={draftUser.name}
              onChange={(event) =>
                setDraftUser((current) => ({
                  ...current,
                  name: event.target.value,
                }))
              }
            />
          </div>

          {/* Keeps the account email visible without pretending it can be changed locally */}
          <div className="field">
            <label htmlFor="p-email">{t('email')}</label>

            <input
              id="p-email"
              className="input profile-email-input"
              value={state.user.email}
              readOnly
            />
          </div>

          <div className="field profile-wide-field">
            <label>{t('undertone')}</label>

            <div className="row profile-options-row">
              {UNDERTONES.map((option) => (
                <label className="radio" key={option}>
                  <input
                    type="radio"
                    name="undertone"
                    checked={draftUser.undertone === option}
                    onChange={() =>
                      setDraftUser((current) => ({
                        ...current,
                        undertone: option,
                      }))
                    }
                  />

                  <span className="dot" />
                  {label('tone', option)}
                </label>
              ))}
            </div>
          </div>

          <div className="field profile-wide-field">
            <label>{t('pr.colours')}</label>

            <div className="row profile-colour-row">
              {COLOR_KEYS.map((key) => {
                // Reads the currently selected colours from the unsaved profile draft
                const selectedColors =
                  draftUser.preferences.favouriteColors || [];

                return (
                  <Swatch
                    key={key}
                    colorKey={key}
                    selected={selectedColors.includes(key)}
                    onToggle={() =>
                      setDraftUser((current) => ({
                        ...current,
                        preferences: {
                          ...current.preferences,
                          favouriteColors: selectedColors.includes(key)
                            ? selectedColors.filter((k) => k !== key)
                            : [...selectedColors, key],
                        },
                      }))
                    }
                  />
                );
              })}
            </div>
          </div>

          <div className="field profile-wide-field">
            <label htmlFor="p-style">
              {t('pr.style')}
            </label>

            {/* Updates the draft style preference until the profile is saved */}
            <select
              id="p-style"
              className="input"
              value={draftUser.preferences.favouriteStyle}
              onChange={(event) =>
                setDraftUser((current) => ({
                  ...current,
                  preferences: {
                    ...current.preferences,
                    favouriteStyle: event.target.value,
                  },
                }))
              }
            >
              {STYLES.map((option) => (
                <option key={option} value={option}>
                  {label('style', option)}
                </option>
              ))}
            </select>
            {/* Saves all profile edits together instead of updating them immediately */}
            <div className="profile-save-row">
              <button
                type="button"
                className="btn btn-primary profile-save-btn"
                onClick={saveProfile}
              >
                {t('pr.save')}
              </button>
            </div>
            
            {/* Confirms that the profile changes were saved successfully */}
            {profileSaved && (
              <div className="success">
                {t('pr.saved')}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Presents account activity in a dedicated profile statistics section */}
      <section className="profile-stats-section">
        <div className="statband profile-statband">
          {counters.map((counter) => (
            <div className="profile-stat" key={counter.label}>
              <div className="big profile-stat-value">
                <CountUp value={counter.value} />
              </div>

              <div className="muted kicker profile-stat-label">
                {counter.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Displays the user's published outfits as part of the profile */}
      <section className="profile-community-section">
        <div className="profile-section-heading">
          <div>
            <h2 className="h2">{t('pr.community')}</h2>

            <p className="muted profile-section-lead">
              {t('pr.communityLead')}
            </p>
          </div>
        </div>

        {myPosts.length === 0 ? (
          <div className="profile-empty-state">
            <p className="muted">{t('pr.none')}</p>
          </div>
        ) : (
          <div className="grid profile-community-grid">
            {myPosts.map((post) => (
              <article
                className="card profile-community-card"
                key={post.id}
              >
                <div className="card-kicker">
                  {label('occ', post.occasion)} · {label('style', post.style)}
                </div>

                <h3 className="card-title profile-post-title">
                  {post.outfitName}
                </h3>

                <div className="item-row">
                  {data.postPieces(post).map((piece, index) => (
                    <ItemImage
                      key={index}
                      item={piece}
                      hex={data.hex(piece.color)}
                    />
                  ))}
                </div>

                <div className="muted profile-post-likes">
                  {t('likes', { n: post.likes })}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* Keeps the sign-out action separated from editable profile information */}
      <section className="profile-signout-section">
        <button
          type="button"
          className="btn profile-signout-btn"
          onClick={onSignOut}
        >
          {t('pr.signOut')}
        </button>
      </section>
    </section>
  );
}
