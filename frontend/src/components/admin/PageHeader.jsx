import { ChevronRight } from "lucide-react";
import { Link } from "react-router-dom";
import { useAppSettings } from "../../context/AppSettingsContext";
import { t } from "../../locales/translations";

const PageHeader = ({ title, description, breadcrumb, action }) => {
  const { language } = useAppSettings();

  return (
    <div className="mb-8">
      {breadcrumb && (
        <nav className="flex items-center gap-2 text-xs text-text-secondary dark:text-gray-400 mb-3 transition-colors duration-300">
          <Link
            to="/admin"
            className="hover:text-forest dark:hover:text-sand transition-colors duration-300"
          >
            {t("nav", "dashboard", language)}
          </Link>
          {breadcrumb.map((item, idx) => (
            <div key={idx} className="flex items-center gap-2">
              <ChevronRight className="w-3 h-3" />
              {item.link ? (
                <Link
                  to={item.link}
                  className="hover:text-forest dark:hover:text-sand transition-colors duration-300"
                >
                  {item.label}
                </Link>
              ) : (
                <span className="text-text-primary dark:text-gray-100 font-medium transition-colors duration-300">
                  {item.label}
                </span>
              )}
            </div>
          ))}
        </nav>
      )}
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-bold text-text-primary dark:text-gray-100 mb-1 transition-colors duration-300">
            {title}
          </h1>
          {description && (
            <p className="text-sm text-text-secondary dark:text-gray-400 transition-colors duration-300">
              {description}
            </p>
          )}
        </div>
        {action && <div>{action}</div>}
      </div>
    </div>
  );
};

export default PageHeader;
