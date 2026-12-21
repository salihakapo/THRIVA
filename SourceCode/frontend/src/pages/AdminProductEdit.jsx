
import {
  Container,
  TextField,
  Button,
  Box,
  Typography,
  Grid,
  Select,
  MenuItem,
  FormControl,
  CircularProgress,
  Paper,
  Stack,
  Divider,
  InputAdornment,
  IconButton,
  Chip,
  Checkbox,
  ListItemText,
  FormHelperText,
} from "@mui/material";

import { useState, useEffect, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";

import {
  productService,
  categoryService,
  colorService,
  activityService,
} from "../api/services";

import { isAdmin } from "../utils/authUtils";

import ArrowBackRoundedIcon from "@mui/icons-material/ArrowBackRounded";
import AttachMoneyRoundedIcon from "@mui/icons-material/AttachMoneyRounded";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";

// Ürün beden seçenekleri
const SIZE_OPTIONS = ["XS", "S", "M", "L"];

const toTitleCase = (str = "") =>
  str
    .toLowerCase()
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");

const AdminProductEdit = () => {
  const { productId } = useParams();
  const navigate = useNavigate();

  const isCreate = !productId;

  const [loading, setLoading] = useState(!isCreate);
  const [submitting, setSubmitting] = useState(false);

  const [categories, setCategories] = useState([]);
  const [colors, setColors] = useState([]);
  const [activities, setActivities] = useState([]);
  // Renk ve beden bazlı stok bilgileri
  const [variantStocks, setVariantStocks] = useState({});

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    price: "",
    stock: "",
    categoryId: "",
    imageUrls: "",
    colorIds: [],
    activityIds: [],
  });

  const [formMsg, setFormMsg] = useState({
    text: "",
    type: "",
  });

  const showMsg = (text, type = "info") => {
    setFormMsg({ text, type });
  };

  useEffect(() => {
    if (!isAdmin()) {
      navigate("/", { replace: true });
      return;
    }

    const loadData = async () => {
      try {
        setLoading(true);

        const [
          categoryRes,
          colorRes,
          activityRes,
        ] = await Promise.all([
          categoryService.getAllCategories(),
          colorService.getAllColors(),
          activityService.getAllActivities(),
        ]);

        setCategories(categoryRes.data || []);
        setColors(colorRes.data || []);
        setActivities(activityRes.data || []);

        if (!isCreate) {
          const productRes =
            await productService.getProductById(productId);

          const product = productRes.data;

          setFormData({
            name: product.name || "",
            description: product.description || "",
            price: product.price ?? "",
            stock: product.stock ?? "",

            categoryId: product.categoryId
              ? String(product.categoryId)
              : product.category?.id
                ? String(product.category.id)
                : "",

            imageUrls: product.imageUrls?.join("\n") || "",

            colorIds: (product.colorIds || []).map(String),

            activityIds: (product.activityIds || []).map(String),
          });

          const existingVariantStocks = {};

          (product.variants || []).forEach((variant) => {
            existingVariantStocks[`${variant.color}-${variant.size}`] =
              String(variant.stock);
          });

          setVariantStocks(existingVariantStocks);
        }
      } catch (error) {
        console.error("Form data loading error:", error);
        showMsg("Failed to load data", "error");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [productId, isCreate, navigate]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // Seçilen renk ve bedenin stok miktarını güncelle
  const handleVariantStockChange = (color, size, stock) => {

    const key = `${color}-${size}`;

    setVariantStocks((prev) => ({
      ...prev,
      [key]: stock,
    }));
  };

  const imageUrlCount = useMemo(() => {
    return formData.imageUrls
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean).length;
  }, [formData.imageUrls]);

  const totalVariantStock = formData.colorIds.reduce((total, colorId) => {
    const color = colors.find(
      (item) => String(item.id) === String(colorId)
    );

    const colorName = color?.name || String(colorId);

    return total + SIZE_OPTIONS.reduce((sizeTotal, size) => {
      const stock = Number(variantStocks[`${colorName}-${size}`] || 0);
      return sizeTotal + stock;
    }, 0);
  }, 0);

  const handleSubmit = async (event) => {
    event.preventDefault();

    setFormMsg({ text: "", type: "" });

    if (
      !formData.name.trim() ||
      formData.price === "" ||
      !formData.categoryId
    ) {
      showMsg("Please fill in all required fields.", "error");
      return;
    }

    const imageUrls = formData.imageUrls
      .split("\n")
      .map((url) => url.trim())
      .filter(Boolean);

    if (imageUrls.length === 0) {
      showMsg("Please enter at least one image URL.", "error");
      return;
    }

    try {
      setSubmitting(true);

      showMsg(
        isCreate ? "Creating product..." : "Updating product...",
        "info"
      );

      const variants = formData.colorIds.flatMap((colorId) => {
        const color = colors.find(
          (item) => String(item.id) === String(colorId)
        );

        const colorName = color?.name || String(colorId);

        return SIZE_OPTIONS.map((size) => ({
          color: colorName,
          size,
          stock: Number(variantStocks[`${colorName}-${size}`] ?? 0),
        }));
      });

      const totalStock = variants.reduce(
        (total, variant) => total + variant.stock,
        0
      );

      const submitData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        stock: totalStock,
        variants,
        categoryId: parseInt(formData.categoryId, 10),
        imageUrls,
        colorIds: formData.colorIds.map(Number),
        activityIds: formData.activityIds.map(Number),
      };

      if (isCreate) {
        await productService.createProduct(submitData);

        showMsg("Product created successfully!", "success");
      } else {
        await productService.updateProduct(productId, submitData);

        showMsg("Product updated successfully!", "success");
      }

      setTimeout(() => {
        navigate("/products");
      }, 1000);
    } catch (error) {
      console.error("Product save error:", error);

      showMsg(
        error.response?.data?.message ||
        "Failed to save product. Please try again.",
        "error"
      );
    } finally {
      setSubmitting(false);
    }
  };

  const getMsgColor = (type) => {
    if (type === "success") return "#2e7d32";
    if (type === "error") return "#d32f2f";
    return "#64748b";
  };

  if (loading) {
    return (
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          minHeight: "calc(100vh - 64px)",
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Container maxWidth="md" sx={{ py: { xs: 2.5, md: 4 } }}>
      <Paper
        elevation={0}
        sx={{
          borderRadius: 3,
          border: "1px solid rgba(0,0,0,0.08)",
          boxShadow: "0 14px 50px rgba(0,0,0,0.07)",
          overflow: "hidden",
        }}
      >
        {/* HEADER */}
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            gap={2}
          >
            <Stack direction="row" alignItems="center" gap={1.5}>
              <IconButton
                onClick={() => navigate("/products")}
                sx={{
                  borderRadius: 2,
                  border: "1px solid rgba(0,0,0,0.12)",
                  bgcolor: "rgba(0,0,0,0.02)",
                }}
              >
                <ArrowBackRoundedIcon />
              </IconButton>

              <Box>
                <Typography
                  variant="h5"
                  sx={{ fontWeight: 900, letterSpacing: -0.4 }}
                >
                  {isCreate ? "Create Product" : "Edit Product"}
                </Typography>

                <Typography
                  variant="body2"
                  sx={{ color: "text.secondary", mt: 0.25 }}
                >
                  {isCreate
                    ? "Add a new product to your store catalog"
                    : `Update product details (ID: ${productId})`}
                </Typography>
              </Box>
            </Stack>

            <Chip
              label={`${imageUrlCount} image URL${imageUrlCount === 1 ? "" : "s"}`}
              variant="outlined"
              sx={{
                borderRadius: 999,
                fontWeight: 800,
                bgcolor: "rgba(0,0,0,0.03)",
                borderColor: "rgba(0,0,0,0.12)",
              }}
            />
          </Stack>
        </Box>

        <Divider />

        {/* FORM */}
        <Box sx={{ p: { xs: 2, md: 3 } }}>
          <Box component="form" onSubmit={handleSubmit}>
            <Grid container spacing={2.5}>

              {/* PRODUCT NAME */}
              <Grid item xs={12}>
                <TextField
                  label="Product Name *"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  fullWidth
                  required
                  size="small"
                />
              </Grid>

              {/* DESCRIPTION */}
              <Grid item xs={12}>
                <TextField
                  label="Description"
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  fullWidth
                  multiline
                  rows={4}
                  size="small"
                />
              </Grid>

              {/* PRICE */}
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Price *"
                  name="price"
                  type="number"
                  inputProps={{ step: "0.01", min: 0 }}
                  value={formData.price}
                  onChange={handleChange}
                  fullWidth
                  required
                  size="small"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <AttachMoneyRoundedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              {/* STOCK */}
              <Grid item xs={12} sm={6}>
                <TextField
                  label="Total Stock (Automatic)"
                  type="number"
                  value={totalVariantStock}
                  fullWidth
                  size="small"
                  InputProps={{
                    readOnly: true,
                    startAdornment: (
                      <InputAdornment position="start">
                        <Inventory2OutlinedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                  helperText="Automatically calculated from color and size stocks"
                />
              </Grid>

              {/* CATEGORY */}
              <Grid item xs={12}>
                <FormControl fullWidth size="small" required>
                  <Select
                    name="categoryId"
                    value={formData.categoryId}
                    onChange={handleChange}
                    displayEmpty
                    sx={{
                      borderRadius: 2,
                      backgroundColor: "rgba(0,0,0,0.02)",
                      "& .MuiSelect-select": {
                        fontWeight: 700,
                        color: formData.categoryId
                          ? "inherit"
                          : "text.secondary",
                      },
                    }}
                    renderValue={(selected) => {
                      if (!selected) return "Select Category";

                      const category = categories.find(
                        (item) => String(item.id) === String(selected)
                      );

                      return category
                        ? toTitleCase(category.name)
                        : "Select Category";
                    }}
                  >
                    <MenuItem value="" disabled>
                      Select Category
                    </MenuItem>

                    {categories.map((category) => (
                      <MenuItem
                        key={category.id}
                        value={String(category.id)}
                      >
                        {toTitleCase(category.name)}
                      </MenuItem>
                    ))}
                  </Select>
                </FormControl>
              </Grid>

              {/* MULTIPLE COLOR SELECTION */}
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth size="small">
                  <Select
                    multiple
                    displayEmpty
                    name="colorIds"
                    value={formData.colorIds}
                    onChange={handleChange}
                    renderValue={(selected) => {
                      if (selected.length === 0) {
                        return "Select Colors";
                      }

                      return (
                        <Box
                          sx={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 0.5,
                          }}
                        >
                          {selected.map((id) => {
                            const color = colors.find(
                              (item) => String(item.id) === String(id)
                            );

                            return (
                              <Chip
                                key={id}
                                label={color?.name || id}
                                size="small"
                              />
                            );
                          })}
                        </Box>
                      );
                    }}
                    MenuProps={{
                      PaperProps: {
                        sx: {
                          maxHeight: 300,
                          borderRadius: 2,
                        },
                      },
                    }}
                  >
                    {colors.map((color) => (
                      <MenuItem
                        key={color.id}
                        value={String(color.id)}
                      >
                        <Checkbox
                          checked={formData.colorIds.includes(
                            String(color.id)
                          )}
                        />
                        <ListItemText
                          primary={toTitleCase(color.name)}
                        />
                      </MenuItem>
                    ))}
                  </Select>

                  <FormHelperText>
                    Select one or more product colors
                  </FormHelperText>
                </FormControl>
              </Grid>

              {/* MULTIPLE ACTIVITY SELECTION */}
              <Grid item xs={12} sm={6}>
                <FormControl fullWidth size="small">
                  <Select
                    multiple
                    displayEmpty
                    name="activityIds"
                    value={formData.activityIds}
                    onChange={handleChange}
                    renderValue={(selected) => {
                      if (selected.length === 0) {
                        return "Select Activities";
                      }

                      return (
                        <Box
                          sx={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: 0.5,
                          }}
                        >
                          {selected.map((id) => {
                            const activity = activities.find(
                              (item) => String(item.id) === String(id)
                            );

                            return (
                              <Chip
                                key={id}
                                label={activity?.name || id}
                                size="small"
                              />
                            );
                          })}
                        </Box>
                      );
                    }}
                    MenuProps={{
                      PaperProps: {
                        sx: {
                          maxHeight: 300,
                          borderRadius: 2,
                        },
                      },
                    }}
                  >
                    {activities.map((activity) => (
                      <MenuItem
                        key={activity.id}
                        value={String(activity.id)}
                      >
                        <Checkbox
                          checked={formData.activityIds.includes(
                            String(activity.id)
                          )}
                        />
                        <ListItemText
                          primary={activity.name}
                        />
                      </MenuItem>
                    ))}
                  </Select>

                  <FormHelperText>
                    Select one or more activities
                  </FormHelperText>
                </FormControl>
              </Grid>

              {/* VARIANT STOCKS */}
              <Grid item xs={12}>
                <Divider sx={{ my: 2 }} />

                <Typography variant="h6" fontWeight={900} mb={1}>
                  Variant Stock Management
                </Typography>

                <Typography variant="body2" color="text.secondary" mb={2}>
                  Enter stock quantities separately for each color and size.
                </Typography>

                {formData.colorIds.length === 0 ? (
                  <Typography color="text.secondary">
                    Please select product colors first.
                  </Typography>
                ) : (
                  formData.colorIds.map((colorId) => {
                    const color = colors.find(
                      (item) => String(item.id) === String(colorId)
                    );

                    return (
                      <Paper
                        key={colorId}
                        variant="outlined"
                        sx={{ p: 2, mb: 2, borderRadius: 2 }}
                      >
                        <Typography fontWeight={800} mb={2}>
                          {toTitleCase(color?.name || colorId)}
                        </Typography>

                        <Grid container spacing={2}>
                          {SIZE_OPTIONS.map((size) => {
                            const key = `${color?.name || colorId}-${size}`;

                            return (
                              <Grid item xs={6} sm={3} key={size}>
                                <TextField
                                  label={`${size} Stock`}
                                  type="number"
                                  size="small"
                                  fullWidth
                                  inputProps={{ min: 0, step: 1 }}
                                  value={variantStocks[key] ?? ""}
                                  onChange={(event) =>
                                    handleVariantStockChange(
                                      color?.name || colorId,
                                      size,
                                      event.target.value
                                    )
                                  }
                                />
                              </Grid>
                            );
                          })}
                        </Grid>
                      </Paper>
                    );
                  })
                )}
              </Grid>

              {/* IMAGE URLS */}
              <Grid item xs={12}>
                <TextField
                  label="Image URLs (one per line)"
                  name="imageUrls"
                  value={formData.imageUrls}
                  onChange={handleChange}
                  fullWidth
                  multiline
                  rows={5}
                  size="small"
                  required
                  placeholder={
                    "https://example.com/image1.jpg\nhttps://example.com/image2.jpg"
                  }
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <ImageOutlinedIcon fontSize="small" />
                      </InputAdornment>
                    ),
                  }}
                />
              </Grid>

              {/* BUTTONS */}
              <Grid item xs={12}>
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  gap={1.5}
                >
                  <Box sx={{ flex: 1 }}>
                    <Button
                      type="submit"
                      variant="contained"
                      disabled={submitting}
                      fullWidth
                      sx={{
                        borderRadius: 2,
                        fontWeight: 900,
                        py: 1.1,
                      }}
                    >
                      {submitting
                        ? "Saving..."
                        : isCreate
                          ? "Create Product"
                          : "Update Product"}
                    </Button>

                    {formMsg.text && (
                      <Typography
                        sx={{
                          mt: 1,
                          fontWeight: 800,
                          fontSize: "0.9rem",
                          color: getMsgColor(formMsg.type),
                        }}
                      >
                        {formMsg.text}
                      </Typography>
                    )}
                  </Box>

                  <Button
                    variant="outlined"
                    onClick={() => navigate("/products")}
                    disabled={submitting}
                    sx={{
                      flex: 1,
                      borderRadius: 2,
                      fontWeight: 900,
                      py: 1.1,
                    }}
                  >
                    Cancel
                  </Button>
                </Stack>
              </Grid>
            </Grid>
          </Box>
        </Box>
      </Paper>
    </Container>
  );
};

export default AdminProductEdit;
