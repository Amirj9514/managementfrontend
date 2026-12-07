/**
 * Pakistan districts (اضلاع) by province, in Urdu — the Urdu name is what is stored on the guest.
 * Keys match the English province names in STATES_BY_COUNTRY.Pakistan.
 * Note: Talagang and Murree were created after the 2023 census, so the current count may differ.
 */
export const PAKISTAN_DISTRICTS: Readonly<Record<string, readonly string[]>> = {
  Punjab: [
    'لاہور', 'راولپنڈی', 'اٹک', 'جہلم', 'چکوال', 'تلہ گنگ', 'مری', 'گوجرانوالہ', 'گجرات', 'حافظ آباد',
    'منڈی بہاؤالدین', 'سیالکوٹ', 'نارووال', 'شیخوپورہ', 'ننکانہ صاحب', 'قصور', 'فیصل آباد', 'جھنگ',
    'ٹوبہ ٹیک سنگھ', 'چنیوٹ', 'سرگودھا', 'خوشاب', 'میانوالی', 'بھکر', 'ملتان', 'خانیوال', 'وہاڑی', 'لودھراں',
    'ساہیوال', 'اوکاڑہ', 'پاکپتن', 'بہاولپور', 'بہاولنگر', 'رحیم یار خان', 'ڈیرہ غازی خان', 'راجن پور',
  ],
  Sindh: [
    'کراچی جنوبی', 'کراچی شرقی', 'کراچی غربی', 'کراچی وسطی', 'کورنگی', 'ملیر', 'کیماڑی', 'حیدرآباد', 'جامشورو',
    'مٹیاری', 'ٹنڈو الہ یار', 'ٹنڈو محمد خان', 'بدین', 'ٹھٹھہ', 'سجاول', 'دادو', 'شہید بینظیر آباد',
    'نوشہرو فیروز', 'سانگھڑ', 'میرپورخاص', 'عمرکوٹ', 'تھرپارکر', 'سکھر', 'خیرپور', 'گھوٹکی', 'شکارپور',
    'لاڑکانہ', 'قمبر شہداد کوٹ', 'جیکب آباد', 'کشمور',
  ],
  'Khyber Pakhtunkhwa': [
    'پشاور', 'چارسدہ', 'نوشہرہ', 'مردان', 'صوابی', 'کوہاٹ', 'کرک', 'ہنگو', 'بنوں', 'لکی مروت',
    'ڈیرہ اسماعیل خان', 'ٹانک', 'ایبٹ آباد', 'ہری پور', 'مانسہرہ', 'بٹگرام', 'تورغر', 'اپر کوہستان',
    'لوئر کوہستان', 'کولائی پالس', 'سوات', 'شانگلہ', 'بونیر', 'دیر بالا', 'دیر پائین', 'مالاکنڈ', 'چترال اپر',
    'چترال لوئر', 'باجوڑ', 'مہمند', 'خیبر', 'کرم', 'اورکزئی', 'شمالی وزیرستان', 'جنوبی وزیرستان',
  ],
  Balochistan: [
    'کوئٹہ', 'پشین', 'قلعہ عبداللہ', 'چمن', 'ژوب', 'شیرانی', 'قلعہ سیف اللہ', 'لورالائی', 'موسیٰ خیل', 'بارکھان',
    'دکی', 'زیارت', 'ہرنائی', 'سبی', 'کوہلو', 'ڈیرہ بگٹی', 'نصیرآباد', 'جعفرآباد', 'صحبت پور', 'کچھی',
    'جھل مگسی', 'مستونگ', 'قلات', 'خضدار', 'آواران', 'لسبیلہ', 'گوادر', 'کیچ', 'پنجگور', 'واشک', 'خاران',
    'چاغی', 'نوشکی', 'سوراب',
  ],
  'Islamabad Capital Territory': ['اسلام آباد'],
  'Azad Jammu and Kashmir': [
    'مظفرآباد', 'نیلم', 'جہلم ویلی', 'باغ', 'حویلی', 'پونچھ', 'سدھنوتی', 'میرپور', 'بھمبر', 'کوٹلی',
  ],
  'Gilgit-Baltistan': [
    'گلگت', 'غذر', 'ہنزہ', 'نگر', 'اسکردو', 'شگر', 'کھرمنگ', 'گانچھے', 'دیامر', 'استور',
  ],
};

export interface DistrictGroup {
  /** English province name (also the group label's key). */
  label: string;
  items: { label: string; value: string }[];
}

/** Grouped options for a p-select — only the chosen province's districts when it is known, else all of them. */
export function pakistanDistrictGroups(province?: string | null): DistrictGroup[] {
  const provinces = province && PAKISTAN_DISTRICTS[province] ? [province] : Object.keys(PAKISTAN_DISTRICTS);
  return provinces.map((p) => ({
    label: p,
    items: PAKISTAN_DISTRICTS[p].map((d) => ({ label: d, value: d })),
  }));
}
