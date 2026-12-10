CREATE TYPE "public"."folder_color" AS ENUM('indigo', 'amber', 'emerald', 'rose', 'sky', 'zinc');--> statement-breakpoint
CREATE TABLE "folder" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"color" "folder_color" DEFAULT 'indigo' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "conversation" ADD COLUMN "folder_id" uuid;--> statement-breakpoint
ALTER TABLE "document" ADD COLUMN "folder_id" uuid;--> statement-breakpoint
ALTER TABLE "message" ADD COLUMN "feedback" integer;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "answer_language" text DEFAULT 'auto' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "notify_ready" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "notify_quota" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "onboarded_at" timestamp;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "use_cases" jsonb;--> statement-breakpoint
ALTER TABLE "folder" ADD CONSTRAINT "folder_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "folder_user_idx" ON "folder" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "conversation" ADD CONSTRAINT "conversation_folder_id_folder_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folder"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_folder_id_folder_id_fk" FOREIGN KEY ("folder_id") REFERENCES "public"."folder"("id") ON DELETE set null ON UPDATE no action;