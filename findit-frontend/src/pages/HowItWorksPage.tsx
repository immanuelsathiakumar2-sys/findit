import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Page, Prose } from './PageShell';
import { routePath } from '../lib/route';

export default function HowItWorksPage() {
  const { hash } = useLocation();
  const anchor = hash.replace(/^#/, '');

  useEffect(() => {
    if (anchor) {
      const t = window.setTimeout(() => document.getElementById(anchor)?.scrollIntoView({ behavior: 'smooth' }), 50);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [anchor]);

  return (
    <Page
      narrow
      crumb="How it works"
      title="How FindIt works"
      intro="Where our prices come from, how verdicts are made, and how alerts work."
    >
      <Prose>
        <h2 id="prices" className="!pt-0 scroll-mt-40">
          How prices are tracked
        </h2>
        <p>
          Every search asks each store for its current price through the store's official partner programme. Results appear as each store answers; the "Scanning stores" bar shows which ones are done.
        </p>
        <ul>
          <li>
            <b>Matching:</b> the same model sold by several stores is grouped into one product, so you see every store's price side by side. We match on brand, model name and memory/storage size.
          </li>
          <li>
            <b>Lowest price:</b> the cheapest in-stock offer is shown first. Filter by store to compare only the shops you use.
          </li>
          <li>
            <b>Freshness:</b> prices are checked when you search and kept for up to an hour. Press the refresh icon next to "Updated" to check again. The store's checkout price is final.
          </li>
          <li>
            <b>MRP and discount:</b> the "% off" is against the MRP the store reports.
          </li>
          <li>
            <b>Price history:</b> we record the lowest price each day. New products start with no history.
          </li>
        </ul>
        <h2 id="verdicts" className="scroll-mt-40">
          How AI verdicts work
        </h2>
        <p>
          The short verdict on each product ("96% positive, praised for battery life") is written by AI from customer reviews across stores. It looks for what reviewers mention most often and turns that into a one-line summary with the main pros and cons.
        </p>
        <ul>
          <li>Ratings from different stores are combined into one score, weighted by how many reviews each store has.</li>
          <li>"Verified reviews only" keeps products whose reviews come from verified buyers.</li>
          <li>A verdict is a summary, not a recommendation. Read a few full reviews on the store before you buy.</li>
          <li>Where a store doesn't share reviews with us, we don't show a verdict and link to the store's own reviews instead.</li>
        </ul>
        <h2 id="alerts" className="scroll-mt-40">
          Price alerts
        </h2>
        <p>
          Open a product's price history, pick a target price, and FindIt flags the product under{' '}
          <Link to={routePath('alerts')}>Price alerts</Link> and on the bell icon once any store (or the store you chose) reaches it. Alerts are saved in your browser.
        </p>
      </Prose>
    </Page>
  );
}
