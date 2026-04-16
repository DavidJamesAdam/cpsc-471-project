import * as React from "react";
import { useRouter } from "next/navigation";
import Button from "@mui/material/Button";
import Menu from "@mui/material/Menu";
import MenuItem from "@mui/material/MenuItem";
import toast from "react-hot-toast";
import { UserData } from "../types/Types";

export default function BasicMenu() {
  const [userInfo, setUserInfo] = React.useState<UserData | null>(null);
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);

  const open = Boolean(anchorEl);
  const router = useRouter();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleClose = () => {
    setAnchorEl(null);
  };

  const fetchUserInfo = async () => {
    const res = await fetch("http://localhost:8000/users/me", {
      credentials: "include",
    });
    const data: UserData = await res.json();
    setUserInfo(data);
  };

  React.useEffect(() => {
    (async () => {
      await fetchUserInfo();
    })();
  }, []);
  async function navigateToProfile() {
    handleClose();
    router.push("/profile");
  }

  async function handleLogOut(): Promise<void> {
    // close the menu
    handleClose();
    try {
      // log out logic
      const resp = await fetch("http://localhost:8000/logout", {
        method: "POST",
        credentials: "include",
      });
      toast.promise(
        Promise.resolve(resp),
        {
          loading: "Logging out...",
          success: "Logout successful!",
          error: (err: Error) => `Logout failed: ${err.message}`,
        },
        {
          duration: 3000,
        },
      );

      console.log("logged out");
    } catch (error) {
      console.error("Error:", error);
    }
    // redirect to login page
    router.push("/");
  }

  return (
    <div>
      <Button
        id="basic-button"
        aria-controls={open ? "basic-menu" : undefined}
        aria-haspopup="true"
        aria-expanded={open ? "true" : undefined}
        onClick={handleClick}
        sx={{
          width: 34,
          height: 34,
          minWidth: 0,
          borderRadius: "100%",
          background: "var(--accent-amber)",
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: "0.8rem",
          fontWeight: 600,
          cursor: "pointer",
        }}
        onMouseEnter={(e) =>
          (e.currentTarget.style.background = "var(--accent-amber-light)")
        }
        onMouseLeave={(e) =>
          (e.currentTarget.style.background = "var(--accent-amber)")
        }
      >
        {userInfo?.user.name[0]}
      </Button>
      <Menu
        id="basic-menu"
        anchorEl={anchorEl}
        open={open}
        onClose={handleClose}
        disableScrollLock
        slotProps={{
          list: {
            "aria-labelledby": "basic-button",
          },
        }}
      >
        <MenuItem onClick={navigateToProfile}>Profile</MenuItem>
        <MenuItem onClick={handleLogOut}>Logout</MenuItem>
      </Menu>
    </div>
  );
}
