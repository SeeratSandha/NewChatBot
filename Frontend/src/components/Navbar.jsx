import React from "react";
import { Link, useLocation } from "react-router-dom";
import "../styles/Navbar.css";

const Navbar = ({ variant = "overlay" }) => {
  const { pathname } = useLocation();

  return (
    <nav className={`navbar navbar--${variant}`}>
      <div className="navbar-left">
        <span className="nav-title">I'm Nexi</span>
      </div>

      <ul className="nav-links">
        <li><Link to="/" className={pathname === "/" ? "active" : ""}>Home</Link></li>
        <li><Link to="/about" className={pathname === "/about" ? "active" : ""}>About</Link></li>
        <li><Link to="/contact" className={pathname === "/contact" ? "active" : ""}>Contact</Link></li>
      </ul>

      <div className="navbar-right">
        <Link to="/contact"><button>Contact</button></Link>
      </div>
    </nav>
  );
};

export default Navbar;
