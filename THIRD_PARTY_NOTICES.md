# Third-party notices

Desiderium itself has no project license. This file records the provenance and applicable source terms for redistributed poetry text; it does not license the rest of the repository.

## Urdu poetry

The underlying poems in `src/features/poetry/poems.ts` are public-domain works by:

- Mir Taqi Mir (1723–1810)
- Momin Khan Momin (1800–1852)
- Mirza Ghalib (1797–1869)

Urdu transcriptions were checked against the following fixed Urdu Wikisource revisions so the audited source text does not drift:

- [دل ہی تو ہے نہ سنگ و خشت درد سے بھر نہ آئے کیوں, revision 10491](https://ur.wikisource.org/w/index.php?title=دل_ہی_تو_ہے_نہ_سنگ_و_خشت_درد_سے_بھر_نہ_آئے_کیوں&oldid=10491)
- [نکتہ چیں ہے غم دل اس کو سنائے نہ بنے, revision 10293](https://ur.wikisource.org/w/index.php?title=نکتہ_چیں_ہے_غم_دل_اس_کو_سنائے_نہ_بنے&oldid=10293)
- [پتا پتا بوٹا بوٹا حال ہمارا جانے ہے, revision 752](https://ur.wikisource.org/w/index.php?title=پتا_پتا_بوٹا_بوٹا_حال_ہمارا_جانے_ہے&oldid=752)
- [وہ جو ہم میں تم میں قرار تھا تمہیں یاد ہو کہ نہ یاد ہو, revision 4979](https://ur.wikisource.org/w/index.php?title=وہ_جو_ہم_میں_تم_میں_قرار_تھا_تمہیں_یاد_ہو_کہ_نہ_یاد_ہو&oldid=4979)

Urdu Wikisource text is made available under the [Creative Commons Attribution-ShareAlike 4.0 International license](https://creativecommons.org/licenses/by-sa/4.0/) subject to Wikimedia's terms. Source links and rights notes are also stored with every poem record and exposed from the poetry interface.

Roman Urdu lines are Desiderium's editorial transliterations of the public-domain originals; they are not copied translations.

## Software dependency added for photograph metadata

`kamadak-exif` is distributed under the BSD 2-Clause license. Desiderium uses it locally to read only capture time and orientation from imported image bytes; the library's presence does not change the repository's own licensing status.
