/**
 * App — the top navigation bar and screen switch.
 * Nav: Home · Wardrobe · Outfit · Community · Planner · Profile (avatar).
 * All state lives in useAppData(); screens are presentational.
 */
import { useState } from 'react';
import { useAppData } from './hooks/useAppData.js';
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
  const initial = (data.state.user.name || '?').slice(0, 1).toUpperCase();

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
        {screen === 'Profile' && <ProfileScreen data={data} />}
      </main>
    </>
  );
}
