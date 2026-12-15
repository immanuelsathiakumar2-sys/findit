import { Page, Prose } from './PageShell';
import { AFFILIATE, AFFILIATE_ON } from '../config';

const UPDATED = '14 December 2026';

export default function DisclosurePage() {
  return (
    <Page narrow crumb="Affiliate disclosure" title="Affiliate disclosure" intro={`Last updated ${UPDATED}`}>
      <Prose>
        {AFFILIATE_ON ? (
          <>
            <p>
              FindIt is free to use. Some links to stores (buttons like "Buy on Amazon" or "Visit") are affiliate links. If you buy something after clicking one, the store may pay FindIt a commission. <b>You pay the same price</b> whether or not you use our link.
            </p>
            <p>
              Commissions never decide which products we show or the order they appear in. Results are ranked by how well they match your search, and prices are shown exactly as the stores report them.
            </p>
            {AFFILIATE.amazon && <p>As an Amazon Associate, FindIt earns from qualifying purchases.</p>}
            {AFFILIATE.flipkart && <p>FindIt is a participant in the Flipkart Affiliate Programme.</p>}
          </>
        ) : (
          <>
            <p>FindIt is free to use. Right now FindIt doesn't earn any commission from stores: the links to stores are ordinary links.</p>
            <p>
              If that changes, this page will say which stores pay FindIt a commission. Commissions will never decide which products we show or the order they appear in, and you'll always pay the same price.
            </p>
          </>
        )}
        <p>
          Store names and logos are trademarks of their owners and are used only to show where each price comes from. FindIt is not owned by or affiliated with any store.
        </p>
      </Prose>
    </Page>
  );
}
