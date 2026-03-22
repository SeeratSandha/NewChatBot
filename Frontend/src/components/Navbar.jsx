import React from "react";
import "../styles/Navbar.css";

const Navbar = () => {
  return (
    <nav className="navbar">
      <div className="navbar-left">
        <img src="/logo.svg" alt="Logo" className="logo-image" />
        <span className="nav-title">I'm Nexi</span>
        <ul className="nav-links">
          <li><a href="#home">Home</a></li>
          <li><a href="#features">Features</a></li>
          <li><a href="#services">Services</a></li>
          <li><a href="#socials">Socials</a></li>
          <li><a href="#faqs">FAQ's</a></li>
        </ul>
      </div>

      <div className="navbar-right">
        <button>Contact</button>
      </div>
    </nav>
  );
};

export default Navbar;