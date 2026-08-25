export interface PoemRecord {
  readonly id: string;
  readonly urdu: readonly string[];
  readonly romanUrdu: readonly string[];
  readonly poet: {
    readonly name: string;
    readonly nameUrdu: string;
    readonly lifespan: string;
  };
  readonly source: {
    readonly title: string;
    readonly url: string;
    readonly rightsNote: string;
  };
}

const WIKISOURCE_RIGHTS =
  'Public-domain poem; transcription source attributed to Urdu Wikisource under CC BY-SA 4.0.';

export const poems: readonly PoemRecord[] = [
  {
    id: 'ghalib-dil-hi-to-hai',
    urdu: [
      'دل ہی تو ہے نہ سنگ و خشت، درد سے بھر نہ آئے کیوں؟',
      'روئیں گے ہم ہزار بار، کوئی ہمیں ستائے کیوں؟',
    ],
    romanUrdu: [
      'Dil hi to hai na sang-o-khisht, dard se bhar na aaye kyun?',
      'Royenge hum hazaar baar, koi hamein sataaye kyun?',
    ],
    poet: {
      name: 'Mirza Ghalib',
      nameUrdu: 'مرزا غالب',
      lifespan: '1797–1869',
    },
    source: {
      title: 'دل ہی تو ہے نہ سنگ و خشت درد سے بھر نہ آئے کیوں',
      url: 'https://ur.wikisource.org/w/index.php?title=دل_ہی_تو_ہے_نہ_سنگ_و_خشت_درد_سے_بھر_نہ_آئے_کیوں&oldid=10491',
      rightsNote: WIKISOURCE_RIGHTS,
    },
  },
  {
    id: 'ghalib-ishq-par-zor',
    urdu: ['عشق پر زور نہیں، ہے یہ وہ آتش غالبؔ!', 'کہ لگائے نہ لگے، اور بجھائے نہ بنے'],
    romanUrdu: [
      'Ishq par zor nahin, hai yeh woh aatish Ghalib,',
      'Ke lagaaye na lage, aur bujhaaye na bane.',
    ],
    poet: {
      name: 'Mirza Ghalib',
      nameUrdu: 'مرزا غالب',
      lifespan: '1797–1869',
    },
    source: {
      title: 'نکتہ چیں ہے غم دل اس کو سنائے نہ بنے',
      url: 'https://ur.wikisource.org/w/index.php?title=نکتہ_چیں_ہے_غم_دل_اس_کو_سنائے_نہ_بنے&oldid=10293',
      rightsNote: WIKISOURCE_RIGHTS,
    },
  },
  {
    id: 'mir-pata-pata',
    urdu: ['پتا پتا بوٹا بوٹا حال ہمارا جانے ہے', 'جانے نہ جانے گل ہی نہ جانے باغ تو سارا جانے ہے'],
    romanUrdu: [
      'Patta patta, boota boota, haal hamaara jaane hai,',
      'Jaane na jaane gul hi na jaane, baagh to saara jaane hai.',
    ],
    poet: {
      name: 'Mir Taqi Mir',
      nameUrdu: 'میر تقی میر',
      lifespan: '1723–1810',
    },
    source: {
      title: 'پتا پتا بوٹا بوٹا حال ہمارا جانے ہے',
      url: 'https://ur.wikisource.org/w/index.php?title=پتا_پتا_بوٹا_بوٹا_حال_ہمارا_جانے_ہے&oldid=752',
      rightsNote: WIKISOURCE_RIGHTS,
    },
  },
  {
    id: 'momin-qarar-tha',
    urdu: [
      'وہ جو ہم میں تم میں قرار تھا تمہیں یاد ہو کہ نہ یاد ہو',
      'وہی یعنی وعدہ نباہ کا تمہیں یاد ہو کہ نہ یاد ہو',
    ],
    romanUrdu: [
      'Woh jo hum mein tum mein qaraar tha, tumhein yaad ho ke na yaad ho,',
      'Wohi yaani waada nibaah ka, tumhein yaad ho ke na yaad ho.',
    ],
    poet: {
      name: 'Momin Khan Momin',
      nameUrdu: 'مومن خان مومن',
      lifespan: '1800–1852',
    },
    source: {
      title: 'وہ جو ہم میں تم میں قرار تھا تمہیں یاد ہو کہ نہ یاد ہو',
      url: 'https://ur.wikisource.org/w/index.php?title=وہ_جو_ہم_میں_تم_میں_قرار_تھا_تمہیں_یاد_ہو_کہ_نہ_یاد_ہو&oldid=4979',
      rightsNote: WIKISOURCE_RIGHTS,
    },
  },
  {
    id: 'ghalib-qaid-e-hayat',
    urdu: ['قید حیات و بند غم اصل میں دونوں ایک ہیں', 'موت سے پہلے آدمی غم سے نجات پائے کیوں؟'],
    romanUrdu: [
      'Qaid-e-hayaat-o-band-e-gham, asl mein dono ek hain,',
      'Maut se pehle aadmi gham se nijaat paaye kyun?',
    ],
    poet: {
      name: 'Mirza Ghalib',
      nameUrdu: 'مرزا غالب',
      lifespan: '1797–1869',
    },
    source: {
      title: 'دل ہی تو ہے نہ سنگ و خشت درد سے بھر نہ آئے کیوں',
      url: 'https://ur.wikisource.org/w/index.php?title=دل_ہی_تو_ہے_نہ_سنگ_و_خشت_درد_سے_بھر_نہ_آئے_کیوں&oldid=10491',
      rightsNote: WIKISOURCE_RIGHTS,
    },
  },
];
