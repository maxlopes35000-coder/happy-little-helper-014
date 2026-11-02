import { describe, expect, it } from "vitest";
import { assignableRoles, buildInviteLink, canRemove, inviteState, teamErrorMessage, validateInvite } from "./team-roles";

describe("team roles", () => {
  it("only Owner and Admin manage the team", () => {
    expect(assignableRoles("Manager", "Viewer")).toEqual([]);
    expect(assignableRoles("Viewer", "Viewer")).toEqual([]);
  });
  it("Admin cannot give or touch the Owner role", () => {
    expect(assignableRoles("Admin", "Viewer")).not.toContain("Owner");
    expect(assignableRoles("Admin", "Owner")).toEqual([]);
    expect(assignableRoles("Owner", "Viewer")).toContain("Owner");
  });
  it("the last Owner can never be removed, not even by leaving", () => {
    expect(canRemove("Owner", "Owner", 1, true)).toBe(false);
    expect(canRemove("Owner", "Owner", 2, false)).toBe(true);
    expect(canRemove("Admin", "Owner", 2, false)).toBe(false);
  });
  it("invites never grant Owner and need a valid e-mail", () => {
    expect(validateInvite("a@b.com", "Owner")).toBeTruthy();
    expect(validateInvite("ab.com", "Viewer")).toBeTruthy();
    expect(validateInvite("a@b.com", "Viewer")).toBeNull();
  });
  it("invite state: accepted > cancelled > expired > pending", () => {
    const now = Date.parse("2026-11-02T00:00:00Z");
    expect(inviteState({ expires_at: "2026-11-01T00:00:00Z", accepted_at: null, revoked_at: null }, now)).toBe("expirado");
    expect(inviteState({ expires_at: "2026-11-09T00:00:00Z", accepted_at: null, revoked_at: null }, now)).toBe("pendente");
    expect(inviteState({ expires_at: "2026-11-01T00:00:00Z", accepted_at: "x", revoked_at: null }, now)).toBe("aceito");
  });
  it("builds the invite link on the same site", () => {
    expect(buildInviteLink("https://app.test", "abc")).toBe("https://app.test/convite?token=abc");
  });
  it("maps database refusals", () => {
    expect(teamErrorMessage({ message: "last_owner_required" })).toMatch(/pelo menos um Dono/);
    expect(teamErrorMessage({ message: "invite_email_mismatch" })).toMatch(/outro e-mail/);
  });
});
