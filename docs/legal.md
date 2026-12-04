# Legal, Disclaimer & Privacy

> Bản tiếng Việt: [legal.vi.md](legal.vi.md)

## Disclaimer

VietFuel API is an independent, non-profit, open-source community project. It is **not affiliated with, endorsed by, or representative of** Petrolimex, PVOil, Mipec, COMECO, Saigon Petro, Petro Times, the Ministry of Industry and Trade, or any other enterprise or government agency.

All fuel prices are collected automatically from publicly accessible websites for **informational and technical reference only**. Every price displayed in the Web UI includes a direct hyperlink to its original distributor website so users and developers can verify figures independently. Always verify official pump prices at licensed retail stations before making financial or commercial decisions.

## Terms of Use

* The API and source code are provided **"as is"** under the [MIT License](../LICENSE), without warranty of accuracy, uptime, or fitness for a particular purpose.
* Consumers must respect reasonable request rates and leverage standard HTTP caching (`Cache-Control`). Automated vulnerability scanning or abuse of upstream refresh triggers is prohibited.

## Privacy Policy

* Public read endpoints require no user registration, cookies, or personal data.
* The Web UI stores only your chosen theme (`vietfuel-theme`: `light` or `dark`) and language preference (`vietfuel-lang`: `vi` or `en`) locally in `localStorage`. No analytics, tracking scripts, or third-party ad cookies are used.
* Infrastructure providers (such as Cloudflare) may process standard network metadata (IP address, request headers) strictly for routing, DDoS mitigation, and operational security.
