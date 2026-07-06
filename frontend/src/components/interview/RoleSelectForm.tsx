import { useState } from "react";
import type { StartInterviewRequest } from "../../types/interview";

interface Props {
  onStart: (request: StartInterviewRequest) => void;
  disabled?: boolean;
}

const ROLES = ["Frontend Engineer", "Backend Engineer", "Full-Stack Engineer", "Data Analyst", "Product Manager"];
const LEVELS = ["Intern", "Junior", "Mid-level", "Senior"];
const COMPANY_TYPES = ["Startup", "Mid-size company", "Big Tech"];

export function RoleSelectForm({ onStart, disabled }: Props) {
  const [role, setRole] = useState(ROLES[0]);
  const [experienceLevel, setExperienceLevel] = useState(LEVELS[1]);
  const [companyType, setCompanyType] = useState(COMPANY_TYPES[0]);

  return (
    <form
      className="setup-card"
      onSubmit={(e) => {
        e.preventDefault();
        onStart({ role, experienceLevel, companyType });
      }}
    >
      <p className="setup-eyebrow">Mock interview</p>
      <h2 className="setup-title">Let's set the scene.</h2>
      <p className="setup-subtitle">Pick a role and I'll interview you like a real hiring manager would.</p>

      <label className="setup-field">
        <span>Role</span>
        <select value={role} onChange={(e) => setRole(e.target.value)}>
          {ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>

      <label className="setup-field">
        <span>Experience level</span>
        <select value={experienceLevel} onChange={(e) => setExperienceLevel(e.target.value)}>
          {LEVELS.map((l) => (
            <option key={l} value={l}>
              {l}
            </option>
          ))}
        </select>
      </label>

      <label className="setup-field">
        <span>Company type</span>
        <select value={companyType} onChange={(e) => setCompanyType(e.target.value)}>
          {COMPANY_TYPES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </label>

      <button type="submit" className="btn-primary" disabled={disabled}>
        Start interview
      </button>
    </form>
  );
}
