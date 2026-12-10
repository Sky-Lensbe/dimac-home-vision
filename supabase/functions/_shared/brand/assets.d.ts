type BrandAsset = { url: string; asset_id: string; content_type: string; original_filename: string };
export const BRAND: Readonly<{ web: BrandAsset; pdf: BrandAsset; icon192: BrandAsset; icon512: BrandAsset; maskable: BrandAsset; favicon: string; manifest: string }>;
export function brandAssetUrl(asset: BrandAsset): string;
