import {
  Box,
  Container,
  Grid,
  Pagination,
  Typography,
  Select,
  MenuItem,
  TextField,
  Checkbox,
  FormControlLabel,
  Button,
} from "@mui/material";

import { useEffect, useMemo, useState } from "react";

import {
  productService,
  cartService,
  categoryService,
} from "../api/services";

import ProductCard from "../components/ProductCard";
import { useNavigate, useSearchParams } from "react-router-dom";

const PAGE_SIZE = 20;

// Kategori ID eşleştirmeleri
const TOP_CATEGORY_IDS = [3, 4, 5, 6];
const BOTTOM_CATEGORY_IDS = [1, 2, 7, 8];

// Veritabanındaki renk ID eşleştirmeleri
const COLOR_ID_MAP = {
  1: "White",
  2: "Gray",
  3: "Pink",
  4: "Purple",
  5: "Red",
  6: "Blue",
  7: "Yellow",
  8: "Brown",
  9: "Black",
};

const Products = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [categoryId, setCategoryId] = useState("");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [inStock, setInStock] = useState(false);
  const [cartItems, setCartItems] = useState([]);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const search = searchParams.get("search");
  const group = searchParams.get("group");

  const categoryParam = searchParams.get("categoryId") || "";
  const activityId = searchParams.get("activityId") || "";

  const colorId = searchParams.get("colorId");

  const selectedColor =
    searchParams.get("color") ||
    COLOR_ID_MAP[colorId] ||
    "";

  // Ürünleri getir
  const fetchProducts = async () => {
    try {
      // Best Sellers ürünlerini backend sıralamasıyla getir
      if (group === "bestsellers") {
        const res = await productService.getBestSellers(20);

        setProducts(Array.isArray(res.data) ? res.data : []);
        setTotalPages(1);

        return;
      }

      // Diğer ürün listeleri için filtreleri hazırla
      const filters = {
        categoryId: categoryParam || categoryId || undefined,
        name: search || undefined,
        minPrice: minPrice !== "" ? Number(minPrice) : undefined,
        maxPrice: maxPrice !== "" ? Number(maxPrice) : undefined,
        inStock: inStock ? true : undefined,
      };

      // Normal ürün listesini getir
      const res = await productService.getAllProducts(
        0,
        1000,
        filters
      );

      const data = res.data;

      setProducts(
        Array.isArray(data) ? data : data?.content || []
      );

      setTotalPages(data?.totalPages || 1);

    } catch (error) {
      console.error("Ürünler yüklenirken hata oluştu:", error);
      setProducts([]);
      setTotalPages(1);
    }
  };

  // Sepeti getir
  const fetchCarts = async () => {
    try {
      const res = await cartService.getCart();

      setCartItems(
        Array.isArray(res.data) ? res.data : []
      );
    } catch {
      setCartItems([]);
    }
  };

  // Kategorileri getir
  useEffect(() => {
    categoryService
      .getAllCategories()
      .then((res) =>
        setCategories(
          Array.isArray(res.data)
            ? res.data
            : res.data?.content || []
        )
      )
      .catch(() => setCategories([]));
  }, []);

  // Ürün ve sepet verilerini getir
  useEffect(() => {
    fetchProducts();
    fetchCarts();

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    group,
    search,
    categoryParam,
    minPrice,
    maxPrice,
    inStock,
  ]);

  // URL'deki grup veya kategori değiştiğinde ilk sayfaya dön
  useEffect(() => {
    setCategoryId(categoryParam);
    setPage(1);
  }, [group, categoryParam, activityId, selectedColor]);

  // Grup ve kategori filtrelerini uygula
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Üst giyim ürünlerini filtrele
    if (group === "tops") {
      result = result.filter((product) =>
        TOP_CATEGORY_IDS.includes(Number(product.categoryId))
      );
    }

    // Alt giyim ürünlerini filtrele
    if (group === "bottoms") {
      result = result.filter((product) =>
        BOTTOM_CATEGORY_IDS.includes(Number(product.categoryId))
      );
    }

    // Yeni gelen ürünleri ID'ye göre sırala
    if (group === "new") {
      result.sort((a, b) => Number(b.id) - Number(a.id));
    }

    // Kategori filtresi
    if (categoryId) {
      result = result.filter(
        (product) =>
          Number(product.categoryId) === Number(categoryId)
      );
    }

    // Aktivite filtresi
    if (activityId) {
      result = result.filter((product) =>
        (product.activityIds || []).some(
          (id) => Number(id) === Number(activityId)
        )
      );
    }

    // Renk filtresi
    if (selectedColor) {
      result = result.filter((product) =>
        (product.colors || []).some(
          (color) =>
            color.toLowerCase() === selectedColor.toLowerCase()
        )
      );
    }

    // Minimum fiyat filtresi
    if (minPrice !== "") {
      result = result.filter(
        (product) => Number(product.price) >= Number(minPrice)
      );
    }

    // Maksimum fiyat filtresi
    if (maxPrice !== "") {
      result = result.filter(
        (product) => Number(product.price) <= Number(maxPrice)
      );
    }

    // Stok filtresi
    if (inStock) {
      result = result.filter(
        (product) => Number(product.stock) > 0
      );
    }

    return result;
  }, [
    products,
    group,
    categoryId,
    selectedColor,
    activityId,
    minPrice,
    maxPrice,
    inStock,
  ]);

  // Best Sellers ürünlerini renklerine göre çoğaltma
  // Diğer ürün listelerinde mevcut renk kartı sistemi korunur
  const allDisplayProducts =
    group === "bestsellers"
      ? filteredProducts.map((product) => ({
          ...product,
          displayColor: null,
        }))
      : filteredProducts.flatMap((product) => {
          const colors = product.colors || [];

          // Renk sayfasından geldiyse yalnızca seçilen rengi göster
          if (selectedColor) {
            const matchingColor = colors.find(
              (color) =>
                color.toLowerCase() === selectedColor.toLowerCase()
            );

            return matchingColor
              ? [{ ...product, displayColor: matchingColor }]
              : [];
          }

          // Rengi olmayan ürünleri tek kart olarak göster
          if (colors.length === 0) {
            return [{ ...product, displayColor: null }];
          }

          // Her rengi ayrı ürün kartı olarak göster
          return colors.map((color) => ({
            ...product,
            displayColor: color,
          }));
        });

  // Toplam ürün sayfasını hesapla
  const totalProductPages = Math.ceil(
    allDisplayProducts.length / PAGE_SIZE
  );

  // Mevcut sayfada gösterilecek ürünleri belirle
  const displayProducts = allDisplayProducts.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  // Sayfa başlığını belirle
  const getHeading = () => {
    if (group === "bestsellers") return "Best Sellers";

    if (selectedColor) {
      return `${selectedColor} Collection`;
    }

    if (search) return `Results for "${search}"`;
    if (activityId === "1") return "Training Collection";
    if (activityId === "2") return "Yoga / Pilates Collection";
    if (group === "new") return "New Arrivals";
    if (group === "tops") return "Tops";
    if (group === "bottoms") return "Bottoms";

    return "Shop all";
  };

  // Filtreleri sıfırla
  const resetFilters = () => {
    setCategoryId("");
    setMinPrice("");
    setMaxPrice("");
    setInStock(false);
    setPage(1);

    navigate("/products");
  };

  return (
    <Box className="store-page">

      {/* MAĞAZA GİRİŞ ALANI */}
      <Box className="store-intro">
        <Container maxWidth="xl">
          <Typography className="eyebrow">
            MOVE WITH CONFIDENCE
          </Typography>

          <Typography
            component="h1"
            className="store-title"
          >
            The active edit
          </Typography>

          <Typography className="store-subtitle">
            Thoughtfully designed essentials for every move.
          </Typography>
        </Container>
      </Box>

      <Container maxWidth="xl" sx={{ py: { xs: 3, md: 5 } }}>

        {/* ÜRÜN LİSTESİ BAŞLIĞI */}
        <Box className="catalog-heading">
          <Box>
            <Typography className="eyebrow">
              THE COLLECTION
            </Typography>

            <Typography
              component="h2"
              className="catalog-title"
            >
              {getHeading()}
            </Typography>

            <Typography className="catalog-count">
              {allDisplayProducts.length} products found
            </Typography>
          </Box>

          <Button
            className="clear-filters"
            onClick={resetFilters}
          >
            Clear filters
          </Button>
        </Box>

        {/* FİLTRE ALANI */}
        <Box className="filter-bar">

          <Select
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(1);
            }}
            displayEmpty
            size="small"
            className="store-select"
          >
            <MenuItem value="">
              All categories
            </MenuItem>

            {categories.map((category) => (
              <MenuItem
                key={category.id}
                value={String(category.id)}
              >
                {category.name}
              </MenuItem>
            ))}
          </Select>

          <TextField
            placeholder="Min. price (₺)"
            type="number"
            size="small"
            value={minPrice}
            onChange={(e) => {
              setMinPrice(e.target.value);
              setPage(1);
            }}
            className="store-price"
          />

          <TextField
            placeholder="Max. price (₺)"
            type="number"
            size="small"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              setPage(1);
            }}
            className="store-price"
          />

          <FormControlLabel
            control={
              <Checkbox
                checked={inStock}
                onChange={(e) => {
                  setInStock(e.target.checked);
                  setPage(1);
                }}
              />
            }
            label="In stock only"
            className="stock-filter"
          />

        </Box>

        {/* ÜRÜN KARTLARI */}
        {displayProducts.length === 0 ? (

          <Box className="empty-state">
            <Typography component="h3">
              No products found
            </Typography>

            <Typography>
              Try changing your filters or search term.
            </Typography>

            <Button onClick={resetFilters}>
              Show all products
            </Button>
          </Box>

        ) : (

          <Grid
            container
            spacing={{ xs: 2, md: 3 }}
          >
            {displayProducts.map((product) => (
              <Grid
                key={`${product.id}-${product.displayColor || "default"}`}
                size={{ xs: 6, sm: 6, md: 4, lg: 3 }}
              >
                <ProductCard
                  product={product}
                  displayColor={product.displayColor}
                  cartItems={cartItems}
                  refreshCart={fetchCarts}
                  refreshProducts={fetchProducts}
                />
              </Grid>
            ))}
          </Grid>

        )}

        {/* SAYFALAMA */}
        {totalProductPages > 1 && (
          <Pagination
            count={totalProductPages}
            page={page}
            onChange={(_, value) => setPage(value)}
            className="store-pagination"
          />
        )}

      </Container>
    </Box>
  );
};

export default Products;
