import React from "react";
import Navbar from "./Navbar";
import Footer from "./Footer";

const DashboardLayout = ({ children }) => {
  return (
    <div className="flex min-h-screen flex-col bg-transparent">
      <Navbar />
      <main className="page-shell flex-1 pb-16 pt-6 sm:pt-8">{children}</main>
      <Footer />
    </div>
  );
};

export default DashboardLayout;
