# Licenses and attributions

## Application

Source code and original component artwork of **IlmHub Circuits** © IlmHub. All rights reserved
unless IlmHub publishes the project under an open-source license.

- All component illustrations in `src/library/parts/*.ts` and `public/components/*.svg` are original
  vector drawings created for this project from typed geometry. No product photos or third-party images
  are copied, embedded or hot-linked.
- The IlmHub logo (`public/logo.svg`, `src/assets/logoPaths.ts`) and favicon (yellow diamond from the
  logo) are property of IlmHub; the mark was vectorised from the supplied logo without changing its shape
  (blue background removed as requested).

## Third-party packages (runtime)

| Package | License |
| --- | --- |
| react, react-dom | MIT |
| zustand | MIT |
| lucide-react (Lucide icons) | ISC |

## Third-party packages (build / test only)

| Package | License |
| --- | --- |
| vite, @vitejs/plugin-react | MIT |
| tailwindcss, @tailwindcss/vite | MIT |
| typescript | Apache-2.0 |
| vitest | MIT |
| @playwright/test | Apache-2.0 |
| @types/react, @types/react-dom, @types/node | MIT |

## Trademarks

Arduino, Tinkercad, TowerPro, Songle, Keyes, MIFARE and other product names are trademarks of their
respective owners and are used only to identify compatible educational hardware. IlmHub Circuits is an
independent application and is not affiliated with or endorsed by Autodesk (Tinkercad) or Arduino.
The board artwork shows generic "UNO R3" compatible clones and does not reproduce trademarked logos.

## Pinout references

Pin maps were established from public datasheets and board silkscreens (Arduino UNO Rev3 reference
design, Vishay/VS1838B, TOS5161/5161AS, KYX-5461AS, 1088AS / Arduino Row-Column Scanning, NXP MFRC522
and PCF8574, Maxim DS3231 and MAX7219, TM1637, ElecFreaks HC-SR04, Aosong DHT11, TowerPro SG90,
ULN2003 / 28BYJ-48 board documentation, Keyes KY-0xx module documentation). Each component definition
in the source code names the source it relies on.
