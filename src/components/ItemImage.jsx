/**
 * ItemImage — one clothing item shown in the standard 3:4 frame.
 * The uploaded photo when there is one, the item's palette colour otherwise.
 * Used by Wardrobe, Home, the generated outfits and the favourites, so an
 * item looks the same everywhere.
 *
 * size: 'full' (fills its column) | 'thumb' (40 px wide, for lists)
 */
export default function ItemImage({ item, hex, size = 'full' }) {
    const className = size === 'thumb' ? 'item-img item-thumb' : 'item-img';
    if (item && item.image) {
      return (
        <div className={className} title={item.name}>
          <img src={item.image} alt={item.name} />
        </div>
      );
    }
    return <div className={className} title={item ? item.name : ''} style={{ background: hex }} />;
  }
  