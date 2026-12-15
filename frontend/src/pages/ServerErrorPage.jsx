import usePageTitle from '../hooks/usePageTitle';
import SystemPage from '../components/SystemPage';

export default function ServerErrorPage() {
  usePageTitle('Something went wrong');
  return (
    <SystemPage
      code="500"
      title="Something went wrong"
      message="Something went wrong on our side. Please try again in a moment. If it keeps happening, go back home and try again later."
      actionLabel="Go to Home"
      actionTo="/"
    />
  );
}
