export interface NavyRankOption {
  code: string;
  nameBn: string;
  nameEn: string;
  groupBn: string;
  type: 'officer' | 'sailor';
}

/**
 * Official Bangladesh Navy Sailor Ranks by Tier as specified by Naval regulations:
 * 1. Master Chief Petty Officer (MCPO / MWO)
 * 2. Senior Chief Petty Officer (SCPO / SWO / Chief ERA/REA/EA/OA)
 * 3. Chief Petty Officer (CPO / MAA / CRS / ERA-3 / REA-3 / EA-3 / WO)
 * 4. Petty Officer (PO / Sgt / ERA-4 / REA-4 / EA-4 / OA-4)
 * 5. Leading Seaman (LS / LNP / LRO / LME / LREN / LWriter / LSA / LCdr / LStwd / LMus / LMA / Cpl / LTop)
 * 6. Able Seaman (AB / NP-1 / RO-1 / ME-1 / REN-1 / Writer-1 / SA-1 / Cook-1 / Stwd-1 / Mus-1 / EN-1 / L/Cpl / Top-1)
 * 7. Ordinary Seaman (OD / NP-2 / RO-2 / ME-2 / REN-2 / Writer-2 / SA-2 / Cook-2 / Stwd-2 / Mus-2 / EN-2 / Soldier / Top-2)
 */
export const OFFICIAL_SAILOR_RANKS: { tier: string; tierBn: string; ranks: string[] }[] = [
  {
    tier: 'Tier 1: Master Chief Petty Officer (MCPO / MWO)',
    tierBn: '১ম স্তর: মাস্টার চিফ পেটি অফিসার (MCPO / MWO)',
    ranks: [
      'এমসিপিও(এক্স)',
      'এমসিপিও(রেগ)',
      'এমসিপিও(কম)',
      'এমসিপিও(ই)',
      'এমসিপিও(আর)',
      'এমসিপিও(এল)',
      'এমসিপিও(এস)',
      'এমসিপিও(ক্যাট)',
      'এমসিপিও(মিউজ)',
      'এমসিপিও(ওই)',
      'এমসিপিও(এসডব্লিউ)',
      'এমসিপিও(মেড)',
      'এমডব্লিউও',
    ],
  },
  {
    tier: 'Tier 2: Senior Chief Petty Officer (SCPO / SWO)',
    tierBn: '২য় স্তর: সিনিয়র চিফ পেটি অফিসার (SCPO / SWO)',
    ranks: [
      'এসসিপিও(এক্স)',
      'এসসিপিও(রেগ)',
      'এসসিপিও(কম)',
      'চীফইআরএ',
      'চীফআরইএ',
      'চীফইএ',
      'এসসিপিও(এস)',
      'এসসিপিও(ক্যাট)',
      'এসসিপিও(মিউজ)',
      'চীফওএ',
      'চীফইআরএ(এসডব্লিউ)',
      'এসসিপিও(মেড)',
      'এসডব্লিউও',
    ],
  },
  {
    tier: 'Tier 3: Chief Petty Officer (CPO / MAA / WO)',
    tierBn: '৩য় স্তর: চিফ পেটি অফিসার (CPO / MAA / WO)',
    ranks: [
      'সিপিও',
      'এমএএ',
      'সিআরএস(জি)',
      'ইআরএ-৩',
      'আরইএ-৩',
      'ইএ-৩',
      'সিপিও(রাইটার)',
      'সিপিও(এস)',
      'সিপিও(কুক)',
      'সিপিও(স্টুয়ার্ড)',
      'সিপিও(মিউজ)',
      'ওএ-৩',
      'ইআরএ-৪(এসডব্লিউ)',
      'সিপিও(মেড)',
      'ডব্লিউও',
    ],
  },
  {
    tier: 'Tier 4: Petty Officer (PO / Sgt)',
    tierBn: '৪র্থ স্তর: পেটি অফিসার (PO / Sgt)',
    ranks: [
      'পিও',
      'পিও(আর)',
      'পিওআরএস(জি)',
      'ইআরএ-৪',
      'আরইএ-৪',
      'ইএ-৪',
      'পিও(রাইটার)',
      'পিও(এস)',
      'পিও(কুক)',
      'পিও(স্টুয়ার্ড)',
      'পিও(মিউজ)',
      'ওএ-৪',
      'ইআরএ-৪(এসডব্লিউ)',
      'পিও(মেড)',
      'সার্জেন্ট',
    ],
  },
  {
    tier: 'Tier 5: Leading Seaman (LS / Cpl)',
    tierBn: '৫ম স্তর: লিডিং সিম্যান (LS / Cpl)',
    ranks: [
      'এলএস',
      'এলএনপি',
      'এলআরও(জি)',
      'এলএমই',
      'এলআরইএন',
      'এলরাইটার',
      'এলএসএ',
      'এলকুক',
      'এলস্টুয়ার্ড',
      'এলমিউজ',
      'এলইএন(অর্ড)',
      'এলএমই(এসডব্লিউ)',
      'এলএমএ',
      'কর্পোরাল',
      'এলটপ',
    ],
  },
  {
    tier: 'Tier 6: Able Seaman (AB / L/Cpl)',
    tierBn: '৬ষ্ঠ স্তর: এবল সিম্যান (AB / L/Cpl)',
    ranks: [
      'এবি',
      'এনপি-১',
      'আরও(জি)-১',
      'এমই-১',
      'আরইএন-১',
      'রাইটার-১',
      'এসএ-১',
      'কুক-১',
      'স্টুয়ার্ড-১',
      'মিউজ-১',
      'ইএন-১(অর্ড)',
      'এমই-১(এসডব্লিউ)',
      'এমএ-১',
      'ল্যান্স কর্পোরাল',
      'টপ-১',
    ],
  },
  {
    tier: 'Tier 7: Ordinary Seaman (OD / Soldier)',
    tierBn: '৭ম স্তর: অর্ডিনারি সিম্যান (OD / Soldier)',
    ranks: [
      'ওডি',
      'এনপি-২',
      'আরও(জি)-২',
      'এমই-২',
      'আরইএন-২',
      'রাইটার-২',
      'এসএ-২',
      'কুক-২',
      'স্টুয়ার্ড-২',
      'মিউজ-২',
      'ইএন-২(অর্ড)',
      'এমই-২(এসডব্লিউ)',
      'এমএ-২',
      'সৈনিক',
      'টপ-২',
    ],
  },
];

/**
 * Flat list of all official sailor rank strings
 */
export const ALL_SAILOR_RANKS_FLAT: string[] = OFFICIAL_SAILOR_RANKS.flatMap(
  (tier) => tier.ranks
);

/**
 * Official Bangladesh Navy Officer Ranks
 */
export const OFFICIAL_OFFICER_RANKS: { code: string; nameBn: string; nameEn: string }[] = [
  { code: 'Adm', nameBn: 'এডমিরাল', nameEn: 'Admiral' },
  { code: 'V Adm', nameBn: 'ভাইস এডমিরাল', nameEn: 'Vice Admiral' },
  { code: 'R Adm', nameBn: 'রিয়ার এডমিরাল', nameEn: 'Rear Admiral' },
  { code: 'Cdre', nameBn: 'কমোডর', nameEn: 'Commodore' },
  { code: 'Capt', nameBn: 'ক্যাপ্টেন', nameEn: 'Captain' },
  { code: 'Cdr', nameBn: 'কমান্ডার', nameEn: 'Commander' },
  { code: 'Lt Cdr', nameBn: 'লেফটেন্যান্ট কমান্ডার', nameEn: 'Lieutenant Commander' },
  { code: 'Lt', nameBn: 'লেফটেন্যান্ট', nameEn: 'Lieutenant' },
  { code: 'S Lt', nameBn: 'সাব লেফটেন্যান্ট', nameEn: 'Sub Lieutenant' },
  { code: 'Act S Lt', nameBn: 'ভারপ্রাপ্ত সাব লেফটেন্যান্ট', nameEn: 'Acting Sub Lieutenant' },
  { code: 'Mid', nameBn: 'মিডশিপম্যান', nameEn: 'Midshipman' },
];
