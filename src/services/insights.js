/**
 * Insights — the automatic checks shown on Home. Pure functions, so they can
 * be unit tested like the other services.
 *
 *  wardrobeGaps()     which base categories are missing for a complete look
 *  forgottenItems()   items not worn for N days (a planned day counts as worn)
 *  seasonFromWeather() turns today's temperature into a generator season
 *  colourStory()      share of each colour in the wardrobe
 *  categoryMix()      how many pieces per category
 *  mostVersatile()    the piece used in the most saved outfits
 *  unusedItems()      pieces that are in no outfit yet
 *  trendingPosts()    the most liked community looks
 *  tipOfTheDay()      a styling tip that changes every day
 *  weekPlan()         requests for the empty days of a week (auto-plan)
 */
import { localIso } from '../models/index.js';
import { PALETTE } from './colourMatchingService.js';

const DAY = 24 * 60 * 60 * 1000;
const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / DAY);

/**
 * Categories the user should add before a look can be built.
 * A look is Top + Bottom + Shoes, or Dress + Shoes — so with a dress, missing
 * top/bottom is not a gap.
 * @returns {('Top'|'Bottom'|'Shoes')[]}
 */
export function wardrobeGaps(items) {
  const has = (category) => items.some((item) => item.category === category);
  const gaps = [];
  if (!has('Dress')) {
    if (!has('Top')) gaps.push('Top');
    if (!has('Bottom')) gaps.push('Bottom');
  }
  if (!has('Shoes')) gaps.push('Shoes');
  return gaps;
}

/**
 * Items not worn for `days` days.
 * "Worn" = part of an outfit planned on a day up to today. An item that was
 * never worn counts from the day it was added (createdAt); items saved before
 * createdAt existed and never worn are skipped, because their age is unknown.
 */
export function forgottenItems(state, { today = localIso(), days = 30 } = {}) {
  const lastWorn = {};
  state.plannerEntries
    .filter((entry) => entry.date <= today)
    .forEach((entry) => {
      state.outfitItems
        .filter((link) => link.outfitId === entry.outfitId)
        .forEach((link) => {
          if (!lastWorn[link.clothingItemId] || lastWorn[link.clothingItemId] < entry.date) lastWorn[link.clothingItemId] = entry.date;
        });
    });
  return state.clothingItems.filter((item) => {
    if (!item.available) return false;
    const since = lastWorn[item.id] || (item.createdAt ? item.createdAt.slice(0, 10) : null);
    return since ? daysBetween(since, today) >= days : false;
  });
}

/**
 * Season for the generator from the temperature (°C) and month.
 * Hot ≥ 27 → Summer, cold ≤ 14 → Winter, otherwise Spring (Jan–Jun) or Autumn.
 */
export function seasonFromWeather(temp, month = new Date().getMonth()) {
  if (temp >= 27) return 'Summer';
  if (temp <= 14) return 'Winter';
  return month <= 5 ? 'Spring' : 'Autumn';
}

/** WMO weather code (Open-Meteo) -> text key in i18n/strings.js. */
export function weatherKey(code) {
  if (code === 0 || code === 1) return 'wx.clear';
  if (code <= 3) return 'wx.cloudy';
  if (code === 45 || code === 48) return 'wx.fog';
  if (code >= 95) return 'wx.storm';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'wx.snow';
  return 'wx.rain';
}

export function colourStory(items) {
  const counts = {};
  items.forEach((item) => { counts[item.color] = (counts[item.color] || 0) + 1; });
  return Object.entries(counts)
    .map(([key, count]) => ({ key, count, pct: Math.round((count / items.length) * 100) }))
    .sort((a, b) => b.count - a.count);
}

export function categoryMix(items, categories) {
  return categories.map((category) => ({ category, count: items.filter((item) => item.category === category).length }));
}

export function mostVersatile(state) {
  const uses = {};
  state.outfitItems.forEach((link) => { uses[link.clothingItemId] = (uses[link.clothingItemId] || 0) + 1; });
  const [id, count] = Object.entries(uses).sort((a, b) => b[1] - a[1])[0] || [];
  const item = state.clothingItems.find((candidate) => candidate.id === id);
  return item ? { item, count } : null;
}

export function unusedItems(state) {
  const used = new Set(state.outfitItems.map((link) => link.clothingItemId));
  return state.clothingItems.filter((item) => !used.has(item.id));
}

export function trendingPosts(posts, limit = 3) {
  return [...posts].filter((post) => !post.mine).sort((a, b) => b.likes - a.likes).slice(0, limit);
}

/** Same tip all day, a new one tomorrow. Returns an index 0..count-1. */
export function tipOfTheDay(count, date = new Date()) {
  const start = new Date(date.getFullYear(), 0, 0);
  return Math.floor((date - start) / 86400000) % count;
}

/**
 * Requests for the empty days of the given week, from today on.
 * Weekdays (Sun–Thu) use the user's weekday occasion; Fri/Sat are relaxed.
 * The mood rotates so the week does not repeat itself.
 */
export function weekPlan(dates, plannedDates, { today, style = 'All', season = 'All', weekday = 'University' }) {
  const moods = ['Calm', 'Bright', 'Soft', 'Energetic', 'Bold'];
  return dates
    .map((date, index) => ({ date, index }))
    .filter(({ date }) => date >= today && !plannedDates.includes(date))
    .map(({ date, index }) => ({
      date,
      request: {
        occasion: index >= 5 ? (index === 5 ? 'Gathering' : 'EveryDay') : weekday,
        style, season, mood: moods[index % moods.length], shape: 'Any', extras: 'Auto'
      }
    }));
}

/** How many complete looks the available wardrobe can make (top·bottom·shoes + dress·shoes). */
export function possibleLooks(items) {
  const n = (category) => items.filter((item) => item.available && item.category === category).length;
  return n('Top') * n('Bottom') * n('Shoes') + n('Dress') * n('Shoes');
}

/**
 * Colours that suit an undertone: warm or cool hues for that undertone,
 * plus the neutrals. 'owned' tells whether the user already has the colour.
 */
export function undertonePalette(undertone, items) {
  const want = undertone === 'Warm' ? 'warm' : undertone === 'Cool' ? 'cool' : null;
  const owned = new Set(items.map((item) => item.color));
  return Object.entries(PALETTE)
    .filter(([, entry]) => (want ? entry.warmth === want || entry.neutral : true))
    .map(([key]) => ({ key, owned: owned.has(key) }));
}