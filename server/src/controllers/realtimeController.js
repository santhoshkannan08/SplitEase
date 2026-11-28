import { groupActivityQuery, realtime } from '../config/realtime.js';

export async function sealGroupActivity(req, res) {
  const sealedQuery = await realtime.seal({
    query: groupActivityQuery(req.group.id, req.user.id),
  });
  res.json({ sealedQuery });
}
