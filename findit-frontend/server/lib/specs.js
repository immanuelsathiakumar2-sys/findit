/**
 * Pulls comparable specs (RAM, storage, processor...) out of store text: titles, Flipkart key specs,
 * Amazon feature bullets. Stores don't share a spec schema, so this is best effort.
 */
const RULES = [
  ['RAM', /(\d{1,3})\s*GB\s*(?:LP)?(?:DDR\dX?\s*)?(?:Unified\s*)?(?:RAM|Memory)\b/i, (m) => `${m[1]} GB`],
  ['RAM', /\b(\d{1,2})\s*GB\s*\/\s*\d{2,4}\s*(?:GB|TB)\b/i, (m) => `${m[1]} GB`],
  ['Storage', /(\d{1,4})\s*(GB|TB)\s*(?:PCIe\s*|NVMe\s*|M\.2\s*)*(SSD|HDD|eMMC|UFS)/i, (m) => `${m[1]} ${m[2].toUpperCase()} ${m[3].toUpperCase()}`],
  ['Storage', /\b\d{1,2}\s*GB\s*\/\s*(\d{2,4})\s*(GB|TB)\b/i, (m) => `${m[1]} ${m[2].toUpperCase()}`],
  ['Storage', /(\d{2,4})\s*(GB|TB)\s*(?:ROM|Storage)\b/i, (m) => `${m[1]} ${m[2].toUpperCase()}`],
  ['Processor', /\b(Apple\s*M\d(?:\s*(?:Pro|Max|Ultra))?)\b/i, (m) => m[1].replace(/\s+/g, ' ')],
  ['Processor', /\b(?:Intel\s*)?(Core\s*(?:Ultra\s*)?i?[3579](?:[-\s]\d{4,5}[A-Z]{0,2})?)\b/i, (m) => `Intel ${m[1].replace(/\s+/g, ' ')}`],
  ['Processor', /\b(?:AMD\s*)?(Ryzen\s*[3579](?:\s*\d{4}[A-Z]{0,2})?)\b/i, (m) => `AMD ${m[1].replace(/\s+/g, ' ')}`],
  ['Processor', /\b(Snapdragon\s*X\s*(?:Elite|Plus)?)\b/i, (m) => m[1]],
  ['Chipset', /\b(Snapdragon\s*(?:\d{3}\w?|\d\+?\s*(?:s\s*)?(?:Gen\s*\d)?)|Dimensity\s*\d{3,4}\w*|Exynos\s*\d{3,4}|A1\d\s*(?:Bionic|Pro)?|Tensor\s*G\d)\b/i, (m) => m[1].trim()],
  ['GPU', /\b((?:NVIDIA\s*)?(?:GeForce\s*)?RTX\s*\d{4}\w*)/i, (m) => m[1].replace(/NVIDIA\s*GeForce\s*/i, '').replace(/\s+/g, ' ')],
  ['Display', /(\d{1,2}(?:\.\d{1,2})?)\s*(?:-?inch|in\b|")/i, (m) => `${m[1]}"`],
  ['Weight', /(\d(?:\.\d{1,2})?)\s*kg\b/i, (m) => `${m[1]} kg`],
  ['Battery', /(\d{1,2})\s*(?:hrs?|hours?)\s*(?:of\s*)?(?:battery|playback|playtime)/i, (m) => `Up to ${m[1]} h`],
  ['Noise Cancelling', /\b(ANC|active noise cancell?ation|noise cancell?ing)\b/i, () => 'Yes'],
];

export function extractSpecs(texts, category) {
  const text = texts.filter(Boolean).join(' \n ');
  const specs = {};
  for (const [key, re, fmt] of RULES) {
    if (specs[key]) continue;
    const m = text.match(re);
    if (m) specs[key] = fmt(m);
  }
  if (category !== 'laptops') { delete specs.Processor; delete specs.GPU; }
  if (category !== 'smartphones') delete specs.Chipset;
  if (category === 'laptops' && !specs.GPU && specs.Processor) specs.GPU = 'Integrated';
  if (category !== 'audio') { delete specs['Noise Cancelling']; } else {
    delete specs.RAM; delete specs.Storage; delete specs.Display;
    specs.Type = /\b(earbuds?|tws|in-ear|airpods)\b/i.test(text) ? 'Earbuds' : /\bover-ear\b/i.test(text) ? 'Over-ear' : /\bon-ear\b/i.test(text) ? 'On-ear' : 'Headphones';
  }
  return specs;
}

const LAPTOP = /\b(laptop|notebook|macbook|chromebook|ultrabook|thinkpad|vivobook|zenbook|ideapad|inspiron|pavilion|legion|victus|nitro|aspire)\b/i;
const AUDIO = /\b(headphones?|earbuds?|earphones?|tws|airpods|neckband|headset|speaker)\b/i;
const PHONE = /\b(smartphone|mobile|phone|iphone|galaxy\s*[asmz]\d|pixel\s*\d|redmi|oneplus\s*\d|5g)\b/i;

/** laptops | smartphones | audio | null — audio before phones ("headphones" contains "phone"). */
export function classify(text) {
  if (LAPTOP.test(text)) return 'laptops';
  if (AUDIO.test(text)) return 'audio';
  if (PHONE.test(text)) return 'smartphones';
  return null;
}
