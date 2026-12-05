import { BrowseAuditLog, UserRole } from '../types/navy';

const AUDIT_STORAGE_KEY = 'bn_browse_audit_logs_v1';

/**
 * Detect Device Type: Computer, Mobile, or Tablet
 */
export function detectDeviceType(): 'Computer' | 'Mobile' | 'Tablet' {
  if (typeof window === 'undefined') return 'Computer';
  const ua = navigator.userAgent.toLowerCase();
  const width = window.innerWidth;

  const isMobileUA = /mobile|iphone|ipod|android.*mobile|blackberry|iemobile|opera mini/.test(ua);
  const isTabletUA = /ipad|android(?!.*mobile)|tablet/.test(ua);

  if (isTabletUA || (width >= 640 && width < 1024 && 'ontouchstart' in window)) {
    return 'Tablet';
  }
  if (isMobileUA || width < 640) {
    return 'Mobile';
  }
  return 'Computer';
}

/**
 * Detect Browser and OS details
 */
export function detectDeviceDetails(): string {
  if (typeof window === 'undefined') return 'Standard Browser';
  const ua = navigator.userAgent;
  let os = 'Unknown OS';
  let browser = 'Unknown Browser';

  if (/windows/i.test(ua)) os = 'Windows PC';
  else if (/macintosh|mac os x/i.test(ua)) os = 'macOS';
  else if (/android/i.test(ua)) os = 'Android Device';
  else if (/iphone|ipad|ipod/i.test(ua)) os = 'iOS Device';
  else if (/linux/i.test(ua)) os = 'Linux';

  if (/edg/i.test(ua)) browser = 'Microsoft Edge';
  else if (/chrome|crios/i.test(ua)) browser = 'Google Chrome';
  else if (/firefox|fxios/i.test(ua)) browser = 'Mozilla Firefox';
  else if (/safari/i.test(ua)) browser = 'Apple Safari';

  return `${browser} on ${os}`;
}

/**
 * Get all stored browsing audit logs
 */
export function getBrowseAuditLogs(): BrowseAuditLog[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(AUDIT_STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data);
  } catch (e) {
    return [];
  }
}

/**
 * Record a new browsing / action audit log
 */
export function logBrowseAction(params: {
  pNo: string;
  userName: string;
  userRole: UserRole;
  action: string;
  pageOrFeature: string;
}): BrowseAuditLog {
  const now = new Date();
  const timestampFormatted = now.toLocaleString('bn-BD', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const deviceType = detectDeviceType();
  const deviceDetails = detectDeviceDetails();
  const screenResolution = typeof window !== 'undefined' 
    ? `${window.innerWidth} × ${window.innerHeight}` 
    : 'Unknown';

  const newLog: BrowseAuditLog = {
    id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
    timestamp: now.toISOString(),
    timestampFormatted,
    pNo: params.pNo,
    userName: params.userName,
    userRole: params.userRole,
    action: params.action,
    pageOrFeature: params.pageOrFeature,
    deviceType,
    deviceDetails,
    screenResolution,
    ipOrSession: `INTRANET-NODE-${params.pNo.toUpperCase()}`,
  };

  try {
    const existing = getBrowseAuditLogs();
    // Keep last 1500 logs
    const updated = [newLog, ...existing].slice(0, 1500);
    localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updated));
  } catch (e) {
    console.warn('Failed to persist audit log', e);
  }

  return newLog;
}

/**
 * Clear audit logs (Admin only)
 */
export function clearBrowseAuditLogs(): void {
  if (typeof window === 'undefined') return;
  localStorage.removeItem(AUDIT_STORAGE_KEY);
}
