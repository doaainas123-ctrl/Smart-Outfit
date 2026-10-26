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

  // دالة توليد الصورة المتوافقة مع الزوايا الثلاث
  const generate = async (selectedView) => {
    setView(selectedView);
    setBusy(true);
    setError(null);

    try {
      const activeItem = items.find((i) => i.image);

      if (!activeItem || !activeItem.image) {
        throw new Error(t('mq.error_no_image') || 'يرجى اختيار قطعة ملابس تحتوي على صورة أولاً.');
      }

      const modelImageUrl = male 
        ? 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80' 
        : 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80';

      const generatedImageUrl = await runVirtualTryOnHuggingFace({
        modelImageUrl: modelImageUrl,
        garmentImageUrl: activeItem.image,
        category: selectedView === 'front' ? 'upper_body' : 'full_body'
      });

      setAi(generatedImageUrl);
    } catch (err) {
      setError(err.message || 'حدث خطأ أثناء التوليد');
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
          
          {/* عرض النتيجة أو المانكان العادي */}
          {ai ? (
            <div className="ai-result-container" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width: '100%', minHeight: '400px', background: '#fafafa', borderRadius: '12px', padding: '15px', border: '1px solid #eaeaea' }}>
              <div style={{ width: '260px', height: '380px', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden', borderRadius: '10px', background: '#fff', boxShadow: '0 4px 10px rgba(0,0,0,0.06)' }}>
                <img 
                  src={ai} 
                  alt="AI Virtual Try-On Result" 
                  style={{ 
                    width: '100%', 
                    height: '100%', 
                    objectFit: 'contain' 
                  }} 
                />
              </div>
              <p className="muted" style={{ marginTop: '12px', fontSize: '13px', fontWeight: '500' }}>
                ✨ {t('ai.success_msg') || `تم توليد العرض (${view}) بالذكاء الاصطناعي بنجاح`}
              </p>
              <button 
                type="button" 
                onClick={() => setAi(null)} 
                style={{ marginTop: '8px', fontSize: '12px', padding: '6px 14px', cursor: 'pointer', background: '#222', color: '#fff', border: 'none', borderRadius: '6px', fontWeight: '500' }}
              >
                {t('ai.back_to_mannequin') || 'العودة للمانكان العادي'}
              </button>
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
              
              {/* زر التوليد بالذكاء الاصطناعي */}
              <button
                type="button"
                disabled={busy}
                onClick={() => generate(view)}
                style={{ width: '100%', border: 'none', background: 'none', cursor: busy ? 'not-allowed' : 'pointer', padding: 0 }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', padding: '12px', background: '#111', color: '#fff', borderRadius: '10px', fontWeight: '600', fontSize: '14px' }}>
                  {busy ? (
                    <span>{t('ai.generating') || `جاري معالجة العرض (${view})...`}</span>
                  ) : (
                    <>
                      <span>✨ {t('ai.go') || 'توليد بالذكاء الاصطناعي'}</span>
                    </>
                  )}
                </div>
              </button>

              {/* أزرار الزوايا (Front, Side, Back) المرتبطة بالنظام بشكل سليم */}
              <div className="row" style={{ gap: 8, display: 'flex', marginTop: '12px' }}>
                {['front', 'side', 'back'].map((v) => (
                  <button 
                    key={v} 
                    type="button" 
                    disabled={busy}
                    onClick={() => generate(v)}
                    style={{
                      flex: 1,
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #ccc',
                      background: view === v ? '#111' : '#fff',
                      color: view === v ? '#fff' : '#333',
                      cursor: busy ? 'not-allowed' : 'pointer',
                      fontWeight: '600',
                      textTransform: 'capitalize'
                    }}
                  >
                    {t('ai.' + v) || v}
                  </button>
                ))}
              </div>

              {error && <p className="notice-red" style={{ margin: '8px 0 0', color: 'red', fontSize: '12px' }}>{error}</p>}
              <p className="muted" style={{ margin: '8px 0 0', fontSize: '12px' }}>{t('ai.note')}</p>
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