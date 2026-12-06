import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";

const PageHeader = ({ title, description, breadcrumb, action }) => {
  return (
    <div className="mb-8">
      {breadcrumb && (
        <nav className="flex items-center gap-2 text-xs text-text-secondary mb-3">
          <Link to="/admin" className="hover:text-forest transition-colors">
            Dashboard
          </Link>
          {breadcrumb.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <ChevronRight className="w-3 h-3" />
              {item.link ? (
                <Link
                  to={item.link}
                  className="hover:text-forest transition-colors"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="text-text-primary font-medium">
                  {item.label}
                </span>
              )}
            </div>
          ))}
        </nav>
      )}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-text-primary mb-1">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-text-secondary">{description}</p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
    </div>
  );
};

export default PageHeader;
