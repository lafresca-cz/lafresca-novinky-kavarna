# La Fresca – novinky na kavárnách NHQ a SHQ

Web s aktualitami a nabídkou kaváren, který nahrazuje stránku na Canvě. Běží na Netlify, obsah a fotky se ukládají do Netlify Blobs.

| Stránka | Adresa |
| --- | --- |
| Úvod s výběrem kavárny | `/` |
| Microsite NHQ | `/nhq` |
| Microsite SHQ | `/shq` |
| Administrace (přihlášení heslem) | `/admin/` |

## Administrace

- **Aktuality:** nadpis, text, obrázek, kavárna (NHQ, SHQ nebo obě). Budoucí datum aktualitu naplánuje, „Zobrazit do“ ji po daném dni samo schová.
- **Nabídka:** bannery a karty s fotkou a seznamem, pořadí se mění šipkami.
- **Úvod a kontakt:** texty a fotky v záhlaví, kontakt dole. QR kód se po změně kontaktu musí vyměnit ručně.

Přihlášení platí 12 hodin. Po 8 špatných pokusech se přihlašování na 15 minut zablokuje.

## Soubory

| Část | Soubor |
| --- | --- |
| Úvod a microsite | `public/index.html`, `public/styl.css` |
| Administrace | `public/admin/index.html` |
| Serverová část | `netlify/functions/api.mjs` |
| Výchozí obsah z Canvy (platí do prvního uložení v administraci) | `netlify/lib/vychozi.mjs` |
| Náhled na počítači | `ADMIN_PASSWORD=<zkušební heslo> npm run dev` |

## Nasazení (jednorázově)

1. Na [app.netlify.com](https://app.netlify.com) zvol **Add new project → Import an existing project → GitHub** a vyber tenhle repozitář. Nastavení se načte z `netlify.toml`.
2. V **Project configuration → Environment variables** přidej `ADMIN_PASSWORD` (aspoň 12 znaků).
3. Spusť **Deploy**. Každá další změna větve `main` se nasadí sama, obsah z administrace zůstane.

Heslo změníš v `ADMIN_PASSWORD` a novým nasazením. Všichni přihlášení se tím odhlásí.
