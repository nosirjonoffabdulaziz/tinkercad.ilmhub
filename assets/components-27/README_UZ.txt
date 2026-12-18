IlmHub • 27 ta elektron komponent
2D PNG + JSON   |   1.0

KO‘RISH
ZIP arxivini to‘liq oching, so‘ng index.html faylini brauzerda ishga tushiring.
Rasm ustidagi sariq nuqtalar sim ulash joylarini ko‘rsatadi. Ular PNG ichida yo‘q.
Pinni yoki ro‘yxatdagi nomni bosing. Kichik kontaktlar uchun + tugmasi bilan
yaqinlashtiring. Sahifa internetga ulanmasdan ishlaydi. U fayllarni ko‘rish uchun
mo‘ljallangan. Elektr sxemasini hisoblash va Arduino kodini bajarish alohida
simulyatsiya dasturiga bog‘liq.

SAYTGA QO‘SHISH
PNG va tegishli JSON bir xil papkada. Masalan, 09_HC-SR04.json ichida image
maydoni 09_HC-SR04.png fayliga ishora qiladi. JSON o‘z simulyatoringiz uchun
ochiq tuzilma bo‘lib, Autodesk Tinkercad import formati sifatida sinovdan o‘tmagan.

• width, height — asl PNG o‘lchami. Koordinata boshi yuqori chap burchak.
  X o‘ngga, Y pastga qarab ortadi. Barcha koordinatalar pikselda.
• pins[].id — komponent ichida noyob nom. number — ro‘yxatdagi tartib raqami.
  Mikrosxema oyoq raqami yoki Arduino raqami kerak bo‘lsa, id ga qarang.
• role — kontakt vazifasi. nc simga ulanmaydi. net qiymati bitta komponent
  nusxasi ichida bir xil bo‘lsa, tegishli kontaktlar tutash.
• pitchPx va pitchMm berilgan qatorlar uchun k = 2.54 mm katakning ekrandagi
  kengligi / pitchPx. pitchMm 1.27 bo‘lsa, yarim katak kengligini ishlating.
  Rasm o‘lchamlari modullar bo‘yicha farq qiladi. Fizik montaj chizmasi sifatida
  ishlatmang. Pinlar orasidagi masofa va ko‘rinishga moslang.
• controls — tugma yoki aylanuvchi qismlar markazlari. display va matrix
  displeyga natijani ustma-ust chizish uchun mo‘ljallangan.
• parts[].box — [chap, tepa, kenglik, balandlik]. 13, 16, 26-rasmlardagi
  qismlarni canvas.drawImage yordamida alohida ko‘rsatish mumkin.
  Qism ichidagi pin joyi (x − chap, y − tepa).
• sources — har bir komponent bo‘yicha 2 yoki 3 ta veb-manba.
• index.html ichida oflayn ishlash uchun JSON ma’lumotlarining nusxasi bor.
  Loyihada JSON fayllarining o‘zini o‘qing.

MASSHTAB
PNG ko‘rinayotgan maydonning chap yuqori koordinatalari left va top bo‘lsa,
burilmagan rasmda simning ekran koordinatalari quyidagicha topiladi.

screenX = left + pin.x * displayedWidth  / component.width
screenY = top  + pin.y * displayedHeight / component.height

TANLANGAN VARIANTLAR
01  MB102 — 630 asosiy kontakt va 4 × 50 tutash quvvat kontakti.
02  5 mm LED — qizil. A anod, K katod.
03  220 Ω ±5% — qizil, qizil, jigarrang, oltin.
04  Qizil tugma — bosilmaganda A va B guruhlari ajralgan.
06  Suratdagi 74HC595 modulining pin yozuvlari ko‘rinmaydi. Ikki qatorning
    tartibi simulyator uchun tanlangan, fizik modulda tasdiqlanmagan.
    Pastda VCC, GND, DIN, SCLK, RCLK. Tepada DIN o‘rniga DOUT.
08  Chapda kirish, o‘ngda navbatdagi matritsa uchun chiqish.
10  LCD orqasidagi I²C platasining to‘rtta tashqi kontakti xaritalangan.
12  UNO R3 CH340, ATmega328P SMD. 32 asosiy joy, jumladan NC va 6 ta ICSP.
13  KY-022 va 17 tugmali pult. Pult signali dastur orqali belgilanadi.
14  5 V 28BYJ-48 drayverga ulangan. Tashqi kontaktlar drayverda.
16  M–M, M–F, F–F turidagi uchta mustaqil sim.
18  Umumiy katodli RGB LED.
20  R1–R4, C1–C4 variant. Tugma o‘z qatori va ustunini ulaydi.
21  RC522 SPI varianti. SDA belgisi SS tanlash kontaktiga tegishli.
23  Rele chiqishida yuqoridan pastga NC, COM, NO qabul qilingan.
24  Krona ulagichi batareya bilan chizilgan. DC markazi musbat.
25  DHT11 modulining manba suratidagi tartibi DOUT, GND, VCC.
26  Chapda aktiv, o‘ngda passiv buzzer.

Haqiqiy modulga ulashda o‘sha plata va versiyadagi pin belgilarini tekshiring.
Ayniqsa displey, rele, keypad va sensorlarning turli nusxalarida tartib farqlanadi.

