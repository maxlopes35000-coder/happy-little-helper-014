export type ReleaseGateStatus = "pass" | "fail" | "blocked";

export type ReleaseGate = {
  name: string;
  status: ReleaseGateStatus;
  reason: string;
};

export function productionReleaseReady(gates: ReleaseGate[]): boolean {
  return gates.length > 0 && gates.every((gate) => gate.status === "pass");
}

export function summarizeReleaseGates(gates: ReleaseGate[]) {
  return {
    total: gates.length,
    passed: gates.filter((gate) => gate.status === "pass").length,
    failed: gates.filter((gate) => gate.status === "fail").length,
    blocked: gates.filter((gate) => gate.status === "blocked").length,
    ready: productionReleaseReady(gates),
  };
}
