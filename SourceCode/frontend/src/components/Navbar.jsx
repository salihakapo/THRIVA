
import { useEffect, useState } from "react";
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  Button,
  IconButton,
  Menu,
  MenuItem,
  TextField,
  Popover,
} from "@mui/material";

import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import PersonOutlineRoundedIcon from "@mui/icons-material/PersonOutlineRounded";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";

import { Link, useLocation, useNavigate } from "react-router-dom";
import { isAdmin, isLoggedIn, logout } from "../utils/authUtils";

import {
  categoryService,
  colorService,
  activityService,
} from "../api/services";

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();

  const [search, setSearch] = useState("");
  const [mobileAnchor, setMobileAnchor] = useState(null);
  const [megaAnchor, setMegaAnchor] = useState(null);
  const [adminAnchor, setAdminAnchor] = useState(null);

  const [categories, setCategories] = useState([]);
  const [colors, setColors] = useState([]);
  const [activities, setActivities] = useState([]);

  const loggedIn = isLoggedIn();
  const admin = isAdmin();

  useEffect(() => {
    setSearch(new URLSearchParams(location.search).get("search") || "");
  }, [location.search]);

  useEffect(() => {
    const fetchMenuData = async () => {
      try {
        const [categoryRes, colorRes, activityRes] = await Promise.all([
          categoryService.getAllCategories(),
          colorService.getAllColors(),
          activityService.getAllActivities(),
        ]);

        setCategories(categoryRes.data || []);
        setColors(colorRes.data || []);
        setActivities(activityRes.data || []);
      } catch (error) {
        console.error("Mega menu verileri yüklenemedi:", error);
      }
    };

    fetchMenuData();
  }, []);

  const submitSearch = () => {
    navigate(
      search.trim()
        ? `/products?search=${encodeURIComponent(search.trim())}`
        : "/products"
    );
    setMegaAnchor(null);
  };

  const signOut = () => {
    logout();
    navigate("/login");
  };

  const openMegaMenu = (event) => {
    setMegaAnchor(event.currentTarget);
  };

  const closeMegaMenu = () => {
    setMegaAnchor(null);
  };

  const goToProducts = (query) => {
    navigate(`/products${query ? `?${query}` : ""}`);
    closeMegaMenu();
    setMobileAnchor(null);
  };

  const openMobileMenu = (event) => {
    setMobileAnchor(event.currentTarget);
  };

  return (
    <AppBar position="sticky" elevation={0} className="store-navbar">
      <Box className="announcement">
        COMPLIMENTARY SHIPPING ON ORDERS OVER 2.500 ₺
      </Box>

      <Toolbar className="store-toolbar">

        {/* DESKTOP NAVIGATION */}
        <Box className="desktop-nav">
          <Button onClick={() => goToProducts("group=new")}>
            NEW IN
          </Button>

          <Button onClick={() => goToProducts("group=bestsellers")}>
            BEST SELLERS
          </Button>

          <Button
            onMouseEnter={openMegaMenu}
            onClick={(event) => {
              if (megaAnchor) {
                closeMegaMenu();
              } else {
                openMegaMenu(event);
              }
            }}
            aria-haspopup="true"
            aria-expanded={Boolean(megaAnchor)}
          >
            CATEGORIES
          </Button>
        </Box>

        {/* MOBILE MENU BUTTON */}
        <IconButton
          className="mobile-menu"
          onClick={openMobileMenu}
          aria-label="Open menu"
        >
          <MenuRoundedIcon />
        </IconButton>

        {/* MOBILE MENU */}
        <Menu
          anchorEl={mobileAnchor}
          open={Boolean(mobileAnchor)}
          onClose={() => setMobileAnchor(null)}
        >
          <MenuItem onClick={() => goToProducts("group=new")}>
            NEW IN
          </MenuItem>

          <MenuItem onClick={() => goToProducts("group=bestsellers")}>
            BEST SELLERS
          </MenuItem>

          <MenuItem disabled>
            CATEGORIES
          </MenuItem>

          {categories.map((category) => (
            <MenuItem
              key={category.id}
              onClick={() => goToProducts(`categoryId=${category.id}`)}
            >
              {category.name}
            </MenuItem>
          ))}

          <MenuItem disabled>SHOP BY COLOR</MenuItem>

          {colors.map((color) => (
            <MenuItem
              key={color.id}
              onClick={() => goToProducts(`colorId=${color.id}`)}
            >
              {color.name}
            </MenuItem>
          ))}

          <MenuItem disabled>SHOP BY ACTIVITY</MenuItem>

          {activities.map((activity) => (
            <MenuItem
              key={activity.id}
              onClick={() => goToProducts(`activityId=${activity.id}`)}
            >
              {activity.name}
            </MenuItem>
          ))}
        </Menu>

        {/* MEGA MENU */}
        <Popover
          open={Boolean(megaAnchor)}
          anchorEl={megaAnchor}
          onClose={closeMegaMenu}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "left",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "left",
          }}
          PaperProps={{
            onMouseLeave: closeMegaMenu,
            className: "mega-menu-paper",
          }}
          sx={{
            "& .MuiPopover-paper": {
              width: "100%",
              maxWidth: "100%",
              left: "0 !important",
              right: "0",
              borderRadius: 0,
              boxShadow: "0 8px 18px rgba(0,0,0,0.08)",
            },
          }}
        >
          <Box className="mega-menu-content">

            <Box className="mega-menu-column">
              <h3>ALL CATEGORIES</h3>

              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() =>
                    goToProducts(`categoryId=${category.id}`)
                  }
                >
                  {category.name}
                </button>
              ))}
            </Box>

            <Box className="mega-menu-column">
              <h3>SHOP BY COLOR</h3>

              {colors.map((color) => (
                <button
                  key={color.id}
                  onClick={() =>
                    goToProducts(`colorId=${color.id}`)
                  }
                >
                  {color.name}
                </button>
              ))}
            </Box>

            <Box className="mega-menu-column">
              <h3>SHOP BY ACTIVITY</h3>

              {activities.map((activity) => (
                <button
                  key={activity.id}
                  onClick={() =>
                    goToProducts(`activityId=${activity.id}`)
                  }
                >
                  {activity.name}
                </button>
              ))}
            </Box>

          </Box>
        </Popover>

        {/* BRAND LOGO */}
        <Typography
          component={Link}
          to="/"
          className="store-wordmark"
        >
          THRIVA.
        </Typography>

        {/* RIGHT ACTIONS */}
        <Box className="nav-actions">
          <Box className="nav-search">
            <TextField
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submitSearch()}
              placeholder="Search"
              variant="standard"
              InputProps={{ disableUnderline: true }}
            />

            <IconButton onClick={submitSearch}>
              <SearchRoundedIcon />
            </IconButton>
          </Box>

          {loggedIn ? (
            <>
              {admin ? (
                <>
                  <Button
                    onClick={(event) =>
                      setAdminAnchor(event.currentTarget)
                    }
                    aria-haspopup="true"
                    aria-expanded={Boolean(adminAnchor)}
                  >
                    ADMIN
                  </Button>

                  <Menu
                    anchorEl={adminAnchor}
                    open={Boolean(adminAnchor)}
                    onClose={() => setAdminAnchor(null)}
                  >
                    <MenuItem
                      sx={{
                        fontSize: "12px",
                        fontWeight: 500,
                        letterSpacing: "0.8px",
                        color: "#39332F",
                        minHeight: "42px",
                        padding: "10px 18px",
                      }}
                      onClick={() => {
                        navigate("/admin/products/create");
                        setAdminAnchor(null);
                      }}
                    >
                      Create product
                    </MenuItem>

                    <MenuItem
                      sx={{
                        fontSize: "12px",
                        fontWeight: 500,
                        letterSpacing: "0.8px",
                        color: "#39332F",
                        minHeight: "42px",
                        padding: "10px 18px",
                      }}
                      onClick={() => {
                        navigate("/admin/orders");
                        setAdminAnchor(null);
                      }}
                    >
                      Manage orders
                    </MenuItem>
                    <MenuItem
                      sx={{
                        fontSize: "12px",
                        fontWeight: 500,
                        letterSpacing: "0.8px",
                        color: "#39332F",
                        minHeight: "42px",
                        padding: "10px 18px",
                      }}
                      onClick={() => {
                        navigate("/admin/reviews");
                        setAdminAnchor(null);
                      }}
                    >
                      Review management
                    </MenuItem>

                    <MenuItem
                      sx={{
                        fontSize: "12px",
                        fontWeight: 500,
                        letterSpacing: "0.8px",
                        color: "#39332F",
                        minHeight: "42px",
                        padding: "10px 18px",
                      }}
                      onClick={() => {
                        navigate("/admin/questions");
                        setAdminAnchor(null);
                      }}
                    >
                      Product questions
                    </MenuItem>

                  </Menu>
                </>

              ) : (
                <IconButton
                  onClick={() => navigate("/carts")}
                  aria-label="Shopping bag"
                >
                  <ShoppingBagOutlinedIcon />
                </IconButton>
              )}

              <Button onClick={signOut}>
                LOG OUT
              </Button>
            </>
          ) : (
            <IconButton
              onClick={() => navigate("/login")}
              aria-label="Account"
            >
              <PersonOutlineRoundedIcon />
            </IconButton>
          )}
        </Box>

      </Toolbar>
    </AppBar>
  );
};

export default Navbar;
