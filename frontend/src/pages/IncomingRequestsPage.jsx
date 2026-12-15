import usePageTitle from '../hooks/usePageTitle';
import RequestsBoard from '../components/RequestsBoard';

export default function IncomingRequestsPage() {
  usePageTitle('Incoming Requests');
  return <RequestsBoard key="incoming" mode="incoming" />;
}
