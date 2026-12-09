# RASSO on Base

## Enable market features

In the first line of `app.js`, set `CFG.token` to the official RASSO ERC-20 address and `CFG.pair` to its RASSO/WETH pool address on Base. Redeploy. Leave both blank before launch. Never put wallet secrets in the project.

The site checks the pool and both asset addresses on DEX Screener and uses GeckoTerminal for candles, with updates around once a minute while the page is visible. All swaps are reviewed and approved by the user on Uniswap.
