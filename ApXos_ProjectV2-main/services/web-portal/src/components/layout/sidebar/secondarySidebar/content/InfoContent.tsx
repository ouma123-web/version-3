import React from "react";

const InfoContent: React.FC = () => {
  return (
    <div className="p-4">
      <h2 className="text-lg font-semibold text-foreground mb-4">Info</h2>
      <div className="space-y-3">
        <div className="p-3 bg-muted rounded-lg">
          <h3 className="font-medium text-foreground">Help & Support</h3>
          <p className="text-sm text-muted-foreground">Get help and support</p>
        </div>
      </div>
    </div>
  );
};

export default InfoContent;
