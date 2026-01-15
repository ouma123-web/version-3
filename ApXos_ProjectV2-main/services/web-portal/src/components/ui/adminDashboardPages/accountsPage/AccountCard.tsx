import React from "react";
import { User, Mail, Calendar, Shield, UserCheck, Cpu } from "lucide-react";
import { BackendUser } from "../../../../types/user.types";

interface AccountCardProps {
  user: BackendUser;
}

const AccountCard: React.FC<AccountCardProps> = ({ user }) => {
  const getUserTypeIcon = (userType: string) => {
    switch (userType) {
      case "admin":
        return <Shield className="w-4 h-4" />;
      case "provider":
        return <Cpu className="w-4 h-4" />;
      case "consumer":
        return <UserCheck className="w-4 h-4" />;
      default:
        return <User className="w-4 h-4" />;
    }
  };

  const getUserTypeColor = (userType: string) => {
    switch (userType) {
      case "admin":
        return "text-red-400 bg-red-400/10 border-red-400/20";
      case "provider":
        return "text-blue-400 bg-blue-400/10 border-blue-400/20";
      case "consumer":
        return "text-green-400 bg-green-400/10 border-green-400/20";
      default:
        return "text-gray-400 bg-gray-400/10 border-gray-400/20";
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  return (
    <div className="bg-card border border-border rounded-lg p-6 hover:border-border/80 transition-colors">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
            <User className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">
              {user.first_name} {user.last_name}
            </h3>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
          </div>
        </div>
        <div
          className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium border ${getUserTypeColor(
            user.user_type
          )}`}
        >
          {getUserTypeIcon(user.user_type)}
          <span className="ml-1 capitalize">{user.user_type}</span>
        </div>
      </div>

      {/* Main Content */}
      <div className="space-y-3">
        {/* Email */}
        <div className="flex items-center space-x-2">
          <Mail className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">{user.email}</span>
        </div>

        {/* Created Date */}
        <div className="flex items-center space-x-2">
          <Calendar className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">
            Created {formatDate(user.created_at)}
          </span>
        </div>
      </div>
    </div>
  );
};

export default AccountCard;
