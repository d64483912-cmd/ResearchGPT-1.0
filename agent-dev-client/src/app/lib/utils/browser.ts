export function isSafari(): boolean {
  const ua = navigator.userAgent || '';
  const vendor = navigator.vendor || '';
  return (
    vendor.includes('Apple') &&
    !ua.includes('CriOS') && // Exclude Chrome on iOS
    !ua.includes('FxiOS') // Exclude Firefox on iOS
  );
}

export function isSafariMobile(): boolean {
  const ua = navigator.userAgent || '';
  const platform = navigator.platform || '';
  const isIOSDevice = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS13 = platform === 'MacIntel' && navigator.maxTouchPoints > 1;

  return isSafari() && (isIOSDevice || isIPadOS13);
}
