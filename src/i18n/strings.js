/**
 * All interface text of Smart Outfit in English (en) and Arabic (ar).
 *
 * A value is either a string — `{name}` placeholders are filled from the
 * variables passed to t() — or a function (vars) => string, used where Arabic
 * grammar needs it (numbers and plurals, adjective agreement).
 *
 * Arabic rules followed throughout:
 *  - "إطلالة" (outfit) and "درجة البشرة" (undertone) are feminine, so the
 *    adjectives that describe them are feminine (رسمية، هادئة، دافئة).
 *  - Plurals follow the Arabic number rules: 1, 2 (dual), 3–10, 11+.
 *  - Digits stay Western (0-9) as is common in Saudi apps, and dates are
 *    always Gregorian (see LanguageContext.formatDate).
 */

/** Arabic plural: one / two / few (3–10) / many (11+). */
export function arPlural(n, one, two, few, many) {
  if (n === 1) return one;
  if (n === 2) return two;
  if (n >= 3 && n <= 10) return `${n} ${few}`;
  return `${n} ${many}`;
}

export const LABELS = {
  en: {
    cat: { Top: 'Top', Bottom: 'Bottom', Dress: 'Dress', Shoes: 'Shoes', Outerwear: 'Outerwear', Accessory: 'Accessory' },
    style: { All: 'All styles', Casual: 'Casual', Formal: 'Formal', Sporty: 'Sporty', Classic: 'Classic' },
    mood: { Bright: 'Bright', Calm: 'Calm', Bold: 'Bold', Soft: 'Soft', Energetic: 'Energetic' },
    occ: { EveryDay: 'EveryDay', University: 'University', Work: 'Work', Gathering: 'Gathering', Sport: 'Sport', Travel: 'Travel' },
    season: { All: 'All seasons', Summer: 'Summer', Winter: 'Winter', Spring: 'Spring', Autumn: 'Autumn' },
    tone: { Warm: 'Warm', Cool: 'Cool', Neutral: 'Neutral' },
    shape: { Any: 'Any', Separates: 'Top + bottom', Dress: 'Dress' },
    extras: { Include: 'Include accessories', Auto: 'Auto (by occasion)', None: 'No extras' },
    color: {
      black: 'Black', white: 'White', grey: 'Grey', beige: 'Beige', brown: 'Brown', camel: 'Camel', navy: 'Navy',
      blue: 'Blue', green: 'Green', olive: 'Olive', red: 'Red', pink: 'Pink', purple: 'Purple', yellow: 'Yellow'
    },
    day: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  },
  ar: {
    cat: { Top: 'قطعة علوية', Bottom: 'قطعة سفلية', Dress: 'فستان', Shoes: 'حذاء', Outerwear: 'معطف', Accessory: 'إكسسوار' },
    style: { All: 'كل الأنماط', Casual: 'كاجوال', Formal: 'رسمي', Sporty: 'رياضي', Classic: 'كلاسيكي' },
    mood: { Bright: 'مشرق', Calm: 'هادئ', Bold: 'جريء', Soft: 'ناعم', Energetic: 'حيوي' },
    occ: { EveryDay: 'كل يوم', University: 'الجامعة', Work: 'العمل', Gathering: 'التجمعات', Sport: 'الرياضة', Travel: 'السفر' },
    season: { All: 'كل المواسم', Summer: 'صيف', Winter: 'شتاء', Spring: 'ربيع', Autumn: 'خريف' },
    tone: { Warm: 'دافئة', Cool: 'باردة', Neutral: 'محايدة' },
    shape: { Any: 'أي نوع', Separates: 'علوي + سفلي', Dress: 'فستان' },
    extras: { Include: 'مع إكسسوارات', Auto: 'تلقائي (حسب المناسبة)', None: 'بدون إضافات' },
    color: {
      black: 'أسود', white: 'أبيض', grey: 'رمادي', beige: 'بيج', brown: 'بني', camel: 'جملي', navy: 'كحلي',
      blue: 'أزرق', green: 'أخضر', olive: 'زيتي', red: 'أحمر', pink: 'وردي', purple: 'بنفسجي', yellow: 'أصفر'
    },
    day: ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'],
    // Agreement forms used inside sentences
    styleFem: { Casual: 'كاجوال', Formal: 'رسمية', Sporty: 'رياضية', Classic: 'كلاسيكية' },
    moodFem: { Bright: 'مشرقة', Calm: 'هادئة', Bold: 'جريئة', Soft: 'ناعمة', Energetic: 'حيوية' },
    moodDef: { Bright: 'المشرق', Calm: 'الهادئ', Bold: 'الجريء', Soft: 'الناعم', Energetic: 'الحيوي' },
    occFor: { EveryDay: 'لكل يوم', University: 'للجامعة', Work: 'للعمل', Gathering: 'للتجمعات', Sport: 'للرياضة', Travel: 'للسفر' },
    seasonDef: { All: 'كل المواسم', Summer: 'الصيف', Winter: 'الشتاء', Spring: 'الربيع', Autumn: 'الخريف' },
    toneDef: { Warm: 'الدافئة', Cool: 'الباردة', Neutral: 'المحايدة' }
  }
};

export const STRINGS = {
  en: {
    brand: 'Smart Outfit',
    'nav.Home': 'Home', 'nav.Wardrobe': 'Wardrobe', 'nav.Outfit': 'Outfit', 'nav.Community': 'Community', 'nav.Planner': 'Planner', 'nav.Profile': 'Profile',
    'lang.switch': 'التبديل إلى العربية', 'lang.short': 'ع',
    cancel: 'Cancel', close: 'Close', edit: 'Edit', remove: 'Remove', delete: 'Delete',
    like: '♡ Like', liked: '♥ Liked',
    likes: ({ n }) => `${n} ${n === 1 ? 'like' : 'likes'}`,
    name: 'Name', email: 'Email', password: 'Password', undertone: 'Undertone',
    category: 'Category', style: 'Style', season: 'Season', mood: 'Mood', occasion: 'Occasion', colour: 'Colour',
    all: 'All',

    'signin.lead': 'Sign in to your wardrobe.', 'signin.leadNew': 'Create your account.',
    'signin.namePh': 'Douaa', 'signin.passPh': 'at least 6 characters',
    'signin.submit': 'Sign in', 'signin.create': 'Create account',
    'signin.toNew': 'New here? Create an account', 'signin.toOld': 'Have an account? Sign in',
    'auth.forgot': 'Forgot password?', 'auth.forgotTitle': 'Reset your password', 'auth.forgotLead': 'Enter your email and we will send you a 6-digit code.',
    'auth.resetLead': 'Enter the code from the email and choose a new password.', 'auth.sendCode': 'Send code',
    'auth.code': 'Code from the email', 'auth.newPass': 'New password', 'auth.saveNew': 'Save new password',
    'auth.resetDone': 'Password changed ✓ — sign in with your new password.',
    'auth.verifyTitle': 'Confirm your email', 'auth.verifyLead': 'We sent a 6-digit code to your email to make sure it is yours.',
    'auth.verifyBtn': 'Verify and create account', 'auth.continue': 'Continue',
    'auth.sent': ({ email }) => `Code sent to ${email} — check your inbox (and spam).`, 'auth.resend': 'Send the code again', 'auth.back': '← Back',

    'ob.kicker': 'Almost there', 'ob.title': 'Tell us your taste',
    'ob.lead': 'Three quick questions — they shape every suggestion and appear in your profile.',
    'ob.style': 'Which style do you prefer?', 'ob.colours': 'Favourite colours — pick any',
    'ob.none': 'Nothing picked yet — that is fine too.', 'ob.tone': 'Your skin undertone', 'ob.save': 'Save and continue',

    'home.morning': 'Good morning', 'home.afternoon': 'Good afternoon', 'home.evening': 'Good evening',
    'home.greet': '{greeting}, {name} 👋',
    'home.title': 'Same clothes\nNew possibilities',
    'home.lead': ({ n, tone }) => `Your ${n} saved pieces make far more looks than you think. Smart Outfit scores the combinations against your ${tone.toLowerCase()} undertone.`,
    'home.generate': 'Generate an outfit ✨', 'home.openWardrobe': 'Open wardrobe',
    'home.empty': 'Your wardrobe is empty — add your first item 👗', 'home.yourWardrobe': 'Your wardrobe',
    'home.rail': 'Your pieces, on rotation',
    'count.items': 'Items', 'count.itemsHint': 'in your wardrobe',
    'count.favs': 'Favourites', 'count.favsHint': 'outfits you liked',
    'count.planned': 'Planned', 'count.plannedHint': 'days with a look',
    'count.shared': 'Shared', 'count.sharedHint': 'posts in community',

    'wx.kicker': "Today's weather",
    'wx.line': ({ temp, season }) => `${temp}° near you — we'll dress you for ${season.toLowerCase()}.`,
    'wx.tip.Summer': 'Light, breathable fabrics.', 'wx.tip.Winter': 'Layer up — outerwear helps.',
    'wx.tip.Spring': 'One light layer is enough.', 'wx.tip.Autumn': 'One light layer is enough.',
    'wx.cta': 'Dress me for today',
    'wx.clear': 'Clear sky', 'wx.cloudy': 'Cloudy', 'wx.fog': 'Fog', 'wx.rain': 'Rain', 'wx.snow': 'Snow', 'wx.storm': 'Thunderstorm',

    'gap.kicker': 'Wardrobe gaps',
    'gap.Top': 'No tops yet — every look starts with one.',
    'gap.Bottom': 'No bottoms yet — trousers or a skirt complete a look.',
    'gap.Shoes': 'No shoes yet — no look is complete without them.',
    'gap.shopAt': 'Shop at',

    'old.kicker': 'Forgotten pieces 💤',
    'old.line': ({ n }) => `${n} ${n === 1 ? 'piece has' : 'pieces have'} not been worn for 30 days. Give them a turn this week.`,
    'old.cta': 'Style them', 'old.note': 'A planned day counts as worn.',

    'man.text': 'For years, fashion told us to keep buying. More trends, more hauls, more clothes. But your wardrobe does not need more — it needs to be seen, and worn.',
    'feat.kicker': 'How Smart Outfit works',
    'feat.see': 'See', 'feat.seeTitle': 'Your wardrobe, all in one place', 'feat.seeBody': 'Add a photo of each piece — the colour is detected for you.', 'feat.seeCta': 'Open wardrobe',
    'feat.wear': 'Wear', 'feat.wearTitle': 'An outfit in one click', 'feat.wearBody': 'Every combination is scored on colour, undertone, style, mood and today\'s weather.', 'feat.wearCta': 'Generate an outfit',
    'feat.plan': 'Plan', 'feat.planTitle': 'A calm, planned week', 'feat.planBody': 'Put a look on each day and see which pieces you have forgotten.', 'feat.planCta': 'Open planner',
    'feat.share': 'Share', 'feat.shareTitle': 'Style with others', 'feat.shareBody': 'Publish your looks, follow friends, and a like saves theirs to your favourites.', 'feat.shareCta': 'Visit community',
'otd.kicker': 'Outfit of the day ✨', 'otd.lead': 'Picked for you automatically — your style, your undertone and today\'s weather.',
    'otd.another': 'Show another', 'otd.planToday': 'Wear it today', 'otd.empty': 'Add a top, a bottom and shoes (or a dress and shoes) and a look appears here every morning.',
    'wk.kicker': 'Your week', 'wk.title': 'Plan the whole week in one tap',
    'wk.lead': ({ n }) => n ? `${n} empty ${n === 1 ? 'day' : 'days'} left this week.` : 'Every day this week has a look. 🎉',
    'wk.auto': 'Plan my week automatically ⚡', 'wk.done': ({ n }) => `Done — ${n} ${n === 1 ? 'day' : 'days'} planned.`, 'wk.open': 'Open planner', 'wk.free': 'free',
    'an.kicker': 'Wardrobe analysis', 'an.title': 'What your wardrobe says about you',
    'an.colours': 'Colour story', 'an.mix': 'Pieces by category', 'an.versatile': 'Most versatile piece',
    'an.versatileLine': ({ n }) => `In ${n} saved ${n === 1 ? 'outfit' : 'outfits'}.`, 'an.noVersatile': 'Save a few outfits and your hardest-working piece shows up here.',
    'an.unused': 'Not in any outfit yet', 'an.unusedLine': ({ n }) => `${n} ${n === 1 ? 'piece is' : 'pieces are'} waiting for their first look.`, 'an.allUsed': 'Every piece is part of an outfit. 👏',
    'tr.kicker': 'Trending in the community 🔥', 'tr.cta': 'See all looks',
    'tip.kicker': 'Tip of the day 💡',
    'tip.0': 'Build each outfit around one hero piece and keep the rest quiet.',
    'tip.1': 'Neutrals — black, white, beige, navy — make any bright colour easier to wear.',
    'tip.2': 'Repeat a colour twice in a look (shoes and bag, for example) and it instantly feels planned.',
    'tip.3': 'Tonal dressing: wear three shades of the same colour for an effortless, expensive look.',
    'tip.4': 'Plan tomorrow\'s outfit tonight — mornings become calmer.',
    'tip.5': 'Roll your sleeves or tuck your top: small changes make the same piece look new.',
    'tip.6': 'Before buying, check how many outfits the new piece would make with what you own.',
'man.hint': 'Move your mouse here ✦', 'str.a': 'Notice what you', 'str.b': 'love', 'str.c': 'wearing.',
    'str.lead': 'From Tokyo to Riyadh, style speaks every language. Scroll through the world — then find your own.',
    'str.end': 'And understand your style.',
    'band.words': 'Style ✦ Plan ✦ Wear ✦ Share ✦ Repeat ✦',
    'ob.gender': 'Are you male or female?', 'mq.male': 'Male', 'mq.female': 'Female',
    'mq.kicker': 'Fashion mannequin', 'mq.try': 'Try on mannequin 🧍',
    'ai.go': 'Generate realistic mannequin ✨', 'ai.busy': 'Dressing your mannequin…', 'ai.wait': 'Dressing your mannequin… this takes up to 40 seconds',
    'ai.front': 'Front', 'ai.side': 'Side', 'ai.back': 'Back',
    'ai.success_msg': '✨ Your mannequin is ready', 'ai.back_to_mannequin': '← Back to mannequin',
    'ai.noServer': 'The server is not running — start it with npm run dev.',
    'ai.note': 'Made by AI from your photos — colours and details may differ slightly. Side and back are imagined.',
    'mq.homeTitle': 'Try your Favourite outfits on Fashion Mannequin', 'mq.homeLead': 'See every saved look dressed on a mannequin before you wear it.',
    'mq.homeCta': 'Try them on',
    'sea.kicker': 'Your year in clothes', 'sea.title': 'A wardrobe for every season',
    'sea.line': ({ n }) => `${n} ${n === 1 ? 'piece' : 'pieces'} ready`, 'sea.cta': 'Dress for it',
    'sea.Summer': 'Light linen, bright mornings and long evenings.', 'sea.Winter': 'Coats, knits and deep, warm colours.',
    'sea.Spring': 'Soft layers and fresh pastels.', 'sea.Autumn': 'Earth tones, boots and one good jacket.', 'orb.kicker': 'Around your wardrobe', 'orb.title': 'Smart Outfit helps you see what you', 'orb.accent': 'own.',
    'orb.lead': ({ n }) => `${n} pieces, turning into endless combinations as you scroll.`, 'orb.cta': 'Style a look',
    'lb.idea': 'Idea', 'lb.saved': 'Saved', 'lb.save': '♡ Save', 'lb.of': '{n} of {total}', 'lb.more': 'Generate more looks',
    'lb.kicker': 'Your lookbook', 'lb.title': 'Scroll through your looks',
    'lb.empty': 'Like or save a few outfits and they line up here as your personal lookbook.',
    'pl.kicker': 'Possible outfits', 'pl.line': ({ n }) => `Your wardrobe can already make ${n} complete ${n === 1 ? 'look' : 'looks'} — without buying anything.`,
    'pl.cta': 'Show me some',
    'ut.kicker': 'Colours that love you', 'ut.title': ({ tone }) => `Picked for your ${tone.toLowerCase()} undertone`,
    'ut.owned': 'in your wardrobe', 'ut.missing': 'try it', 'ut.shop': 'Find this colour',
    'end.title': 'Ready to get dressed?', 'end.lead': 'Same clothes, new possibilities — every single day.',
    'shop.kicker': 'Shop the world', 'shop.title': 'Missing a piece? Find it here.',
    'shop.invite.0': 'Treat yourself — your next favourite is one click away 🛍️',
    'shop.invite.1': 'New season, new pieces. Take a look ✨',
    'shop.invite.2': 'Fill the gaps in your wardrobe with something you love 💛',
    'shop.invite.3': 'Window-shopping counts as inspiration 👀',
    'shop.invite.4': 'Find the one piece that makes ten new outfits 🧩',
    'shop.invite.5': 'A little browsing never hurt anyone 😉',
    'shop.visit': 'Visit', 'shop.note': "Opens the shop's own website in a new tab.",
    'shop.page': 'Show shops {n}', 'shop.tier.street': 'High street', 'shop.tier.sport': 'Sport', 'shop.tier.luxury': 'Luxury',

    'w.title': 'Clothing items 👗', 'w.shown': '{n} of {total} items shown',
    'w.add': 'Add new item', 'w.closeForm': 'Close form', 'w.filter': 'Filter items', 'w.filterPh': 'search by name or colour',
    'w.none': 'No items match these filters.', 'w.laundry': 'In laundry', 'w.available': 'Available',

    'f.kicker': 'Add clothing item', 'f.namePh': 'White cotton shirt',
    'f.preview': 'Photo preview', 'f.photo': 'Photo (optional)',
    'f.hint': ({ w, h }) => `Best result: a portrait photo (3:4) of the single item, centred on a plain light background. JPG or PNG, up to 10 MB — it is resized to ${w} × ${h} px automatically.`,
    'f.detected': '🎨 Colour detected from the photo: {c} — change it above if it isn\'t right.',
    'f.removePhoto': 'Remove photo', 'f.save': 'Save item', 'f.needName': 'Give the item a name so you can find it later.',
    'f.rename': 'Rename this item',

    'o.title': 'A good day to get dressed ☀️', 'o.box': 'Your next outfit, waiting!! ✨',
    'o.lead': 'Choose a style and a mood; every combination in your wardrobe is scored on colour harmony, your undertone, style and season.',
    'o.shape': 'Outfit type', 'o.extras': 'Accessories', 'o.generate': 'Generate',
    'o.wxSeason': ({ season, temp }) => `Season set from today's weather: ${season} (${temp}°)`,
    'o.own': 'Prefer to style it yourself?', 'o.ownLead': 'Pick pieces from your wardrobe and save them as your own outfit.',
    'o.ownBtn': 'Make my own outfit ✂️',
    'o.pick': 'Pick a style and a mood, then press Generate.',
    'o.missing': ({ list }) => `Add at least one item in: ${list} — a look needs a top + bottom + shoes, or a dress + shoes.`,
    'o.orDress': 'or a Dress instead',
    'o.noMatch': 'No combination matched those choices.',
    'o.noDress': 'You don\'t have a dress in your wardrobe yet — add one in Wardrobe to get dress looks.',
    'o.items': 'Clothing items', 'o.hideItems': 'Hide clothing items',
    'o.likedMsg': 'Added to your favourite outfits.', 'o.plan': 'Add to plan', 'o.plannedMsg': 'Saved to favourites and planned for today.',
    'o.favs': 'Favourite outfits 🤍', 'o.favsLead': 'Everything you liked here or in the community.',
    'o.whichDay': 'Which day?', 'o.replace': 'That day already has an outfit — it will be replaced.',
    'o.savePlan': 'Save to planner', 'o.plannedFor': 'Planned for {day} 🗓️', 'o.addPlanner': 'Add to planner',
    'o.publish': 'Publish', 'o.unpublish': 'Unpublish',

    'c2.edit': 'Edit outfit ✏️', 'c2.new': 'Make your own outfit ✂️', 'c2.name': 'Outfit name', 'c2.namePh': 'Friday coffee look',
    'c2.empty': 'Your wardrobe is empty — add items first 👗', 'c2.pick2': 'Pick at least two items to see the score.',
    'c2.saveChanges': 'Save changes', 'c2.save': 'Save outfit',

    'cm.title': 'Community 🌷', 'cm.search': 'Search outfits', 'cm.searchPh': 'outfit name',
    'cm.note': 'Undertone is pre-set to your own ({tone}); the search box matches outfit names.',
    'cm.none': 'No shared outfits match this search.', 'cm.you': '{name} (you)', 'cm.tone': '{tone} undertone',
    'cm.yours': 'Your post', 'cm.following': 'Following', 'cm.follow': 'Follow', 'cm.inFavs': '♥ In favourites',
    'cm.removePost': 'Remove post', 'cm.saved': 'Saved to your favourite outfits', 'cm.likeSaves': 'A like saves it to your favourites',

    'p.title': 'Planner 🗓️', 'p.prev': 'Previous week', 'p.next': 'Next week',
    'p.hint': 'Plan a look from Outfit → Favourite outfits → Add to planner.',
    'p.empty': 'Empty', 'p.line': 'A well-planned week leads to a more confident you',

    'pr.colours': 'Favourite colours', 'pr.style': 'Preferred style',
    'pr.items': 'Items', 'pr.favs': 'Favourites', 'pr.days': 'Days planned', 'pr.likes': 'Likes', 'pr.followers': 'Followers',
    'pr.community': 'My community', 'pr.communityLead': 'The outfits you have published to the feed.',
    'pr.none': 'You have not published an outfit yet — publish one from your favourites.', 'pr.signOut': 'Sign out'
  },

  ar: {
    brand: 'سمارت أوتفت',
    'nav.Home': 'الرئيسية', 'nav.Wardrobe': 'خزانتي', 'nav.Outfit': 'إطلالتي', 'nav.Community': 'المجتمع', 'nav.Planner': 'المخطط', 'nav.Profile': 'الملف الشخصي',
    'lang.switch': 'Switch to English', 'lang.short': 'EN',
    cancel: 'إلغاء', close: 'إغلاق', edit: 'تعديل', remove: 'إزالة', delete: 'حذف',
    like: '♡ إعجاب', liked: '♥ أعجبني',
    likes: ({ n }) => (n === 0 ? 'لا إعجابات' : arPlural(n, 'إعجاب واحد', 'إعجابان', 'إعجابات', 'إعجابًا')),
    name: 'الاسم', email: 'البريد الإلكتروني', password: 'كلمة المرور', undertone: 'درجة البشرة',
    category: 'الفئة', style: 'النمط', season: 'الموسم', mood: 'المزاج', occasion: 'المناسبة', colour: 'اللون',
    all: 'الكل',

    'signin.lead': 'سجّل الدخول إلى خزانتك.', 'signin.leadNew': 'أنشئ حسابك.',
    'signin.namePh': 'دعاء', 'signin.passPh': '6 أحرف على الأقل',
    'signin.submit': 'تسجيل الدخول', 'signin.create': 'إنشاء حساب',
    'signin.toNew': 'جديد هنا؟ أنشئ حسابًا', 'signin.toOld': 'لديك حساب؟ سجّل الدخول',
    'auth.forgot': 'نسيت كلمة المرور؟', 'auth.forgotTitle': 'إعادة تعيين كلمة المرور', 'auth.forgotLead': 'أدخل بريدك الإلكتروني وسنرسل لك رمزًا من 6 أرقام.',
    'auth.resetLead': 'أدخل الرمز من البريد واختر كلمة مرور جديدة.', 'auth.sendCode': 'أرسل الرمز',
    'auth.code': 'الرمز من البريد', 'auth.newPass': 'كلمة المرور الجديدة', 'auth.saveNew': 'احفظ كلمة المرور الجديدة',
    'auth.resetDone': 'تم تغيير كلمة المرور ✓ — سجّل الدخول بكلمة المرور الجديدة.',
    'auth.verifyTitle': 'أكّد بريدك الإلكتروني', 'auth.verifyLead': 'أرسلنا رمزًا من 6 أرقام إلى بريدك للتأكد أنه لك.',
    'auth.verifyBtn': 'تحقّق وأنشئ الحساب', 'auth.continue': 'متابعة',
    'auth.sent': ({ email }) => `أُرسل الرمز إلى ${email} — تفقّد البريد الوارد (والرسائل غير المرغوب فيها).`, 'auth.resend': 'أرسل الرمز مرة أخرى', 'auth.back': '→ رجوع',

    'ob.kicker': 'اقتربنا', 'ob.title': 'أخبرنا عن ذوقك',
    'ob.lead': 'ثلاثة أسئلة سريعة — تشكّل كل اقتراح وتظهر في ملفك الشخصي.',
    'ob.style': 'ما النمط الذي تفضّله؟', 'ob.colours': 'ألوانك المفضلة — اختر ما تشاء',
    'ob.none': 'لم تختر شيئًا بعد — لا بأس بذلك.', 'ob.tone': 'درجة بشرتك', 'ob.save': 'احفظ وتابع',

    'home.morning': 'صباح الخير', 'home.afternoon': 'مساء الخير', 'home.evening': 'مساء الخير',
    'home.greet': '{greeting} يا {name} 👋',
    'home.title': 'نفس الملابس\nإمكانيات جديدة',
    'home.lead': ({ n, toneDef }) => `قطعك المحفوظة (${n}) تصنع إطلالات أكثر مما تتوقع. يقيّم سمارت أوتفت كل تنسيق وفق درجة بشرتك ${toneDef}.`,
    'home.generate': 'أنشئ إطلالة ✨', 'home.openWardrobe': 'افتح الخزانة',
    'home.empty': 'خزانتك فارغة — أضف أول قطعة 👗', 'home.yourWardrobe': 'خزانتك',
    'home.rail': 'قطعك، في دوران مستمر',
    'count.items': 'القطع', 'count.itemsHint': 'في خزانتك',
    'count.favs': 'المفضلة', 'count.favsHint': 'إطلالات أعجبتك',
    'count.planned': 'المخطط لها', 'count.plannedHint': 'أيام لها إطلالة',
    'count.shared': 'المنشورة', 'count.sharedHint': 'منشورات في المجتمع',

    'wx.kicker': 'طقس اليوم',
    'wx.line': ({ temp, seasonDef }) => `${temp}° في منطقتك — سنختار لك ملابس ${seasonDef}.`,
    'wx.tip.Summer': 'أقمشة خفيفة ومريحة.', 'wx.tip.Winter': 'البس طبقات — المعطف يفيدك.',
    'wx.tip.Spring': 'طبقة خفيفة واحدة تكفي.', 'wx.tip.Autumn': 'طبقة خفيفة واحدة تكفي.',
    'wx.cta': 'نسّق لي إطلالة اليوم',
    'wx.clear': 'سماء صافية', 'wx.cloudy': 'غائم', 'wx.fog': 'ضباب', 'wx.rain': 'أمطار', 'wx.snow': 'ثلوج', 'wx.storm': 'عاصفة رعدية',

    'gap.kicker': 'نواقص الخزانة',
    'gap.Top': 'لا توجد لديك قطع علوية بعد — كل إطلالة تبدأ بواحدة.',
    'gap.Bottom': 'لا توجد لديك قطع سفلية بعد — بنطال أو تنورة يكملان الإطلالة.',
    'gap.Shoes': 'لا توجد لديك أحذية بعد — لا تكتمل أي إطلالة بدونها.',
    'gap.shopAt': 'تسوّق من',

    'old.kicker': 'قطع منسية 💤',
    'old.line': ({ n }) => `${arPlural(n, 'قطعة واحدة لم تُلبس', 'قطعتان لم تُلبسا', 'قطع لم تُلبس', 'قطعة لم تُلبس')} منذ 30 يومًا. امنحها فرصة هذا الأسبوع.`,
    'old.cta': 'نسّقها في إطلالة', 'old.note': 'اليوم المخطط له يُحسب كأنك لبستها.',

    'man.text': 'لسنوات طويلة أخبرتنا الموضة أن نشتري المزيد. صيحات أكثر، ومشتريات أكثر، وملابس أكثر. لكن خزانتك لا تحتاج المزيد — بل تحتاج أن تُرى، وأن تُلبس.',
    'feat.kicker': 'كيف يعمل سمارت أوتفت',
    'feat.see': 'شاهد', 'feat.seeTitle': 'خزانتك كلها في مكان واحد', 'feat.seeBody': 'أضف صورة لكل قطعة — ويُكتشف لونها تلقائيًا.', 'feat.seeCta': 'افتح الخزانة',
    'feat.wear': 'البس', 'feat.wearTitle': 'إطلالة بنقرة واحدة', 'feat.wearBody': 'نقيّم كل تنسيق حسب اللون ودرجة البشرة والنمط والمزاج وطقس اليوم.', 'feat.wearCta': 'أنشئ إطلالة',
    'feat.plan': 'خطّط', 'feat.planTitle': 'أسبوع هادئ ومخطّط', 'feat.planBody': 'ضع إطلالة لكل يوم واكتشف القطع التي نسيتها.', 'feat.planCta': 'افتح المخطط',
    'feat.share': 'شارك', 'feat.shareTitle': 'تنسيق مع الآخرين', 'feat.shareBody': 'انشر إطلالاتك وتابع صديقاتك، والإعجاب يحفظ إطلالاتهن في مفضلتك.', 'feat.shareCta': 'زيارة المجتمع',
'otd.kicker': 'إطلالة اليوم ✨', 'otd.lead': 'اخترناها لك تلقائيًا — حسب نمطك ودرجة بشرتك وطقس اليوم.',
    'otd.another': 'اعرض غيرها', 'otd.planToday': 'سألبسها اليوم', 'otd.empty': 'أضف قطعة علوية وسفلية وحذاء (أو فستانًا وحذاء) وستظهر هنا إطلالة كل صباح.',
    'wk.kicker': 'أسبوعك', 'wk.title': 'خطّط أسبوعك كاملًا بنقرة واحدة',
    'wk.lead': ({ n }) => (n ? `${arPlural(n, 'بقي يوم واحد فارغ', 'بقي يومان فارغان', 'أيام فارغة متبقية', 'يومًا فارغًا متبقيًا')} هذا الأسبوع.` : 'لكل يوم هذا الأسبوع إطلالة. 🎉'),
    'wk.auto': 'خطّط أسبوعي تلقائيًا ⚡', 'wk.done': ({ n }) => `تم — ${arPlural(n, 'خُطط ليوم واحد', 'خُطط ليومين', 'أيام خُطط لها', 'يومًا خُطط له')}.`, 'wk.open': 'افتح المخطط', 'wk.free': 'فارغ',
    'an.kicker': 'تحليل الخزانة', 'an.title': 'ماذا تقول خزانتك عنك',
    'an.colours': 'قصة الألوان', 'an.mix': 'القطع حسب الفئة', 'an.versatile': 'القطعة الأكثر استخدامًا',
    'an.versatileLine': ({ n }) => `موجودة في ${arPlural(n, 'إطلالة واحدة محفوظة', 'إطلالتين محفوظتين', 'إطلالات محفوظة', 'إطلالة محفوظة')}.`, 'an.noVersatile': 'احفظ بعض الإطلالات وستظهر هنا قطعتك الأكثر استخدامًا.',
    'an.unused': 'لم تدخل أي إطلالة بعد', 'an.unusedLine': ({ n }) => `${arPlural(n, 'قطعة واحدة تنتظر', 'قطعتان تنتظران', 'قطع تنتظر', 'قطعة تنتظر')} أول إطلالة لها.`, 'an.allUsed': 'كل قطعة جزء من إطلالة. 👏',
    'tr.kicker': 'الأكثر رواجًا في المجتمع 🔥', 'tr.cta': 'كل الإطلالات',
    'tip.kicker': 'نصيحة اليوم 💡',
    'tip.0': 'ابنِ كل إطلالة حول قطعة بارزة واحدة، واجعل الباقي هادئًا.',
    'tip.1': 'الألوان المحايدة — الأسود والأبيض والبيج والكحلي — تجعل أي لون زاهٍ أسهل في اللبس.',
    'tip.2': 'كرّر اللون مرتين في الإطلالة (الحذاء والحقيبة مثلًا) لتبدو مخططة بعناية.',
    'tip.3': 'تدرّج اللون الواحد: ثلاث درجات من اللون نفسه تمنحك إطلالة أنيقة بلا جهد.',
    'tip.4': 'جهّز إطلالة الغد الليلة — ليصبح صباحك أهدأ.',
    'tip.5': 'اطوِ الأكمام أو أدخل القميص: تغييرات صغيرة تجعل القطعة نفسها تبدو جديدة.',
    'tip.6': 'قبل الشراء، احسب كم إطلالة ستصنعها القطعة الجديدة مع ما تملكه.',
'man.hint': 'حرّك الماوس هنا ✦', 'str.a': 'لاحظ ما', 'str.b': 'تحبّ', 'str.c': 'أن ترتديه.',
    'str.lead': 'من طوكيو إلى الرياض، للأناقة لغة يفهمها الجميع. تجوّل في العالم — ثم اكتشف أسلوبك.',
    'str.end': 'وافهم أسلوبك.',
    'band.words': 'نسّق ✦ خطّط ✦ البس ✦ شارك ✦ كرّر ✦',
    'ob.gender': 'هل أنت ذكر أم أنثى؟', 'mq.male': 'ذكر', 'mq.female': 'أنثى',
    'mq.kicker': 'مانيكان الأزياء', 'mq.try': 'جرّبها على المانيكان 🧍',
    'ai.go': 'أنشئ مانيكان واقعي ✨', 'ai.busy': 'نُلبس المانيكان…', 'ai.wait': 'نُلبس المانيكان… قد يستغرق ذلك حتى ٤٠ ثانية',
    'ai.front': 'أمام', 'ai.side': 'جانب', 'ai.back': 'خلف',
    'ai.success_msg': '✨ المانيكان جاهز', 'ai.back_to_mannequin': 'رجوع إلى المانيكان →',
    'ai.noServer': 'الخادم لا يعمل — شغّليه بالأمر npm run dev.',
    'ai.note': 'صُنعت بالذكاء الاصطناعي من صورك — قد تختلف الألوان والتفاصيل قليلًا. الجانب والخلف تخيّليان.',
    'mq.homeTitle': 'جرّب إطلالاتك المفضلة على مانيكان الأزياء', 'mq.homeLead': 'شاهد كل إطلالة محفوظة على المانيكان قبل أن تلبسها.',
    'mq.homeCta': 'جرّبها الآن',
    'sea.kicker': 'عامك بالملابس', 'sea.title': 'خزانة لكل موسم',
    'sea.line': ({ n }) => `${arPlural(n, 'قطعة واحدة جاهزة', 'قطعتان جاهزتان', 'قطع جاهزة', 'قطعة جاهزة')}`, 'sea.cta': 'نسّق له',
    'sea.Summer': 'كتان خفيف، صباحات مشرقة وأمسيات طويلة.', 'sea.Winter': 'معاطف وتريكو وألوان دافئة عميقة.',
    'sea.Spring': 'طبقات ناعمة وألوان باستيل منعشة.', 'sea.Autumn': 'ألوان ترابية وأحذية طويلة وجاكيت واحد جيد.', 'orb.kicker': 'حول خزانتك', 'orb.title': 'سمارت أوتفت يساعدك أن ترى ما', 'orb.accent': 'تملكه.',
    'orb.lead': ({ n }) => `${n} قطعة تتحول إلى تنسيقات لا تنتهي وأنت تمرّر.`, 'orb.cta': 'نسّق إطلالة',
    'lb.idea': 'فكرة', 'lb.saved': 'محفوظة', 'lb.save': '♡ احفظ', 'lb.of': '{n} من {total}', 'lb.more': 'أنشئ إطلالات أكثر',
    'lb.kicker': 'دفتر إطلالاتك', 'lb.title': 'مرّر بين إطلالاتك',
    'lb.empty': 'أعجبك أو احفظ بعض الإطلالات وستصطف هنا كدفتر إطلالاتك الخاص.',
    'pl.kicker': 'الإطلالات الممكنة', 'pl.line': ({ n }) => `خزانتك تصنع الآن ${arPlural(n, 'إطلالة كاملة واحدة', 'إطلالتين كاملتين', 'إطلالات كاملة', 'إطلالة كاملة')} — دون شراء أي شيء.`,
    'pl.cta': 'أرني بعضها',
    'ut.kicker': 'ألوان تحبّك', 'ut.title': ({ toneDef }) => `مختارة لبشرتك ${toneDef}`,
    'ut.owned': 'في خزانتك', 'ut.missing': 'جرّبه', 'ut.shop': 'ابحث عن هذا اللون',
    'end.title': 'جاهز لتتأنّق؟', 'end.lead': 'نفس الملابس، وإمكانيات جديدة — كل يوم.',
    'shop.kicker': 'تسوّق من العالم', 'shop.title': 'ينقصك شيء؟ تجده هنا.',
    'shop.invite.0': 'دلّل نفسك — قطعتك المفضلة القادمة على بُعد نقرة 🛍️',
    'shop.invite.1': 'موسم جديد وقطع جديدة. ألقِ نظرة ✨',
    'shop.invite.2': 'املأ نواقص خزانتك بشيء تحبه 💛',
    'shop.invite.3': 'التسوّق بالنظر إلهام أيضًا 👀',
    'shop.invite.4': 'اعثر على القطعة التي تصنع عشر إطلالات جديدة 🧩',
    'shop.invite.5': 'قليل من التصفّح لا يضر أحدًا 😉',
    'shop.visit': 'زيارة', 'shop.note': 'يفتح موقع المتجر الرسمي في نافذة جديدة.',
    'shop.page': 'عرض المتاجر {n}', 'shop.tier.street': 'أزياء يومية', 'shop.tier.sport': 'رياضي', 'shop.tier.luxury': 'فاخر',

    'w.title': 'قطع الملابس 👗', 'w.shown': 'تظهر {n} من {total} قطعة',
    'w.add': 'أضف قطعة جديدة', 'w.closeForm': 'أغلق النموذج', 'w.filter': 'ابحث في القطع', 'w.filterPh': 'ابحث بالاسم أو اللون',
    'w.none': 'لا توجد قطع تطابق هذه الفلاتر.', 'w.laundry': 'في الغسيل', 'w.available': 'متاحة',

    'f.kicker': 'إضافة قطعة ملابس', 'f.namePh': 'قميص قطني أبيض',
    'f.preview': 'معاينة الصورة', 'f.photo': 'الصورة (اختيارية)',
    'f.hint': ({ w, h }) => `أفضل نتيجة: صورة طولية (3:4) للقطعة وحدها في المنتصف على خلفية فاتحة. JPG أو PNG حتى 10 ميغابايت — يُعاد ضبط حجمها تلقائيًا إلى ${w} × ${h} بكسل.`,
    'f.detected': '🎨 اكتُشف اللون من الصورة: {c} — غيّره بالأعلى إن لم يكن صحيحًا.',
    'f.removePhoto': 'إزالة الصورة', 'f.save': 'حفظ القطعة', 'f.needName': 'أعطِ القطعة اسمًا لتجدها لاحقًا.',
    'f.rename': 'أعد تسمية هذه القطعة',

    'o.title': 'يوم جميل لتتأنّق ☀️', 'o.box': 'إطلالتك القادمة بانتظارك!! ✨',
    'o.lead': 'اختر النمط والمزاج؛ نقيّم كل تنسيق في خزانتك حسب انسجام الألوان ودرجة بشرتك والنمط والموسم.',
    'o.shape': 'نوع الإطلالة', 'o.extras': 'الإكسسوارات', 'o.generate': 'أنشئ',
    'o.wxSeason': ({ seasonDef, temp }) => `اختير الموسم من طقس اليوم: ${seasonDef} (${temp}°)`,
    'o.own': 'تفضّل تنسيقها بنفسك؟', 'o.ownLead': 'اختر قطعًا من خزانتك واحفظها كإطلالتك الخاصة.',
    'o.ownBtn': 'أنشئ إطلالتي بنفسي ✂️',
    'o.pick': 'اختر النمط والمزاج ثم اضغط «أنشئ».',
    'o.missing': ({ list }) => `أضف قطعة واحدة على الأقل من: ${list} — تحتاج الإطلالة إلى قطعة علوية وسفلية وحذاء، أو فستان وحذاء.`,
    'o.orDress': 'أو فستان بدلًا منها',
    'o.noMatch': 'لم يتطابق أي تنسيق مع هذه الاختيارات.',
    'o.noDress': 'لا يوجد فستان في خزانتك بعد — أضف فستانًا من صفحة الخزانة لتحصل على إطلالات بالفستان.',
    'o.items': 'قطع الإطلالة', 'o.hideItems': 'إخفاء القطع',
    'o.likedMsg': 'أُضيفت إلى إطلالاتك المفضلة.', 'o.plan': 'أضف للمخطط', 'o.plannedMsg': 'حُفظت في المفضلة وأُضيفت لمخطط اليوم.',
    'o.favs': 'الإطلالات المفضلة 🤍', 'o.favsLead': 'كل ما أعجبك هنا أو في المجتمع.',
    'o.whichDay': 'أي يوم؟', 'o.replace': 'لهذا اليوم إطلالة بالفعل — سيتم استبدالها.',
    'o.savePlan': 'احفظ في المخطط', 'o.plannedFor': 'أُضيفت ليوم {day} 🗓️', 'o.addPlanner': 'أضف إلى المخطط',
    'o.publish': 'انشر', 'o.unpublish': 'إلغاء النشر',

    'c2.edit': 'تعديل الإطلالة ✏️', 'c2.new': 'أنشئ إطلالتك ✂️', 'c2.name': 'اسم الإطلالة', 'c2.namePh': 'إطلالة قهوة الجمعة',
    'c2.empty': 'خزانتك فارغة — أضف قطعًا أولًا 👗', 'c2.pick2': 'اختر قطعتين على الأقل لترى التقييم.',
    'c2.saveChanges': 'حفظ التعديلات', 'c2.save': 'حفظ الإطلالة',

    'cm.title': 'المجتمع 🌷', 'cm.search': 'ابحث في الإطلالات', 'cm.searchPh': 'اسم الإطلالة',
    'cm.note': 'درجة البشرة مضبوطة على درجتك ({tone})، والبحث يطابق أسماء الإطلالات.',
    'cm.none': 'لا توجد إطلالات منشورة تطابق هذا البحث.', 'cm.you': '{name} (أنت)', 'cm.tone': 'بشرة {tone}',
    'cm.yours': 'منشورك', 'cm.following': 'تتابعه', 'cm.follow': 'متابعة', 'cm.inFavs': '♥ في المفضلة',
    'cm.removePost': 'حذف المنشور', 'cm.saved': 'محفوظة في إطلالاتك المفضلة', 'cm.likeSaves': 'الإعجاب يحفظها في مفضلتك',

    'p.title': 'المخطط 🗓️', 'p.prev': 'الأسبوع السابق', 'p.next': 'الأسبوع التالي',
    'p.hint': 'خطّط لإطلالة من: إطلالتي ← الإطلالات المفضلة ← أضف إلى المخطط.',
    'p.empty': 'فارغ', 'p.line': 'أسبوع مخطّط جيدًا يمنحك ثقة أكبر',

    'pr.colours': 'ألوانك المفضلة', 'pr.style': 'النمط المفضل',
    'pr.items': 'القطع', 'pr.favs': 'المفضلة', 'pr.days': 'أيام مخطط لها', 'pr.likes': 'الإعجابات', 'pr.followers': 'المتابعون',
    'pr.community': 'مجتمعي', 'pr.communityLead': 'الإطلالات التي نشرتها في المجتمع.',
    'pr.none': 'لم تنشر أي إطلالة بعد — انشر واحدة من مفضلتك.', 'pr.signOut': 'تسجيل الخروج'
  }
};

/**
 * Messages produced by the services (auth, images, look checks) are English
 * sentences. They are translated here by their English start, so the services
 * stay language-free.
 */
export const MESSAGES_AR = [
  ['Enter your name', 'أدخل اسمك.'],
  ['Enter a valid email', 'أدخل بريدًا إلكترونيًا صحيحًا.'],
  ['Password must be at least 6', 'يجب أن تتكون كلمة المرور من 6 أحرف على الأقل.'],
  ['An account with this email already exists', 'يوجد حساب بهذا البريد بالفعل — سجّل الدخول بدلًا من ذلك.'],
  ['No account with this email', 'لا يوجد حساب بهذا البريد — أنشئ حسابًا بالأسفل.'],
  ['Wrong password', 'كلمة المرور غير صحيحة — حاول مرة أخرى.'],
  ['Please choose an image file', 'اختر ملف صورة (JPG أو PNG).'],
  ['That photo is larger than', 'الصورة أكبر من 10 ميغابايت — اختر صورة أصغر.'],
  ['Could not read that file', 'تعذّرت قراءة هذا الملف.'],
  ['That file is not a readable image', 'هذا الملف ليس صورة قابلة للقراءة.'],
  ['Add shoes to the look', 'أضف حذاءً إلى الإطلالة.'],
  ['A look needs a top + bottom', 'تحتاج الإطلالة إلى قطعة علوية وسفلية، أو فستان (مع حذاء).']
];

/** Demo community posts (data/sampleCommunity.js), shown in Arabic. */
export const SAMPLE_POSTS_AR = {
  'Quiet campus morning': { outfitName: 'صباح هادئ في الحرم الجامعي', authorName: 'لمى أ.', authorInitials: 'ل' },
  'Interview, second round': { outfitName: 'مقابلة عمل، الجولة الثانية', authorName: 'ريم س.', authorInitials: 'ر' },
  'Olive evening gathering': { outfitName: 'أمسية زيتونية مع الأهل', authorName: 'نورة ك.', authorInitials: 'ن' },
  'Sunday run and errands': { outfitName: 'ركض الأحد ومشاوير اليوم', authorName: 'هند م.', authorInitials: 'هـ' },
  'Airport in three layers': { outfitName: 'المطار بثلاث طبقات', authorName: 'سارة ي.', authorInitials: 'س' },
  'Golden hour lecture': { outfitName: 'محاضرة الساعة الذهبية', authorName: 'جود ت.', authorInitials: 'ج' }
};