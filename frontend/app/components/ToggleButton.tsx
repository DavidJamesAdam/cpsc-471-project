import { useState } from 'react';

export default function ToggleButton() {
  const [isChecked, setIsChecked] = useState(false);

  const handleChange = (e) => {
    setIsChecked(e.target.checked); // Use .checked instead of .value
  };

  return (
    <label className={`btn ${isChecked ? 'active' : ''}`}>
      <input
        type="checkbox"
        checked={isChecked}
        onChange={handleChange}
        style={{ display: 'none' }} // Hide native box
      />
      {isChecked ? "On" : "Off"}
    </label>
  );
}
