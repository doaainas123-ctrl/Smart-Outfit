/*Mannequin — "try it on" as a styled outfit board on a dress form.*/
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n/LanguageContext.jsx';
import { removeBackground, runVirtualTryOnHuggingFace } from '../services/imageService.js';

function Piece({ item, zone, hex }) {
  const [displayImage, setDisplayImage] = useState(item.image || '');

  useEffect(() => {
    let active = true;

    if (!item.image) {
      setDisplayImage('');
      return;
    }

    removeBackground(item.image).then((cleanImage) => {
      if (active) {
        setDisplayImage(cleanImage);
      }
    });

    return () => {
      active = false;
    };
  }, [item.image]);

  return (
    <div className={`fit-piece fit-${zone}`} title={item.name}>
      {displayImage ? (
        <img
          src={displayImage}
          alt={item.name || ''}
          className={`fit-img fit-img-${zone}`}
        />
      ) : (
        <span
          className="fit-swatch"
          style={{ background: hex(item.color) }}
        />
      )}
    </div>
  );
}

export default function Mannequin({ items, title, gender = 'Female', hex, onClose }) {
  const { t, label } = useLang();
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState('front');
  const [ai, setAi] = useState(null);
  const [error, setError] = useState(null);
  const male = gender === 'Male';
  const find = (category) => items.find((item) => item.category === category);
  const dress = find('Dress');

  const zones = [
    ['coat', find('Outerwear')],
    ['legs', dress ? null : find('Bottom')],
    ['dress', dress],
    ['top', dress ? null : find('Top')],
    ['feet', find('Shoes')],
    ['acc', find('Accessory')]
  ].filter(([, item]) => item);

  // دالة توليد الصورة بالذكاء الاصطناعي (مكانها الصحيح هنا داخل Mannequin)
  const generate = async (selectedView) => {
    setView(selectedView); // تحديث الزاوية النشطة (front, side, back)
    setBusy(true);
    setError(null);

    try {
      const activeItem = items.find((i) => i.image);

      if (!activeItem || !activeItem.image) {
        throw new Error('يرجى اختيار قطعة ملابس تحتوي على صورة أولاً.');
      }

      const generatedImageUrl = await runVirtualTryOnHuggingFace({
        modelImageUrl: gender === 'Male' ? 'male' : 'female',
        garmentImageUrl: activeItem.image,
        category: selectedView // تمرير الزاوية هنا
      });

      setAi(generatedImageUrl); // تخزين النتيجة المعالجة
    } catch (err) {
      setError(err.message || 'Error');
    } finally {
      setBusy(false);
    }
  };

  return createPortal(
    <div className="dialog-backdrop" onClick={onClose}>
      <div className="dialog fit-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="row-between">
          <div>
            <div className="card-kicker">{t('mq.kicker')} · {t(male ? 'mq.male' : 'mq.female')}</div>
            <h2 className="h2" style={{ margin: '4px 0 0' }}>{title}</h2>
          </div>
          <button type="button" className="btn btn-ghost" onClick={onClose}>{t('close')}</button>
        </div>
        <div className="fit-stage">
          {/* هنا نضيف التحقق: إذا توفرت صورة الـ AI، اعرضيها، وإلا اعرضي المانكان العادي */}
          {ai ? (
            <div className="ai-result-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: '400px' }}>
              <img 
                src={ai} 
                alt="Virtual Try-On Result" 
                style={{ maxWidth: '100%', maxHeight: '450px', borderRadius: '12px', objectFit: 'contain', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }} 
              />
              <p className="muted" style={{ marginTop: '10px', fontSize: '13px' }}>
                ✨ تم توليد العرض ({view}) بنجاح
              </p>
            </div>
          ) : (
            <div className={`fit-form ${male ? 'fit-male' : 'fit-female'}`}>
              <div className="fit-body" aria-hidden="true">
                <span className="fb-head" />
                <span className="fb-neck" />
                <span className="fb-torso" />
                <span className="fb-arm fb-arm-left" />
                <span className="fb-arm fb-arm-right" />
                <span className="fb-leg fb-l" />
                <span className="fb-leg fb-r" />
                <span className="fb-base" />
              </div>

              {zones.map(([zone, item]) => (
                <Piece key={zone} item={item} zone={zone} hex={hex} />
              ))}
            </div>
          )}

          <div style={{ display: 'grid', gap: 18 }}>
          <div className="ai-box">
            
            {/* زر التوليد المطور بشكل واقعي واحترافي */}
            <button
              type="button"
              disabled={busy}
              onClick={() => generate(view)}
              className="w-full relative group overflow-hidden rounded-xl p-[1px] focus:outline-none transition-all shadow-sm hover:shadow-md"
              style={{ width: '100%', border: 'none', background: 'none', cursor: busy ? 'not-allowed' : 'pointer' }}
            >
              <span className="absolute inset-0 bg-gradient-to-r from-amber-400 via-rose-400 to-indigo-500 rounded-xl opacity-70 group-hover:opacity-100 transition-opacity"></span>
              <div className="relative px-5 py-3 bg-white rounded-[11px] flex items-center justify-center gap-2 transition-colors group-hover:bg-opacity-90" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: '#fff', borderRadius: '10px' }}>
                {busy ? (
                  <>
                    <svg className="animate-spin h-5 w-5 text-neutral-800" style={{ width: '20px', height: '20px' }} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z"></path>
                    </svg>
                    <span className="text-sm font-semibold text-neutral-800" style={{ fontSize: '14px', fontWeight: 600 }}>
                      Generating {view} realistic view...
                    </span>
                  </>
                ) : (
                  <>
                    <span className="text-amber-500 text-lg" style={{ fontSize: '18px' }}>✨</span>
                    <span className="text-sm font-semibold text-neutral-800" style={{ fontSize: '14px', fontWeight: 600 }}>
                      {t('ai.go')} ({view})
                    </span>
                  </>
                )}
              </div>
            </button>

            {/* أزرار الزوايا (Front, Side, Back) */}
            <div className="row" style={{ gap: 6, display: 'flex', marginTop: '10px' }}>
              {['front', 'side', 'back'].map((v) => (
                <button 
                  key={v} 
                  type="button" 
                  disabled={busy}
                  className={`ai-view ${view === v ? 'ai-view-on' : ''}`} 
                  onClick={() => generate(v)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: '8px',
                    border: '1px solid #ccc',
                    background: view === v ? '#111' : '#fff',
                    color: view === v ? '#fff' : '#333',
                    cursor: 'pointer'
                  }}
                >
                  {t('ai.' + v)}
                </button>
              ))}
            </div>

            {error && <p className="notice-red" style={{ margin: 0, color: 'red' }}>{error}</p>}
            <p className="muted" style={{ margin: 0, fontSize: 12 }}>{t('ai.note')}</p>
          </div>

          <ul className="fit-list">
            {items.map((item) => (
              <li key={item.id || item.name} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="colour-dot" style={{ background: hex(item.color), width: '12px', height: '12px', borderRadius: '50%', display: 'inline-block' }} />
                <b>{label('cat', item.category)}</b>
                {item.name && <span className="muted">{item.name}</span>}
              </li>
            ))}
          </ul>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}