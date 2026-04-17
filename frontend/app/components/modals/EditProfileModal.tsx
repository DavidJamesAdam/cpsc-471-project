import { Modal, Button, Box } from "@mui/material";
import { useState } from "react";
import toast from "react-hot-toast";
import ExperienceDropdown from "../ExperienceDropdown";
import { TypesOfExperience, ExperienceLevel } from "../../types/Types";

const style = {
  position: "absolute",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  width: "90%", // takes 90% of screen on mobile
  maxWidth: 500, // caps at 500px on larger screens
  maxHeight: "90vh", // never taller than the viewport
  overflow: "auto", // scrolls if content overflows
  bgcolor: "background.paper",
  border: "1px solid var(--border)",
  boxShadow: 24,
  p: { xs: 2, sm: 4 },
  borderRadius: "var(--radius)",
};

export default function EditProfileModal({
  onSave,
}: {
  onSave: () => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | "">(""  );

  const handleOpen = () => setOpen(true);
  const handleClose = () => {
    setOpen(false);
    setName("");
    setEmail("");
    setExperienceLevel("");
  };

  const handleUpdate = async (
    name: string,
    email: string,
    experience_level: string,
  ) => {
    try {
      const body: Record<string, string> = {};
      if (name) body.name = name;
      if (email) body.email = email;
      if (experience_level) body.experience_level = experience_level;
      const res = await fetch("http://localhost:8000/users/", {
        method: "PUT",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(body),
      });

      toast.promise(
        Promise.resolve(res),
        {
          loading: "Updating profile...",
          success: "Profile updated!",
          error: (err: Error) => `Update failed: ${err.message}`,
        },
        {
          duration: 3000,
        },
      );
      const data = await res.json();
      console.log("Success:", data);
      return data;
    } catch (e) {
      console.error("Error updating data:", e);
    }
  };

  return (
    <div>
      <Button
        style={{
          padding: "0.7rem 1.5rem",
          background: "var(--accent-green)",
          color: "#fff",
          border: "none",
          borderRadius: "var(--radius)",
          fontWeight: 600,
          fontSize: "0.9rem",
          cursor: "pointer",
          transition: "background 0.15s",
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.background = "var(--accent-green-light)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = "var(--accent-green)")
        }
        onClick={handleOpen}
      >
        Edit Profile
      </Button>
      <Modal
        open={open}
        onClose={handleClose}
        aria-labelledby="modal-modal-title"
        aria-describedby="modal-modal-description"
      >
        <Box sx={style}>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1rem",
            }}
          >
            {[
              {
                label: "Name",
                value: name,
                onChange: (v: string) => setName(v),
              },
              {
                label: "Email",
                value: email,
                onChange: (v: string) => setEmail(v),
              },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "0.85rem 1rem",
                  background: "var(--bg-secondary)",
                  borderRadius: "10px",
                }}
              >
                <span
                  style={{
                    color: "var(--text-muted)",
                    fontSize: "0.85rem",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  {item.label}
                </span>
                <input
                  type="text"
                  value={item.value}
                  placeholder="Optional"
                  onChange={(e) => item.onChange(e.target.value)}
                  style={{
                    fontWeight: 600,
                    color: "var(--text-primary)",
                    background: "white",
                    border: "1px solid var(--border)",
                    borderRadius: "6px",
                    padding: "0.4rem 0.6rem",
                    fontSize: "0.9rem",
                    outline: "none",
                    width: "60%",
                    textAlign: "right",
                  }}
                />
              </div>
            ))}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "0.85rem 1rem",
                background: "var(--bg-secondary)",
                borderRadius: "10px",
              }}
            >
              <span
                style={{
                  color: "var(--text-muted)",
                  fontSize: "0.85rem",
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                Experience Level
              </span>
              <div style={{ width: "60%" }}>
                <ExperienceDropdown
                  value={experienceLevel || TypesOfExperience[0]}
                  onChange={(val) => setExperienceLevel(val)}
                />
              </div>
            </div>
            <div style={{ display: "flex", justifyContent: "space-around" }}>
              <Button
                style={{
                  padding: "0.7rem 1.5rem",
                  background: "var(--accent-green)",
                  color: "#fff",
                  border: "none",
                  borderRadius: "var(--radius)",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  transition: "background 0.15s",
                }}
                onMouseEnter={(e) =>
                  (e.currentTarget.style.background =
                    "var(--accent-green-light)")
                }
                onMouseLeave={(e) =>
                  (e.currentTarget.style.background = "var(--accent-green)")
                }
                onClick={async () => {
                  await handleUpdate(name, email, experienceLevel);
                  await onSave();
                  handleClose();
                }}
              >
                Save
              </Button>
              <Button
                style={{
                  padding: "0.7rem 1.5rem",
                  background: "transparent",
                  color: "var(--accent-red)",
                  border: "1px solid var(--accent-red)",
                  borderRadius: "var(--radius)",
                  fontWeight: 600,
                  fontSize: "0.9rem",
                  cursor: "pointer",
                  transition: "background 0.15s, color 0.15s",
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = "var(--accent-red)";
                  e.currentTarget.style.color = "#fff";
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = "transparent";
                  e.currentTarget.style.color = "var(--accent-red)";
                }}
                onClick={handleClose}
              >
                Cancel
              </Button>
            </div>
          </div>
        </Box>
      </Modal>
    </div>
  );
}
