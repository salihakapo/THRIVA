
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMediaQuery, CircularProgress } from "@mui/material";

import { productService } from "../api/services";
import ProductCard from "../components/ProductCard";
import "./Home.css";

const slides = [
  {
    image: "/images/home/hero-1.jpeg",
    eyebrow: "THRIVA ACTIVEWEAR",
    title: "MOVE WITH CONFIDENCE.",
    description: "Designed to move. Made to empower.",
  },
  {
    image: "/images/home/hero-2.jpeg",
    eyebrow: "NEW COLLECTION",
    title: "YOUR MOVE. YOUR MOMENT.",
    description: "Discover your new everyday essentials.",
  },
  {
    image: "/images/home/hero-3.jpeg",
    eyebrow: "SCULPT YOUR STYLE",
    title: "FORM MEETS FUNCTION.",
    description: "Feel confident in every movement.",
  },
  {
    image: "/images/home/hero-4.jpeg",
    eyebrow: "EVERYDAY MOVEMENT",
    title: "MADE TO MOVE.",
    description: "Comfort and style in perfect balance.",
  },
  {
    image: "/images/home/hero-5.jpeg",
    eyebrow: "THRIVA ESSENTIALS",
    title: "FIND YOUR POWER.",
    description: "Explore the THRIVA collection.",
  },
];

const categories = [
  {
    title: "NEW ARRIVALS",
    image: "/images/categories/new-arrivals.jpeg",
    link: "/products?group=new",
  },
  {
    title: "SHOP ALL",
    image: "/images/categories/shop-all.jpeg",
    link: "/products",
  },
  {
    title: "TOPS",
    image: "/images/categories/tops.jpeg",
    link: "/products?group=tops",
  },
  {
    title: "BOTTOMS",
    image: "/images/categories/bottoms.jpeg",
    link: "/products?group=bottoms",
  },
];


const shopColors = [
  { name: "White", hex: "#F4F1EC" },
  { name: "Gray", hex: "#AAA9A5" },
  { name: "Pink", hex: "#D9A6B4" },
  { name: "Purple", hex: "#79627F" },
  { name: "Red", hex: "#A84245" },
  { name: "Blue", hex: "#718BA8" },
  { name: "Yellow", hex: "#D6B65F" },
  { name: "Brown", hex: "#80604E" },
  { name: "Black", hex: "#222222" },
];

function Home() {
  const [activeSlide, setActiveSlide] = useState(0);
  const [featuredProducts, setFeaturedProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [featuredPage, setFeaturedPage] = useState(0);

  const navigate = useNavigate();
  const isMobile = useMediaQuery("(max-width: 600px)");
  const productsPerPage = isMobile ? 2 : 4;
  const totalFeaturedPages = Math.ceil(
    featuredProducts.length / productsPerPage
  );

  const visibleProducts = featuredProducts.slice(
    featuredPage * productsPerPage,
    (featuredPage + 1) * productsPerPage
  );

  const nextSlide = () => {
    setActiveSlide((prev) => (prev + 1) % slides.length);
  };

  const prevSlide = () => {
    setActiveSlide((prev) => (prev - 1 + slides.length) % slides.length);
  };

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % slides.length);
    }, 5000);

    return () => clearInterval(timer);
  }, []);
  
useEffect(() => {
  const fetchBestSellers = async () => {
    try {
      const res = await productService.getBestSellers(8);
      setFeaturedProducts(res.data);
    } catch (error) {
      console.error("Could not load best seller products:", error);
      setFeaturedProducts([]);
    } finally {
      setLoadingProducts(false);
    }
  };

  fetchBestSellers();
}, []);

  useEffect(() => {
    setFeaturedPage(0);
  }, [isMobile]);

  return (
    <main className="home-page">
      {/* HERO SLIDER */}
      <section className="hero-slider">
        {slides.map((slide, index) => (
          <div
            key={index}
            className={`hero-slide hero-slide-${index + 1} ${
              activeSlide === index ? "active" : ""
            }`}
            style={{ backgroundImage: `url(${slide.image})` }}
          >
            <div className="hero-overlay"></div>

            <div className="hero-content">
              <span className="hero-eyebrow">{slide.eyebrow}</span>
              <h1>{slide.title}</h1>
              <p>{slide.description}</p>

              <button
                className="hero-button"
                onClick={() => navigate("/products")}
              >
                SHOP NOW
              </button>
            </div>
          </div>
        ))}

        <button
          className="hero-arrow hero-prev"
          onClick={prevSlide}
          aria-label="Previous slide"
        >
          &#10094;
        </button>

        <button
          className="hero-arrow hero-next"
          onClick={nextSlide}
          aria-label="Next slide"
        >
          &#10095;
        </button>

        <div className="hero-dots">
          {slides.map((_, index) => (
            <button
              key={index}
              className={`hero-dot ${
                activeSlide === index ? "active" : ""
              }`}
              onClick={() => setActiveSlide(index)}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>

        <div className="hero-counter">
          0{activeSlide + 1} <span>/ 05</span>
        </div>
      </section>

      {/* CATEGORY SECTION */}
      <section className="home-categories">
        {categories.map((category) => (
          <div
            className="home-category"
            key={category.title}
            onClick={() => navigate(category.link)}
          >
            <div className="home-category-image">
              <img src={category.image} alt={category.title} />
            </div>

            <h3>{category.title}</h3>
          </div>
        ))}
      </section>

      {/* PICKS FOR YOU */}
      <section className="home-best-sellers">
        <div className="home-section-heading">
          <div>
            <span className="home-section-eyebrow">THE THRIVA EDIT</span>
            <h2>PICKS FOR YOU</h2>
            <p>Thoughtfully selected pieces for your everyday movement.</p>
          </div>

          <button
            className="home-view-all"
            onClick={() => navigate("/products")}
          >
            VIEW ALL <span>→</span>
          </button>
        </div>

        {loadingProducts ? (
          <div className="home-products-loading">
            <CircularProgress size={28} />
          </div>
        ) : featuredProducts.length > 0 ? (
          <>
            <div className="home-products-grid">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  cartItems={[]}
                />
              ))}
            </div>

            {totalFeaturedPages > 1 && (
              <div className="featured-carousel-controls">
                <button
                  className="featured-arrow"
                  onClick={() =>
                    setFeaturedPage((page) =>
                      Math.max(0, page - 1)
                    )
                  }
                  disabled={featuredPage === 0}
                  aria-label="Previous products"
                >
                  &#10094;
                </button>

                <div className="featured-page-indicator">
                  {Array.from(
                    { length: totalFeaturedPages },
                    (_, index) => (
                      <button
                        key={index}
                        className={
                          featuredPage === index ? "active" : ""
                        }
                        onClick={() => setFeaturedPage(index)}
                        aria-label={`Go to product page ${index + 1}`}
                      />
                    )
                  )}
                </div>

                <button
                  className="featured-arrow"
                  onClick={() =>
                    setFeaturedPage((page) =>
                      Math.min(totalFeaturedPages - 1, page + 1)
                    )
                  }
                  disabled={featuredPage === totalFeaturedPages - 1}
                  aria-label="Next products"
                >
                  &#10095;
                </button>
              </div>
            )}
          </>
        ) : (
          <p className="home-products-empty">
            Products could not be loaded.
          </p>
        )}
      </section>

      {/* SHOP BY COLOR */}
      <section className="home-shop-colors">
        <div className="home-color-heading">
          <span className="home-section-eyebrow">FIND YOUR SHADE</span>
          <h2>SHOP BY COLOR</h2>
          <p>Find your favorite pieces in your favorite colors.</p>
        </div>

        <div className="home-color-grid">
          {shopColors.map((color) => (
            <button
              key={color.name}
              className="home-color-item"
              onClick={() =>
                navigate(
                  `/products?color=${encodeURIComponent(color.name)}`
                )
              }
            >
              <span
                className="home-color-swatch"
                style={{ backgroundColor: color.hex }}
              />

              <span className="home-color-name">{color.name}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}

export default Home;
