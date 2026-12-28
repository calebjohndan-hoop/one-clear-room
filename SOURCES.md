# Sources and method

Every number in the app comes from one of the sources below. Where we made our own choice, it says so.

## Cleaner designs (clean air, noise, power, price)

Holder AL, Halliday HS, Virtaranta L (2022). *Impact of do-it-yourself air cleaner design on the reduction of simulated wildfire smoke in a controlled chamber environment.* Indoor Air. US EPA work, public domain in the USA. [doi.org/10.1111/ina.13163](https://doi.org/10.1111/ina.13163) (found through PubMed, PMID 36437679)

| Design | Clean air (cfm) | Noise at 2 ft (dBA) | Price, April 2022 |
|---|---|---|---|
| Fan with one MERV 13 filter | 111.2 ± 1.3 | 55 | $45.38 |
| One filter and a cardboard ring | 156.1 ± 3.6 | 62 | $45.38 |
| One 4 inch filter | 247.9 ± 14.6 | 63 | $72.81 |
| Two filter wedge | 263.1 ± 21.8 | 61 | $54.78 |
| Four filter box | 400.9 ± 30.7 | 55 | $73.59 |
| Small store-bought cleaner | 118.9 ± 0.7 | 51 | $123.05 |
| One filter, choked with smoke | 4.31 ± 0.9 | | |

- Fan price (about $30) is from section 3.5. Filter price ($9.40) is the wedge price minus the single filter price.
- Other labs report clean air rates 1.5 to 3 times apart for the same design because methods differ. We use EPA's because it is the one tested with smoke.
- EPA measured the choked filter on the plain one filter design only (a second filter gave 9.7 cfm). We apply the same share, 3.9%, to the other designs. **That is our assumption.**

## Rules

- **Room size:** smoke clean air rate of at least two thirds of the floor area in square feet. [EPA cleaner air room fact sheet](https://www.epa.gov/system/files/documents/2026-06/cleaner-air-room-factsheet.pdf). Scaling it for ceilings other than 8 ft is **our extension**.
- **Setting up the room, filter changes, fan safety, when to leave:** [EPA, Create a Clean Room](https://www.epa.gov/emergencies-iaq/create-clean-room-protect-indoor-air-quality-during-wildfire) and [EPA, DIY Air Cleaners](https://www.epa.gov/emergencies-iaq/diy-air-cleaners)
- **Building the designs:** [EPA DIY air cleaner infographic](https://www.epa.gov/indoor-air-quality-iaq/diy-air-cleaner-reduce-wildfire-smoke-indoors-infographic)
- **AQI:** EPA's 2024 PM2.5 breakpoints. [EPA table](https://aqs.epa.gov/aqsweb/documents/codetables/aqi_breakpoints.html). The AQI is defined for a 24 hour average. The app uses its bands to describe the level at one moment.

## The room model

One well-mixed space:

    dC/dt = natural × share × outdoor − (natural + cleaned) × C

- `share` is the part of outdoor PM2.5 found indoors: 0.42 (mean) or 0.29 (median) in Los Angeles homes during the January 2025 fires, from Lu et al. (2025), ACS ES&T Air, [doi.org/10.1021/acsestair.5c00302](https://doi.org/10.1021/acsestair.5c00302) (found through PubMed). 0.76 is the top of the range that paper cites from Xiang et al. (2021). Some of those homes were already running air cleaners.
- `natural` is leakage plus settling. With settling at 0.39 per hour and no filtering by the walls, `natural = 0.39 / (1 − share)`. The 0.39 value is the widely used result for fine particles from the PTEAM study in Riverside, California (Özkaynak et al. 1996, PMID 8777374), as tabulated in [PMC10863606](https://pmc.ncbi.nlm.nih.gov/articles/PMC10863606/).
- `cleaned` is the clean air rate × 60 ÷ volume.
- **Door open** treats the room and the rest of the home as one space. It is the worst case, and **our simplification**. A door left slightly open will be somewhere in between.
- **Check:** the model says the four filter box takes EPA's 29.3 m³ chamber from 80 to 10 µg/m³ in 5.2 minutes. EPA reports about 6.

## The filter check

EPA's smoke-loaded filter had caught only 10.0 ± 1.1 mg of smoke when it stopped working. The app works out how long each of your filters takes to catch 10 mg and asks you to **look** at it then. This is **our own use** of that number, and it is cautious on purpose:

- EPA calls its loading "likely unrealistic for normal use", and says more work is needed on when to change filters.
- Its filters were electrostatic. Others may behave differently.
- In everyday campus use without heavy smoke, box fan filters kept at least 60% of their cleaning power for 40 weeks. Pistochini et al. (2025), [doi.org/10.1039/D4EM00406J](https://doi.org/10.1039/D4EM00406J)

## How well this works in real homes

- Average 61.5% less PM2.5 across 14 randomised trials of portable cleaners, 778 people. Review in American Heart Journal Plus (2022), [doi.org/10.1016/j.ahjo.2022.100182](https://doi.org/10.1016/j.ahjo.2022.100182) (found through PubMed)
- 15% less in 11 Los Angeles homes with HEPA than in 16 without during the Eaton Fire. Chen et al., npj Clean Air, [s44407-025-00042-5](https://www.nature.com/articles/s44407-025-00042-5)
- No trial has shown yet that DIY cleaners improve health.

## The problem

- 71,420 deaths a year from wildfire smoke in the USA by 2050 under a high-warming scenario (95% interval 34,930 to 98,430), 73% more than the 2011 to 2020 average. Qiu et al. (2025), Nature 647, 935–943, [doi.org/10.1038/s41586-025-09611-w](https://doi.org/10.1038/s41586-025-09611-w) (found through PubMed). Dividing gives about 41,000 a year for 2011 to 2020. Other methods give lower figures.
- Sample air: 101.7 µg/m³ daily average at the downtown Los Angeles monitor, 8 to 9 January 2025. Schollaert et al. (2025), ES&T Letters, [doi.org/10.1021/acs.estlett.5c00486](https://doi.org/10.1021/acs.estlett.5c00486)

## Live air and fonts

- City lookup: [Open-Meteo](https://open-meteo.com/) using the CAMS ensemble, free for non-commercial use, CC BY 4.0. It is a model, not a sensor.
- Fonts: Bricolage Grotesque and Atkinson Hyperlegible Next, both under the SIL Open Font License.
