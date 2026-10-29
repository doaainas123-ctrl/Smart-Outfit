/**
 * AI try-on — POST /api/tryon
 *
 * Body: { items: [{ category, name, color, image }], gender: 'Female'|'Male', view: 'front'|'side'|'back' }
 * Uses GOOGLE GEMINI when GEMINI_API_KEY is set (recommended), otherwise OpenAI.
 * Gemini: model GEMINI_MODEL (default gemini-2.5-flash-image, "Nano Banana") receives the
 * prompt + the item photos and returns a new image.
 * OpenAI (fallback): sends the item photos to OpenAI's image API (model gpt-image-1, "edits" endpoint,
 * which accepts several reference images) with an instruction to dress a fashion
 * mannequin in exactly these pieces. Returns { image: 'data:image/png;base64,…' }.
 *
 * Needs GEMINI_API_KEY (or OPENAI_API_KEY) in server/.env. The key stays on the server — never in the browser.
 * Cost: one paid image per request (see OpenAI pricing). Results take ~10–40 s.
 */

const VIEWS = {
  front: 'front view, facing the camera',
  side: 'side view (profile), facing left',
  back: 'back view, seen from behind'
};

/** data URL or http(s) URL -> Blob */
async function toBlob(src) {
  if (src.startsWith('data:')) {
    const [meta, b64] = src.split(',');
    const type = (meta.match(/data:([^;]+)/) || [])[1] || 'image/jpeg';
    return new Blob([Buffer.from(b64, 'base64')], { type });
  }
  const res = await fetch(src);
  if (!res.ok) throw new Error('Could not download a photo: ' + src);
  return await res.blob();
}

/** Blob -> { mime_type, data(base64) } for Gemini */
async function toInline(src) {
  const blob = await toBlob(src);
  return { inline_data: { mime_type: blob.type || 'image/jpeg', data: Buffer.from(await blob.arrayBuffer()).toString('base64') } };
}

/** Google Gemini image generation (REST, generateContent). */
async function withGemini(prompt, photos) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash-image';
  // Label every photo, then give the instruction LAST. Without labels Gemini often
  // just edits/returns the first photo (e.g. the T-shirt alone) instead of a mannequin.
  const parts = [];
  for (const [i, item] of photos.slice(0, 6).entries()) {
    parts.push({ text: `Reference photo ${i + 1}: the ${String(item.category).toUpperCase()} garment (${item.name || item.color}). Use it only as a clothing reference.` });
    parts.push(await toInline(item.image));
  }
  parts.push({ text: prompt });
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-goog-api-key': process.env.GEMINI_API_KEY },
    body: JSON.stringify({
      contents: [{ role: 'user', parts }],
      generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: '2:3' } }
    })
  });
  const json = await response.json();
  if (!response.ok) {
    const text = json.error?.message || '';
    const err = new Error(text || 'Gemini failed.');
    // Short, clear messages for the common cases (the full text stays in the terminal)
    if (/free_tier|limit: 0|billing/i.test(text)) err.code = 'NO_FREE_IMAGES';
    else if (/quota|rate|retry in/i.test(text)) err.code = 'RATE';
    else if (/API key|PERMISSION|UNAUTHENTICATED/i.test(text)) err.code = 'KEY';
    console.error('Gemini:', text);
    throw err;
  }
  const out = (json.candidates?.[0]?.content?.parts || []).find((p) => p.inlineData || p.inline_data);
  if (!out) throw new Error('Gemini returned no image (it may have refused this request). Try again.');
  const img = out.inlineData || out.inline_data;
  return `data:${img.mimeType || img.mime_type || 'image/png'};base64,${img.data}`;
}

export async function tryOn(req, res) {
  const gemini = process.env.GEMINI_API_KEY;
  const key = process.env.OPENAI_API_KEY;
  if (!gemini && !key) return res.status(501).json({ error: 'AI try-on is not set up: add GEMINI_API_KEY to server/.env' });

  const { items = [], gender = 'Female', view = 'front' } = req.body || {};
  const withPhoto = items.filter((item) => item.image);
  if (!withPhoto.length) return res.status(400).json({ error: 'This outfit has no photos to dress the mannequin with.' });

  const list = items.map((item) => `- ${item.category}: ${item.name || item.color}`).join('\n');
  const prompt = [
    'Create ONE completely NEW photograph. Do NOT return, crop or edit any of the reference photos.',
    `It must show the WHOLE mannequin from head to base, wearing ALL ${withPhoto.length} garments at the same time.`,
    `Photorealistic studio photo of a ${gender === 'Male' ? 'male' : 'female'} fashion display mannequin,`,
    'cream matte linen-textured body, smooth faceless head, standing straight on a round grey metal base,',
    `full body, ${VIEWS[view] || VIEWS.front}, plain light grey seamless background, soft even lighting.`,
    'Dress the mannequin in EXACTLY the clothing shown in the reference images, keeping each garment\'s',
    'colour, pattern, fabric and details as close as possible. Pieces:',
    list,
    'The top is worn on the torso, the bottom on the legs, a dress from shoulders to knees, the shoes on the feet.',
    'No people, no text, no logos added, no extra garments, no flat-lay, no garment on its own.'
  ].join(' ');

  if (gemini) {
    try {
      return res.json({ image: await withGemini(prompt, withPhoto) });
    } catch (error) {
      console.error('Gemini try-on failed', error.code || '', error.message);
      return res.status(502).json({ error: error.message, code: error.code || 'OTHER' });
    }
  }

  try {
    const form = new FormData();
    form.append('model', 'gpt-image-1');
    form.append('prompt', prompt);
    form.append('size', '1024x1536');          // portrait, full body
    form.append('quality', 'medium');          // 'low' is cheaper, 'high' is sharper
    for (const [i, item] of withPhoto.slice(0, 6).entries()) {
      form.append('image[]', await toBlob(item.image), `piece-${i}.png`);
    }
    const response = await fetch('https://api.openai.com/v1/images/edits', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key },
      body: form
    });
    const json = await response.json();
    if (!response.ok) return res.status(502).json({ error: json.error?.message || 'The AI service failed.' });
    res.json({ image: 'data:image/png;base64,' + json.data[0].b64_json });
  } catch (error) {
    console.error('try-on failed', error);
    res.status(500).json({ error: 'Try-on failed: ' + error.message });
  }
}