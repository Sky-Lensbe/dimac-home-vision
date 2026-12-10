import web from './web.asset.json' with { type: 'json' };
import pdf from './logoPdf.asset.json' with { type: 'json' };
import icon192 from './icon192.asset.json' with { type: 'json' };
import icon512 from './icon512.asset.json' with { type: 'json' };
import maskable from './maskable.asset.json' with { type: 'json' };

/** One immutable asset source for browser, PDF adapters, mail and generated head metadata. */
export const BRAND = Object.freeze({
  web, pdf, icon192, icon512, maskable,
  favicon: `/favicon.png?v=${web.asset_id}`,
  manifest: `/manifest.json?v=${web.asset_id}`,
});
export const brandAssetUrl = (asset) => `https://id-preview--9898680e-4724-4e20-8227-2a5082382f19.lovable.app${asset.url}`;
