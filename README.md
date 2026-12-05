# LPA — Lottery Pattern Analyzer

A static, single-page statistical dashboard for Thai Government Lottery historical results.

## Status
- Static dashboard and JSON data store: ready for initial deployment.
- GLO historical import and unattended synchronization: **not enabled yet**. The official GLO Data Catalog lists result datasets and API-resource guides, but the currently published resource pages do not expose enough endpoint/schema detail to safely automate imports without validating the current API contract.
- No fabricated historical results are included.

## Deploy
1. In GitHub, open Settings → Pages.
2. Set Build and deployment source to **GitHub Actions**.
3. The workflow in `.github/workflows/pages.yml` deploys the site after pushes to `main`.
4. The published URL will be `https://cinsj.github.io/lpa/` (GitHub username casing may be normalized).

## Data format
Add verified GLO results to `data/draws.json`. Keep every number as a string so leading zeroes are preserved:
```json
{
  "meta": {"source":"GLO","updatedAt":"2026-12-05T12:00:00+07:00"},
  "draws": [{
    "date":"2026-12-01",
    "first":"012345",
    "front3":["123","456"],
    "back3":["234","567"],
    "last2":"89"
  }]
}
```
One record per draw. `front3` and `back3` each contain two values.

## Interpretation
Historical frequency and ranking scores are descriptive statistics, not actual forecasts. Lottery draws are random; past results do not increase the chance of any number in a future draw.

## Official source
GLO Data Catalog: https://gdcatalog.glo.or.th/dataset/dataset_c4-9_01
License shown by GLO for this dataset: Creative Commons Non-Commercial (Any). Check the license terms before redistributing or using the data commercially.
