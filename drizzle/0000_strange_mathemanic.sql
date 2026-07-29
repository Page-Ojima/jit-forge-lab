CREATE TABLE `grants` (
	`id` text PRIMARY KEY NOT NULL,
	`requester_email` text NOT NULL,
	`target_id` text NOT NULL,
	`target_label` text NOT NULL,
	`action` text NOT NULL,
	`justification` text NOT NULL,
	`ticket_ref` text,
	`duration_minutes` integer NOT NULL,
	`requested_at` text NOT NULL,
	`expires_at` text NOT NULL,
	`status` text NOT NULL,
	`risk` text NOT NULL,
	`revoked_at` text,
	`revocation_reason` text
);
