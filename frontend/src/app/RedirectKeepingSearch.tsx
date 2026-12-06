import { Navigate, useLocation } from 'react-router-dom';

interface RedirectKeepingSearchProps {
  to: string;
}

// Spec 078: an old address lands on its new place with the same options.
export function RedirectKeepingSearch({ to }: RedirectKeepingSearchProps) {
  const { search, hash } = useLocation();
  const [path, fixed = ''] = to.split('?');
  const params = new URLSearchParams(fixed);
  new URLSearchParams(search).forEach((value, key) => params.set(key, value));
  const query = params.toString();
  return <Navigate to={`${path}${query ? `?${query}` : ''}${hash}`} replace />;
}
