import React from "react";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { useScrollToTopOnKey } from "../hooks/useScrollToTopOnKey";

const APP_NAME = "HifzKeep";
const EFFECTIVE_DATE = "2 January 2027";
/** Quran Foundation asks for a working address here. */
const CONTACT_EMAIL = "aiman.pro.biz@gmail.com";

const Out: React.FC<{ href: string; children: React.ReactNode }> = ({ href, children }) => (
  <a href={href} target="_blank" rel="noreferrer">
    {children}
  </a>
);

const Contact: React.FC = () => (
  <section>
    <h2>Contact</h2>
    <p>
      Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>. You will get an answer
      within 30 days.
    </p>
  </section>
);

const LegalPage: React.FC<{ title: string; children: React.ReactNode }> = ({
  title,
  children,
}) => {
  useScrollToTopOnKey(title);
  return (
    <article className="legal-page">
      <Link to="/settings" className="btn">
        <ArrowLeft size={17} aria-hidden="true" />
        <span>Settings</span>
      </Link>
      <h1>{title}</h1>
      <p className="muted">
        {APP_NAME}. In effect from {EFFECTIVE_DATE}.
      </p>
      {children}
      <Contact />
    </article>
  );
};

export const PrivacyPage: React.FC = () => (
  <LegalPage title="Privacy policy">
    <section>
      <h2>In short</h2>
      <p>
        There are no accounts, no advertising and no tracking. Your progress stays on your device.
      </p>
    </section>
    <section>
      <h2>What the app keeps</h2>
      <p>
        Your grades, notes, logs, saved words, targets, bookmark and settings are saved in this browser, on
        this device. They are used only to show your progress and plan your day. Notes and progress
        about the Quran can say something about your religion, which privacy laws treat as
        sensitive. That is why they are never sent to us or to anyone else. A backup file is made
        only when you ask for one, and you decide where it goes.
      </p>
      <p>
        Your information is never sold, never used for advertising profiles and never used to
        train AI.
      </p>
    </section>
    <section>
      <h2>Services the app contacts</h2>
      <p>
        To load the app and the Quran, your device connects to the services below. As with any
        website, they can see your internet address and which file was asked for. They don&apos;t
        receive your progress or notes. Their servers may be in other countries.
      </p>
      <ul>
        <li>
          <Out href="https://vercel.com/legal/privacy-policy">Vercel</Out> hosts the app.
        </li>
        <li>
          <Out href="https://quran.com/privacy">Quran.com</Out>, by Quran Foundation, provides the
          Arabic text and word meanings through the Quran Foundation APIs. The app normally gets
          these through its own server.
        </li>
        <li>
          <Out href="https://quranenc.com">QuranEnc.com</Out> provides the English translation.
        </li>
        <li>
          <Out href="https://www.jsdelivr.com/terms/privacy-policy">jsDelivr</Out> provides the
          1441 print&apos;s lettering.
        </li>
        <li>
          <Out href="https://policies.google.com/privacy">Google Fonts</Out> provides other
          lettering.
        </li>
      </ul>
      <p>
        {APP_NAME} is independent. It is not an official app of Quran Foundation, Quran.com or
        QuranReflect, and it doesn&apos;t use your account with them.
      </p>
    </section>
    <section>
      <h2>Your choices</h2>
      <p>
        You can see and correct everything in the app. To delete it, use Clear all data in{" "}
        <Link to="/settings">Settings</Link>. It is removed from the device straight away, and
        there is no other copy unless you saved a backup. Clearing the site&apos;s data in your
        browser also removes the saved Quran text.
      </p>
    </section>
    <section>
      <h2>Security</h2>
      <p>
        Connections are encrypted. We hold no personal information on our server. If a security
        problem is found, we respond within 24 hours, in line with Security Rule 6.9 of the Quran
        Foundation developer policies.
      </p>
    </section>
    <section>
      <h2>Children</h2>
      <p>
        The app isn&apos;t directed at children under 13, and it collects no personal information
        from anyone.
      </p>
    </section>
    <section>
      <h2>Changes</h2>
      <p>If this policy changes, the new version and its date will be shown here.</p>
    </section>
  </LegalPage>
);

export const TermsPage: React.FC = () => (
  <LegalPage title="Terms of use">
    <section>
      <h2>Using the app</h2>
      <p>
        {APP_NAME} helps you read, memorise and revise the Quran. Please use it lawfully and with
        respect for the Quran. Don&apos;t copy the Quran text or translations out of the app to
        sell or offer them as data.
      </p>
    </section>
    <section>
      <h2>The Quran text</h2>
      <p>
        We take great care that the text is shown exactly as its source provides it. If anything
        looks wrong, please compare it with a printed Mushaf and tell us. Translations explain the
        meaning, and don&apos;t replace the Arabic.
      </p>
    </section>
    <section>
      <h2>Your progress</h2>
      <p>
        Your progress is kept only on your device. Save a backup in Settings now and then, because
        we can&apos;t recover it for you if the device is lost or its data is cleared.
      </p>
    </section>
    <section>
      <h2>No guarantee</h2>
      <p>
        The app is provided as it is. It depends on other services, which can change or stop, so we
        can&apos;t promise that it will always be available or free of mistakes.
      </p>
    </section>
    <section>
      <h2>Privacy</h2>
      <p>
        See the <Link to="/privacy">privacy policy</Link>.
      </p>
    </section>
  </LegalPage>
);
