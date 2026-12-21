import { useState, useEffect } from "react";

import {
  Box,
  Card,
  CardMedia,
  Typography,
  Button,
  Chip,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
} from "@mui/material";

import FavoriteBorderRoundedIcon from "@mui/icons-material/FavoriteBorderRounded";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import EditRoundedIcon from "@mui/icons-material/EditRounded";

import { cartService, productService } from "../api/services";
import { useNavigate, useLocation } from "react-router-dom";
import { isAdmin } from "../utils/authUtils";

const swatchMap = {
  Black: "#222222",
  White: "#f4f1ec",
  Pink: "#d9a6b4",
  Purple: "#79627f",
  Red: "#a84245",
  Blue: "#718ba8",
  Yellow: "#d6b65f",
  Brown: "#80604e",
  Gray: "#aaa9a5",
};

const availableColors = [
  "Black",
  "White",
  "Pink",
  "Purple",
  "Red",
  "Blue",
  "Yellow",
  "Brown",
  "Gray",
];

const ProductCard = ({
  product,
  displayColor,
  cartItems,
  refreshCart,
  refreshProducts,
}) => {
  const navigate = useNavigate();
  const location = useLocation();
  const admin = isAdmin();

  const [hovered, setHovered] = useState(false);
  const [openDelete, setOpenDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [adding, setAdding] = useState(false);
  const [message, setMessage] = useState("");

  // QUICK ADD MODAL
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [quickColor, setQuickColor] = useState("");
  const [quickSize, setQuickSize] = useState("");
  const [quickQuantity, setQuickQuantity] = useState(1);
  const [quickAdding, setQuickAdding] = useState(false);
  const [quickError, setQuickError] = useState("");

  const images = (product.imageUrls || []).filter(Boolean);
  const colors = product.colors || [];

  // Kart ilk açıldığında Products.jsx tarafından gönderilen renk seçilir.
  const getInitialColor = () => {
    if (displayColor && colors.includes(displayColor)) {
      return displayColor;
    }

    return (
      availableColors.find(
        (color) =>
          colors.includes(color) &&
          images.some((url) =>
            url.toLowerCase().includes(`-${color.toLowerCase()}-`)
          )
      ) ||
      colors[0] ||
      ""
    );
  };

  const [selectedCardColor, setSelectedCardColor] = useState(
    getInitialColor
  );

  // Products.jsx farklı renk kartı gösterdiğinde seçimi güncelle.
  useEffect(() => {
    setSelectedCardColor(getInitialColor());
    setHovered(false);
  }, [displayColor, product.id]);

  const activeColor = selectedCardColor;

  // QUICK ADD VARIANT STOCK
  const QUICK_ADD_SIZES = ["XS", "S", "M", "L"];

  const getQuickVariantStock = (color, size) => {
    if (!Array.isArray(product.variants) || product.variants.length === 0) {
      return Number(product.stock || 0);
    }

    const variant = product.variants.find(
      (item) =>
        item.color?.toLowerCase() === color?.toLowerCase() &&
        item.size?.toUpperCase() === size?.toUpperCase()
    );

    return Number(variant?.stock || 0);
  };

  const quickAvailableStock = getQuickVariantStock(
    quickColor,
    quickSize
  );

  // Seçilen renge ait fotoğrafları bul.
  const colorImages = activeColor
    ? images.filter((url) =>
      url.toLowerCase().includes(`-${activeColor.toLowerCase()}-`)
    )
    : images;

  // Fotoğrafları front, back, detail, full sırasına göre diz.
  const orderedColorImages = [...colorImages].sort((a, b) => {
    const order = ["-front.", "-back.", "-detail.", "-full."];

    const getOrder = (url) => {
      const index = order.findIndex((suffix) =>
        url.toLowerCase().includes(suffix)
      );

      return index === -1 ? 99 : index;
    };

    return getOrder(a) - getOrder(b);
  });

  // Seçilen rengin fotoğrafı yoksa başka rengin fotoğrafını göstermemek için boş bırak.
  const image =
    hovered && orderedColorImages[1]
      ? orderedColorImages[1]
      : orderedColorImages[0] || "";

  const outOfStock = Number(product.stock || 0) <= 0;

  const added = cartItems?.some(
    (item) =>
      Number(item.productId) === Number(product.id) &&
      item.selectedColor?.toLowerCase() === activeColor?.toLowerCase()
  );

  // Ürün detayına seçilen rengi gönder.
  const goToProduct = () => {
    navigate(
      `/products/${product.id}?color=${encodeURIComponent(
        activeColor || ""
      )}`
    );
  };

  // Sepete ekleme.
  // OPEN QUICK ADD
  const openQuickAdd = (event) => {
    event.stopPropagation();

    setQuickColor(activeColor || colors[0] || "");
    setQuickSize("");
    setQuickQuantity(1);
    setQuickError("");
    setQuickAddOpen(true);
  };

  // ADD SELECTED VARIANT TO CART
  const addToCart = async () => {
    if (!localStorage.getItem("token")) {
      setQuickAddOpen(false);

      navigate("/login", {
        state: { from: location.pathname },
      });

      return;
    }

    if (!quickColor) {
      setQuickError("Please select a color.");
      return;
    }

    if (!quickSize) {
      setQuickError("Please select a size.");
      return;
    }

    if (quickAvailableStock <= 0) {
      setQuickError("This size is currently out of stock.");
      return;
    }

    if (quickQuantity > quickAvailableStock) {
      setQuickError("Selected quantity exceeds available stock.");
      return;
    }

    try {
      setQuickAdding(true);
      setQuickError("");

      await cartService.addToCart(
        product.id,
        quickQuantity,
        quickColor,
        quickSize
      );

      setMessage("Added to bag");
      setQuickAddOpen(false);
      refreshCart?.();

    } catch (error) {
      setQuickError(
        error.response?.data?.message ||
        "Could not add this item."
      );
    } finally {
      setQuickAdding(false);
    }
  };

  // Ürün silme.
  const deleteProduct = async () => {
    try {
      setDeleting(true);

      await productService.deleteProduct(product.id);

      setOpenDelete(false);
      refreshProducts?.();
    } catch (error) {
      console.error("Product deletion failed:", error);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <Card className="product-card" elevation={0}>
        {/* PRODUCT IMAGE */}
        <Box
          className="product-image-wrap"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          onClick={goToProduct}
          sx={{ cursor: "pointer" }}
        >
          <CardMedia
            component="img"
            image={
              image ||
              "https://placehold.co/700x900/F1EEE9/6F625B?text=Your+Product"
            }
            alt={`${product.name} ${activeColor}`}
            className="product-image"
          />

          {/* FAVORITE */}
          <IconButton
            className="favorite-button"
            aria-label="Add to wishlist"
            onClick={(event) => event.stopPropagation()}
          >
            <FavoriteBorderRoundedIcon />
          </IconButton>

          {/* SOLD OUT */}
          {outOfStock && (
            <Chip label="Sold out" className="sold-out-chip" />
          )}

          {/* ADMIN ACTIONS */}
          {admin && (
            <Box
              className="admin-product-actions"
              onClick={(event) => event.stopPropagation()}
            >
              <IconButton
                onClick={() =>
                  navigate(`/admin/products/edit/${product.id}`)
                }
                aria-label="Edit product"
              >
                <EditRoundedIcon />
              </IconButton>

              <IconButton
                onClick={() => setOpenDelete(true)}
                aria-label="Delete product"
              >
                <DeleteOutlineRoundedIcon />
              </IconButton>
            </Box>
          )}

          {/* QUICK ADD */}
          {!admin && (
            <Button
              className="quick-add"
              onClick={openQuickAdd}
              disabled={outOfStock}
            >
              QUICK ADD
            </Button>
          )}
        </Box>

        {/* PRODUCT INFORMATION */}
        <Box className="product-info">
          <Box className="product-name-row">
            <Typography
              className="product-name"
              onClick={goToProduct}
              sx={{ cursor: "pointer" }}
            >
              {product.name}
            </Typography>

            <Typography className="product-price">
              {Number(product.price || 0).toLocaleString("tr-TR")} ₺
            </Typography>
          </Box>

          {product.description && (
            <Typography className="product-description">
              {product.description}
            </Typography>
          )}

          {/* COLORS AND STOCK */}
          <Box className="product-meta">
            <Box className="product-swatches">
              {colors.map((color) => (
                <Box
                  key={color}
                  title={color}
                  className={`product-swatch ${activeColor === color ? "selected" : ""
                    }`}
                  onClick={(event) => {
                    event.stopPropagation();
                    setSelectedCardColor(color);
                    setHovered(false);
                  }}
                  sx={{
                    backgroundColor: swatchMap[color] || "#c9c2bb",
                    border:
                      color === "White"
                        ? "1px solid #ddd"
                        : "none",
                    outline:
                      activeColor === color
                        ? "2px solid #80604e"
                        : "none",
                    outlineOffset: "2px",
                    cursor: "pointer",
                    transition: "all 0.2s ease",
                    "&:hover": {
                      transform: "scale(1.15)",
                    },
                  }}
                />
              ))}
            </Box>

            {admin && (
              <Typography className="stock-label">
                Stock: {product.stock}
              </Typography>
            )}
          </Box>

          {message && (
            <Typography className="cart-message">
              {message}
            </Typography>
          )}
        </Box>
      </Card>


      {/* QUICK ADD DIALOG */}
      <Dialog
        open={quickAddOpen}
        onClose={() => !quickAdding && setQuickAddOpen(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{
          sx: {
            borderRadius: 0,
            p: 1,
            maxWidth: 430,
          },
        }}
      >
        <DialogTitle
          sx={{
            fontFamily: "'Playfair Display', serif",
            fontSize: 25,
            color: "#292522",
            pb: 1,
          }}
        >
          Quick Add
        </DialogTitle>

        <DialogContent>
          <Typography
            sx={{
              fontSize: 13,
              fontWeight: 600,
              mb: 2,
            }}
          >
            {product.name}
          </Typography>

          <Typography
            sx={{
              fontSize: 10,
              letterSpacing: 1.2,
              fontWeight: 700,
              mb: 1.5,
            }}
          >
            COLOR: {quickColor}
          </Typography>

          <Box sx={{ display: "flex", gap: 1.5, mb: 3 }}>
            {colors.map((color) => (
              <Box
                key={color}
                title={color}
                onClick={() => {
                  setQuickColor(color);
                  setQuickSize("");
                  setQuickQuantity(1);
                  setQuickError("");
                }}
                sx={{
                  width: 27,
                  height: 27,
                  borderRadius: "50%",
                  backgroundColor: swatchMap[color] || "#ccc",
                  border: color === "White" ? "1px solid #ddd" : "none",
                  outline:
                    quickColor === color
                      ? "2px solid #80604c"
                      : "none",
                  outlineOffset: 3,
                  cursor: "pointer",
                }}
              />
            ))}
          </Box>

          <Typography
            sx={{
              fontSize: 10,
              letterSpacing: 1.2,
              fontWeight: 700,
              mb: 1.5,
            }}
          >
            SELECT SIZE
          </Typography>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
              gap: 1,
            }}
          >
            {QUICK_ADD_SIZES.map((size) => {
              const stock = getQuickVariantStock(quickColor, size);
              const unavailable = stock <= 0;

              return (
                <Button
                  key={size}
                  disabled={unavailable || quickAdding}
                  onClick={() => {
                    setQuickSize(size);
                    setQuickQuantity(1);
                    setQuickError("");
                  }}
                  sx={{
                    minWidth: 0,
                    height: 42,
                    borderRadius: 0,
                    border: "1px solid #ded8d2",
                    color: "#292522",
                    backgroundColor:
                      quickSize === size ? "#292522" : "#fff",
                    color:
                      quickSize === size ? "#fff" : "#292522",
                    textDecoration: unavailable ? "line-through" : "none",
                    opacity: unavailable ? 0.35 : 1,
                    "&:hover": {
                      backgroundColor:
                        quickSize === size ? "#80604c" : "#f8f5f2",
                    },
                    "&.Mui-disabled": {
                      borderColor: "#ded8d2",
                    },
                  }}
                >
                  {size}
                </Button>
              );
            })}
          </Box>

          {quickSize && (
            <>
              <Box
                sx={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  mt: 3,
                }}
              >
                <Typography sx={{ fontSize: 11, color: "#81766f" }}>
                  Available stock: {quickAvailableStock}
                </Typography>

                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    border: "1px solid #ded8d2",
                  }}
                >
                  <Button
                    disabled={quickQuantity <= 1 || quickAdding}
                    onClick={() =>
                      setQuickQuantity((previous) =>
                        Math.max(1, previous - 1)
                      )
                    }
                    sx={{ minWidth: 35, color: "#292522" }}
                  >
                    −
                  </Button>

                  <Typography sx={{ minWidth: 25, textAlign: "center", fontSize: 12 }}>
                    {quickQuantity}
                  </Typography>

                  <Button
                    disabled={
                      quickQuantity >= quickAvailableStock || quickAdding
                    }
                    onClick={() =>
                      setQuickQuantity((previous) =>
                        Math.min(quickAvailableStock, previous + 1)
                      )
                    }
                    sx={{ minWidth: 35, color: "#292522" }}
                  >
                    +
                  </Button>
                </Box>
              </Box>
            </>
          )}

          {quickError && (
            <Typography sx={{ color: "#b9434b", fontSize: 12, mt: 2 }}>
              {quickError}
            </Typography>
          )}
        </DialogContent>

        <DialogActions sx={{ px: 2, pb: 2, gap: 1 }}>
          <Button
            onClick={() => setQuickAddOpen(false)}
            disabled={quickAdding}
            sx={{
              color: "#81766f",
              borderRadius: 0,
              textTransform: "none",
            }}
          >
            Cancel
          </Button>

          <Button
            onClick={addToCart}
            disabled={
              quickAdding ||
              !quickColor ||
              !quickSize ||
              quickAvailableStock <= 0
            }
            variant="contained"
            sx={{
              flex: 1,
              backgroundColor: "#292522",
              borderRadius: 0,
              fontSize: 10,
              letterSpacing: 1,
              "&:hover": { backgroundColor: "#80604c" },
            }}
          >
            {quickAdding ? (
              <CircularProgress size={18} color="inherit" />
            ) : (
              "ADD TO BAG"
            )}
          </Button>
        </DialogActions>
      </Dialog>

      {/* DELETE CONFIRMATION */}
      <Dialog
        open={openDelete}
        onClose={() => setOpenDelete(false)}
      >
        <DialogTitle>Delete product?</DialogTitle>

        <DialogContent>
          Are you sure you want to delete {product.name}?
        </DialogContent>

        <DialogActions>
          <Button onClick={() => setOpenDelete(false)}>
            Cancel
          </Button>

          <Button
            color="error"
            onClick={deleteProduct}
            disabled={deleting}
          >
            {deleting ? (
              <CircularProgress size={18} />
            ) : (
              "Delete"
            )}
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ProductCard;