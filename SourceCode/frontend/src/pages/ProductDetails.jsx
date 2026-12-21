
import { useParams, useNavigate, useSearchParams } from "react-router-dom";
import { useEffect, useState } from "react";
import {
  productService,
  cartService,
  reviewService,
  productQuestionService,
} from "../api/services";

import {
  Container,
  Typography,
  Button,
  CircularProgress,
  Box,
  Divider,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  IconButton,
  Rating,
  TextField,
} from "@mui/material";

import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import ReplayOutlinedIcon from "@mui/icons-material/ReplayOutlined";
import ShieldOutlinedIcon from "@mui/icons-material/ShieldOutlined";
import KeyboardArrowDownRoundedIcon from "@mui/icons-material/KeyboardArrowDownRounded";
import KeyboardArrowUpRoundedIcon from "@mui/icons-material/KeyboardArrowUpRounded";

import "./ProductDetails.css";

const colorValues = {
  Pink: "#D99BAF",
  Purple: "#8065A8",
  Red: "#B9434B",
  Brown: "#80604C",
  Black: "#191919",
  Blue: "#6689B5",
  Gray: "#A5A5A5",
  White: "#F5F5F5",
  Yellow: "#E6C84F",
};

const sizes = ["XS", "S", "M", "L"];

const formatCurrency = (value) => {
  if (value === null || value === undefined) return "—";

  return `${Number(value).toLocaleString("tr-TR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })} ₺`;
};
const ProductDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const requestedColor = searchParams.get("color");
  const token = localStorage.getItem("token");

  const getRoleFromToken = () => {
    try {
      if (!token) return "";
      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload?.authorities?.[0] || "";
    } catch {
      return "";
    }
  };

  const getUsernameFromToken = () => {
    try {
      if (!token) return "";

      const payload = JSON.parse(atob(token.split(".")[1]));
      return payload?.sub || payload?.username || "";
    } catch (error) {
      return "";
    }
  };

  const currentUsername = getUsernameFromToken();

  const isAdmin = getRoleFromToken() === "ROLE_ADMIN";

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);

  const [selectedColor, setSelectedColor] = useState("");
  const [selectedSize, setSelectedSize] = useState("");
  const [quantity, setQuantity] = useState(1);

  const [zoomImage, setZoomImage] = useState("");
  const [addingToCart, setAddingToCart] = useState(false);
  const [msg, setMsg] = useState({ text: "", type: "" });

  const [alreadyInCart, setAlreadyInCart] = useState(false);
  const [checkingCart, setCheckingCart] = useState(false);

  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);
  const [openAccordion, setOpenAccordion] = useState("features");

  // CUSTOMER REVIEWS
  const [reviews, setReviews] = useState([]);
  const [reviewSort, setReviewSort] = useState("newest");
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewRefresh, setReviewRefresh] = useState(0);
  // CUSTOMER REVIEW PAGINATION
  const [reviewPage, setReviewPage] = useState(1);
  const reviewsPerPage = 5;

  const [reviewDialogOpen, setReviewDialogOpen] = useState(false);
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewMessage, setReviewMessage] = useState("");

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  // EDIT CUSTOMER REVIEW
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [deleteReviewId, setDeleteReviewId] = useState(null);

  const [relatedProducts, setRelatedProducts] = useState([]);
  const [recentProducts, setRecentProducts] = useState([]);
  const [recommendationTab, setRecommendationTab] = useState("related");

  // PRODUCT QUESTIONS
  const [questions, setQuestions] = useState([]);
  const [questionsLoading, setQuestionsLoading] = useState(false);
  const [questionText, setQuestionText] = useState("");
  const [questionSubmitting, setQuestionSubmitting] = useState(false);
  const [questionMessage, setQuestionMessage] = useState("");
  const [questionRefresh, setQuestionRefresh] = useState(0);

  // PRODUCT IMAGE HELPER
  const getColorImages = (currentProduct, color) => {
    if (!currentProduct || !color) return [];

    const images = currentProduct.imageUrls || [];
    const colorKey = `-${color.toLowerCase()}-`;

    const matchingImages = images.filter((url) =>
      url.toLowerCase().includes(colorKey)
    );

    const order = ["front", "back", "detail", "full"];

    return [...matchingImages].sort((a, b) => {
      const aLower = a.toLowerCase();
      const bLower = b.toLowerCase();

      const aIndex = order.findIndex((part) =>
        aLower.includes(`-${part}.`)
      );

      const bIndex = order.findIndex((part) =>
        bLower.includes(`-${part}.`)
      );

      return (
        (aIndex === -1 ? 99 : aIndex) -
        (bIndex === -1 ? 99 : bIndex)
      );
    });
  };

  const selectedColorImages = getColorImages(product, selectedColor);

  // LOAD PRODUCT

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setProduct(null);

    productService
      .getProductById(id)
      .then((res) => {
        if (cancelled) return;

        const productData = res.data;
        setProduct(productData);

        const colors = productData.colors || [];

        const matchedColor = colors.find(
          (color) =>
            color.toLowerCase() === requestedColor?.toLowerCase()
        );

        setSelectedColor(matchedColor || colors[0] || "");
      })
      .catch(() => {
        if (!cancelled) setProduct(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // URL'deki renk değiştiğinde seçimi güncelle.
  useEffect(() => {
    if (!product) return;

    const colors = product.colors || [];

    const matchedColor = colors.find(
      (color) =>
        color.toLowerCase() === requestedColor?.toLowerCase()
    );

    if (matchedColor) {
      setSelectedColor(matchedColor);
    }
  }, [requestedColor, product]);

  // RESET SIZE AND QUANTITY WHEN PRODUCT CHANGES

  useEffect(() => {
    setSelectedSize("");
    setQuantity(1);
    setMsg({ text: "", type: "" });
  }, [id]);

  // RECENTLY VIEWED PRODUCTS

  useEffect(() => {
    if (!product) return;

    let saved = [];

    try {
      saved = JSON.parse(
        sessionStorage.getItem("thrivaRecentProducts") || "[]"
      );
    } catch {
      saved = [];
    }

    const currentImage =
      selectedColorImages[0] || product.imageUrls?.[0] || "";

    const updated = [
      {
        id: product.id,
        name: product.name,
        price: product.price,
        image: currentImage,
      },
      ...saved.filter(
        (item) => Number(item.id) !== Number(product.id)
      ),
    ].slice(0, 5);

    sessionStorage.setItem(
      "thrivaRecentProducts",
      JSON.stringify(updated)
    );

    setRecentProducts(updated);
  }, [product, selectedColor]);

  // LOAD RELATED PRODUCTS

  useEffect(() => {
    let cancelled = false;

    productService
      .getAllProducts(0, 100)
      .then((res) => {
        if (cancelled) return;

        const data = res.data;
        const items = Array.isArray(data)
          ? data
          : data?.content || [];

        setRelatedProducts(
          items.filter((item) => Number(item.id) !== Number(id))
        );
      })
      .catch(() => {
        if (!cancelled) setRelatedProducts([]);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // CHECK CART

  useEffect(() => {
    if (isAdmin || !token) {
      setAlreadyInCart(false);
      setCheckingCart(false);
      return;
    }

    const checkCart = async () => {
      try {
        setCheckingCart(true);

        const res = await cartService.getCart();
        const cartItems = Array.isArray(res.data)
          ? res.data
          : res.data?.items || [];

        const found = cartItems.some(
          (item) =>
            Number(item.productId) === Number(id) &&
            item.selectedColor?.toLowerCase() === selectedColor?.toLowerCase() &&
            item.selectedSize?.toLowerCase() === selectedSize?.toLowerCase()
        );

        setAlreadyInCart(found);
      } catch {
        setAlreadyInCart(false);
      } finally {
        setCheckingCart(false);
      }
    };

    checkCart();
  }, [id, isAdmin, token, selectedColor, selectedSize]);


  // LOAD PRODUCT QUESTIONS
  useEffect(() => {
    let cancelled = false;

    const loadQuestions = async () => {
      try {
        setQuestionsLoading(true);

        const res = await productQuestionService.getProductQuestions(id);

        if (!cancelled) {
          setQuestions(Array.isArray(res.data) ? res.data : []);
        }
      } catch (error) {
        if (!cancelled) {
          setQuestions([]);
          console.error("Questions could not be loaded:", error);
        }
      } finally {
        if (!cancelled) {
          setQuestionsLoading(false);
        }
      }
    };

    loadQuestions();

    return () => {
      cancelled = true;
    };
  }, [id, questionRefresh]);


  // LOAD CUSTOMER REVIEWS
  useEffect(() => {
    let cancelled = false;

    const loadReviews = async () => {
      try {
        setReviewsLoading(true);

        const res = await reviewService.getProductReviews(id, reviewSort);

        if (!cancelled) {
          setReviewPage(1);
          setReviews(Array.isArray(res.data) ? res.data : []);
        }
      } catch (error) {
        if (!cancelled) {
          setReviews([]);
          console.error("Reviews could not be loaded:", error);
        }
      } finally {
        if (!cancelled) {
          setReviewsLoading(false);
        }
      }
    };

    loadReviews();

    return () => {
      cancelled = true;
    };
  }, [id, reviewSort, reviewRefresh]);

  // CREATE PRODUCT QUESTION
  const handleSubmitQuestion = async () => {
    if (!token) {
      navigate("/login");
      return;
    }

    if (!questionText.trim()) {
      setQuestionMessage("Please enter your question.");
      return;
    }

    try {
      setQuestionSubmitting(true);
      setQuestionMessage("");

      await productQuestionService.createQuestion(
        product.id,
        questionText.trim()
      );

      setQuestionText("");
      setQuestionMessage("Your question has been submitted successfully.");

      setQuestionRefresh((previous) => previous + 1);
    } catch (error) {
      setQuestionMessage(
        error.response?.data?.message ||
        "Unable to submit your question. Please try again."
      );
    } finally {
      setQuestionSubmitting(false);
    }
  };

  // CREATE CUSTOMER REVIEW
  const handleSubmitReview = async () => {
    if (!token) {
      setReviewDialogOpen(false);
      navigate("/login");
      return;
    }

    if (!reviewTitle.trim() || !reviewComment.trim()) {
      setReviewMessage("Please complete all fields.");
      return;
    }

    try {
      setReviewSubmitting(true);
      setReviewMessage("");

      await reviewService.createReview(id, {
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });

      setReviewDialogOpen(false);
      setReviewRating(5);
      setReviewTitle("");
      setReviewComment("");
      setReviewMessage("");

      setReviewRefresh((previous) => previous + 1);
    } catch (error) {
      setReviewMessage(
        error.response?.data?.message ||
        "You must have a delivered purchase to review this product."
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Yorum düzenleme penceresini aç
  const handleEditReview = (review) => {
    setEditingReviewId(review.id);
    setReviewRating(review.rating);
    setReviewTitle(review.title || "");
    setReviewComment(review.comment || "");
    setReviewMessage("");
    setReviewDialogOpen(true);
  };

  // Düzenlenen yorumu kaydet
  const handleUpdateReview = async () => {
    if (!editingReviewId) return;

    try {
      setReviewSubmitting(true);

      await reviewService.updateReview(editingReviewId, {
        rating: reviewRating,
        title: reviewTitle,
        comment: reviewComment,
      });

      setReviewDialogOpen(false);
      setEditingReviewId(null);
      setReviewRating(5);
      setReviewTitle("");
      setReviewComment("");
      setReviewRefresh((prev) => prev + 1);
    } catch (error) {
      setReviewMessage(
        error.response?.data?.message ||
        "Unable to update your review. Please try again."
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  // Silinmek istenen yorumu belirle
  const handleDeleteReview = async () => {
    if (!deleteReviewId) return;

    try {
      setReviewSubmitting(true);

      await reviewService.deleteReview(deleteReviewId);

      setDeleteReviewId(null);
      setReviewRefresh((prev) => prev + 1);
    } catch (error) {
      setReviewMessage(
        error.response?.data?.message || "Unable to delete the review."
      );
    } finally {
      setReviewSubmitting(false);
    }
  };

  // ADD TO CART
  const handleAddToCart = async () => {
    if (!token) {
      setMsg({
        text: "Please login to add items to cart.",
        type: "error",
      });

      setTimeout(() => navigate("/login"), 700);
      return;
    }

    if (!selectedColor) {
      setMsg({
        text: "Please select a color first.",
        type: "error",
      });
      return;
    }

    if (!selectedSize) {
      setMsg({
        text: "Please select a size first.",
        type: "error",
      });
      return;
    }

    setMsg({ text: "", type: "" });

    try {
      setAddingToCart(true);

      await cartService.addToCart(
        product.id,
        quantity,
        selectedColor,
        selectedSize
      );

      setAlreadyInCart(true);

      setMsg({
        text: "Added to cart successfully.",
        type: "success",
      });
    } catch (error) {
      setMsg({
        text: error.response?.data?.message || "Failed to add to cart.",
        type: "error",
      });
    } finally {
      setAddingToCart(false);
    }
  };

  // ACCORDION

  const toggleAccordion = (name) => {
    setOpenAccordion((previous) =>
      previous === name ? "" : name
    );
  };

  // CATEGORY HELPER

  const getCategory = (item) =>
    item?.categoryId ??
    item?.category_id ??
    item?.category?.id ??
    item?.category?.categoryId ??
    null;

  const currentCategory = getCategory(product);

  // RECOMMENDED PRODUCTS

  const sameCategoryProducts = relatedProducts.filter(
    (item) =>
      currentCategory !== null &&
      String(getCategory(item)) === String(currentCategory)
  );

  const otherCategoryProducts = relatedProducts.filter(
    (item) =>
      currentCategory === null ||
      String(getCategory(item)) !== String(currentCategory)
  );

  const recommendedProducts = [
    ...sameCategoryProducts,
    ...otherCategoryProducts,
  ]
    .filter((item) => item.imageUrls?.length > 0)
    .slice(0, 4);

  const recentlyViewed = recentProducts
    .filter(
      (item) =>
        Number(item.id) !== Number(product?.id) && item.image
    )
    .slice(0, 4);

  const displayedProducts =
    recommendationTab === "related"
      ? recommendedProducts
      : recentlyViewed;


  // PRODUCT CARDS

  const renderProductCards = (items) =>
    items.map((item) => {
      const image = item.imageUrls?.[0] || item.image || "";

      if (!image) return null;

      // Tıklanan görselin rengini dosya adından bul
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

      const clickedColor = availableColors.find((color) =>
        image.toLowerCase().includes(`-${color.toLowerCase()}-`)
      );

      return (
        <Box
          key={item.id}
          className="product-related-card"
          onClick={() =>
            navigate(
              `/products/${item.id}?color=${encodeURIComponent(
                clickedColor || ""
              )}`
            )
          }
        >
          <Box
            component="img"
            src={image}
            className="product-related-image"
            alt={item.name}
          />

          <Typography className="product-related-name">
            {item.name}
          </Typography>

          <Typography className="product-related-price">
            {formatCurrency(item.price)}
          </Typography>
        </Box>
      );
    });


  // LOADING

  if (loading) {
    return (
      <Box
        sx={{
          minHeight: "70vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  // PRODUCT NOT FOUND

  if (!product) {
    return (
      <Box sx={{ textAlign: "center", py: 12 }}>
        <Typography variant="h5">Product not found</Typography>

        <Button onClick={() => navigate("/products")}>
          Back to Products
        </Button>
      </Box>
    );
  }

  // SELECTED COLOR + SIZE STOCK
  const hasVariants =
    Array.isArray(product.variants) && product.variants.length > 0;

  const getVariantStock = (color, size) => {
    if (!hasVariants) {
      return Number(product.stock || 0);
    }

    const variant = product.variants.find(
      (item) =>
        item.color?.toLowerCase() === color?.toLowerCase() &&
        item.size?.toUpperCase() === size?.toUpperCase()
    );

    return Number(variant?.stock || 0);
  };

  const selectedVariantStock = getVariantStock(
    selectedColor,
    selectedSize
  );

  const inStock = selectedSize
    ? selectedVariantStock > 0
    : Number(product.stock || 0) > 0;

  // Yorum puanlarını ve yıldız dağılımını hesapla.
  const totalReviews = reviews.length;

  const averageRating = totalReviews
    ? reviews.reduce(
      (sum, review) => sum + Number(review.rating || 0),
      0
    ) / totalReviews
    : 0;

  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => {
    const count = reviews.filter(
      (review) => Number(review.rating) === rating
    ).length;

    return {
      rating,
      count,
      percentage: totalReviews ? (count / totalReviews) * 100 : 0,
    };
  });

  // REVIEW PAGINATION CALCULATION
  const totalReviewPages = Math.ceil(reviews.length / reviewsPerPage);

  const paginatedReviews = reviews.slice(
    (reviewPage - 1) * reviewsPerPage,
    reviewPage * reviewsPerPage
  );

  return (
    <Box className="product-details-page">
      <Container
        maxWidth={false}
        className="product-details-container"
      >
        {/* MAIN PRODUCT AREA */}

        <Box className="product-main">

          {/* IMAGE GALLERY */}

          <Box className="product-gallery">
            {selectedColorImages.length > 0 ? (
              selectedColorImages.map((image, index) => (
                <Box
                  key={image}
                  className="product-gallery-item"
                  onClick={() => setZoomImage(image)}
                >
                  <Box
                    component="img"
                    src={image}
                    alt={`${product.name} ${selectedColor} ${index + 1}`}
                    className="product-gallery-image"
                  />
                </Box>
              ))
            ) : (
              <Box className="product-gallery-empty">
                No images available
              </Box>
            )}
          </Box>

          {/* PRODUCT INFORMATION */}

          <Box className="product-information">

            <Typography className="product-brand-label">
              THRIVA ACTIVEWEAR
            </Typography>

            <Typography className="product-detail-name">
              {product.name}
            </Typography>

            <Typography className="product-detail-description">
              {product.description || "Designed for comfort and movement."}
            </Typography>

            <Typography className="product-detail-price">
              {formatCurrency(product.price)}
            </Typography>

            <Typography className="product-stock-status">
              {inStock ? "● In Stock" : "● Out of Stock"}
            </Typography>

            <Divider className="product-detail-divider" />

            {/* COLOR */}

            <Typography className="product-option-label">
              COLOR: {selectedColor}
            </Typography>

            <Box className="product-color-options">
              {(product.colors || []).map((color) => (
                <Box
                  key={color}
                  title={color}
                  onClick={() => {
                    setSelectedColor(color);
                    setSelectedSize("");
                    setQuantity(1);
                    setMsg({ text: "", type: "" });

                    setSearchParams({
                      color: color,
                    });
                  }}
                  className={`product-color-option ${selectedColor === color ? "selected" : ""
                    }`}
                  sx={{
                    backgroundColor: colorValues[color] || "#ccc",
                    cursor: "pointer",
                    outline:
                      selectedColor === color
                        ? "2px solid #80604e"
                        : "none",
                    outlineOffset: "3px",
                    transition: "all 0.2s ease",
                  }}
                />
              ))}
            </Box>

            {/* SIZE */}

            {!isAdmin && (
              <Box className="product-size-section">
                <Box className="product-size-heading">
                  <Typography className="product-option-label">
                    SIZE: {selectedSize}
                  </Typography>

                  <Button
                    className="product-size-guide"
                    onClick={() => setSizeGuideOpen(true)}
                  >
                    Size Guide
                  </Button>
                </Box>

                <Box className="product-size-options">
                  {sizes.map((size) => {
                    const sizeStock = getVariantStock(selectedColor, size);
                    const sizeOutOfStock = sizeStock <= 0;

                    return (
                      <button
                        key={size}
                        disabled={sizeOutOfStock}
                        className={`product-size-option ${selectedSize === size ? "selected" : ""
                          } ${sizeOutOfStock ? "out-of-stock" : ""}`}
                        onClick={() => {
                          setSelectedSize(size);
                          setQuantity(1);
                        }}
                        title={sizeOutOfStock ? "Out of Stock" : `${sizeStock} available`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </Box>
              </Box>
            )}


            {/* QUANTITY + ADD TO CART */}

            {!isAdmin && (
              <Box className="product-purchase-row">

                <Box className="product-quantity-section">
                  <Typography className="product-option-label">
                    QUANTITY
                  </Typography>

                  <Box className="product-quantity-control">
                    <button
                      aria-label="Decrease quantity"
                      disabled={quantity <= 1}
                      onClick={() =>
                        setQuantity((previous) =>
                          Math.max(1, (Number(previous) || 1) - 1)
                        )
                      }
                    >
                      <RemoveRoundedIcon fontSize="small" />
                    </button>

                    <span>{quantity}</span>

                    <button
                      aria-label="Increase quantity"
                      disabled={
                        !selectedSize ||
                        quantity >= Number(selectedVariantStock)
                      }
                      onClick={() =>
                        setQuantity((previous) => {
                          const current = Number(previous) || 1;
                          const available = Number(selectedVariantStock) || 0;

                          return Math.min(available, current + 1);
                        })
                      }
                    >
                      <AddRoundedIcon fontSize="small" />
                    </button>
                  </Box>
                </Box>

                <Box className="product-purchase-actions">
                  <Button
                    className="product-add-button"
                    disabled={
                      !selectedSize ||
                      !inStock ||
                      addingToCart ||
                      alreadyInCart ||
                      checkingCart
                    }
                    onClick={handleAddToCart}
                    startIcon={
                      addingToCart || checkingCart ? (
                        <CircularProgress size={17} color="inherit" />
                      ) : (
                        <ShoppingCartRoundedIcon />
                      )
                    }
                  >
                    {checkingCart
                      ? "Checking..."
                      : addingToCart
                        ? "Adding..."
                        : alreadyInCart
                          ? "Added to Cart"
                          : "Add to Cart"}
                  </Button>

                  {alreadyInCart && (
                    <Button
                      className="product-cart-link"
                      variant="outlined"
                      onClick={() => navigate("/carts")}
                    >
                      Go to Cart
                    </Button>
                  )}
                </Box>
              </Box>
            )}


            {isAdmin && (
              <Typography sx={{ mt: 2, fontWeight: 700 }}>
                Stock Available: {product.stock}
              </Typography>
            )}

            {msg.text && (
              <Typography
                sx={{
                  mt: 2,
                  fontSize: 13,
                  color: msg.type === "success" ? "#71806b" : "#b9434b",
                }}
              >
                {msg.text}
              </Typography>
            )}

            {/* BENEFITS */}

            {!isAdmin && (
              <Box className="product-benefits">
                <Box className="product-benefit">
                  <LocalShippingOutlinedIcon className="product-benefit-icon" />
                  Free Shipping
                </Box>

                <Box className="product-benefit">
                  <ReplayOutlinedIcon className="product-benefit-icon" />
                  Easy Returns
                </Box>

                <Box className="product-benefit">
                  <ShieldOutlinedIcon className="product-benefit-icon" />
                  Secure Shopping
                </Box>
              </Box>
            )}

            {/* PRODUCT ACCORDIONS */}

            <Box className="product-extra-sections">
              {[
                {
                  id: "features",
                  title: "PRODUCT FEATURES",
                  content:
                    product.description ||
                    "Designed to combine comfort, quality and everyday performance.",
                },
                {
                  id: "fabric",
                  title: "FABRIC & COMPOSITION",
                  content:
                    "Fabric composition information will be provided for this product.",
                },
                {
                  id: "care",
                  title: "WASHING & CARE",
                  content:
                    "Wash with similar colors. Follow the care instructions on the product label. Do not use bleach.",
                },
                {
                  id: "delivery",
                  title: "DELIVERY & RETURNS",
                  content:
                    "Delivery and return details will be displayed here.",
                },
              ].map((section) => (
                <Box className="product-accordion" key={section.id}>
                  <button
                    className="product-accordion-header"
                    onClick={() => toggleAccordion(section.id)}
                  >
                    {section.title}

                    {openAccordion === section.id ? (
                      <KeyboardArrowUpRoundedIcon />
                    ) : (
                      <KeyboardArrowDownRoundedIcon />
                    )}
                  </button>

                  {openAccordion === section.id && (
                    <Box className="product-accordion-content">
                      {section.content}
                    </Box>
                  )}
                </Box>
              ))}
            </Box>
          </Box>
        </Box>


        {/* PRODUCT QUESTIONS & ANSWERS */}
        <Box className="product-questions">
          <Box className="questions-header">
            <Typography className="product-section-heading">
              Product Questions & Answers
            </Typography>

            <Typography className="questions-subtitle">
              Need more information? We're here to help you make the right choice.
            </Typography>
          </Box>

          {!isAdmin && (
            <Box className="questions-form">
              <Typography className="questions-form-title">
                ASK US ANYTHING
              </Typography>

              <TextField
                fullWidth
                multiline
                rows={3}
                placeholder="Write your question about this product..."
                value={questionText}
                onChange={(e) => setQuestionText(e.target.value)}
                inputProps={{ maxLength: 1000 }}
                className="question-input"
              />

              <Box className="questions-form-footer">
                <Typography className="question-character-count">
                  {questionText.length}/1000
                </Typography>

                <Button
                  className="question-submit-button"
                  onClick={handleSubmitQuestion}
                  disabled={questionSubmitting || !questionText.trim()}
                >
                  {questionSubmitting ? "Submitting..." : "SUBMIT QUESTION"}
                </Button>
              </Box>

              {questionMessage && (
                <Typography
                  className={`question-message ${questionMessage.includes("successfully") ? "success" : "error"
                    }`}
                >
                  {questionMessage}
                </Typography>
              )}
            </Box>
          )}

          <Box className="questions-list">
            {questionsLoading ? (
              <CircularProgress size={25} />
            ) : questions.length > 0 ? (
              questions.map((item) => (
                <Box className="question-card" key={item.id}>
                  <Box className="question-customer">
                    <Box className="question-avatar">
                      {(item.username || "U").charAt(0).toUpperCase()}
                    </Box>

                    <Box>
                      <Typography className="question-username">
                        {item.username || "Customer"}
                      </Typography>

                      <Typography className="question-date">
                        {item.createdAt
                          ? new Date(item.createdAt).toLocaleDateString("tr-TR")
                          : ""}
                      </Typography>
                    </Box>
                  </Box>

                  <Box className="question-content">
                    <Typography className="question-label">
                      QUESTION
                    </Typography>

                    <Typography className="question-text">
                      {item.question}
                    </Typography>
                  </Box>

                  {item.answer ? (
                    <Box className="question-answer">
                      <Typography className="answer-label">
                        THRIVA CUSTOMER SUPPORT
                        {item.answeredByUsername
                          ? ` · ${item.answeredByUsername}`
                          : ""}
                      </Typography>

                      <Typography className="answer-text">
                        {item.answer}
                      </Typography>

                      <Typography className="answer-date">
                        {item.answeredAt
                          ? new Date(item.answeredAt).toLocaleDateString("tr-TR")
                          : ""}
                      </Typography>
                    </Box>
                  ) : (
                    <Typography className="question-pending">
                      Awaiting an answer from our team.
                    </Typography>
                  )}
                </Box>
              ))
            ) : (
              <Box className="questions-empty">
                <Typography className="questions-empty-title">
                  No questions yet
                </Typography>

                <Typography className="questions-empty-description">
                  Be the first to ask about this product.
                </Typography>
              </Box>
            )}
          </Box>
        </Box>


        {/* CUSTOMER REVIEWS */}
        <Box className="product-reviews">
          <Box className="reviews-header">
            <Box>
              <Typography className="product-section-heading">
                Customer Reviews
              </Typography>

              <Box className="reviews-rating-summary">
                <Typography className="reviews-average">
                  {averageRating.toFixed(1)}
                </Typography>

                <Box>
                  <Typography className="reviews-stars">
                    {"★".repeat(Math.round(averageRating))}
                    {"☆".repeat(5 - Math.round(averageRating))}
                  </Typography>

                  <Typography className="reviews-count">
                    {totalReviews} reviews
                  </Typography>
                </Box>
              </Box>

              {/* Yıldız dağılımı */}
              <Box
                sx={{
                  mt: 2,
                  maxWidth: 360,
                  display: "flex",
                  flexDirection: "column",
                  gap: 0.8,
                }}
              >
                {ratingDistribution.map((item) => (
                  <Box
                    key={item.rating}
                    sx={{
                      display: "grid",
                      gridTemplateColumns: "42px minmax(80px, 1fr) 32px",
                      alignItems: "center",
                      gap: 1,
                    }}
                  >
                    <Typography sx={{ fontSize: 12, color: "#81766f" }}>
                      {item.rating} stars
                    </Typography>

                    <Box
                      sx={{
                        height: 7,
                        borderRadius: 10,
                        overflow: "hidden",
                        backgroundColor: "#eee8e2",
                      }}
                    >
                      <Box
                        sx={{
                          width: `${item.percentage}%`,
                          height: "100%",
                          backgroundColor: "#c49a6c",
                          borderRadius: 10,
                        }}
                      />
                    </Box>

                    <Typography sx={{ fontSize: 12, color: "#81766f" }}>
                      {item.count}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </Box>

            <Box className="reviews-controls">
              <select
                className="review-sort"
                value={reviewSort}
                onChange={(e) => setReviewSort(e.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="oldest">Oldest</option>
                <option value="highest">Highest rating</option>
                <option value="lowest">Lowest rating</option>
              </select>
            </Box>
          </Box>

          <Box className="reviews-list">
            {reviewsLoading ? (
              <CircularProgress size={25} />
            ) : reviews.length > 0 ? (
              paginatedReviews.map((review) => {
                const isOwner =
                  !isAdmin &&
                  currentUsername &&
                  review.username === currentUsername;

                return (
                  <Box className="review-item" key={review.id}>
                    <Typography className="review-stars">
                      {"★".repeat(review.rating)}
                      {"☆".repeat(5 - review.rating)}
                    </Typography>

                    <Box className="review-user">
                      <Box className="review-avatar">
                        {(review.username || "U").charAt(0).toUpperCase()}
                      </Box>

                      <Box>
                        <Box className="review-user-name">
                          {review.username}
                        </Box>

                        <Typography className="review-date">
                          {review.createdAt
                            ? new Date(review.createdAt).toLocaleDateString("tr-TR")
                            : ""}
                        </Typography>
                      </Box>
                    </Box>

                    <Typography sx={{ fontWeight: 600, mt: 1 }}>
                      {review.title}
                    </Typography>

                    <Typography className="review-comment">
                      {review.comment}
                    </Typography>

                    {isOwner && (
                      <Box sx={{ display: "flex", gap: 1, mt: 2 }}>
                        <Button
                          size="small"
                          variant="outlined"
                          onClick={() => handleEditReview(review)}
                        >
                          Edit
                        </Button>

                        <Button
                          size="small"
                          color="error"
                          variant="outlined"
                          onClick={() => setDeleteReviewId(review.id)}
                        >
                          Delete
                        </Button>
                      </Box>
                    )}
                  </Box>
                );
              })
            ) : (
              <Typography sx={{ py: 3, color: "#81766f", fontSize: 13 }}>
                No reviews yet. Be the first to review this product.
              </Typography>
            )}
          </Box>

          {/* REVIEW PAGINATION */}
          {!reviewsLoading && totalReviewPages > 1 && (
            <Box
              sx={{
                display: "flex",
                justifyContent: "center",
                alignItems: "center",
                gap: 1,
                mt: 3,
                mb: 2,
                flexWrap: "wrap",
              }}
            >
              <Button
                size="small"
                variant="outlined"
                disabled={reviewPage === 1}
                onClick={() => setReviewPage((prev) => prev - 1)}
                sx={{
                  color: "#80604c",
                  borderColor: "#d8c9bc",
                }}
              >
                Previous
              </Button>

              {Array.from(
                { length: totalReviewPages },
                (_, index) => index + 1
              ).map((page) => (
                <Button
                  key={page}
                  size="small"
                  variant={reviewPage === page ? "contained" : "outlined"}
                  onClick={() => setReviewPage(page)}
                  sx={{
                    minWidth: 36,
                    color: reviewPage === page ? "#fff" : "#80604c",
                    backgroundColor:
                      reviewPage === page ? "#80604c" : "transparent",
                    borderColor: "#d8c9bc",
                    "&:hover": {
                      backgroundColor:
                        reviewPage === page ? "#674b3a" : "#f6f1ed",
                    },
                  }}
                >
                  {page}
                </Button>
              ))}

              <Button
                size="small"
                variant="outlined"
                disabled={reviewPage === totalReviewPages}
                onClick={() => setReviewPage((prev) => prev + 1)}
                sx={{
                  color: "#80604c",
                  borderColor: "#d8c9bc",
                }}
              >
                Next
              </Button>
            </Box>
          )}

          {!isAdmin && (
            <Box className="reviews-footer">
              <Button
                className="write-review-button"
                onClick={() => {
                  if (!token) {
                    navigate("/login");
                    return;
                  }

                  setEditingReviewId(null);
                  setReviewRating(5);
                  setReviewTitle("");
                  setReviewComment("");
                  setReviewMessage("");
                  setReviewDialogOpen(true);
                }}
              >
                Write a Review
              </Button>
            </Box>
          )}
        </Box>

        {/* WRITE REVIEW DIALOG */}

        <Dialog
          open={reviewDialogOpen}
          onClose={() => {
            if (!reviewSubmitting) setReviewDialogOpen(false);
          }}
          maxWidth="sm"
          fullWidth
        >
          <DialogTitle>
            {editingReviewId ? "Edit Your Review" : "Write a Review"}
          </DialogTitle>

          <DialogContent>
            <Typography sx={{ mt: 1, mb: 1 }}>
              Your Rating
            </Typography>

            <Rating
              value={reviewRating}
              onChange={(event, newValue) => {
                if (newValue !== null) setReviewRating(newValue);
              }}
            />

            <TextField
              fullWidth
              label="Review Title"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              margin="normal"
              inputProps={{ maxLength: 150 }}
            />

            <TextField
              fullWidth
              label="Your Review"
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              margin="normal"
              multiline
              rows={4}
              inputProps={{ maxLength: 2000 }}
            />

            {reviewMessage && (
              <Typography color="error" sx={{ mt: 1, fontSize: 13 }}>
                {reviewMessage}
              </Typography>
            )}
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button
              onClick={() => setReviewDialogOpen(false)}
              disabled={reviewSubmitting}
            >
              Cancel
            </Button>

            <Button
              variant="contained"
              onClick={editingReviewId ? handleUpdateReview : handleSubmitReview}
              disabled={reviewSubmitting}
            >
              {reviewSubmitting
                ? "Saving..."
                : editingReviewId
                  ? "Save Changes"
                  : "Submit Review"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* DELETE REVIEW CONFIRMATION DIALOG */}
        <Dialog
          open={deleteReviewId !== null}
          onClose={() => {
            if (!reviewSubmitting) setDeleteReviewId(null);
          }}
          maxWidth="xs"
          fullWidth
        >
          <DialogTitle>Delete Review</DialogTitle>

          <DialogContent>
            <Typography>
              Are you sure you want to delete this review? This action cannot be undone.
            </Typography>
          </DialogContent>

          <DialogActions sx={{ p: 2 }}>
            <Button
              onClick={() => setDeleteReviewId(null)}
              disabled={reviewSubmitting}
            >
              Cancel
            </Button>

            <Button
              color="error"
              variant="contained"
              onClick={handleDeleteReview}
              disabled={reviewSubmitting}
            >
              {reviewSubmitting ? "Deleting..." : "Delete"}
            </Button>
          </DialogActions>
        </Dialog>

        {/* PRODUCT RECOMMENDATIONS */}

        <Box className="product-related-section">
          <Box className="recommendation-tabs">
            <button
              className={recommendationTab === "related" ? "active" : ""}
              onClick={() => setRecommendationTab("related")}
            >
              You May Also Like
            </button>

            <button
              className={recommendationTab === "recent" ? "active" : ""}
              onClick={() => setRecommendationTab("recent")}
            >
              Recently Viewed
            </button>
          </Box>

          {displayedProducts.length > 0 ? (
            <Box className="product-related-grid">
              {renderProductCards(displayedProducts)}
            </Box>
          ) : (
            <Typography
              sx={{
                textAlign: "center",
                py: 5,
                color: "#81766f",
                fontSize: 13,
              }}
            >
              {recommendationTab === "related"
                ? "No recommended products available."
                : "No recently viewed products yet."}
            </Typography>
          )}
        </Box>
      </Container>

      {/* IMAGE ZOOM */}

      <Dialog
        open={Boolean(zoomImage)}
        onClose={() => setZoomImage("")}
        maxWidth="lg"
        fullWidth
      >
        <DialogTitle sx={{ display: "flex", justifyContent: "flex-end" }}>
          <IconButton onClick={() => setZoomImage("")}>
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          {zoomImage && (
            <Box
              component="img"
              src={zoomImage}
              alt={product.name}
              sx={{
                display: "block",
                maxWidth: "100%",
                maxHeight: "80vh",
                objectFit: "contain",
                mx: "auto",
              }}
            />
          )}
        </DialogContent>
      </Dialog>

      {/* SIZE GUIDE */}

      <Dialog
        open={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          sx={{
            fontFamily: "'Playfair Display', serif",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          Size Guide

          <IconButton onClick={() => setSizeGuideOpen(false)}>
            <CloseRoundedIcon />
          </IconButton>
        </DialogTitle>

        <DialogContent>
          <Typography sx={{ mb: 2, fontSize: 13, color: "#81766f" }}>
            Please use this general size guide as a starting point.
          </Typography>

          <Box sx={{ overflowX: "auto" }}>
            <Box
              component="table"
              sx={{
                width: "100%",
                borderCollapse: "collapse",
                textAlign: "center",
                "& th, & td": {
                  borderBottom: "1px solid #e8e2dc",
                  padding: "13px 8px",
                  fontSize: 12,
                },
                "& th": {
                  background: "#f6f2ee",
                  fontWeight: 700,
                },
              }}
            >
              <thead>
                <tr>
                  <th>Size</th>
                  <th>XS</th>
                  <th>S</th>
                  <th>M</th>
                  <th>L</th>
                </tr>
              </thead>

              <tbody>
                <tr>
                  <td>Size</td>
                  <td>XS</td>
                  <td>S</td>
                  <td>M</td>
                  <td>L</td>
                </tr>
              </tbody>
            </Box>
          </Box>
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default ProductDetails;
