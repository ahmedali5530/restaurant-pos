import {useTranslation} from "react-i18next";
import {cn} from "@/lib/utils.ts";

interface PageLoaderProps {
  message?: string;
  fill?: 'screen' | 'content';
}

export const PageLoader = ({message, fill = 'screen'}: PageLoaderProps) => {
  const {t} = useTranslation('common');

  return (
    <div className={cn(
      "flex items-center justify-center bg-surface",
      fill === 'content' ? "h-full min-h-full" : "min-h-screen",
    )}>
      <div className="text-center">
        <div className="mx-auto mb-4 h-12 w-12 animate-spin rounded-full border-4 border-border border-t-primary-600"/>
        <p className="text-muted">{message ?? t('database.connecting')}</p>
      </div>
    </div>
  );
};
