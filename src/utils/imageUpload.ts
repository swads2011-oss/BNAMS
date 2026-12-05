/**
 * Utility for compressing and converting user and applicant photos to compact Base64
 * for persistent storage in browser localStorage.
 */

export async function processImageFile(file: File, maxWidth = 360, maxHeight = 360): Promise<string> {
  return new Promise((resolve, reject) => {
    // Check if file is an image
    if (!file.type.startsWith('image/')) {
      reject(new Error('দয়া করে একটি সঠিক ছবি (JPG, PNG বা WebP) নির্বাচন করুন'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ছবি পড়তে সমস্যা হয়েছে'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('ছবি লোড করা যায়নি'));
      img.onload = () => {
        try {
          // Calculate scaled dimensions keeping aspect ratio
          let { width, height } = img;
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            resolve(reader.result as string);
            return;
          }

          // Draw and compress to JPEG
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
          resolve(dataUrl);
        } catch (err) {
          // Fallback to original read result if canvas security/support fails
          resolve(reader.result as string);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * High-quality default SVG avatars for Navy roles when no custom photo is uploaded
 */
export const DEFAULT_AVATARS = {
  admin: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23002B49"/><circle cx="50" cy="38" r="18" fill="%23D4AF37"/><circle cx="50" cy="35" r="14" fill="%23F3E5AB"/><path d="M22 84 C22 62 34 56 50 56 C66 56 78 62 78 84 Z" fill="%23D4AF37"/><path d="M28 84 C28 66 38 62 50 62 C62 62 72 66 72 84 Z" fill="%230F3057"/><polygon points="50,18 53,24 59,25 55,29 56,35 50,32 44,35 45,29 41,25 47,24" fill="%23D4AF37"/></svg>`,
  officer: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%230A192F"/><circle cx="50" cy="36" r="17" fill="%23F7FAFC"/><circle cx="50" cy="35" r="13" fill="%23E2E8F0"/><path d="M20 86 C20 62 32 58 50 58 C68 58 80 62 80 86 Z" fill="%23FFFFFF"/><path d="M38 58 L50 72 L62 58 Z" fill="%23002B49"/><circle cx="50" cy="74" r="3" fill="%23D4AF37"/></svg>`,
  sailor: `data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23003060"/><circle cx="50" cy="36" r="17" fill="%23E2E8F0"/><path d="M20 86 C20 62 32 58 50 58 C68 58 80 62 80 86 Z" fill="%23002244"/><path d="M28 58 L50 80 L72 58 Z" fill="%23FFFFFF"/><path d="M36 58 L50 74 L64 58 Z" fill="%23002244"/></svg>`,
};
