import usePageTitle from '../hooks/usePageTitle';
import RequestsBoard from '../components/RequestsBoard';

export default function MyRequestsPage() {
  usePageTitle('My Requests');
  return <RequestsBoard key="outgoing" mode="outgoing" />;
}
