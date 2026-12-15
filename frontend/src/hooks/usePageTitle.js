import { useEffect } from 'react';

export default function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} | ShareHub` : "ShareHub | Borrow it. Don't buy it.";
  }, [title]);
}
