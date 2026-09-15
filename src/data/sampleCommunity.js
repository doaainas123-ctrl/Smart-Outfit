/**
 * Demo community feed seeded on first run. In production these records come
 * from the server (one row per shared outfit, joined to its author).
 */
export const SAMPLE_POSTS = [
  { id: 'c1', authorName: 'Lama A.',  authorInitials: 'L', outfitName: 'Quiet campus morning', occasion: 'University', style: 'Casual',  category: 'Top',       undertone: 'Warm',    colors: ['beige', 'brown', 'white'],  likes: 34 },
  { id: 'c2', authorName: 'Reem S.',  authorInitials: 'R', outfitName: 'Interview, second round', occasion: 'Work',     style: 'Formal',  category: 'Outerwear', undertone: 'Cool',    colors: ['navy', 'white', 'black'],   likes: 58 },
  { id: 'c3', authorName: 'Nora K.',  authorInitials: 'N', outfitName: 'Olive evening gathering', occasion: 'Gathering', style: 'Classic', category: 'Bottom',   undertone: 'Warm',    colors: ['olive', 'camel', 'brown'],  likes: 21 },
  { id: 'c4', authorName: 'Hind M.',  authorInitials: 'H', outfitName: 'Sunday run and errands',  occasion: 'Sport',     style: 'Sporty',  category: 'Shoes',    undertone: 'Neutral', colors: ['grey', 'white', 'blue'],    likes: 12 },
  { id: 'c5', authorName: 'Sara Y.',  authorInitials: 'S', outfitName: 'Airport in three layers', occasion: 'Travel',    style: 'Casual',  category: 'Outerwear',undertone: 'Cool',    colors: ['black', 'grey', 'pink'],    likes: 46 },
  { id: 'c6', authorName: 'Jood T.',  authorInitials: 'J', outfitName: 'Golden hour lecture',     occasion: 'University', style: 'Classic', category: 'Top',     undertone: 'Warm',    colors: ['camel', 'white', 'brown'],  likes: 29 }
];
