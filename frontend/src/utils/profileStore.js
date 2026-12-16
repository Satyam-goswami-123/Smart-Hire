// User profile & avatar persistence with built-in SVG avatars and system image upload

function makeSvgAvatar(bg1, bg2, skin, hair, shirt, glasses = false) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg1}"/>
        <stop offset="100%" stop-color="${bg2}"/>
      </linearGradient>
    </defs>
    <rect width="120" height="120" rx="60" fill="url(#g)"/>
    <path d="M22 120c4-22 20-34 38-34s34 12 38 34z" fill="${shirt}"/>
    <circle cx="60" cy="48" r="22" fill="${skin}"/>
    <path d="M36 46c0-16 11-27 24-27s24 11 24 27c-4-9-12-13-24-13s-20 4-24 13z" fill="${hair}"/>
    <circle cx="52" cy="49" r="2.4" fill="#1F2937"/>
    <circle cx="68" cy="49" r="2.4" fill="#1F2937"/>
    ${glasses ? '<rect x="44" y="43" width="14" height="11" rx="3" fill="none" stroke="#1F2937" stroke-width="2"/><rect x="62" y="43" width="14" height="11" rx="3" fill="none" stroke="#1F2937" stroke-width="2"/><line x1="58" y1="48" x2="62" y2="48" stroke="#1F2937" stroke-width="2"/>' : ''}
    <path d="M53 58c3 3 11 3 14 0" fill="none" stroke="#7C2D12" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}

export const PRESET_AVATARS = [
  { id: 'avatar_blue', label: 'Alex (Blue)', src: makeSvgAvatar('#DBEAFE', '#93C5FD', '#FCD5B5', '#1E293B', '#2563EB', true) },
  { id: 'avatar_violet', label: 'Maya (Violet)', src: makeSvgAvatar('#EDE9FE', '#C4B5FD', '#F5CBA7', '#3B1D0E', '#7C3AED', false) },
  { id: 'avatar_emerald', label: 'Sam (Emerald)', src: makeSvgAvatar('#D1FAE5', '#6EE7B7', '#E8B89A', '#111827', '#059669', false) },
  { id: 'avatar_amber', label: 'Aria (Amber)', src: makeSvgAvatar('#FEF3C7', '#FCD34D', '#FDE2C8', '#78350F', '#D97706', true) },
  { id: 'avatar_rose', label: 'Noah (Rose)', src: makeSvgAvatar('#FFE4E6', '#FDA4AF', '#D99B78', '#1F2937', '#E11D48', false) },
  { id: 'avatar_cyan', label: 'Liam (Cyan)', src: makeSvgAvatar('#CFFAFE', '#67E8F9', '#FCD5B5', '#334155', '#0891B2', true) },
  { id: 'avatar_indigo', label: 'Zara (Indigo)', src: makeSvgAvatar('#E0E7FF', '#A5B4FC', '#C68642', '#0F172A', '#4F46E5', false) },
  { id: 'avatar_slate', label: 'Kai (Pro)', src: makeSvgAvatar('#F1F5F9', '#CBD5E1', '#F5CBA7', '#1E293B', '#334155', false) },
];

export const DEFAULT_PROFILE = {
  name: 'Alex Johnson',
  email: 'alex.johnson@example.com',
  jobTitle: 'Senior Cloud Engineer',
  avatar: PRESET_AVATARS[0].src,
};

const STORAGE_KEY = 'smarthire_user_profile';

export function loadUserProfile() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROFILE;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_PROFILE,
      ...parsed,
      avatar: parsed.avatar || DEFAULT_PROFILE.avatar,
    };
  } catch {
    return DEFAULT_PROFILE;
  }
}

export function saveUserProfile(profile) {
  const merged = { ...DEFAULT_PROFILE, ...profile };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  } catch (err) {
    console.error('Failed to save profile:', err);
  }
  return merged;
}

// Resize an uploaded system image file to a lightweight 160x160 data URL for localStorage
export function readAndResizeAvatarFile(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file (PNG, JPG, WEBP, GIF).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read selected image.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 160;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Center-crop square
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
