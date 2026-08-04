// Header.jsx
import React from "react";
import { FaPassport } from "react-icons/fa";//Importing a passport icon from the react-icons library
import "./Header.css";

export default function Header() {//Functional Component


  return (
    <header className="ep-header">
      <div
        className="ep-header-left"
      >
        <FaPassport className="ep-logo" />
        <span className="ep-header-text">e-passport</span>
      </div>
    </header>
  );
}
