import { Link } from "react-router-dom";
import "./Footer.css";

function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-main">

        {/* BRAND */}
        <div className="footer-brand">
          <Link to="/" className="footer-logo">
            THRIVA.
          </Link>

          <p className="footer-tagline">
            MOVE WITH CONFIDENCE.
          </p>

          <p className="footer-description">
            Thoughtfully designed activewear for every move.
            Discover comfort, confidence and your own style
            with THRIVA.
          </p>
        </div>

        {/* EXPLORE */}
        <div className="footer-column">
          <h3>EXPLORE</h3>
          <Link to="/">Homepage</Link>
          <Link to="/products">Shop All</Link>
          <Link to="/products?group=new">New Arrivals</Link>
          <Link to="/products?group=tops">Tops</Link>
          <Link to="/products?group=bottoms">Bottoms</Link>
        </div>

        {/* CUSTOMER CARE */}
        <div className="footer-column">
          <h3>MY ACCOUNT</h3>
          <Link to="/login">Sign In</Link>
          <Link to="/register">Create Account</Link>
          <Link to="/orders">My Orders</Link>
          <Link to="/carts">Shopping Bag</Link>
        </div>

        {/* BRAND MESSAGE */}
        <div className="footer-column footer-note">
          <h3>THE THRIVA MINDSET</h3>
          <p>
            Made for movement.
            Designed for confidence.
            Inspired by you.
          </p>

          <Link to="/products" className="footer-discover">
            DISCOVER THE COLLECTION →
          </Link>
        </div>

      </div>

      <div className="footer-bottom">
        <span>© 2026 THRIVA. ALL RIGHTS RESERVED.</span>
        <span>MOVE WITH CONFIDENCE.</span>
      </div>
    </footer>
  );
}

export default Footer;
