import React from "react";
import { Link } from "react-router-dom";
import { TRANSLATION_NAME, TRANSLATION_SOURCE, TRANSLATION_URL } from "../services/translation";

/** Where the Quran text comes from. The sources ask to be credited in the app. */
export const AboutCard: React.FC = () => (
  <section className="card settings-card">
    <h2>About</h2>
    <p className="muted">
      Arabic text and word meanings from{" "}
      <a href="https://quran.com" target="_blank" rel="noreferrer">
        Quran.com
      </a>
      , by Quran Foundation. English translation: {TRANSLATION_NAME}, from{" "}
      <a href={TRANSLATION_URL} target="_blank" rel="noreferrer">
        {TRANSLATION_SOURCE}
      </a>
      . Mushaf lettering by the King Fahd Glorious Quran Printing Complex. Page layout from{" "}
      <a href="https://github.com/MohamadHajjRabee/quran-qcf4" target="_blank" rel="noreferrer">
        quran-qcf4
      </a>
      , © 2026 Mohamad Hajj Rabee,{" "}
      <a
        href="https://github.com/MohamadHajjRabee/quran-qcf4/blob/main/LICENSE.md"
        target="_blank"
        rel="noreferrer"
      >
        MIT License
      </a>
      .
    </p>
    <div className="settings-options">
      <Link to="/privacy" className="btn">
        Privacy policy
      </Link>
      <Link to="/terms" className="btn">
        Terms of use
      </Link>
    </div>
  </section>
);
