import { useCallback, useEffect, useState } from 'react';
import { useLiveQuery } from '@neon/realtime-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api.js';

function LiveSubscription({ sealedQuery, refreshQuery, onActivity }) {
  const { status, error, utils } = useLiveQuery(sealedQuery, { refreshQuery });

  useEffect(() => utils.onUpdate((update) => {
    if (update.type === 'rows' || update.type === 'changes') {
      onActivity().catch((refreshError) => toast.error(getErrorMessage(refreshError)));
    }
  }), [onActivity, utils]);

  if (status === 'error') {
    return <p role="status" className="text-xs text-rose-600">Live updates stopped: {error.message}</p>;
  }
  if (status === 'stale') {
    return <p role="status" className="text-xs text-muted">Reconnecting to live updates…</p>;
  }
  return <p role="status" className="text-xs text-muted">Live updates {status === 'live' ? 'connected' : 'connecting…'}</p>;
}

export default function LiveGroupActivity({ groupId, onActivity }) {
  const [sealedQuery, setSealedQuery] = useState(null);
  const [queryError, setQueryError] = useState('');

  const refreshQuery = useCallback(async () => {
    try {
      const { data } = await api.get(`/groups/${groupId}/expenses/live`);
      return data.sealedQuery;
    } catch (error) {
      if (error.response?.status === 401 || error.response?.status === 403) {
        setSealedQuery(null);
        setQueryError(getErrorMessage(error));
      }
      throw error;
    }
  }, [groupId]);

  useEffect(() => {
    let active = true;
    setSealedQuery(null);
    setQueryError('');
    refreshQuery()
      .then((query) => {
        if (active) setSealedQuery(query);
      })
      .catch((error) => {
        if (active) setQueryError(getErrorMessage(error));
      });
    return () => { active = false; };
  }, [refreshQuery]);

  if (queryError) {
    return <p role="status" className="text-xs text-rose-600">Live updates unavailable: {queryError}</p>;
  }
  if (!sealedQuery) {
    return <p role="status" className="text-xs text-muted">Connecting to live updates…</p>;
  }
  return <LiveSubscription sealedQuery={sealedQuery} refreshQuery={refreshQuery} onActivity={onActivity} />;
}
