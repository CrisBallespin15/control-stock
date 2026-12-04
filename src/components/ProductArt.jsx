// Imagen del producto: la foto si tiene, y si no un dibujito según el tipo
// (o las iniciales, para productos nuevos sin foto).

const SHAPES = {
  tee: 'M30 24 L42 17 Q50 25 58 17 L70 24 L85 38 L75 48 L68 42 L68 84 L32 84 L32 42 L25 48 L15 38 Z',
  pants: 'M31 16 H69 L75 86 H58 L50 42 L42 86 H25 Z',
  hoodie: 'M38 20 Q50 8 62 20 L73 25 L86 72 L76 76 L68 48 L68 86 L32 86 L32 48 L24 76 L14 72 L27 25 Z',
  shoe: 'M12 64 Q13 46 25 44 L39 41 Q46 54 59 56 L82 60 Q90 62 90 71 L90 74 L12 74 Z',
  cap: 'M24 60 Q24 30 51 30 Q78 30 78 60 Z M24 60 L92 60 Q92 68 80 68 L24 68 Z',
  socks: 'M38 14 H60 V54 L73 67 Q80 76 71 84 Q64 89 56 82 L38 65 Z',
  bag: 'M18 42 Q18 36 24 36 H76 Q82 36 82 42 V70 Q82 76 76 76 H24 Q18 76 18 70 Z',
};

const HUES = ['#5741d7', '#3661e0', '#13b7d4', '#e08a3a', '#c4314b', '#4f7a5a'];

function hueFor(text = '') {
  let h = 0;
  for (const c of text) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return HUES[h % HUES.length];
}

export default function ProductArt({ product, size = 'md' }) {
  if (product.photo) {
    return (
      <span className={`art art--${size}`}>
        <img src={product.photo} alt="" loading="lazy" />
      </span>
    );
  }

  const shape = SHAPES[product.art];
  if (!shape) {
    const ini = product.name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();
    return (
      <span className={`art art--${size} art--initials`} style={{ '--hue': hueFor(product.category) }}>
        {ini}
      </span>
    );
  }

  return (
    <span className={`art art--${size}`} style={{ '--hue': product.artColor }}>
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <path d={shape} fill={product.artColor} stroke="rgba(0,0,0,.28)" strokeWidth="2" strokeLinejoin="round" />
        {product.art === 'bag' && <path d="M30 36 Q50 16 70 36" fill="none" stroke={product.artColor} strokeWidth="5" />}
        {product.art === 'hoodie' && <path d="M40 66 H60" stroke="rgba(0,0,0,.25)" strokeWidth="3" strokeLinecap="round" />}
        {product.art === 'shoe' && <path d="M12 70 H90" stroke="rgba(0,0,0,.2)" strokeWidth="3" />}
      </svg>
    </span>
  );
}
