import { readFileSync } from 'node:fs';
import * as flipkart from './flipkart.js';
import * as amazon from './amazon.js';
import { classify } from '../lib/specs.js';

/**
 * FINDIT_FIXTURES=1: answers searches from SAMPLE store responses in ../fixtures, run through the
 * real Flipkart/Amazon parsers. Lets you try the live pipeline before you have API keys.
 * Prices in the samples are made up.
 */
const load = (f) => JSON.parse(readFileSync(new URL(`../fixtures/${f}`, import.meta.url), 'utf8'));
const DATA = {
  flipkart: () => load('flipkart-search.sample.json').productInfoList.map(flipkart.normalize),
  amazon: () => load('amazon-search.sample.json').searchResult.items.map(amazon.normalize),
};

export function adapterFor(id) {
  return {
    id,
    isConfigured: () => true,
    async search(query) {
      await new Promise((r) => setTimeout(r, id === 'amazon' ? 700 : 350)); // feel like a network call
      const q = query.toLowerCase();
      const cat = classify(q);
      const words = q.split(/\s+/).filter((w) => w.length > 2 && !['laptop', 'laptops', 'phone', 'smartphone', 'headphones', 'gaming', 'electronics'].includes(w));
      return DATA[id]().filter(Boolean).filter((l) => {
        const text = `${l.title} ${l.categoryHint}`.toLowerCase();
        if (q === 'electronics') return true;
        if (cat && classify(`${l.categoryHint} ${l.title}`) !== cat) return false;
        return !words.length || words.some((w) => text.includes(w));
      });
    },
  };
}
