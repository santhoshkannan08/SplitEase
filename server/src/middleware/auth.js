import jwt from 'jsonwebtoken';
import prisma from '../config/db.js';
import { validId } from '../utils/validation.js';

const userSelect = { id: true, name: true, email: true };

export async function protect(req, res, next) {
  const token = req.headers.authorization?.startsWith('Bearer ')
    ? req.headers.authorization.slice(7)
    : null;

  if (!token) return res.status(401).json({ message: 'Authentication required.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  }
  if (!validId(payload.sub)) return res.status(401).json({ message: 'Your session is invalid or has expired.' });
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: userSelect,
  });
  if (!user) return res.status(401).json({ message: 'Your account could not be found.' });
  req.user = user;
  next();
}

export async function requireGroupMember(req, res, next) {
  if (!validId(req.params.id)) return res.status(400).json({ message: 'Group id must be a valid UUID.' });
  const group = await prisma.group.findUnique({
    where: { id: req.params.id },
    include: {
      createdBy: { select: userSelect },
      members: { include: { user: { select: userSelect } } },
    },
  });
  if (!group) return res.status(404).json({ message: 'Group not found.' });
  if (!group.members.some((member) => member.userId === req.user.id)) {
    return res.status(403).json({ message: 'You are not a member of this group.' });
  }
  req.group = group;
  next();
}
