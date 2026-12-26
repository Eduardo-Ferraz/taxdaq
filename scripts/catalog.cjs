const iso = require("i18n-iso-countries"),
  zones = require("countries-and-timezones"),
  fs = require("fs");
let names = new Intl.DisplayNames(["en"], { type: "region" });
let countries = Object.fromEntries(
  Object.entries(iso.getAlpha2Codes()).map(([code, iso3]) => [
    code,
    {
      iso3,
      name: names.of(code),
      id: iso.alpha2ToNumeric(code),
      zone:
        {
          US: "America/New_York",
          CA: "America/Toronto",
          BR: "America/Sao_Paulo",
          MX: "America/Mexico_City",
          AU: "Australia/Sydney",
          RU: "Europe/Moscow",
          ID: "Asia/Jakarta",
          CN: "Asia/Shanghai",
          IN: "Asia/Kolkata",
          ES: "Europe/Madrid",
          PT: "Europe/Lisbon",
          NZ: "Pacific/Auckland",
          CL: "America/Santiago",
          AR: "America/Argentina/Buenos_Aires",
          KZ: "Asia/Almaty",
          UA: "Europe/Kyiv",
          CD: "Africa/Kinshasa",
        }[code] ||
        zones.getCountry(code)?.timezones[0] ||
        "UTC",
    },
  ]),
);
countries.XK = { iso3: "XKX", name: "Kosovo", zone: "Europe/Belgrade" };
fs.writeFileSync("work/countries.json", JSON.stringify(countries));
