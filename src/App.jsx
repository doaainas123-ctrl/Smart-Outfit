/**
 * App — the top navigation bar and screen switch.
 * Nav: Home · Wardrobe · Outfit · Community · Planner · Profile (avatar).
 * All state lives in useAppData(); screens are presentational.
 */
import { useState } from 'react';
import { useAppData } from './hooks/useAppData.js';
import { currentUser, signOut } from './services/authService.js';
import SignIn from './components/SignIn.jsx';
import Onboarding from './components/Onboarding.jsx';
import Home from './components/Home.jsx';
import Wardrobe from './components/Wardrobe.jsx';
import OutfitScreen from './components/OutfitScreen.jsx';
import Community from './components/Community.jsx';
import Planner from './components/Planner.jsx';
import ProfileScreen from './components/ProfileScreen.jsx';

const TABS = ['Home', 'Wardrobe', 'Outfit', 'Community', 'Planner'];

export default function App() {
  const data = useAppData();
  const [screen, setScreen] = useState('Home');
  const [session, setSession] = useState(() => currentUser());
  const initial = (data.state.user.name || '?').slice(0, 1).toUpperCase();

  // Session but no saved preferences yet -> the onboarding form comes first.
  if (session && !data.state.user.preferences.onboarded) {
    return (
      <Onboarding
        user={data.state.user}
        onFinish={({ favouriteStyle, favouriteColors, undertone }) => {
          data.actions.updateUser({
            undertone,
            preferences: { ...data.state.user.preferences, favouriteStyle, favouriteColors, onboarded: true }
          });
          setScreen('Home');
        }}
      />
    );
  }

  // No session -> the sign-in page replaces the whole app.
  if (!session) {
    return (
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
          setScreen('Home');
          setSession(user);
        }}
      />
    );
  }

  return (
    <>
      <nav className="nav topbar">
        <div className="nav-brand">Smart Outfit</div>
        <div className="topbar-links">
          {TABS.map((name) => (
            <button
              key={name}
              type="button"
              className={`tab ${screen === name ? 'tab-active' : ''}`}
              onClick={() => setScreen(name)}
            >
              {name}
            </button>
          ))}
          <button
            type="button"
            className={`avatar avatar-sm ${screen === 'Profile' ? 'avatar-active' : ''}`}
            title="Profile"
            onClick={() => setScreen('Profile')}
          >
            {initial}
          </button>
        </div>
      </nav>

      <main className="app">
        {screen === 'Home' && <Home data={data} onNavigate={setScreen} />}
        {screen === 'Wardrobe' && <Wardrobe data={data} />}
        {screen === 'Outfit' && <OutfitScreen data={data} />}
        {screen === 'Community' && <Community data={data} />}
        {screen === 'Planner' && <Planner data={data} />}
        {screen === 'Profile' && <ProfileScreen data={data} onSignOut={() => { signOut(); setSession(null); data.actions.reload(); }} />}
      </main>
    </>
  );
}
