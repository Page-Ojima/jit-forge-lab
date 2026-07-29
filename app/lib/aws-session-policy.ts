import { getTarget } from "./targets.ts";

export type SessionPolicy = {
  Version: "2012-10-17";
  Statement: Array<{
    Sid: string;
    Effect: "Allow";
    Action: string[];
    Resource: string[];
  }>;
};

export function buildSessionPolicy(
  targetId: string,
  action: string,
): SessionPolicy {
  const target = getTarget(targetId);
  if (!target || !target.actions.includes(action)) {
    throw new Error("target/action pair is not allowlisted");
  }

  let resources: string[];
  if (target.kind === "s3" && action === "s3:ListBucket") {
    resources = [target.resourceArn];
  } else if (target.kind === "s3") {
    resources = [`${target.resourceArn}/*`];
  } else {
    resources = [target.resourceArn];
  }

  return {
    Version: "2012-10-17",
    Statement: [
      {
        Sid: "JitScopedAccess",
        Effect: "Allow",
        Action: [action],
        Resource: resources,
      },
    ],
  };
}
