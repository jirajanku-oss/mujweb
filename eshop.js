/* =====================================================================
   E-SHOP DOPLNĚK pro jankustones.cz
   - galerie fotek v kartě (šipky, tečky, posun prstem)
   - tlačítko „i“ s popisem produktu
   - košík s objednávkou (odesílá se e-mailem přes Web3Forms)

   Nic dalšího se nemění: katalog dál načítá index.html ze seznam.xlsx.

   DALŠÍ FOTKY PRODUKTU
   Hlavní fotka je ta ze sloupce „web“ v tabulce, např. 3MP-12x14mm.png.
   Další fotky stačí nahrát do složky obrazky/ se stejným názvem
   a koncovkou -2, -3 … :  3MP-12x14mm-2.png, 3MP-12x14mm-3.png
   Web je najde sám (max. 8 fotek na produkt).

   POPIS PRODUKTU (okno „i“)
   Sloupec „popis“ v tabulce (překlady: popis_en, popis_de, popis_sk, popis_pl).

   DOPRAVA A PLATBA – ceny a možnosti si upravte níže v DOPRAVA a PLATBA.
   Balíkovna: výběr výdejního místa přes mapu České pošty (b2c.cpost.cz), bez API klíče.
   ===================================================================== */
(function () {
  'use strict';

  // ---------------- NASTAVENÍ ----------------
  const MAX_FOTEK = 8;
  const KLIC_ULOZENI = 'jankustones-kosik';

  // czk/eur: cena dopravy (null = „dle dohody“), adresa: je potřeba doručovací adresa,
  // zeme: pro které země se nabízí (bez „zeme“ = všude)
  const DOPRAVA = [
    {
      id: 'osobne', czk: 0, eur: 0, adresa: false,
      text: {
        cs: ['Osobní převzetí', 'Přepeře u Turnova, po domluvě'],
        en: ['Personal pickup', 'Přepeře near Turnov, by arrangement'],
        de: ['Persönliche Abholung', 'Přepeře bei Turnov, nach Absprache'],
        sk: ['Osobný odber', 'Přepeře pri Turnove, po dohode'],
        pl: ['Odbiór osobisty', 'Přepeře koło Turnova, po uzgodnieniu']
      }
    },
    {
      id: 'balikovna', czk: 89, eur: 4, adresa: false, vydejniMisto: true, zeme: ['CZ'],
      text: {
        cs: ['Česká pošta – Balíkovna', 'Výdejní místo nebo box podle vašeho výběru'],
        en: ['Czech Post – Balíkovna pickup point', 'Pickup point or parcel box of your choice'],
        de: ['Tschechische Post – Balíkovna', 'Abholstelle oder Paketbox nach Wahl'],
        sk: ['Česká pošta – Balíkovna', 'Výdajné miesto alebo box podľa vášho výberu'],
        pl: ['Poczta Czeska – Balíkovna', 'Punkt odbioru lub paczkomat do wyboru']
      }
    },
    {
      id: 'posta', czk: 149, eur: 7, adresa: true, zeme: ['CZ'],
      text: {
        cs: ['Česká pošta – Balík Do ruky', 'Pojištěná zásilka po Česku'],
        en: ['Czech Post – parcel to hand', 'Insured parcel within Czechia'],
        de: ['Tschechische Post – Paket', 'Versichertes Paket innerhalb Tschechiens'],
        sk: ['Česká pošta – Balík Do ruky', 'Poistená zásielka po Česku'],
        pl: ['Poczta Czeska – paczka do rąk', 'Ubezpieczona przesyłka w Czechach']
      }
    },
    {
      id: 'eu', czk: 390, eur: 16, adresa: true, zeme: ['SK', 'PL', 'DE', 'AT'],
      text: {
        cs: ['Česká pošta – pojištěný balík do zahraničí', 'Doručení na adresu, se sledováním'],
        en: ['Czech Post – insured international parcel', 'Home delivery with tracking'],
        de: ['Tschechische Post – versichertes Auslandspaket', 'Lieferung nach Hause, mit Sendungsverfolgung'],
        sk: ['Česká pošta – poistený balík do zahraničia', 'Doručenie na adresu, so sledovaním'],
        pl: ['Poczta Czeska – ubezpieczona paczka zagraniczna', 'Dostawa pod adres, ze śledzeniem']
      }
    },
    {
      id: 'zahranici', czk: null, eur: null, adresa: true, zeme: ['JINA'],
      text: {
        cs: ['Doprava do zahraničí', 'Cenu dopravy potvrdíme e-mailem'],
        en: ['International shipping', 'We will confirm the shipping price by e-mail'],
        de: ['Versand ins Ausland', 'Den Versandpreis bestätigen wir per E-Mail'],
        sk: ['Doprava do zahraničia', 'Cenu dopravy potvrdíme e-mailom'],
        pl: ['Wysyłka zagraniczna', 'Cenę wysyłki potwierdzimy e-mailem']
      }
    }
  ];

  // jen: nabízí se jen u těchto doprav, nelze: u těchto doprav se nenabízí
  const PLATBA = [
    {
      id: 'prevod', czk: 0, eur: 0,
      text: {
        cs: ['Bankovním převodem předem', 'Platební údaje pošleme s potvrzením objednávky'],
        en: ['Bank transfer in advance', 'Payment details come with the order confirmation'],
        de: ['Banküberweisung im Voraus', 'Zahlungsdaten erhalten Sie mit der Bestellbestätigung'],
        sk: ['Bankovým prevodom vopred', 'Platobné údaje pošleme s potvrdením objednávky'],
        pl: ['Przelew bankowy z góry', 'Dane do płatności wyślemy z potwierdzeniem zamówienia']
      }
    },
    {
      id: 'dobirka', czk: 39, eur: 2, nelze: ['osobne', 'eu', 'zahranici'],
      text: {
        cs: ['Dobírka', 'Platba při převzetí zásilky'],
        en: ['Cash on delivery', 'Pay when the parcel arrives'],
        de: ['Nachnahme', 'Zahlung bei Erhalt des Pakets'],
        sk: ['Dobierka', 'Platba pri prevzatí zásielky'],
        pl: ['Za pobraniem', 'Płatność przy odbiorze przesyłki']
      }
    },
    {
      id: 'hotove', czk: 0, eur: 0, jen: ['osobne'],
      text: {
        cs: ['Hotově při převzetí', 'Při osobním převzetí'],
        en: ['Cash on pickup', 'When collecting in person'],
        de: ['Bar bei Abholung', 'Bei persönlicher Abholung'],
        sk: ['V hotovosti pri prevzatí', 'Pri osobnom odbere'],
        pl: ['Gotówką przy odbiorze', 'Przy odbiorze osobistym']
      }
    }
  ];

  const ZEME = {
    CZ: { cs: 'Česko', en: 'Czech Republic', de: 'Tschechien', sk: 'Česko', pl: 'Czechy' },
    SK: { cs: 'Slovensko', en: 'Slovakia', de: 'Slowakei', sk: 'Slovensko', pl: 'Słowacja' },
    PL: { cs: 'Polsko', en: 'Poland', de: 'Polen', sk: 'Poľsko', pl: 'Polska' },
    DE: { cs: 'Německo', en: 'Germany', de: 'Deutschland', sk: 'Nemecko', pl: 'Niemcy' },
    AT: { cs: 'Rakousko', en: 'Austria', de: 'Österreich', sk: 'Rakúsko', pl: 'Austria' },
    JINA: { cs: 'Jiná země', en: 'Other country', de: 'Anderes Land', sk: 'Iná krajina', pl: 'Inny kraj' }
  };

  // ---------------- TEXTY ----------------
  const TX = {
    cs: {
      kosik: 'Košík', otevritKosik: 'Otevřít košík', zavrit: 'Zavřít',
      pridano: 'Přidáno do košíku', zobrazit: 'Zobrazit košík', pridat: 'Přidat do košíku',
      prazdny: 'Košík je zatím prázdný.', pokracovat: 'Pokračovat k objednávce', zpet: 'Zpět do košíku',
      zpetNakup: 'Pokračovat v nákupu', odebrat: 'Odebrat', velikost: 'Velikost', kod: 'Kód', ks: 'ks',
      ubrat: 'Ubrat kus', pridatKus: 'Přidat kus',
      ihned: 'Ihned k odeslání', zakazka: 'Na zakázku – termín potvrdíme e-mailem',
      cast: '{a} ks ihned, {b} ks na zakázku',
      mezisoucet: 'Mezisoučet', doprava: 'Doprava', platba: 'Platba', celkem: 'Celkem',
      dopravaPozdeji: 'Dopravu a platbu vyberete v dalším kroku.',
      udaje: 'Kontaktní údaje', adresa: 'Doručovací adresa', zeme: 'Země',
      jmeno: 'Jméno a příjmení', email: 'E-mail', tel: 'Telefon', ulice: 'Ulice a číslo popisné',
      mesto: 'Město', psc: 'PSČ', poznamka: 'Poznámka k objednávce', volitelne: '(nepovinné)',
      souhrn: 'Shrnutí',
      souhlas: 'Souhlasím s <a href="#dokument-obchodni-podminky" data-dok="obchodni-podminky">obchodními podmínkami</a> a beru na vědomí <a href="#dokument-ochrana-osobnich-udaju" data-dok="ochrana-osobnich-udaju">zpracování osobních údajů</a>.',
      objednat: 'Objednat s povinností platby', poptat: 'Odeslat nezávaznou poptávku', poptavkaInfo: 'V košíku máte šperk s cenou na dotaz. Odeslání proto není závaznou objednávkou: cenu vám pošleme e-mailem a smlouva vznikne, až ji odsouhlasíte.', hotovoPoptavka: 'Poptávku jsme přijali. Cenu a další podrobnosti vám brzy pošleme na {email}. Kupní smlouva vznikne až po vašem souhlasu s cenou.', odesilam: 'Odesílám…',
      chybaPole: 'Vyplňte prosím označená pole.',
      chybaSouhlas: 'Pro odeslání objednávky je potřeba souhlas s obchodními podmínkami.',
      chybaOdeslani: 'Objednávku se nepodařilo odeslat. Zkuste to prosím znovu, nebo napište na {email}.',
      dekujeme: 'Děkujeme za objednávku!', cisloObj: 'Číslo objednávky',
      hotovo: 'Objednávku jsme přijali. Na adresu {email} vám brzy pošleme potvrzení s platebními údaji a termínem odeslání.',
      hotovoZakazka: 'Některé kusy vyrábíme na zakázku – termín dodání vám potvrdíme v e-mailu.',
      zdarma: 'zdarma', dleDohody: 'dle dohody', naDotaz: 'na dotaz',
      puvodV: 'Vltavín pochází z jihočeské pánve.', puvodG: 'České granáty pocházejí z Podsedic.', rucne: 'Kámen jsme ručně vybrousili v naší rodinné brusírně, šperk zhotovil zlatník. Dostanete ho v dárkové krabičce s certifikátem pravosti.',
      info: 'Informace o produktu', popisBrzy: 'Podrobný popis brzy doplníme. Rádi vám cokoli upřesníme e-mailem nebo po telefonu.',
      material: 'Materiál', rozmer: 'Rozměr motivu (výška × šířka)', vaha: 'Váha', vyrobce: 'Výrobce',
      misto: 'Výdejní místo', vybratMisto: 'Vybrat výdejní místo', zmenitMisto: 'Změnit výdejní místo', chybaMisto: 'Vyberte prosím výdejní místo Balíkovny.',
      qrNadpis: 'Zaplaťte hned QR kódem', qrInfo: 'Naskenujte kód v aplikaci své banky. Kdybychom šperk nemohli dodat, peníze vám obratem vrátíme.', ucetL: 'Účet', castkaL: 'Částka', vsL: 'Variabilní symbol',
      predchozi: 'Předchozí fotka', dalsi: 'Další fotka', foto: 'Fotka {a} z {b}'
    },
    en: {
      kosik: 'Cart', otevritKosik: 'Open cart', zavrit: 'Close',
      pridano: 'Added to cart', zobrazit: 'View cart', pridat: 'Add to cart',
      prazdny: 'Your cart is empty.', pokracovat: 'Continue to checkout', zpet: 'Back to cart',
      zpetNakup: 'Continue shopping', odebrat: 'Remove', velikost: 'Size', kod: 'Code', ks: 'pcs',
      ubrat: 'Remove one', pridatKus: 'Add one',
      ihned: 'Ready to ship', zakazka: 'Made to order – we will confirm the date by e-mail',
      cast: '{a} pcs ready, {b} pcs made to order',
      mezisoucet: 'Subtotal', doprava: 'Shipping', platba: 'Payment', celkem: 'Total',
      dopravaPozdeji: 'You will choose shipping and payment in the next step.',
      udaje: 'Contact details', adresa: 'Delivery address', zeme: 'Country',
      jmeno: 'Full name', email: 'E-mail', tel: 'Phone', ulice: 'Street and number',
      mesto: 'City', psc: 'Postcode', poznamka: 'Order note', volitelne: '(optional)',
      souhrn: 'Summary',
      souhlas: 'I agree to the <a href="#dokument-obchodni-podminky" data-dok="obchodni-podminky">terms and conditions</a> and acknowledge the <a href="#dokument-ochrana-osobnich-udaju" data-dok="ochrana-osobnich-udaju">privacy policy</a>.',
      objednat: 'Order with obligation to pay', poptat: 'Send a non-binding enquiry', poptavkaInfo: 'Your cart contains a piece priced on request. Sending it is therefore not a binding order: we will email you the price and the contract is concluded only once you accept it.', hotovoPoptavka: 'We have received your enquiry. We will soon send the price and details to {email}. The contract is concluded only once you accept the price.', odesilam: 'Sending…',
      chybaPole: 'Please fill in the highlighted fields.',
      chybaSouhlas: 'Please agree to the terms and conditions to place the order.',
      chybaOdeslani: 'The order could not be sent. Please try again or write to {email}.',
      dekujeme: 'Thank you for your order!', cisloObj: 'Order number',
      hotovo: 'We have received your order. We will soon send a confirmation with payment details and the shipping date to {email}.',
      hotovoZakazka: 'Some pieces are made to order – we will confirm the delivery date by e-mail.',
      zdarma: 'free', dleDohody: 'to be agreed', naDotaz: 'on request',
      puvodV: 'The moldavite comes from the South Bohemian basin.', puvodG: 'The Czech garnets come from Podsedice.', rucne: 'We hand-cut the stone in our family workshop and a goldsmith made the piece. It comes in a gift box with a certificate of authenticity.',
      info: 'Product information', popisBrzy: 'A detailed description is coming soon. We are happy to tell you more by e-mail or phone.',
      material: 'Material', rozmer: 'Motif size (H × W)', vaha: 'Weight', vyrobce: 'Maker',
      misto: 'Pickup point', vybratMisto: 'Choose a pickup point', zmenitMisto: 'Change pickup point', chybaMisto: 'Please choose a Balíkovna pickup point.',
      qrNadpis: 'Pay now with a QR code', qrInfo: 'Scan the code in your banking app (SEPA transfer). If we could not deliver the piece, we will refund you right away.', ucetL: 'Account (IBAN)', castkaL: 'Amount', vsL: 'Payment reference',
      predchozi: 'Previous photo', dalsi: 'Next photo', foto: 'Photo {a} of {b}'
    },
    de: {
      kosik: 'Warenkorb', otevritKosik: 'Warenkorb öffnen', zavrit: 'Schließen',
      pridano: 'In den Warenkorb gelegt', zobrazit: 'Warenkorb ansehen', pridat: 'In den Warenkorb',
      prazdny: 'Ihr Warenkorb ist leer.', pokracovat: 'Weiter zur Bestellung', zpet: 'Zurück zum Warenkorb',
      zpetNakup: 'Weiter einkaufen', odebrat: 'Entfernen', velikost: 'Größe', kod: 'Code', ks: 'Stk.',
      ubrat: 'Ein Stück weniger', pridatKus: 'Ein Stück mehr',
      ihned: 'Sofort versandbereit', zakazka: 'Auf Bestellung – Termin bestätigen wir per E-Mail',
      cast: '{a} Stk. sofort, {b} Stk. auf Bestellung',
      mezisoucet: 'Zwischensumme', doprava: 'Versand', platba: 'Zahlung', celkem: 'Gesamt',
      dopravaPozdeji: 'Versand und Zahlung wählen Sie im nächsten Schritt.',
      udaje: 'Kontaktdaten', adresa: 'Lieferadresse', zeme: 'Land',
      jmeno: 'Vor- und Nachname', email: 'E-Mail', tel: 'Telefon', ulice: 'Straße und Hausnummer',
      mesto: 'Ort', psc: 'PLZ', poznamka: 'Anmerkung zur Bestellung', volitelne: '(optional)',
      souhrn: 'Übersicht',
      souhlas: 'Ich stimme den <a href="#dokument-obchodni-podminky" data-dok="obchodni-podminky">AGB</a> zu und nehme die <a href="#dokument-ochrana-osobnich-udaju" data-dok="ochrana-osobnich-udaju">Datenschutzerklärung</a> zur Kenntnis.',
      objednat: 'Zahlungspflichtig bestellen', poptat: 'Unverbindliche Anfrage senden', poptavkaInfo: 'Im Warenkorb befindet sich ein Schmuckstück mit Preis auf Anfrage. Das Absenden ist daher keine verbindliche Bestellung: Wir senden Ihnen den Preis per E-Mail, der Vertrag kommt erst mit Ihrer Zustimmung zustande.', hotovoPoptavka: 'Wir haben Ihre Anfrage erhalten. Preis und Details senden wir bald an {email}. Der Vertrag kommt erst mit Ihrer Zustimmung zum Preis zustande.', odesilam: 'Wird gesendet…',
      chybaPole: 'Bitte füllen Sie die markierten Felder aus.',
      chybaSouhlas: 'Für die Bestellung ist die Zustimmung zu den AGB erforderlich.',
      chybaOdeslani: 'Die Bestellung konnte nicht gesendet werden. Bitte versuchen Sie es erneut oder schreiben Sie an {email}.',
      dekujeme: 'Vielen Dank für Ihre Bestellung!', cisloObj: 'Bestellnummer',
      hotovo: 'Wir haben Ihre Bestellung erhalten. Eine Bestätigung mit Zahlungsdaten und Versandtermin senden wir bald an {email}.',
      hotovoZakazka: 'Einige Stücke fertigen wir auf Bestellung – den Liefertermin bestätigen wir per E-Mail.',
      zdarma: 'kostenlos', dleDohody: 'nach Absprache', naDotaz: 'auf Anfrage',
      puvodV: 'Der Moldavit stammt aus dem südböhmischen Becken.', puvodG: 'Die böhmischen Granate stammen aus Podsedice.', rucne: 'Den Stein haben wir in unserer Familienschleiferei von Hand geschliffen, das Schmuckstück fertigte ein Goldschmied. Sie erhalten es im Geschenketui mit Echtheitszertifikat.',
      info: 'Produktinformationen', popisBrzy: 'Eine ausführliche Beschreibung folgt in Kürze. Gerne informieren wir Sie per E-Mail oder Telefon.',
      material: 'Material', rozmer: 'Motivgröße (H × B)', vaha: 'Gewicht', vyrobce: 'Hersteller',
      misto: 'Abholstelle', vybratMisto: 'Abholstelle wählen', zmenitMisto: 'Abholstelle ändern', chybaMisto: 'Bitte wählen Sie eine Balíkovna-Abholstelle.',
      qrNadpis: 'Jetzt per QR-Code bezahlen', qrInfo: 'Scannen Sie den Code in Ihrer Banking-App (SEPA-Überweisung). Sollten wir das Schmuckstück nicht liefern können, erstatten wir den Betrag sofort.', ucetL: 'Konto (IBAN)', castkaL: 'Betrag', vsL: 'Verwendungszweck',
      predchozi: 'Vorheriges Foto', dalsi: 'Nächstes Foto', foto: 'Foto {a} von {b}'
    },
    sk: {
      kosik: 'Košík', otevritKosik: 'Otvoriť košík', zavrit: 'Zavrieť',
      pridano: 'Pridané do košíka', zobrazit: 'Zobraziť košík', pridat: 'Pridať do košíka',
      prazdny: 'Košík je zatiaľ prázdny.', pokracovat: 'Pokračovať k objednávke', zpet: 'Späť do košíka',
      zpetNakup: 'Pokračovať v nákupe', odebrat: 'Odobrať', velikost: 'Veľkosť', kod: 'Kód', ks: 'ks',
      ubrat: 'Ubrať kus', pridatKus: 'Pridať kus',
      ihned: 'Ihneď na odoslanie', zakazka: 'Na zákazku – termín potvrdíme e-mailom',
      cast: '{a} ks ihneď, {b} ks na zákazku',
      mezisoucet: 'Medzisúčet', doprava: 'Doprava', platba: 'Platba', celkem: 'Spolu',
      dopravaPozdeji: 'Dopravu a platbu vyberiete v ďalšom kroku.',
      udaje: 'Kontaktné údaje', adresa: 'Doručovacia adresa', zeme: 'Krajina',
      jmeno: 'Meno a priezvisko', email: 'E-mail', tel: 'Telefón', ulice: 'Ulica a číslo',
      mesto: 'Mesto', psc: 'PSČ', poznamka: 'Poznámka k objednávke', volitelne: '(nepovinné)',
      souhrn: 'Zhrnutie',
      souhlas: 'Súhlasím s <a href="#dokument-obchodni-podminky" data-dok="obchodni-podminky">obchodnými podmienkami</a> a beriem na vedomie <a href="#dokument-ochrana-osobnich-udaju" data-dok="ochrana-osobnich-udaju">spracovanie osobných údajov</a>.',
      objednat: 'Objednať s povinnosťou platby', poptat: 'Odoslať nezáväzný dopyt', poptavkaInfo: 'V košíku máte šperk s cenou na dopyt. Odoslanie preto nie je záväznou objednávkou: cenu vám pošleme e-mailom a zmluva vznikne, až keď ju odsúhlasíte.', hotovoPoptavka: 'Dopyt sme prijali. Cenu a podrobnosti vám čoskoro pošleme na {email}. Kúpna zmluva vznikne až po vašom súhlase s cenou.', odesilam: 'Odosielam…',
      chybaPole: 'Vyplňte prosím označené polia.',
      chybaSouhlas: 'Na odoslanie objednávky je potrebný súhlas s obchodnými podmienkami.',
      chybaOdeslani: 'Objednávku sa nepodarilo odoslať. Skúste to prosím znova alebo napíšte na {email}.',
      dekujeme: 'Ďakujeme za objednávku!', cisloObj: 'Číslo objednávky',
      hotovo: 'Objednávku sme prijali. Na adresu {email} vám čoskoro pošleme potvrdenie s platobnými údajmi a termínom odoslania.',
      hotovoZakazka: 'Niektoré kusy vyrábame na zákazku – termín dodania potvrdíme e-mailom.',
      zdarma: 'zadarmo', dleDohody: 'podľa dohody', naDotaz: 'na dopyt',
      puvodV: 'Vltavín pochádza z juhočeskej panvy.', puvodG: 'České granáty pochádzajú z Podsedíc.', rucne: 'Kameň sme ručne vybrúsili v našej rodinnej brusiarni, šperk zhotovil zlatník. Dostanete ho v darčekovej krabičke s certifikátom pravosti.',
      info: 'Informácie o produkte', popisBrzy: 'Podrobný popis čoskoro doplníme. Radi vám všetko upresníme e-mailom alebo telefonicky.',
      material: 'Materiál', rozmer: 'Rozmer motívu (výška × šírka)', vaha: 'Hmotnosť', vyrobce: 'Výrobca',
      misto: 'Výdajné miesto', vybratMisto: 'Vybrať výdajné miesto', zmenitMisto: 'Zmeniť výdajné miesto', chybaMisto: 'Vyberte prosím výdajné miesto Balíkovne.',
      qrNadpis: 'Zaplaťte hneď QR kódom', qrInfo: 'Naskenujte kód v aplikácii svojej banky (SEPA platba). Ak by sme šperk nemohli dodať, peniaze vám obratom vrátime.', ucetL: 'Účet (IBAN)', castkaL: 'Suma', vsL: 'Variabilný symbol',
      predchozi: 'Predchádzajúca fotka', dalsi: 'Ďalšia fotka', foto: 'Fotka {a} z {b}'
    },
    pl: {
      kosik: 'Koszyk', otevritKosik: 'Otwórz koszyk', zavrit: 'Zamknij',
      pridano: 'Dodano do koszyka', zobrazit: 'Pokaż koszyk', pridat: 'Dodaj do koszyka',
      prazdny: 'Koszyk jest pusty.', pokracovat: 'Przejdź do zamówienia', zpet: 'Wróć do koszyka',
      zpetNakup: 'Kontynuuj zakupy', odebrat: 'Usuń', velikost: 'Rozmiar', kod: 'Kod', ks: 'szt.',
      ubrat: 'Odejmij sztukę', pridatKus: 'Dodaj sztukę',
      ihned: 'Gotowe do wysyłki', zakazka: 'Na zamówienie – termin potwierdzimy e-mailem',
      cast: '{a} szt. od ręki, {b} szt. na zamówienie',
      mezisoucet: 'Suma częściowa', doprava: 'Dostawa', platba: 'Płatność', celkem: 'Razem',
      dopravaPozdeji: 'Dostawę i płatność wybierzesz w następnym kroku.',
      udaje: 'Dane kontaktowe', adresa: 'Adres dostawy', zeme: 'Kraj',
      jmeno: 'Imię i nazwisko', email: 'E-mail', tel: 'Telefon', ulice: 'Ulica i numer',
      mesto: 'Miasto', psc: 'Kod pocztowy', poznamka: 'Uwagi do zamówienia', volitelne: '(opcjonalnie)',
      souhrn: 'Podsumowanie',
      souhlas: 'Akceptuję <a href="#dokument-obchodni-podminky" data-dok="obchodni-podminky">regulamin</a> i przyjmuję do wiadomości <a href="#dokument-ochrana-osobnich-udaju" data-dok="ochrana-osobnich-udaju">politykę prywatności</a>.',
      objednat: 'Zamawiam z obowiązkiem zapłaty', poptat: 'Wyślij niewiążące zapytanie', poptavkaInfo: 'W koszyku jest biżuteria z ceną na zapytanie. Wysłanie nie jest więc wiążącym zamówieniem: cenę wyślemy e-mailem, a umowa zostanie zawarta dopiero po jej akceptacji.', hotovoPoptavka: 'Otrzymaliśmy zapytanie. Cenę i szczegóły wkrótce wyślemy na {email}. Umowa zostanie zawarta dopiero po akceptacji ceny.', odesilam: 'Wysyłanie…',
      chybaPole: 'Uzupełnij zaznaczone pola.',
      chybaSouhlas: 'Aby złożyć zamówienie, zaakceptuj regulamin.',
      chybaOdeslani: 'Nie udało się wysłać zamówienia. Spróbuj ponownie lub napisz na {email}.',
      dekujeme: 'Dziękujemy za zamówienie!', cisloObj: 'Numer zamówienia',
      hotovo: 'Otrzymaliśmy zamówienie. Wkrótce wyślemy na {email} potwierdzenie z danymi do płatności i terminem wysyłki.',
      hotovoZakazka: 'Niektóre sztuki wykonujemy na zamówienie – termin dostawy potwierdzimy e-mailem.',
      zdarma: 'gratis', dleDohody: 'do uzgodnienia', naDotaz: 'na zapytanie',
      puvodV: 'Mołdawit pochodzi z basenu południowoczeskiego.', puvodG: 'Czeskie granaty pochodzą z Podsedic.', rucne: 'Kamień oszlifowaliśmy ręcznie w naszej rodzinnej szlifierni, a biżuterię wykonał złotnik. Otrzymasz ją w ozdobnym pudełku z certyfikatem autentyczności.',
      info: 'Informacje o produkcie', popisBrzy: 'Szczegółowy opis wkrótce. Chętnie odpowiemy na pytania e-mailem lub telefonicznie.',
      material: 'Materiał', rozmer: 'Rozmiar motywu (wys. × szer.)', vaha: 'Waga', vyrobce: 'Producent',
      misto: 'Punkt odbioru', vybratMisto: 'Wybierz punkt odbioru', zmenitMisto: 'Zmień punkt odbioru', chybaMisto: 'Wybierz punkt odbioru Balíkovna.',
      qrNadpis: 'Zapłać teraz kodem QR', qrInfo: 'Zeskanuj kod w aplikacji banku (przelew SEPA). Jeśli nie moglibyśmy dostarczyć biżuterii, natychmiast zwrócimy pieniądze.', ucetL: 'Konto (IBAN)', castkaL: 'Kwota', vsL: 'Tytuł przelewu',
      predchozi: 'Poprzednie zdjęcie', dalsi: 'Następne zdjęcie', foto: 'Zdjęcie {a} z {b}'
    }
  };

  // ---------------- POMOCNÉ ----------------
  const jaz = () => (typeof JAZYK === 'string' && TX[JAZYK] ? JAZYK : 'cs');
  const tr = (k, v = {}) => (TX[jaz()][k] ?? TX.cs[k] ?? k).replace(/\{(\w+)\}/g, (m, x) => (x in v ? v[x] : m));
  const H = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const slozka = () => (typeof SLOZKA_OBRAZKU === 'string' ? SLOZKA_OBRAZKU : 'obrazky/');
  const polozky = () => (typeof POLOZKY !== 'undefined' && Array.isArray(POLOZKY) ? POLOZKY : []);
  const nazev = p => (typeof titulek === 'function' ? titulek(p) : p.nazev || p.kod);
  const vEurech = () => jaz() !== 'cs';
  const mena = (czk, eur) => {
    if (vEurech() && eur !== null && eur !== undefined) return typeof fmtEur === 'function' ? fmtEur(eur) : eur + ' €';
    if (czk === null || czk === undefined) return tr('naDotaz');
    return typeof fmtKc === 'function' ? fmtKc(czk) : czk.toLocaleString('cs-CZ') + ' Kč';
  };
  const kc = n => n.toLocaleString('cs-CZ') + ' Kč';
  const velTxt = v => (typeof fmtVel === 'function' ? fmtVel(v) : String(v));
  const emailProvozovatele = () => (typeof PROVOZOVATEL !== 'undefined' && PROVOZOVATEL.email) || 'jiri@jankustones.com';
  const muzeHover = window.matchMedia('(hover: hover) and (pointer: fine)');
  const SIPKA = d => `<svg viewBox="0 0 12 12" aria-hidden="true"><path d="${d === 'l' ? 'M8 1L3 6l5 5' : 'M4 1l5 5-5 5'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg>`;

  // =====================================================================
  //  GALERIE FOTEK
  // =====================================================================
  const cacheFotek = new Map();

  async function jeObrazek(url) {
    try {
      const odp = await fetch(url, { method: 'HEAD', cache: 'no-cache' });
      // některé hostingy vrací u chybějícího souboru stránku 200 – proto kontrola typu
      return odp.ok && /^image\//i.test(odp.headers.get('content-type') || '');
    } catch (e) {
      return false;
    }
  }

  function dalsiFotky(soubor) {
    if (!soubor) return Promise.resolve([]);
    if (cacheFotek.has(soubor)) return cacheFotek.get(soubor);
    const m = soubor.match(/^(.*?)(\.[a-z0-9]+)$/i);
    const prom = (async () => {
      if (!m) return [];
      const nalezene = [];
      for (let n = 2; n <= MAX_FOTEK; n++) {
        const jmeno = `${m[1]}-${n}${m[2]}`;
        if (!(await jeObrazek(slozka() + encodeURIComponent(jmeno)))) break;
        nalezene.push(jmeno);
      }
      return nalezene;
    })();
    cacheFotek.set(soubor, prom);
    return prom;
  }

  async function postavGalerii(box, img, p) {
    const dalsi = await dalsiFotky(p.obrazek);
    if (!dalsi.length || !box.isConnected || box.querySelector('.gal')) return;
    const fotky = [p.obrazek, ...dalsi];
    const alt = img.getAttribute('alt') || '';
    const gal = document.createElement('div');
    gal.className = 'gal';
    gal.innerHTML = `
      <div class="gal-track" tabindex="-1">
        ${fotky.map((f, k) => `<img src="${H(slozka() + encodeURIComponent(f))}" alt="${H(alt)}${k ? ' – ' + H(tr('foto', { a: k + 1, b: fotky.length })) : ''}" loading="lazy" draggable="false">`).join('')}
      </div>
      <button type="button" class="gal-arrow gal-prev" aria-label="${H(tr('predchozi'))}">${SIPKA('l')}</button>
      <button type="button" class="gal-arrow gal-next" aria-label="${H(tr('dalsi'))}">${SIPKA('r')}</button>
      <div class="gal-dots" aria-hidden="true">${fotky.map(() => '<span></span>').join('')}</div>`;
    img.replaceWith(gal);

    const track = gal.querySelector('.gal-track');
    const prev = gal.querySelector('.gal-prev');
    const next = gal.querySelector('.gal-next');
    const tecky = [...gal.querySelectorAll('.gal-dots span')];
    const aktualni = () => Math.round(track.scrollLeft / Math.max(1, track.clientWidth));
    const obnov = () => {
      const k = aktualni();
      tecky.forEach((t, j) => t.classList.toggle('on', j === k));
      prev.disabled = k <= 0;
      next.disabled = k >= fotky.length - 1;
    };
    const jdi = smer => track.scrollTo({ left: (aktualni() + smer) * track.clientWidth });
    prev.addEventListener('click', e => { e.stopPropagation(); jdi(-1); });
    next.addEventListener('click', e => { e.stopPropagation(); jdi(1); });
    track.addEventListener('scroll', () => requestAnimationFrame(obnov), { passive: true });
    gal.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); jdi(-1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); jdi(1); }
    });
    obnov();
  }

  // =====================================================================
  //  TLAČÍTKO INFO
  // =====================================================================
  // Doplněk pod popis – původ kamenů a ruční výroba (stejný u všech šperků, proto se nepíše do tabulky)
  function dovetek(p) {
    const m = p.materialy || new Set();
    return [m.has('vltavin') ? tr('puvodV') : '', m.has('granat') ? tr('puvodG') : '', tr('rucne')].filter(Boolean).join(' ');
  }

  function obsahInfa(p) {
    const pop = typeof popis === 'function' ? popis(p) : p.popis;
    const radky = [];
    // rozměr jako první – je to pro výběr šperku nejdůležitější údaj (na kartě ho kvůli čistotě nezobrazujeme)
    if (p.rozmer) radky.push([tr('rozmer'), typeof textRozmeru === 'function' ? textRozmeru(p.rozmer) : p.rozmer]);
    if (p.materialy && p.materialy.size && typeof textMaterialu === 'function') radky.push([tr('material'), textMaterialu(p)]);
    if (p.vaha) radky.push([tr('vaha'), typeof textVaha === 'function' ? textVaha(p.vaha) : p.vaha]);
    if (p.vyrobce) radky.push([tr('vyrobce'), p.vyrobce]);
    if (p.kodZobrazeny || p.kod) radky.push([tr('kod'), p.kodZobrazeny || p.kod]);
    return `
      <h4>${H(nazev(p))}</h4>
      <dl>${radky.map(([a, b]) => `<dt>${H(a)}</dt><dd>${H(b)}</dd>`).join('')}</dl>
      ${pop ? `<p>${H(pop)}</p>` : ''}
      <p class="info-tail">${H(dovetek(p))}</p>`;
  }

  function zavriVsechnaInfa(krome) {
    document.querySelectorAll('.info-pop.open').forEach(el => {
      if (el === krome) return;
      el.classList.remove('open');
      const b = el.parentElement.querySelector('.info-btn');
      if (b) b.setAttribute('aria-expanded', 'false');
    });
  }

  function pridejInfo(box, p, i) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'info-btn';
    btn.textContent = 'i';
    btn.setAttribute('aria-label', tr('info') + ': ' + nazev(p));
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', 'info-' + i);
    const pop = document.createElement('div');
    pop.className = 'info-pop';
    pop.id = 'info-' + i;
    pop.setAttribute('role', 'region');
    pop.setAttribute('aria-label', tr('info'));
    box.append(pop, btn);

    const otevri = () => {
      zavriVsechnaInfa(pop);
      pop.innerHTML = obsahInfa(p);
      pop.classList.add('open');
      btn.setAttribute('aria-expanded', 'true');
    };
    const zavri = () => {
      pop.classList.remove('open');
      btn.setAttribute('aria-expanded', 'false');
    };
    btn.addEventListener('mouseenter', () => { if (muzeHover.matches) otevri(); });
    box.addEventListener('mouseleave', () => { if (muzeHover.matches) zavri(); });
    btn.addEventListener('click', e => {
      e.stopPropagation();
      if (pop.classList.contains('open') && !muzeHover.matches) zavri(); else otevri();
    });
    pop.addEventListener('click', e => { e.stopPropagation(); if (!muzeHover.matches) zavri(); });
  }

  document.addEventListener('click', () => zavriVsechnaInfa());
  document.addEventListener('keydown', e => { if (e.key === 'Escape') zavriVsechnaInfa(); });

  // =====================================================================
  //  ÚPRAVA KARET PO VYKRESLENÍ KATALOGU
  // =====================================================================
  function vylepsiKarty() {
    const seznam = polozky();
    document.querySelectorAll('.catalog-item').forEach(karta => {
      if (karta.dataset.eshop) return;
      const box = karta.querySelector('.catalog-image-box');
      const img = box && box.querySelector('img[data-i]');
      if (!img) return;
      const i = +img.dataset.i;
      const p = seznam[i];
      if (!p) return;
      karta.dataset.eshop = '1';
      // materiál decentněji: „Stříbro 925 · vltavín · granát“
      const mat = karta.querySelector('.item-material');
      if (mat) {
        const casti = mat.textContent.split('•').map(x => x.trim().replace(/\/1000\b/, '')).filter(Boolean);
        mat.textContent = casti.map((x, k) => (k && jaz() !== 'de' ? x.toLocaleLowerCase(jaz()) : x)).join(' · ');
      }
      // fotka na šířku (např. souprava v ležaté krabičce) → karta přes dva sloupce
      const test = new Image();
      test.onload = () => {
        const r = test.naturalWidth / test.naturalHeight;
        if (r > 1.4) {
          karta.classList.add('siroka');
          box.style.background = barvaOkraje(test);
          srovnejSiroke();
          naplanujPreskladani();
        }
        else if (r < 0.95) {
          karta.classList.add('vysoka');
          box.style.aspectRatio = test.naturalWidth + ' / ' + test.naturalHeight;
          requestAnimationFrame(srovnejSiroke);
        }
      };
      test.src = img.currentSrc || img.src;
      pridejInfo(box, p, i);
      postavGalerii(box, img, p);
      const kos = karta.querySelector('.cart-icon');
      if (kos) {
        kos.title = tr('pridat');
        kos.setAttribute('aria-label', tr('pridat') + ': ' + nazev(p));
      }
    });
  }

  // barvy krajních sloupců fotky (shora dolů) – vyplní místo vedle široké fotky bez viditelného přechodu
  function barvaOkraje(img) {
    try {
      const W = 60, H = 24, c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H).data;
      const pruh = x => {
        const stops = [];
        for (let y = 0; y < H; y++) {
          const i = (y * W + x) * 4;
          stops.push(`rgb(${d[i]},${d[i + 1]},${d[i + 2]}) ${Math.round((y + 0.5) / H * 100)}%`);
        }
        return `linear-gradient(to bottom, ${stops.join(',')})`;
      };
      return `${pruh(0)} left / 50% 100% no-repeat, ${pruh(W - 1)} right / 50% 100% no-repeat`;
    } catch (e) { return ''; }
  }

  // široká karta: fotka stejně vysoká jako u běžných karet v mřížce
  function srovnejSiroke() {
    const mobil = window.matchMedia('(max-width: 768px)').matches;
    document.querySelectorAll('.catalog-item.siroka').forEach(k => {
      const box = k.querySelector('.catalog-image-box');
      if (!box) return;
      if (mobil) { box.style.height = ''; return; }
      const mrizka = k.parentElement;
      const vzor = (mrizka && [...mrizka.querySelectorAll('.catalog-item:not(.siroka) .catalog-image-box')].find(b => b.offsetHeight > 0))
        || [...document.querySelectorAll('.catalog-item.vysoka:not(.siroka) .catalog-image-box')].find(b => b.offsetHeight > 0);
      if (vzor) box.style.height = vzor.offsetHeight + 'px';
    });
  }
  // Široké karty (přes 2 sloupce) by v mřížce nechávaly prázdná místa –
  // pořadí karet proto přeskládáme tak, aby řádky byly plné (široká karta se posune o kartu dál).
  let preskladaniCekani = null;
  function naplanujPreskladani() {
    clearTimeout(preskladaniCekani);
    preskladaniCekani = setTimeout(preskladej, 60);
  }
  function preskladej() {
    const mobil = window.matchMedia('(max-width: 768px)').matches;
    document.querySelectorAll('.catalog-panel').forEach(panel => {
      const g = panel.querySelector('.catalog-grid');
      if (!g) return;
      const h = panel.querySelector('.catalog-hidden-items');
      let karty = [...g.children, ...(h ? h.children : [])].filter(e => e.classList.contains('catalog-item'));
      if (!karty.some(k => k.classList.contains('siroka'))) return;
      karty.forEach((k, i) => { if (k.dataset.poradi === undefined) k.dataset.poradi = i; });
      if (g.dataset.vid === undefined) g.dataset.vid = g.querySelectorAll('.catalog-item').length;
      karty.sort((a, b) => a.dataset.poradi - b.dataset.poradi);
      const styl = getComputedStyle(g);
      const sloupcu = mobil ? 1 : Math.max(1, styl.gridTemplateColumns.split(' ').filter(Boolean).length);
      const bunky = k => (!mobil && sloupcu > 1 && k.classList.contains('siroka')) ? 2 : 1;
      const out = [], cekaji = []; let pos = 0;
      const vejde = c => (pos % sloupcu) + c <= sloupcu;
      for (const k of karty) {
        const c = bunky(k);
        if (!vejde(c)) { cekaji.push(k); continue; }
        out.push(k); pos += c;
        while (cekaji.length && vejde(bunky(cekaji[0]))) { const w = cekaji.shift(); out.push(w); pos += bunky(w); }
      }
      cekaji.forEach(w => { if (!vejde(bunky(w))) pos += sloupcu - (pos % sloupcu); out.push(w); pos += bunky(w); });
      const cil = Math.ceil((+g.dataset.vid || 6) / sloupcu) * sloupcu;
      let soucet = 0, i = 0;
      for (; i < out.length; i++) { const c = bunky(out[i]); if (h && soucet + c > cil) break; soucet += c; }
      out.slice(0, i).forEach(k => g.appendChild(k));
      if (h) out.slice(i).forEach(k => h.appendChild(k));
    });
    srovnejSiroke();
  }
  window.addEventListener('resize', () => { requestAnimationFrame(srovnejSiroke); naplanujPreskladani(); });
  document.addEventListener('click', e => { if (e.target.closest('.catalog-tab, .catalog-toggle-wrap button')) setTimeout(srovnejSiroke, 60); });

  let cekani = null;
  function naplanujVylepseni() {
    clearTimeout(cekani);
    cekani = setTimeout(vylepsiKarty, 30);
  }

  // =====================================================================
  //  KOŠÍK – DATA
  // =====================================================================
  let kosik = [];
  try { kosik = JSON.parse(localStorage.getItem(KLIC_ULOZENI)) || []; } catch (e) { kosik = []; }
  if (!Array.isArray(kosik)) kosik = [];

  function uloz() {
    try { localStorage.setItem(KLIC_ULOZENI, JSON.stringify(kosik)); } catch (e) { }
    obnovTlacitko();
  }

  // stejný kód může mít víc šperků (model ze štítku) – rozlišují se podle uid (kód + fotka)
  const idPolozky = p => p.uid || [p.skupina, p.kod].join('|');
  const klicPolozky = (p, vel) => [p.kategorie, idPolozky(p), vel ?? ''].join('|');
  const najdiProdukt = r => polozky().find(p => p.kategorie === r.kat && (r.id ? idPolozky(p) === r.id : p.skupina === r.sk && p.kod === r.kod));

  // aktuální údaje řádku košíku (z katalogu, jinak z uloženého snímku)
  function udaje(r) {
    const p = najdiProdukt(r);
    const skladem = p ? (p.jePrsten && r.vel !== null ? p.velikosti.get(r.vel) || 0 : p.skladem) : 0;
    return {
      p,
      nazev: p ? nazev(p) : r.n,
      nazevCs: p ? p.nazev || r.n : r.n,
      kod: p ? p.kodZobrazeny || p.kod : r.kod,
      czk: p ? p.czk : r.czk,
      eur: p ? p.eur : r.eur,
      obrazek: p && p.obrazek ? slozka() + encodeURIComponent(p.obrazek) : r.img,
      skladem
    };
  }

  function dostupnost(q, skladem) {
    if (q <= skladem) return { ok: true, t: tr('ihned'), cs: TX.cs.ihned };
    if (skladem > 0) return { ok: false, t: tr('cast', { a: skladem, b: q - skladem }), cs: TX.cs.cast.replace('{a}', skladem).replace('{b}', q - skladem) };
    return { ok: false, t: tr('zakazka'), cs: TX.cs.zakazka };
  }

  function pridatDoKosiku(p, vel) {
    const k = klicPolozky(p, vel);
    const r = kosik.find(x => x.k === k);
    if (r) r.q += 1;
    else kosik.push({
      k, kat: p.kategorie, sk: p.skupina, kod: p.kod, id: idPolozky(p), vel, q: 1,
      n: p.nazev || nazev(p), czk: p.czk, eur: p.eur,
      img: p.obrazek ? slozka() + encodeURIComponent(p.obrazek) : ''
    });
    uloz();
  }

  function soucty() {
    let czk = 0, eur = 0, naDotaz = false, kusu = 0;
    kosik.forEach(r => {
      const u = udaje(r);
      kusu += r.q;
      if (u.czk === null || u.czk === undefined) { naDotaz = true; return; }
      czk += u.czk * r.q;
      eur += (u.eur ?? 0) * r.q;
    });
    return { czk, eur, naDotaz, kusu };
  }

  // =====================================================================
  //  KOŠÍK – TLAČÍTKO „DO KOŠÍKU“ V KARTĚ
  // =====================================================================
  window.koupitSperk = function (i) {
    const p = polozky()[i];
    if (!p) return;
    let vel = null;
    if (p.jePrsten) {
      const sel = document.getElementById('vel-' + i);
      if (!sel || sel.value === '') {
        if (sel) { sel.classList.add('needs-size'); sel.focus(); }
        const el = document.getElementById('stav-' + i);
        if (el) {
          el.textContent = typeof t === 'function' ? t('karta.nejdrive') : 'Nejdříve vyberte velikost.';
          el.className = 'item-stock stock-out';
        }
        return;
      }
      vel = parseFloat(sel.value);
      sel.classList.remove('needs-size');
    }
    pridatDoKosiku(p, vel);
    ukazToast(nazev(p) + (vel !== null ? ' (' + tr('velikost').toLowerCase() + ' ' + velTxt(vel) + ')' : ''));
    const tl = document.querySelector('.nav-cart');
    if (tl) { tl.classList.remove('bump'); void tl.offsetWidth; tl.classList.add('bump'); }
  };

  // =====================================================================
  //  KOŠÍK – TLAČÍTKO V MENU A OZNÁMENÍ
  // =====================================================================
  let tlacitko, toast, toastCas;

  function vytvorTlacitko() {
    const nav = document.querySelector('nav');
    if (!nav || nav.querySelector('.nav-cart')) return;
    tlacitko = document.createElement('button');
    tlacitko.type = 'button';
    tlacitko.className = 'nav-cart';
    tlacitko.innerHTML = `<img src="kosik.png" alt=""><span class="nav-cart-label"></span><span class="nav-cart-count" hidden></span>`;
    tlacitko.addEventListener('click', () => otevriKosik());
    nav.appendChild(tlacitko);

    toast = document.createElement('div');
    toast.className = 'cart-toast';
    toast.setAttribute('role', 'status');
    toast.innerHTML = '<span></span><button type="button"></button>';
    toast.querySelector('button').addEventListener('click', () => { toast.classList.remove('show'); otevriKosik(); });
    document.body.appendChild(toast);
    obnovTlacitko();
  }

  function obnovTlacitko() {
    if (!tlacitko) return;
    const n = kosik.reduce((s, r) => s + r.q, 0);
    tlacitko.querySelector('.nav-cart-label').textContent = tr('kosik');
    const c = tlacitko.querySelector('.nav-cart-count');
    c.textContent = n;
    c.hidden = n === 0;
    tlacitko.setAttribute('aria-label', tr('otevritKosik') + (n ? ` (${n} ${tr('ks')})` : ''));
  }

  function ukazToast(text) {
    if (!toast) return;
    toast.querySelector('span').textContent = '✓ ' + tr('pridano') + ': ' + text;
    toast.querySelector('button').textContent = tr('zobrazit');
    toast.classList.add('show');
    clearTimeout(toastCas);
    toastCas = setTimeout(() => toast.classList.remove('show'), 4500);
  }

  // =====================================================================
  //  KOŠÍK – PANEL
  // =====================================================================
  let overlay, panel, body, foot, krok = 1, posledniFokus = null, dokoncena = null;
  const formData = { zeme: 'CZ', doprava: '', platba: '' };

  function vytvorPanel() {
    overlay = document.createElement('div');
    overlay.className = 'cart-overlay';
    overlay.hidden = true;
    overlay.innerHTML = `
      <div class="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title">
        <div class="cart-head">
          <h2 id="cart-title"></h2>
          <button type="button" class="doc-close" aria-label="">×</button>
        </div>
        <div class="cart-body" tabindex="-1"></div>
        <div class="cart-foot"></div>
      </div>`;
    document.body.appendChild(overlay);
    panel = overlay.querySelector('.cart-panel');
    body = overlay.querySelector('.cart-body');
    foot = overlay.querySelector('.cart-foot');
    overlay.addEventListener('click', e => { if (e.target === overlay) zavriKosik(); });
    overlay.querySelector('.doc-close').addEventListener('click', zavriKosik);
    document.addEventListener('keydown', e => {
      const dok = document.getElementById('docOverlay');
      if (e.key === 'Escape' && !overlay.hidden && (!dok || dok.hidden)) zavriKosik();
    });
    // odkazy na obchodní podmínky apod. – otevřou okno s dokumentem nad košíkem
    overlay.addEventListener('click', e => {
      const a = e.target.closest('a[data-dok]');
      if (!a || typeof otevriDokument !== 'function') return;
      e.preventDefault();
      otevriDokument(a.dataset.dok);
    });
  }

  function otevriKosik(naKrok) {
    if (!overlay) vytvorPanel();
    posledniFokus = document.activeElement;
    if (dokoncena && !kosik.length) krok = 3;
    else { dokoncena = null; krok = naKrok || 1; }
    vykresli();
    overlay.hidden = false;
    document.body.classList.add('cart-otevreny');
    requestAnimationFrame(() => overlay.classList.add('open'));
    body.focus();
  }

  function zavriKosik() {
    if (!overlay || overlay.hidden) return;
    overlay.classList.remove('open');
    document.body.classList.remove('cart-otevreny');
    setTimeout(() => { overlay.hidden = true; }, 300);
    if (dokoncena) { dokoncena = null; krok = 1; }
    if (posledniFokus && posledniFokus.focus) posledniFokus.focus();
  }

  function vykresli() {
    if (!overlay) return;
    overlay.querySelector('.doc-close').setAttribute('aria-label', tr('zavrit'));
    overlay.querySelector('#cart-title').textContent = krok === 3 ? tr('dekujeme') : tr('kosik');
    if (krok === 3 && dokoncena) return vykresliHotovo();
    if (!kosik.length) {
      body.innerHTML = `<p class="cart-empty">${H(tr('prazdny'))}</p>`;
      foot.innerHTML = `<button type="button" class="btn btn-secondary">${H(tr('zpetNakup'))}</button>`;
      foot.querySelector('button').addEventListener('click', () => {
        zavriKosik();
        const prod = document.getElementById('produkty');
        if (prod) prod.scrollIntoView();
      });
      return;
    }
    if (krok === 2) return vykresliFormular();
    vykresliSeznam();
  }

  function radekHTML(r, idx, ovladani) {
    const u = udaje(r);
    const d = dostupnost(r.q, u.skladem);
    const meta = u.kod ? [`${tr('kod')} ${u.kod}`] : [];
    if (r.vel !== null && r.vel !== undefined) meta.unshift(`${tr('velikost')} ${velTxt(r.vel)}`);
    const cenaRadku = u.czk === null || u.czk === undefined ? tr('naDotaz') : mena(u.czk * r.q, u.eur !== null && u.eur !== undefined ? u.eur * r.q : null);
    return `
      <div class="cart-row">
        ${u.obrazek ? `<img class="cart-thumb" src="${H(u.obrazek)}" alt="">` : '<div class="cart-thumb"></div>'}
        <div>
          <div class="cart-name">${H(u.nazev)}</div>
          <div class="cart-meta">${H(meta.join(' · '))}</div>
          <div class="cart-meta">${H(mena(u.czk, u.eur))} / ${H(tr('ks'))}</div>
          <div class="cart-avail ${d.ok ? 'ok' : 'wait'}">${H(d.t)}</div>
          ${ovladani ? `
          <div class="cart-qty">
            <button type="button" data-akce="minus" data-idx="${idx}" aria-label="${H(tr('ubrat'))}">−</button>
            <span aria-live="polite">${r.q}</span>
            <button type="button" data-akce="plus" data-idx="${idx}" aria-label="${H(tr('pridatKus'))}">+</button>
          </div>` : `<div class="cart-meta">${r.q} ${H(tr('ks'))}</div>`}
        </div>
        <div class="cart-right">
          <div class="cart-line-price">${H(cenaRadku)}</div>
          ${ovladani ? `<button type="button" class="cart-remove" data-akce="smazat" data-idx="${idx}">${H(tr('odebrat'))}</button>` : ''}
        </div>
      </div>`;
  }

  function vykresliSeznam() {
    const s = soucty();
    body.innerHTML = kosik.map((r, i) => radekHTML(r, i, true)).join('');
    foot.innerHTML = `
      <div class="cart-sum total"><span>${H(tr('mezisoucet'))}</span><strong>${H(mena(s.czk, s.eur))}</strong></div>
      <button type="button" class="btn btn-primary">${H(tr('pokracovat'))}</button>
      <p class="cart-note">${H(tr('dopravaPozdeji'))}</p>`;
    foot.querySelector('.btn').addEventListener('click', () => { krok = 2; vykresli(); body.scrollTop = 0; });
    body.querySelectorAll('[data-akce]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.idx;
      if (b.dataset.akce === 'plus') kosik[i].q += 1;
      if (b.dataset.akce === 'minus') kosik[i].q = Math.max(1, kosik[i].q - 1);
      if (b.dataset.akce === 'smazat') kosik.splice(i, 1);
      uloz();
      vykresli();
    }));
  }

  // ---------- DOPRAVA A PLATBA ----------
  const textVolby = v => v.text[jaz()] || v.text.cs;
  // Balíkovna smí vézt šperky jen do celkové hodnoty 5 000 Kč (poštovní podmínky Balíkovna, čl. 6) –
  // dražší objednávka nebo šperk s cenou na dotaz jde Balíkem Do ruky.
  const LIMIT_BALIKOVNA = 5000;
  const balikovnaJde = () => { const s = soucty(); return !jePoptavka() && s.czk <= LIMIT_BALIKOVNA; };
  const dopravyProZemi = z => DOPRAVA.filter(d => (!d.zeme || d.zeme.includes(z)) && (!d.vydejniMisto || balikovnaJde()));
  const platbyProDopravu = d => PLATBA.filter(p => (!p.jen || p.jen.includes(d)) && (!p.nelze || !p.nelze.includes(d)));
  const cenaVolby = v => (v.czk === null ? tr('dleDohody') : v.czk === 0 ? tr('zdarma') : '+ ' + mena(v.czk, v.eur));

  function opravVolby() {
    const dopravy = dopravyProZemi(formData.zeme);
    if (!dopravy.some(d => d.id === formData.doprava)) formData.doprava = dopravy[0].id;
    const platby = platbyProDopravu(formData.doprava);
    if (!platby.some(p => p.id === formData.platba)) formData.platba = platby[0].id;
  }

  function celkem() {
    const s = soucty();
    const d = DOPRAVA.find(x => x.id === formData.doprava);
    const p = PLATBA.find(x => x.id === formData.platba);
    const dleDohody = !d || d.czk === null;
    return {
      ...s, d, p, dleDohody,
      czkCelkem: s.czk + (d && d.czk ? d.czk : 0) + (p && p.czk ? p.czk : 0),
      eurCelkem: s.eur + (d && d.eur ? d.eur : 0) + (p && p.eur ? p.eur : 0)
    };
  }

  function souhrnHTML() {
    const c = celkem();
    return `
      <div class="cart-sum"><span>${H(tr('mezisoucet'))}</span><span>${H(mena(c.czk, c.eur))}</span></div>
      <div class="cart-sum"><span>${H(tr('doprava'))}: ${H(textVolby(c.d)[0])}</span><span>${H(c.d.czk === null ? tr('dleDohody') : c.d.czk === 0 ? tr('zdarma') : mena(c.d.czk, c.d.eur))}</span></div>
      <div class="cart-sum"><span>${H(tr('platba'))}: ${H(textVolby(c.p)[0])}</span><span>${H(c.p.czk ? mena(c.p.czk, c.p.eur) : tr('zdarma'))}</span></div>
      <div class="cart-sum total"><span>${H(tr('celkem'))}</span><strong>${H(mena(c.czkCelkem, c.eurCelkem))}${c.dleDohody ? ' <small>+ ' + H(tr('doprava').toLowerCase()) + '</small>' : ''}</strong></div>`;
  }

  function vykresliFormular() {
    opravVolby();
    const f = formData;
    const pole = (id, label, typ = 'text', extra = '', povinne = true) => `
      <div class="form-group">
        <label for="obj-${id}">${H(label)}${povinne ? '' : ` <span class="optional">${H(tr('volitelne'))}</span>`}</label>
        <input id="obj-${id}" name="${id}" type="${typ}" value="${H(f[id] || '')}" ${povinne ? 'required' : ''} ${extra}>
      </div>`;
    const d = DOPRAVA.find(x => x.id === f.doprava);

    body.innerHTML = `
      <form class="order-form" novalidate>
        <div class="hp-field" aria-hidden="true"><input type="checkbox" name="botcheck" tabindex="-1" autocomplete="off"></div>
        <h3>${H(tr('udaje'))}</h3>
        ${pole('jmeno', tr('jmeno'), 'text', 'autocomplete="name"')}
        <div class="form-row">
          ${pole('email', tr('email'), 'email', 'autocomplete="email"')}
          ${pole('tel', tr('tel'), 'tel', 'autocomplete="tel"')}
        </div>
        <div class="form-group">
          <label for="obj-zeme">${H(tr('zeme'))}</label>
          <select id="obj-zeme" name="zeme">
            ${Object.entries(ZEME).map(([k, v]) => `<option value="${k}"${k === f.zeme ? ' selected' : ''}>${H(v[jaz()] || v.cs)}</option>`).join('')}
          </select>
        </div>

        <h3>${H(tr('doprava'))}</h3>
        <div class="order-choice">
          ${dopravyProZemi(f.zeme).map(v => `
            <label><input type="radio" name="doprava" value="${v.id}"${v.id === f.doprava ? ' checked' : ''}>
              <span>${H(textVolby(v)[0])}<small>${H(textVolby(v)[1])}</small></span>
              <span class="price">${H(cenaVolby(v))}</span></label>`).join('')}
        </div>

        <h3>${H(tr('platba'))}</h3>
        <div class="order-choice">
          ${platbyProDopravu(f.doprava).map(v => `
            <label><input type="radio" name="platba" value="${v.id}"${v.id === f.platba ? ' checked' : ''}>
              <span>${H(textVolby(v)[0])}<small>${H(textVolby(v)[1])}</small></span>
              <span class="price">${H(v.czk ? '+ ' + mena(v.czk, v.eur) : tr('zdarma'))}</span></label>`).join('')}
        </div>

        ${d && d.vydejniMisto ? `
        <h3>${H(tr('misto'))}</h3>
        <div class="pickup-box">
          ${f.misto ? `<p class="pickup-chosen"><strong>${H(f.misto.name)}</strong><br>${H(f.misto.address)}</p>` : ''}
          <button type="button" class="btn btn-secondary" id="obj-misto">${H(tr(f.misto ? 'zmenitMisto' : 'vybratMisto'))}</button>
        </div>` : ''}

        ${d && d.adresa ? `
        <h3>${H(tr('adresa'))}</h3>
        ${pole('ulice', tr('ulice'), 'text', 'autocomplete="street-address"')}
        <div class="form-row psc">
          ${pole('mesto', tr('mesto'), 'text', 'autocomplete="address-level2"')}
          ${pole('psc', tr('psc'), 'text', 'autocomplete="postal-code" inputmode="numeric"')}
        </div>` : ''}

        <div class="form-group">
          <label for="obj-poznamka">${H(tr('poznamka'))} <span class="optional">${H(tr('volitelne'))}</span></label>
          <textarea id="obj-poznamka" name="poznamka" rows="3">${H(f.poznamka || '')}</textarea>
        </div>

        <h3>${H(tr('souhrn'))}</h3>
        <div class="order-summary">
          ${kosik.map((r, i) => radekHTML(r, i, false)).join('')}
          <div style="margin-top:0.8rem">${souhrnHTML()}</div>
        </div>

        ${jePoptavka() ? `<p class="order-note" style="margin:0.8rem 0;padding:0.7rem 0.9rem;border-left:3px solid #8b1a2b;background:rgba(139,26,43,0.06)">${H(tr('poptavkaInfo'))}</p>` : ''}
        <label class="order-check"><input type="checkbox" name="souhlas" required ${f.souhlas ? 'checked' : ''}><span>${tr('souhlas')}</span></label>
        <div class="captcha-box" id="captcha-objednavka"></div>
        <p class="form-error" id="obj-chyba" role="alert"></p>
      </form>`;

    foot.innerHTML = `
      <div class="cart-sum total"><span>${H(tr('celkem'))}</span><strong>${H(mena(celkem().czkCelkem, celkem().eurCelkem))}</strong></div>
      <button type="button" class="btn btn-primary" id="obj-odeslat">${H(tr(jePoptavka() ? 'poptat' : 'objednat'))}</button>
      <button type="button" class="btn btn-secondary cart-back">${H(tr('zpet'))}</button>`;

    const form = body.querySelector('form');
    const ulozPole = () => {
      new FormData(form).forEach((v, k) => { if (k !== 'botcheck') f[k] = v; });
      f.souhlas = form.souhlas.checked;
    };
    form.addEventListener('input', ulozPole);
    form.addEventListener('change', e => {
      ulozPole();
      if (['zeme', 'doprava', 'platba'].includes(e.target.name)) {
        const poz = body.scrollTop;
        vykresliFormular();
        body.scrollTop = poz;
      }
    });
    form.addEventListener('submit', e => { e.preventDefault(); odeslat(); });
    foot.querySelector('#obj-odeslat').addEventListener('click', odeslat);
    foot.querySelector('.cart-back').addEventListener('click', () => { ulozPole(); krok = 1; vykresli(); });

    const tlMisto = body.querySelector('#obj-misto');
    if (tlMisto) tlMisto.addEventListener('click', () => { ulozPole(); otevriVyberMista(); });

    const cap = body.querySelector('#captcha-objednavka');
    if (typeof vykresliCaptchu === 'function') {
      vykresliCaptchu(cap, () => { body.querySelector('#obj-chyba').textContent = ''; })
        .catch(() => { if (typeof zobrazChybuCaptchy === 'function') zobrazChybuCaptchy(body.querySelector('#obj-chyba'), true); });
    }
  }

  // ---------- VÝBĚR VÝDEJNÍHO MÍSTA (Balíkovna, iframe České pošty) ----------
  let pickerOkno = null;
  function otevriVyberMista() {
    if (!pickerOkno) {
      pickerOkno = document.createElement('div');
      pickerOkno.className = 'pickup-overlay';
      pickerOkno.innerHTML = `
        <div class="pickup-dialog" role="dialog" aria-modal="true" aria-label="">
          <button type="button" class="doc-close pickup-close" aria-label="">×</button>
          <iframe title="" allow="geolocation" src="https://b2c.cpost.cz/locations/?type=BALIKOVNY"></iframe>
        </div>`;
      document.body.appendChild(pickerOkno);
      pickerOkno.addEventListener('click', e => { if (e.target === pickerOkno) zavriVyberMista(); });
      pickerOkno.querySelector('.pickup-close').addEventListener('click', zavriVyberMista);
      window.addEventListener('message', e => {
        if (e.origin !== 'https://b2c.cpost.cz' || !e.data || e.data.message !== 'pickerResult' || !e.data.point) return;
        const b = e.data.point;
        formData.misto = { id: b.id, name: String(b.name || ''), zip: String(b.zip || ''), address: String(b.address || '') };
        zavriVyberMista();
        if (krok === 2) { const poz = body.scrollTop; vykresliFormular(); body.scrollTop = poz; }
      });
    }
    pickerOkno.querySelector('.pickup-dialog').setAttribute('aria-label', tr('vybratMisto'));
    pickerOkno.querySelector('iframe').title = tr('vybratMisto');
    pickerOkno.querySelector('.pickup-close').setAttribute('aria-label', tr('zavrit'));
    pickerOkno.hidden = false;
  }
  function zavriVyberMista() { if (pickerOkno) pickerOkno.hidden = true; }

  // ---------- ODESLÁNÍ OBJEDNÁVKY ----------
  function cisloObjednavky() {
    const d = new Date();
    const p2 = n => String(n).padStart(2, '0');
    return `JS${String(d.getFullYear()).slice(2)}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${Math.floor(1000 + Math.random() * 9000)}`;
  }

  // variabilní symbol = číslice z čísla objednávky (JS261209-1234 → 2612091234)
  const vsZCisla = c => String(c).replace(/\D/g, '').slice(-10);

  async function odeslat() {
    const form = body.querySelector('form');
    const chyba = body.querySelector('#obj-chyba');
    const btn = foot.querySelector('#obj-odeslat');
    if (!form || btn.disabled) return;
    if (form.botcheck.checked) return;
    chyba.textContent = '';

    let spatne = null;
    form.querySelectorAll('input[required]:not([type=checkbox])').forEach(inp => {
      const ok = inp.value.trim() !== '' && (inp.type !== 'email' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inp.value.trim()));
      inp.classList.toggle('field-error', !ok);
      if (!ok && !spatne) spatne = inp;
    });
    if (spatne) {
      chyba.textContent = tr('chybaPole');
      spatne.focus();
      return;
    }
    const dVal = DOPRAVA.find(x => x.id === formData.doprava);
    if (dVal && dVal.vydejniMisto && !formData.misto) {
      chyba.textContent = tr('chybaMisto');
      const tl = body.querySelector('#obj-misto');
      if (tl) tl.focus();
      return;
    }
    if (!form.souhlas.checked) {
      chyba.textContent = tr('chybaSouhlas');
      form.souhlas.focus();
      return;
    }
    const capEl = body.querySelector('#captcha-objednavka');
    const captcha = typeof odpovedCaptchy === 'function' ? odpovedCaptchy(capEl) : '';
    if (typeof odpovedCaptchy === 'function' && !captcha) {
      if (typeof zobrazChybuCaptchy === 'function') zobrazChybuCaptchy(chyba, !window.hcaptcha);
      return;
    }

    const f = formData;
    const c = celkem();
    const cislo = cisloObjednavky();
    const zakazka = kosik.some(r => !dostupnost(r.q, udaje(r).skladem).ok);
    const radky = kosik.map(r => {
      const u = udaje(r);
      const dd = dostupnost(r.q, u.skladem);
      const cena = u.czk === null || u.czk === undefined ? 'cena na dotaz'
        : `${kc(u.czk)}/ks = ${kc(u.czk * r.q)}${u.eur !== null && u.eur !== undefined ? ` (${u.eur * r.q} €)` : ''}`;
      return `${r.q}× ${u.nazevCs}${u.p ? ' (' + u.p.kategorie + ')' : ''} – kód ${u.kod || ('není, fotka ' + ((u.p && u.p.obrazek) || '?'))}${r.vel !== null && r.vel !== undefined ? ` – velikost ${r.vel}` : ''} – ${cena} – ${dd.cs}`;
    }).join('\n');
    const adresa = c.d.vydejniMisto && f.misto
      ? `BALÍKOVNA ${f.misto.name}, PSČ ${f.misto.zip} (ID ${f.misto.id}) – ${f.misto.address}`
      : c.d.adresa ? `${f.ulice}, ${f.psc} ${f.mesto}` : '— (osobní převzetí)';
    const polozkyNaDotaz = kosik.some(r => { const u = udaje(r); return u.czk === null || u.czk === undefined; });
    const celkemCs = `${kc(c.czkCelkem)} (${c.eurCelkem} €)${c.dleDohody ? ' + doprava dle dohody' : ''}${polozkyNaDotaz ? ' + ŠPERKY NA DOTAZ – cenu doplň v potvrzení' : ''}`;

    btn.disabled = true;
    btn.textContent = tr('odesilam');
    try {
      const klicEl = document.querySelector('#poptavkovy-formular [name="access_key"]');
      const odp = await fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          access_key: klicEl ? klicEl.value : '',
          'h-captcha-response': captcha,
          subject: `${jePoptavka() ? 'POPTÁVKA (cena na dotaz)' : 'NOVÁ OBJEDNÁVKA'} ${cislo} – ${f.jmeno} – ${kc(c.czkCelkem)}`,
          from_name: 'Web – objednávka',
          replyto: f.email,
          'Číslo objednávky': cislo,
          'Variabilní symbol': vsZCisla(cislo),
          'Zákazník': f.jmeno,
          'E-mail': f.email,
          'Telefon': f.tel,
          'Země': ZEME[f.zeme].cs,
          'Doručovací adresa': adresa,
          'Doprava': `${c.d.text.cs[0]} – ${c.d.czk === null ? 'cena dle dohody' : kc(c.d.czk)}`,
          'Platba': `${c.p.text.cs[0]}${c.p.czk ? ' – ' + kc(c.p.czk) : ''}`,
          'Zboží': radky,
          'Mezisoučet': `${kc(c.czk)} (${c.eur} €)`,
          'CELKEM': celkemCs,
          'Měna zákazníka': vEurech() ? 'EUR' : 'CZK',
          'Poznámka zákazníka': f.poznamka || '—',
          'Jazyk zákazníka': (typeof JAZYKY !== 'undefined' && JAZYKY[jaz()]) || jaz(),
          'Souhlas s obchodními podmínkami': 'ano – ' + new Date().toLocaleString('cs-CZ'),
          'Upozornění': 'Zákazníkovi je potřeba objednávku potvrdit e-mailem (platební údaje, termín odeslání' + (zakazka ? ', TERMÍN VÝROBY KUSŮ NA ZAKÁZKU' : '') + ').'
        })
      });
      const v = await odp.json();
      if (!v.success) throw new Error(v.message || 'Odeslání se nezdařilo');

      dokoncena = { cislo, email: f.email, zakazka, poptavka: jePoptavka(), radky: kosik.map(r => ({ ...r })), souhrn: souhrnHTML(),
        qr: (f.platba === 'prevod' && !jePoptavka() && !zakazka && !c.dleDohody) ? { vs: vsZCisla(cislo), czk: c.czkCelkem, eur: c.eurCelkem, vEur: vEurech() } : null };
      if (!jePoptavka() && typeof gtag === 'function') gtag('event', 'purchase', { transaction_id: cislo, value: c.czkCelkem, currency: 'CZK' });
      kosik = [];
      uloz();
      formData.souhlas = false;
      formData.poznamka = '';
      krok = 3;
      vykresli();
      body.scrollTop = 0;
    } catch (e) {
      console.error('Objednávka:', e);
      const mail = emailProvozovatele();
      chyba.innerHTML = H(tr('chybaOdeslani', { email: '§' })).replace('§', `<a href="mailto:${H(mail)}">${H(mail)}</a>`);
      btn.disabled = false;
      btn.textContent = tr(jePoptavka() ? 'poptat' : 'objednat');
      try { if (window.hcaptcha && capEl.dataset.widget !== undefined) window.hcaptcha.reset(capEl.dataset.widget); } catch (er) { }
    }
  }

  function jePoptavka(seznam) { return (seznam || kosik).some(r => { const u = udaje(r); return u.czk === null || u.czk === undefined; }); }

  function vykresliHotovo() {
    const o = dokoncena;
    body.innerHTML = `
      <div class="order-done">
        <h3>✓ ${H(tr('dekujeme'))}</h3>
        <p>${H(tr('cisloObj'))}: <span class="order-no">${H(o.cislo)}</span></p>
        <p>${H(tr(o.poptavka ? 'hotovoPoptavka' : 'hotovo', { email: o.email }))}</p>
        ${o.zakazka ? `<p>${H(tr('hotovoZakazka'))}</p>` : ''}
        ${o.qr ? qrBlokHTML(o.qr) : ''}
        <div class="order-summary">
          ${o.radky.map((r, i) => radekHTML(r, i, false)).join('')}
          <div style="margin-top:0.8rem">${o.souhrn}</div>
        </div>
      </div>`;
    foot.innerHTML = `<button type="button" class="btn btn-secondary">${H(tr('zpetNakup'))}</button>`;
    foot.querySelector('button').addEventListener('click', zavriKosik);
    if (o.qr) vykresliQr(o.qr);
  }

  // ---------- QR PLATBA (bez poplatků) ----------
  // CZK: česká QR platba (SPD), EUR: evropský QR kód pro SEPA převod (EPC).
  function qrText(q) {
    const P = typeof PROVOZOVATEL !== 'undefined' ? PROVOZOVATEL : {};
    const iban = String(P.iban || '').replace(/\s/g, '');
    const prijemce = 'Jiri Janku';
    if (q.vEur) {
      return ['BCD', '002', '1', 'SCT', '', prijemce, iban, 'EUR' + Number(q.eur).toFixed(2), '', '', 'VS ' + q.vs].join('\n');
    }
    return `SPD*1.0*ACC:${iban}*AM:${Number(q.czk).toFixed(2)}*CC:CZK*X-VS:${q.vs}*RN:${prijemce.toUpperCase()}*MSG:OBJEDNAVKA ${q.vs}`;
  }
  function qrBlokHTML(q) {
    const P = typeof PROVOZOVATEL !== 'undefined' ? PROVOZOVATEL : {};
    const ucet = q.vEur ? P.iban : P.ucet;
    const castka = q.vEur ? `${Number(q.eur).toFixed(2).replace('.', ',')} €` : kc(q.czk);
    return `
        <div class="qr-pay">
          <h4>${H(tr('qrNadpis'))}</h4>
          <div class="qr-pay-in">
            <div class="qr-code" aria-hidden="true"></div>
            <dl>
              <dt>${H(tr('ucetL'))}</dt><dd>${H(ucet || '')}</dd>
              <dt>${H(tr('castkaL'))}</dt><dd>${H(castka)}</dd>
              <dt>${H(tr('vsL'))}</dt><dd>${H(q.vs)}</dd>
            </dl>
          </div>
          <p class="cart-note">${H(tr('qrInfo'))}</p>
        </div>`;
  }
  let qrKnihovna = null;
  function nactiQrKnihovnu() {
    if (window.qrcode) return Promise.resolve();
    if (!qrKnihovna) qrKnihovna = new Promise((ok, chyba) => {
      const sc = document.createElement('script');
      sc.src = 'https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js';
      sc.onload = ok; sc.onerror = chyba;
      document.head.appendChild(sc);
    });
    return qrKnihovna;
  }
  function vykresliQr(q) {
    const el = body.querySelector('.qr-code');
    if (!el) return;
    nactiQrKnihovnu().then(() => {
      const qr = window.qrcode(0, 'M');
      qr.addData(qrText(q));
      qr.make();
      el.innerHTML = qr.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
    }).catch(() => { const b = body.querySelector('.qr-pay'); if (b) b.querySelector('.qr-code').remove(); });
  }

  // =====================================================================
  //  START
  // =====================================================================
  function start() {
    vytvorTlacitko();
    const katalog = document.getElementById('katalog-obsah');
    if (katalog) new MutationObserver(naplanujVylepseni).observe(katalog, { childList: true, subtree: true });
    naplanujVylepseni();
    // přepnutí jazyka – přeložit košík a tlačítko
    document.addEventListener('click', e => {
      if (!e.target.closest('.lang-switch button')) return;
      setTimeout(() => {
        obnovTlacitko();
        if (overlay && !overlay.hidden) vykresli();
        document.querySelectorAll('.info-pop.open').forEach(el => el.classList.remove('open'));
      }, 50);
    });
    window.addEventListener('storage', e => {
      if (e.key !== KLIC_ULOZENI) return;
      try { kosik = JSON.parse(e.newValue) || []; } catch (er) { kosik = []; }
      obnovTlacitko();
      if (overlay && !overlay.hidden) vykresli();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();

  // pro jednoduché ladění v konzoli
  window.eshopKosik = { otevri: otevriKosik, zavri: zavriKosik, data: () => kosik };
})();
