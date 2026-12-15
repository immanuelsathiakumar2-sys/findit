/**
 * Site settings.
 * AFFILIATE: set a store to true once you've joined its affiliate programme. That turns on the
 * commission wording in the footer, the About page and the Affiliate disclosure page.
 */
export const AFFILIATE = {
  amazon: false, // Amazon Associates
  flipkart: false, // Flipkart Affiliate Programme
} as const;

export const AFFILIATE_ON = Object.values(AFFILIATE).some(Boolean);
