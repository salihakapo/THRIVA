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
    (item) => Number(item.productId) === Number(product.id)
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
  const addToCart = async () => {
    if (!localStorage.getItem("token")) {
      navigate("/login", {
        state: { from: location.pathname },
      });
      return;
    }

    if (adding || outOfStock || added) return;

    try {
      setAdding(true);

      await cartService.addToCart(product.id, 1);

      setMessage("Added to bag");
      refreshCart?.();
    } catch (error) {
      setMessage(
        error.response?.data?.message || "Could not add this item"
      );
    } finally {
      setAdding(false);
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
              onClick={(event) => {
                event.stopPropagation();
                addToCart();
              }}
              disabled={outOfStock || added || adding}
            >
              {adding ? (
                <CircularProgress size={16} />
              ) : added ? (
                "IN YOUR BAG"
              ) : (
                "QUICK ADD"
              )}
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
                  className={`product-swatch ${
                    activeColor === color ? "selected" : ""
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