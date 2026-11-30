export function calculateGrade(total: number): string {
  if (total >= 70) return 'A';
  if (total >= 60) return 'B';
  if (total >= 50) return 'C';
  if (total >= 45) return 'D';
  if (total >= 40) return 'E';
  return 'F';
}

export function escHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => {
    const map: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] || ch;
  });
}

export function formatBytes(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDateShort(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function formatDateTime(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const EXTENSION_MIME_MAP: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
};

export interface ImageValidationResult {
  valid: boolean;
  error?: string;
  normalizedType: string;
}

export function validateImageFile(file: File, maxSizeMb = 5): ImageValidationResult {
  if (!file || file.size <= 0) {
    return {
      valid: false,
      error: 'The selected image file is empty. Please choose a valid image.',
      normalizedType: '',
    };
  }

  const maxBytes = maxSizeMb * 1024 * 1024;
  if (file.size > maxBytes) {
    return {
      valid: false,
      error: `Image file is ${formatBytes(file.size)}. Maximum allowed size is ${maxSizeMb} MB.`,
      normalizedType: '',
    };
  }

  const rawType = (file.type || '').trim().toLowerCase();
  const ext = file.name.split('.').pop()?.trim().toLowerCase() || '';
  const inferredType = rawType || EXTENSION_MIME_MAP[ext] || '';
  const normalizedType = inferredType === 'image/jpg' ? 'image/jpeg' : inferredType;

  if (!ALLOWED_IMAGE_MIME_TYPES.has(inferredType) || !normalizedType) {
    return {
      valid: false,
      error: 'Unsupported image format. Please upload a JPG, PNG, WebP, or GIF file.',
      normalizedType: '',
    };
  }

  return { valid: true, normalizedType };
}

export function generateRandomFourDigitStudentCode(exclude?: Set<string>): string {
  const getRandomInt = (min: number, maxInclusive: number): number => {
    const range = maxInclusive - min + 1;
    if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
      const limit = Math.floor(0x100000000 / range) * range;
      const buf = new Uint32Array(1);
      let val = 0;
      do {
        globalThis.crypto.getRandomValues(buf);
        val = buf[0];
      } while (val >= limit);
      return min + (val % range);
    }
    return min + Math.floor(Math.random() * range);
  };

  for (let i = 0; i < 100; i += 1) {
    const code = `IGA-${getRandomInt(1000, 9999)}`;
    if (!exclude || !exclude.has(code)) {
      return code;
    }
  }
  return `IGA-${getRandomInt(1000, 9999)}`;
}

const ACCESS_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function normalizeStudentAccessCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function isValidStudentAccessCodeFormat(code: string): boolean {
  return /^IGA-[A-Z0-9]{6}$/.test(normalizeStudentAccessCode(code));
}

export function generateStudentAccessCode(exclude?: Set<string>): string {
  const randomChar = (): string => {
    const len = ACCESS_CODE_ALPHABET.length;
    if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
      const limit = Math.floor(0x100000000 / len) * len;
      const buf = new Uint32Array(1);
      let val = 0;
      do {
        globalThis.crypto.getRandomValues(buf);
        val = buf[0];
      } while (val >= limit);
      return ACCESS_CODE_ALPHABET[val % len];
    }
    return ACCESS_CODE_ALPHABET[Math.floor(Math.random() * len)];
  };

  for (let attempt = 0; attempt < 100; attempt += 1) {
    let suffix = '';
    for (let i = 0; i < 6; i += 1) {
      suffix += randomChar();
    }
    const candidate = `IGA-${suffix}`;
    if (!exclude || !exclude.has(candidate)) {
      return candidate;
    }
  }

  let fallbackSuffix = '';
  for (let i = 0; i < 6; i += 1) {
    fallbackSuffix += randomChar();
  }
  return `IGA-${fallbackSuffix}`;
}

export async function sha256Hex(value: string): Promise<string> {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Web Crypto SHA-256 is required to hash access codes.');
  }
  const encoded = new TextEncoder().encode(value);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', encoded);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function compressImageFile(file: File, maxDim = 1280, quality = 0.84): Promise<File> {
  const validation = validateImageFile(file, 25);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid image file.');
  }

  // Keep animated GIFs intact so animation frames are preserved
  if (validation.normalizedType === 'image/gif') {
    return file.type === 'image/gif' ? file : new File([file], file.name, { type: 'image/gif' });
  }

  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return file.type === validation.normalizedType
      ? file
      : new File([file], file.name, { type: validation.normalizedType });
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Could not decode the selected image file.'));
      el.src = objectUrl;
    });

    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    if (scale === 1 && file.size <= 1.2 * 1024 * 1024) {
      return file.type === validation.normalizedType
        ? file
        : new File([file], file.name, { type: validation.normalizedType });
    }

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return file.type === validation.normalizedType
        ? file
        : new File([file], file.name, { type: validation.normalizedType });
    }

    const targetMime =
      validation.normalizedType === 'image/png' || validation.normalizedType === 'image/webp'
        ? validation.normalizedType
        : 'image/jpeg';
    const targetExt =
      targetMime === 'image/png' ? '.png' : targetMime === 'image/webp' ? '.webp' : '.jpg';

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob | null>((resolve) => {
      canvas.toBlob((b) => resolve(b), targetMime, quality);
    });

    if (!blob) {
      return file.type === validation.normalizedType
        ? file
        : new File([file], file.name, { type: validation.normalizedType });
    }

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'photo';
    return new File([blob], `${baseName}${targetExt}`, { type: targetMime });
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function sortClassesNatural<T extends { name: string }>(items: T[]): T[] {
  return [...items].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' })
  );
}

export function printHtmlDocument(html: string): boolean {
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const doc = iframe.contentDocument || iframe.contentWindow?.document;
  if (!doc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return false;
  }

  doc.open();
  doc.write(html);
  doc.close();

  const triggerPrint = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } finally {
      window.setTimeout(() => {
        if (iframe.parentNode) {
          iframe.parentNode.removeChild(iframe);
        }
      }, 1500);
    }
  };

  const imgs = Array.from(doc.querySelectorAll('img'));
  if (imgs.length === 0) {
    window.setTimeout(triggerPrint, 250);
    return true;
  }

  let settled = false;
  const runOnce = () => {
    if (settled) return;
    settled = true;
    window.setTimeout(triggerPrint, 120);
  };

  const pendingImages = imgs.map(
    (img) =>
      new Promise<void>((resolve) => {
        if (img.complete) {
          resolve();
          return;
        }
        img.addEventListener('load', () => resolve(), { once: true });
        img.addEventListener('error', () => resolve(), { once: true });
      })
  );

  Promise.all(pendingImages).then(runOnce);
  window.setTimeout(runOnce, 2500);
  return true;
}
