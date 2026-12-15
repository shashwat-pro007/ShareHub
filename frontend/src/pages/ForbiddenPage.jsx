import usePageTitle from '../hooks/usePageTitle';
import SystemPage from '../components/SystemPage';

export default function ForbiddenPage() {
  usePageTitle('Forbidden');
  return (
    <SystemPage
      code="403"
      title="Forbidden"
      message="You do not have permission to open this page. You can only view or change your own items and requests."
      actionLabel="Go to Home"
      actionTo="/"
    />
  );
}
