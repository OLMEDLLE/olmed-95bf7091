# Architecture rules

- Keep the informational service site intact and the commerce experience in separate shop routes; this preserves existing public URLs and content.
- Read catalog and cart data from the public Shopify Storefront API; Shopify remains the authoritative source of prices, availability and checkout URLs.
- Use `availableForSale` for storefront availability and omit inventory-count fields from catalog and cart queries; the public token has no inventory-read scope.
- Persist only the Shopify cart snapshot through Zustand with deferred hydration and reconcile on visibility changes; this avoids SSR mismatch and stale completed carts.
- Keep the AI advisor as an explicitly labeled local demonstration with no VIN compatibility claims; verified matching requires a connected vehicle-parts data source.
- Scope alternate theme tokens to the commerce experience; service pages retain their existing identity.
- Define product and shop-information URLs as file routes matching existing typed links; let the router plugin regenerate the route tree rather than editing generated configuration.
