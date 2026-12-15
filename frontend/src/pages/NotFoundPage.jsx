import usePageTitle from '../hooks/usePageTitle';
import SystemPage from '../components/SystemPage';

export default function NotFoundPage() {
  usePageTitle('Page not found');
  return (
    <SystemPage
      code="404"
      title="Page not found"
      message="The page you are looking for does not exist, or it has moved. Check the address, or head back home."
      actionLabel="Go to Home"
      actionTo="/"
    />
  );
}
