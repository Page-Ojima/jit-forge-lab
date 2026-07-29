import type { Target } from "./types";

export const TARGETS: Target[] = [
  {
    id: "finance-exports",
    kind: "s3",
    label: "Finance exports",
    resourceArn: "arn:aws:s3:::jit-lab-finance-exports",
    classification: "confidential",
    actions: ["s3:GetObject", "s3:ListBucket", "s3:PutObject"],
  },
  {
    id: "payments-api-key",
    kind: "secretsmanager",
    label: "Payments API key",
    resourceArn:
      "arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/payments/api-key",
    classification: "restricted",
    actions: ["secretsmanager:GetSecretValue", "secretsmanager:PutSecretValue"],
  },
];

export function getTarget(id: string) {
  return TARGETS.find((target) => target.id === id);
}
