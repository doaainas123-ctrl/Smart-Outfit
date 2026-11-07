/**
 * App — the top navigation bar and screen switch.
 * Nav: Home · Wardrobe · Outfit · Bag · Community · Planner · Categories (Women, Men, Kids, Brands) · language flag · Profile (avatar).
 * All state lives in useAppData(); screens are presentational.
 * The `key` on <main> replays the page-enter animation on every tab or
 * language change.
 */
import { useState } from 'react';
import { useAppData } from './hooks/useAppData.js';
import { currentUser, signOut } from './services/authService.js';
import { hasPendingTry } from './services/productService.js';
import { LanguageToggle, useLang } from './i18n/LanguageContext.jsx';
import SignIn from './screens/SignIn.jsx';
import Onboarding from './screens/Onboarding.jsx';
import Home from './screens/Home.jsx';
import Wardrobe from './screens/Wardrobe.jsx';
import OutfitScreen from './screens/OutfitScreen.jsx';
import Community from './screens/Community.jsx';
import Planner from './screens/Planner.jsx';
import ProfileScreen from './screens/ProfileScreen.jsx';
import Bag from './screens/Bag.jsx';
import BrandsScreen from './screens/BrandsScreen.jsx';

const TABS = ['Home', 'Wardrobe', 'Outfit', 'Bag', 'Brands', 'Community', 'Planner'];

export default function App() {
  const data = useAppData();
  const { t, lang } = useLang();
  // A product sent by a shop's try link opens straight on the Bag.
  const startScreen = () => (hasPendingTry() ? 'Bag' : 'Home');
  const [screen, setScreen] = useState(startScreen);
  const [session, setSession] = useState(() => currentUser());
  const initial = (data.state.user.name || '?').slice(0, 1).toUpperCase();

  const go = (name) => {
    setScreen(name);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Session but no saved preferences yet -> the onboarding form comes first.
  if (session && !data.state.user.preferences.onboarded) {
    return (
      <>
        <LanguageToggle style={{ position: 'fixed', top: 18, insetInlineEnd: 18, zIndex: 6 }} />
        <Onboarding
          user={data.state.user}
          onFinish={({ favouriteStyle, favouriteColors, undertone, gender }) => {
            data.actions.updateUser({
              undertone,
              preferences: { ...data.state.user.preferences, favouriteStyle, favouriteColors, gender, onboarded: true }
            });
            setScreen(startScreen());
          }}
        />
      </>
    );
  }

  // No session -> the sign-in page replaces the whole app.
  if (!session) {
    return (
      <>
        <LanguageToggle style={{ position: 'fixed', top: 18, insetInlineEnd: 18, zIndex: 6 }} />
        <SignIn
          onSignedIn={(user, mode) => {
            data.actions.reload();          // switch to this account's own store
            if (mode === 'signup') {
              // A brand-new account always starts un-onboarded, so the form shows.
              data.actions.updateUser({
                name: user.name, email: user.email, undertone: 'Neutral',
                preferences: { favouriteStyle: 'Casual', favouriteColors: [], community: false, onboarded: false }
              });
            } else {
              data.actions.updateUser({ name: user.name, email: user.email });
            }
            setScreen(startScreen());
            setSession(user);
          }}
        />
      </>
    );
  }

  return (
    <>
      <nav className="nav topbar">
        <div className="nav-brand">{t('brand')}</div>
        <div className="topbar-links">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              className={`tab ${screen === name ? 'tab-active' : ''}`}
              onClick={() => go(name)}
            >
              {t(`nav.${name}`)}
            </button>
          ))}

          <LanguageToggle />
          <button
            type="button"
            className={`avatar avatar-sm ${screen === 'Profile' ? 'avatar-active' : ''}`}
            title={t('nav.Profile')}
            onClick={() => go('Profile')}
          >
            {initial}
          </button>
        </div>
      </nav>

      <main className="app" key={`${screen}-${lang}`}>
        {/* Displays the Home page */}
        {screen === 'Home' && (
          <Home
            data={data}
            onNavigate={go}
          />
        )}
        
        {screen === 'Wardrobe' && <Wardrobe data={data} />}
        {screen === 'Outfit' && <OutfitScreen data={data} />}
        {screen === 'Bag' && <Bag data={data} />}
        {screen === 'Brands' && <BrandsScreen onNavigate={go} />}
        {screen === 'Community' && <Community data={data} />}
        {screen === 'Planner' && <Planner data={data} />}
        {screen === 'Profile' && <ProfileScreen data={data} onSignOut={() => { signOut(); setSession(null); data.actions.reload(); }} />}
      </main>
    </>
  );
}
