'use client';
import { useEffect } from 'react';
import { useVisitorTracking } from '@/hooks/useVisitorTracking';
import { useAuth } from '@/context/AuthContext';

interface Props {
  page: string; // e.g. 'homepage', 'raffles', 'about'
}

export function PageTracker({ page }: Props) {
  const { user } = useAuth();
  const { track } = useVisitorTracking(user?.id);

  useEffect(() => {
    track('PAGE_VIEW', { metadata: { page } });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page]);

  return null; // renders nothing
}
