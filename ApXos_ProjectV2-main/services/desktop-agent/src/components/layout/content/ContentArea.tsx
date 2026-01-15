import React from "react";

interface ContentAreaProps {
  children: React.ReactNode;
  className?: string;
}

const ContentArea: React.FC<ContentAreaProps> = ({
  children,
  className = "",
}) => {
  return (
    <div
      className={`fixed left-12 right-0 top-0 bottom-8 bg-white p-4 md:p-6 lg:p-8 overflow-y-auto smooth-scroll-container scroll-smooth ${className}`}
    >
      {children}
    </div>
  );
};

export default ContentArea;
