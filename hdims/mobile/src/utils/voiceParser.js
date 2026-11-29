// Bilingual (English & Hindi) Voice-to-Form Field Parser

const DEVANAGARI_DIGITS = {
  '०': '0',
  '१': '1',
  '२': '2',
  '३': '3',
  '४': '4',
  '५': '5',
  '६': '6',
  '७': '7',
  '८': '8',
  '९': '9',
};

const normalizeTranscriptNumbers = (text) => {
  let out = text;
  // Convert Devanagari numerals to ASCII digits
  for (const [dev, ascii] of Object.entries(DEVANAGARI_DIGITS)) {
    out = out.split(dev).join(ascii);
  }
  // Remove commas inside numbers like "1,500" -> "1500"
  out = out.replace(/(\d),(\d)/g, '$1$2');
  return out;
};

// Ordered patterns: longer/more specific keywords first so "occupied beds" matches before "beds"
const FIELD_RULES = [
  {
    key: 'opdPatients',
    enLabel: 'Total OPD Patients',
    hiLabel: 'कुल ओपीडी मरीज',
    section: 2,
    patterns: [
      'opd patients?',
      'opd visits?',
      'outpatient(?:s)?',
      'opd',
      'ओपीडी(?:\\s+मरीज|\\s+रोगी)?',
      'बाह्य\\s+रोगी',
    ],
  },
  {
    key: 'ipdAdmissions',
    enLabel: 'Total IPD Admissions',
    hiLabel: 'कुल आईपीडी भर्ती',
    section: 2,
    patterns: [
      'ipd admissions?',
      'ipd patients?',
      'inpatient admissions?',
      'admissions?',
      'ipd',
      'आईपीडी(?:\\s+भर्ती|\\s+मरीज)?',
      'भर्ती\\s+मरीज',
    ],
  },
  {
    key: 'emergencyCases',
    enLabel: 'Emergency Cases',
    hiLabel: 'आपातकालीन मामले',
    section: 2,
    patterns: [
      'emergency cases?',
      'emergency patients?',
      'casualty cases?',
      'emergency',
      'इमरजेंसी(?:\\s+केस|\\s+मामले)?',
      'आपातकालीन(?:\\s+मामले)?',
    ],
  },
  {
    key: 'discharges',
    enLabel: 'Total Discharges',
    hiLabel: 'कुल डिस्चार्ज',
    section: 2,
    patterns: [
      'total discharges?',
      'discharges?',
      'डिस्चार्ज',
      'छुट्टी',
    ],
  },
  {
    key: 'deaths',
    enLabel: 'Total Inpatient Deaths',
    hiLabel: 'कुल मृत्यु',
    section: 2,
    patterns: [
      'inpatient deaths?',
      'total deaths?',
      'deaths?',
      'mortality',
      'मृत्यु',
      'मौत',
    ],
  },
  {
    key: 'pregnanciesRegistered',
    enLabel: 'Pregnancies Registered',
    hiLabel: 'पंजीकृत गर्भावस्थाएं',
    section: 3,
    patterns: [
      'pregnancies registered',
      'registered pregnancies',
      'pregnancies',
      'pregnancy',
      'गर्भावस्था(?:एं)?',
    ],
  },
  {
    key: 'antenatalCheckups',
    enLabel: 'Antenatal Checkups (ANC)',
    hiLabel: 'प्रसवपूर्व जांच (ANC)',
    section: 3,
    patterns: [
      'antenatal checkups?',
      'anc checkups?',
      'anc',
      'प्रसवपूर्व\\s+जांच',
      'एएनसी',
    ],
  },
  {
    key: 'institutionalDeliveries',
    enLabel: 'Institutional Deliveries',
    hiLabel: 'संस्थागत प्रसव',
    section: 3,
    patterns: [
      'institutional deliveries',
      'deliveries',
      'delivery',
      'प्रसव',
      'डिलीवरी',
    ],
  },
  {
    key: 'immunizations',
    enLabel: 'Child Immunizations',
    hiLabel: 'शिशु टीकाकरण',
    section: 3,
    patterns: [
      'child immunizations?',
      'immunizations?',
      'vaccinations?',
      'vaccines?',
      'टीकाकरण',
      'वैक्सीन',
    ],
  },
  {
    key: 'totalBeds',
    enLabel: 'Total Beds Capacity',
    hiLabel: 'कुल बेड क्षमता',
    section: 4,
    patterns: [
      'total hospital beds',
      'total beds?',
      'कुल\\s+(?:अस्पताल\\s+)?बेड',
      'कुल\\s+बिस्तर',
    ],
  },
  {
    key: 'occupiedBeds',
    enLabel: 'Occupied Beds',
    hiLabel: 'भरे हुए बेड',
    section: 4,
    patterns: [
      'occupied beds?',
      'occupied',
      'भरे\\s+(?:हुए\\s+)?बेड',
      'व्यस्त\\s+बेड',
    ],
  },
  {
    key: 'doctors',
    enLabel: 'Active Doctors',
    hiLabel: 'सक्रिय डॉक्टर',
    section: 4,
    patterns: [
      'active doctors?',
      'doctors?',
      'डॉक्टर(?:ों)?',
      'चिकित्सक',
    ],
  },
  {
    key: 'nurses',
    enLabel: 'Nurses / Nursing Staff',
    hiLabel: 'नर्सिंग स्टाफ',
    section: 4,
    patterns: [
      'nursing staff',
      'nurses?',
      'नर्स(?:ें|िंग\\s+स्टाफ)?',
    ],
  },
  {
    key: 'equipmentAvailable',
    enLabel: 'Medical Equipment',
    hiLabel: 'चिकित्सा उपकरण',
    section: 4,
    patterns: [
      'medical equipment',
      'equipments?',
      'ventilators?',
      'उपकरण',
    ],
  },
  {
    key: 'beneficiariesRegistered',
    enLabel: 'Beneficiaries Registered',
    hiLabel: 'पंजीकृत लाभार्थी',
    section: 5,
    patterns: [
      'beneficiaries registered',
      'registered beneficiaries',
      'पंजीकृत\\s+लाभार्थी',
    ],
  },
  {
    key: 'beneficiariesTreated',
    enLabel: 'Beneficiaries Treated',
    hiLabel: 'उपचारित लाभार्थी',
    section: 5,
    patterns: [
      'beneficiaries treated',
      'treated beneficiaries',
      'उपचारित\\s+लाभार्थी',
      'लाभार्थी\\s+इलाज',
    ],
  },
  {
    key: 'applicationsProcessed',
    enLabel: 'Applications Processed',
    hiLabel: 'निपटान किए गए आवेदन',
    section: 5,
    patterns: [
      'applications processed',
      'processed applications',
      'निपटान\\s+आवेदन',
    ],
  },
  {
    key: 'pendingApplications',
    enLabel: 'Pending Applications',
    hiLabel: 'लंबित आवेदन',
    section: 5,
    patterns: [
      'pending applications?',
      'लंबित\\s+आवेदन',
    ],
  },
];

/**
 * Parses natural-language English or Hindi transcripts into HDIMS form fields.
 * Supports patterns like:
 * - "Today's OPD patients are 150, IPD admissions are 35 and emergency cases are 12."
 * - "150 OPD patients, 35 IPD admissions"
 * - "आज ओपीडी मरीज 150, आईपीडी भर्ती 35 और इमरजेंसी केस 12 हैं"
 */
export const parseVoiceTranscript = (rawTranscript, language = 'en') => {
  const cleanText = normalizeTranscriptNumbers(rawTranscript || '');
  const parsedFields = {};
  const matchedItems = [];

  for (const rule of FIELD_RULES) {
    const joined = rule.patterns.join('|');
    // Match either: <keyword> [connector words up to 25 chars] <digits>
    // OR: <digits> [optional space] <keyword>
    const forwardRegex = new RegExp(
      `(?:${joined})(?:[^\\d.,;]{0,28}?)(\\d+)`,
      'i'
    );
    const reverseRegex = new RegExp(
      `(\\d+)\\s*(?:${joined})`,
      'i'
    );

    const forwardMatch = cleanText.match(forwardRegex);
    const reverseMatch = cleanText.match(reverseRegex);
    const match = forwardMatch || reverseMatch;

    if (match && match[1] !== undefined) {
      const numVal = parseInt(match[1], 10);
      if (!isNaN(numVal) && numVal >= 0) {
        parsedFields[rule.key] = String(numVal);
        matchedItems.push({
          key: rule.key,
          label: language === 'hi' ? rule.hiLabel : rule.enLabel,
          value: String(numVal),
          section: rule.section,
        });
      }
    }
  }

  return {
    parsedFields,
    matchedCount: matchedItems.length,
    matchedItems,
  };
};
