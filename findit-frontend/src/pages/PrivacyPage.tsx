import { Link } from 'react-router-dom';
import { Page, Prose } from './PageShell';
import { AFFILIATE_ON } from '../config';
import { routePath } from '../lib/route';

const UPDATED = '14 December 2026';

export default function PrivacyPage() {
  return (
    <Page narrow crumb="Privacy policy" title="Privacy policy" intro={`Last updated ${UPDATED}`}>
      <Prose>
        <p>FindIt is built to need as little of your data as possible. You don't need an account to use it.</p>
        <h2>What's stored in your browser</h2>
        <p>These stay on your device (in your browser's local storage) and are never sent to us:</p>
        <ul>
          <li>Products you save (the heart icon) and your price alerts</li>
          <li>Your last five searches, to show them in the search box</li>
          <li>Recently viewed product details, for up to 24 hours</li>
          <li>Your light/dark theme choice</li>
        </ul>
        <p>
          You can delete all of it at any time from <Link to={routePath('account')}>Your FindIt</Link>, or by clearing your browser data.
        </p>
        <h2>What our server sees</h2>
        <p>
          When you search, your search words are sent to our server and on to the stores' official partner APIs to get prices. We don't attach your name, email or any account to a search, and we keep search results for up to an hour to stay fast. Our hosting provider may keep standard server logs (such as IP address and time) for security.
        </p>
        <h2>When you visit a store</h2>
        <p>
          {AFFILIATE_ON ? 'Store links carry our affiliate tag so the store knows you came from FindIt. ' : ''}
          Once you're on the store's site, its own privacy policy applies.
        </p>
        <h2>Cookies</h2>
        <p>FindIt doesn't set advertising or tracking cookies.</p>
        <h2>Contact</h2>
        <p>
          Questions about privacy? Email <a href="mailto:immanuelsathiakumar2@gmail.com">immanuelsathiakumar2@gmail.com</a> and we'll reply within 30 days.
        </p>
      </Prose>
    </Page>
  );
}
