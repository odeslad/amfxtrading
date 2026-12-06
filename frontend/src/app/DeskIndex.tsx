import { Navigate } from 'react-router-dom';
import { useMediaQuery } from '../lib/useMediaQuery';

// Spec 078: on a computer Desk opens Watchlist; on a phone it shows its list.
export function DeskIndex() {
  const phone = useMediaQuery('(max-width: 768px)');
  return phone ? null : <Navigate to="/desk/watchlist" replace />;
}
