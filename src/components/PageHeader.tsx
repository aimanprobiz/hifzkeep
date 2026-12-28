import React from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Settings } from "lucide-react";

/** Opens Settings, which leads back to the screen it was opened from. */
export const SettingsButton: React.FC = () => {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <button
      type="button"
      className="settings-button"
      onClick={() => navigate("/settings", { state: { from: pathname } })}
      aria-label="Settings"
    >
      <Settings size={22} strokeWidth={1.9} aria-hidden="true" />
    </button>
  );
};

/** Title of a main tab, with Settings in the corner. */
export const PageHeader: React.FC<{ title: string }> = ({ title }) => (
  <header className="page-header">
    <h1 className="page-title">{title}</h1>
    <SettingsButton />
  </header>
);
