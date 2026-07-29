import assert from "node:assert/strict";
import test from "node:test";
import { buildSessionPolicy } from "../app/lib/aws-session-policy.ts";

test("scopes object reads to objects in one bucket", () => {
  const policy = buildSessionPolicy("finance-exports", "s3:GetObject");
  assert.deepEqual(policy.Statement[0].Action, ["s3:GetObject"]);
  assert.deepEqual(policy.Statement[0].Resource, [
    "arn:aws:s3:::jit-lab-finance-exports/*",
  ]);
  assert.ok(!JSON.stringify(policy).includes('"*"'));
});

test("scopes bucket listing to the bucket ARN", () => {
  const policy = buildSessionPolicy("finance-exports", "s3:ListBucket");
  assert.deepEqual(policy.Statement[0].Resource, [
    "arn:aws:s3:::jit-lab-finance-exports",
  ]);
});

test("scopes a secret read to exactly one secret ARN", () => {
  const policy = buildSessionPolicy(
    "payments-api-key",
    "secretsmanager:GetSecretValue",
  );
  assert.deepEqual(policy.Statement[0].Resource, [
    "arn:aws:secretsmanager:us-east-1:111122223333:secret:prod/payments/api-key",
  ]);
});

test("rejects a non-allowlisted action before STS", () => {
  assert.throws(
    () => buildSessionPolicy("finance-exports", "s3:DeleteBucket"),
    /not allowlisted/,
  );
});
