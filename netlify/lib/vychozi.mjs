// Content taken over from the Canva page. Used until somebody saves a change in the admin.
export default {
  uvod: { stitek: "NHQ & SHQ", nadpis: "Aktuality & novinky\nna našich kavárnách", text: "Která kavárna vás zajímá?", foto: "/img/uvod.jpg" },
  kavarny: {
    NHQ: { nadpis: "NHQ", stitek: "Novinky na naší kavárně", text: "", foto: "/img/uvod.jpg" },
    SHQ: { nadpis: "SHQ", stitek: "Novinky na naší kavárně", text: "", foto: "/img/uvod.jpg" },
  },
  aktuality: [],
  nabidka: [
    {
      id: "hrejive-napoje", typ: "banner", kde: ["NHQ", "SHQ"], skryto: false,
      nadpis: "Podzimní hřejivé nápoje", foto: "/img/hrejive-napoje.jpg",
      popis: "Podzimní hřejivé nápoje: Pumpkin Spice Latté (dýně, skořice, mléko, káva) 89 Kč, Hazelnut Cappuccino (lískový oříšek, mléko, káva) 89 Kč, Hot Apple (jablko, skořice, koření) 89 Kč",
      polozky: [],
    },
    {
      id: "smoothie", typ: "banner", kde: ["NHQ", "SHQ"], skryto: false,
      nadpis: "Podzimní smoothie", foto: "/img/smoothie.jpg",
      popis: "Podzimní smoothie: Jablko (jogurt, ovesné vločky, skořice) 89 Kč, Červená řepa (kefír, zázvor, chia semínka) 89 Kč, Hruška (jogurt, javorový sirup, vlašské ořechy) 89 Kč",
      polozky: [],
    },
    {
      id: "nitro-coffee", typ: "karta", kde: ["NHQ"], skryto: false,
      nadpis: "Nitro\ncoffee", foto: "/img/nitro-coffee.jpg",
      popis: "Tři druhy kávy Respekt Coffee a sklenice nitro coffee",
      polozky: [
        { text: "Kolumbie", foto: "/img/kolumbie.png" },
        { text: "Rwanda", foto: "/img/rwanda.png" },
        { text: "Brazílie", foto: "/img/brazilie.png" },
      ],
    },
  ],
  kontakt: {
    podekovani: "Děkujeme za vaši návštěvu a těšíme se zase příště!",
    podpis: "Za celý tým LF",
    jmeno: "Radek Jůn", telefon: "+420 606 049 241", email: "radek.jun@cantina-lafresca.cz",
    foto: "/img/radek-jun.jpg", qr: "/img/qr-kontakt.png",
  },
};
