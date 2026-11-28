import prisma from '../config/db.js';
import { serializeGroup } from '../utils/serializers.js';

const userSelect = { id: true, name: true, email: true };
const groupInclude = {
  createdBy: { select: userSelect },
  members: { include: { user: { select: userSelect } } },
};
const createGroupInclude = {
  createdBy: true,
  members: { include: { user: true } },
};

export async function listGroups(req, res) {
  const groups = await prisma.group.findMany({
    where: { members: { some: { userId: req.user.id } } },
    include: groupInclude,
    orderBy: { updatedAt: 'desc' },
  });
  res.json({ groups: groups.map(serializeGroup) });
}

export async function getGroup(req, res) {
  res.json({ group: serializeGroup(req.group) });
}

export async function createGroup(req, res) {
  const name = String(req.body.name || '').trim();
  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ message: 'Group name must be between 2 and 100 characters.' });
  }
  const group = await prisma.group.create({
    data: {
      name,
      createdById: req.user.id,
      members: { create: { userId: req.user.id } },
    },
    include: createGroupInclude,
  });
  res.status(201).json({ group: serializeGroup(group) });
}

export async function deleteGroup(req, res) {
  if (req.group.createdById !== req.user.id) {
    return res.status(403).json({ message: 'Only the group creator can delete this group.' });
  }
  await prisma.group.delete({ where: { id: req.group.id } });
  res.json({ message: 'Group deleted.' });
}

export async function addMember(req, res) {
  const email = String(req.body.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ message: 'Enter a valid email address.' });
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) return res.status(404).json({ message: 'No registered user found with that email.' });
  if (req.group.members.some((member) => member.userId === user.id)) {
    return res.status(409).json({ message: 'That user is already in this group.' });
  }
  const group = await prisma.$transaction(async (transaction) => {
    await transaction.groupMember.create({
      data: { groupId: req.group.id, userId: user.id },
    });
    await transaction.group.update({
      where: { id: req.group.id },
      data: { updatedAt: new Date() },
    });
    return transaction.group.findUnique({
      where: { id: req.group.id },
      include: groupInclude,
    });
  });
  res.status(201).json({ group: serializeGroup(group) });
}
