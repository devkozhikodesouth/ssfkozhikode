/*
 * SERVER-ONLY: secret key for the volunteer QR-scanner link
 * (/chuvadu/scan/<key>). Anyone with the link can mark attendance and see
 * names, so share it only with volunteers. Change the key to revoke the link.
 */
const CHUVADU_SCAN_KEY = "BpqnHdkMOJ6SjgVYSSTxSw";

export const chuvaduScanPath = `/chuvadu/scan/${CHUVADU_SCAN_KEY}`;
export const isChuvaduScanKey = (key: unknown) => key === CHUVADU_SCAN_KEY;
