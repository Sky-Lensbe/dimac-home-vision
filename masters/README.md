# Masterbestanden

Originele bronbestanden van afbeeldingen en logo's. Deze map wordt **niet** gebouwd of gepubliceerd.

- `web/` — originelen van afbeeldingen waarvan een geoptimaliseerde versie in `src/assets` of `public` staat.
- `orphans/` — bestanden die nergens meer gebruikt worden; bewaard als archief.

Maak productieversies altijd vanuit deze originelen, volgens `docs/asset-resource-standaard.md`.
Verwijs in code nooit naar deze map; `test/resource-budgets.test.js` controleert dat.
