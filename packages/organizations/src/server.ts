import "server-only";
import { headers } from "next/headers";
import { auth } from "@saas/auth";
import { prisma } from "@saas/db";
import { createNotification } from "@saas/notifications";

export type OrgRole = "owner" | "admin" | "member";

const h = () => headers();

export async function listOrganizations() {
  return auth.api.listOrganizations({ headers: await h() });
}

export async function getActiveOrganization() {
  return auth.api.getFullOrganization({ headers: await h() });
}

export async function getOrganization(organizationId: string) {
  return auth.api.getFullOrganization({
    headers: await h(),
    query: { organizationId },
  });
}

export async function createOrganization(data: { name: string; slug: string }) {
  return auth.api.createOrganization({ headers: await h(), body: data });
}

export async function updateOrganization(organizationId: string, data: { name?: string }) {
  return auth.api.updateOrganization({
    headers: await h(),
    body: { organizationId, data },
  });
}

export async function deleteOrganization(organizationId: string) {
  return auth.api.deleteOrganization({ headers: await h(), body: { organizationId } });
}

export async function setActiveOrganization(organizationId: string) {
  return auth.api.setActiveOrganization({
    headers: await h(),
    body: { organizationId },
  });
}

export async function leaveOrganization(organizationId: string) {
  return auth.api.leaveOrganization({ headers: await h(), body: { organizationId } });
}

export async function listMembers(organizationId: string) {
  return auth.api.listMembers({ headers: await h(), query: { organizationId } });
}

export async function updateMemberRole(organizationId: string, memberId: string, role: OrgRole) {
  return auth.api.updateMemberRole({
    headers: await h(),
    body: { organizationId, memberId, role },
  });
}

export async function removeMember(organizationId: string, memberIdOrEmail: string) {
  return auth.api.removeMember({
    headers: await h(),
    body: { organizationId, memberIdOrEmail },
  });
}

export async function inviteMember(organizationId: string, email: string, role: OrgRole) {
  return auth.api.createInvitation({
    headers: await h(),
    body: { organizationId, email, role },
  });
}

export async function listInvitations(organizationId: string) {
  return auth.api.listInvitations({ headers: await h(), query: { organizationId } });
}

export async function listUserInvitations() {
  return auth.api.listUserInvitations({ headers: await h() });
}

export async function acceptInvitation(invitationId: string) {
  return auth.api.acceptInvitation({
    headers: await h(),
    body: { invitationId },
  });
}

export async function rejectInvitation(invitationId: string) {
  return auth.api.rejectInvitation({
    headers: await h(),
    body: { invitationId },
  });
}

export async function cancelInvitation(invitationId: string) {
  return auth.api.cancelInvitation({
    headers: await h(),
    body: { invitationId },
  });
}

export async function notifyMember(
  userId: string,
  data: { title: string; body: string; href: string },
) {
  await createNotification({ userId, type: "team", ...data });
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } });
}
