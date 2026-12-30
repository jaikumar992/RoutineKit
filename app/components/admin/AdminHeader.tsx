import type { ReactNode } from "react";
import { Database, Sparkles } from "lucide-react";

interface AdminHeaderProps {
  title: string;
  subtitle: string;
  isDemoMode?: boolean;
  actions?: ReactNode;
}

export function AdminHeader({
  title,
  subtitle,
  isDemoMode,
  actions,
}: AdminHeaderProps) {
  return (
    <div className="rk-admin-header">
      <div>
        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <h1 className="rk-admin-title">{title}</h1>
          {isDemoMode ? (
            <span className="rk-badge rk-badge-demo" title="Set DATABASE_URL to Neon PostgreSQL for persistent live data">
              <Sparkles size={12} /> Demo Data Mode
            </span>
          ) : (
            <span className="rk-badge rk-badge-published">
              <Database size={12} /> Neon PostgreSQL Live
            </span>
          )}
        </div>
        <p className="rk-admin-subtitle">{subtitle}</p>
      </div>
      {actions && (
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          {actions}
        </div>
      )}
    </div>
  );
}
