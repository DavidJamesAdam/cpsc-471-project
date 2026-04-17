import { Select, MenuItem, SelectChangeEvent } from "@mui/material";
import { TypesOfExperience, ExperienceLevel } from "../types/Types";

interface ExperienceDropdownProps {
  value: ExperienceLevel;
  onChange: (value: ExperienceLevel) => void;
}

const ExperienceDropdown: React.FC<ExperienceDropdownProps> = ({ value, onChange }) => {
  const handleChange = (event: SelectChangeEvent) => {
    onChange(event.target.value as ExperienceLevel);
  };

  return (
    <Select
      id="role-select"
      value={value}
      onChange={handleChange}
      sx={{
        width: "100%",
        fontFamily: "'DM Sans', sans-serif",
        fontSize: "0.95rem",
        color: "var(--text-primary)",
        background: "var(--bg-card)",
        borderRadius: "10px",
        "& .MuiOutlinedInput-notchedOutline": {
          border: "1.5px solid var(--border)",
          borderRadius: "10px",
        },
        "&:hover .MuiOutlinedInput-notchedOutline": {
          borderColor: "var(--accent-green)",
        },
        "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
          borderColor: "var(--accent-green)",
        },
        "& .MuiSelect-icon": {
          color: "var(--text-muted)",
        },
      }}
      MenuProps={{
        PaperProps: {
          sx: {
            background: "var(--bg-card)",
            border: "1.5px solid var(--border)",
            borderRadius: "10px",
            boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
            "& .MuiMenuItem-root": {
              fontFamily: "'DM Sans', sans-serif",
              fontSize: "0.95rem",
              color: "var(--text-primary)",
              "&:hover": {
                background: "var(--bg-secondary)",
              },
              "&.Mui-selected": {
                background: "var(--accent-green)",
                color: "#fff",
                "&:hover": {
                  background: "var(--accent-green)",
                },
              },
            },
          },
        },
      }}
    >
      {TypesOfExperience.map((role) => (
        <MenuItem key={role} value={role}>
          {role}
        </MenuItem>
      ))}
    </Select>
  );
};

export default ExperienceDropdown;
