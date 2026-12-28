# One Clear Room

**Wildfire smoke gets indoors. One Clear Room shows a family how to turn a box fan and furnace filters into one cleaner room, and how to keep it working.**

[**Open the app**](https://calebjohndan-hoop.github.io/one-clear-room/) · [Sources and method](SOURCES.md) · ![tests](https://github.com/calebjohndan-hoop/one-clear-room/actions/workflows/test.yml/badge.svg)

Built from scratch for Hack the Cure 2026, Environmental Development track. Free, no sign-up, works offline, English and Spanish.

| No plan: 43 µg/m³ | Fan, one filter, cardboard ring: under 9 in about 13 minutes |
|---|---|
| ![A smoky bedroom reading 43](docs/before.jpg) | ![The same bedroom reading Good](docs/after.jpg) |

*Sample room: 12 x 12 ft, using the air measured in downtown Los Angeles on 8 to 9 January 2025. These are model results for the best case. See [How sure is this?](#how-sure-is-this)*

## The problem

Wildfire smoke could cause about [71,420 deaths a year in the USA by 2050](https://doi.org/10.1038/s41586-025-09611-w) under high warming, 73% more than in 2011 to 2020. Families are told to stay indoors, but smoke follows them in. In the January 2025 fires, indoor smoke in Los Angeles homes [peaked near 60 µg/m³, against a normal 7](https://doi.org/10.1021/acsestair.5c00302).

Phone apps show how bad the air is. They don't say what to do with the room you're in.

## What it does

1. **Takes your room and what you own.** Size, budget, whether you have a fan or filters, and the air outside.
2. **Picks the cheapest design that is big enough**, from six cleaners EPA scientists measured with real smoke.
3. **Shows the room clearing**, and lets you break the plan: open the door, choke the filter, switch off the fan. Each one shows what it costs you.
4. **Tells you when to look at the filter.** EPA found a smoke-choked filter cleans 96% less air while the fan still blows, so you can't tell by feel. The app works out when yours will have caught that much smoke and adds checks to your calendar.
5. **Prints on one page** with steps and EPA safety rules, for people without a phone.

## What is new here

Calculators for sizing store-bought air cleaners already exist, and so do smoke maps. In our search we did not find one that:

- recommends a homemade design from EPA's own smoke measurements, by price and by what you already own
- estimates when a filter needs checking from how much smoke it has caught
- shows how an open door or a choked filter undoes the plan
- puts real-world trial results next to its own best-case number

## How sure is this?

The app says this on the page too:

| | Less smoke indoors |
|---|---|
| This plan in the sample room, everything done right (model) | 92% |
| [Average of 14 trials](https://doi.org/10.1016/j.ahjo.2022.100182) of store-bought cleaners | 61.5% |
| [Los Angeles homes in the Eaton Fire](https://www.nature.com/articles/s44407-025-00042-5), HEPA against no HEPA | 15% |

Real homes do worse than the model. Doors get opened, fans get turned down, filters get dirty. That gap is what this app tries to close.

**Limits**

- It covers smoke particles only. These filters don't remove gases.
- It treats the room as evenly mixed air. It's a planning guide, not a measurement or medical advice.
- DIY cleaners have not been proven to improve health. Trials are still needed.
- The filter check is our own cautious use of one EPA lab result. It asks you to look, not to throw the filter away.
- The Spanish has not been checked by a native speaker yet.
- No families have tested it yet.

## Tests

```
npm test
```

19 tests, no dependencies. They check the code against published results, including:

- EPA's chamber: the model takes smoke from 80 to 10 µg/m³ in 5.2 minutes. EPA reports about 6.
- Every edge of EPA's 2024 AQI table, and the Los Angeles monitor values.
- The percentages and costs stated in EPA's paper.
- Smoke is conserved: what leaks in equals what settles plus what the filter catches.

## Run it

Any static server works, for example `npx http-server .` There is no build step, account, key or server. Nothing you type leaves your device, except a city name if you use the city lookup.

| File | What it holds |
|---|---|
| `src/model.js` | The physics and EPA rules, as pure functions |
| `src/builds.js` | EPA's measured designs and the recommendation |
| `src/draw.js` | The room and the cleaner drawings |
| `src/i18n.js` | All text, English and Spanish |
| `src/app.js` | The page |
| `test/model.test.js` | The tests |

## What comes next

1. Have a native Spanish speaker review the text, then test it with families in a smoke-prone county.
2. Offer it to groups that already hand out filters or run clean air programmes. EPA's own trial of box fan cleaners in Tulare County, California is a natural fit.
3. Collect real filter life from users to replace the cautious lab figure.

It's a static page, so it costs nothing to keep online, and any agency can copy it and change the text.

## How AI was used

I used Claude (Anthropic) to help with research, code, writing and the demo video. The video voice is synthetic, made with the open-source Kokoro model. Numbers were checked against the papers listed in [SOURCES.md](SOURCES.md).

## Licence

Code: [MIT](LICENSE). Fonts: SIL Open Font License. EPA data: public domain in the USA. Live air: [Open-Meteo](https://open-meteo.com/), CC BY 4.0, from CAMS.
