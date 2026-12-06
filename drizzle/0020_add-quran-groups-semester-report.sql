CREATE TABLE "quran_group" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"mentor_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "quran_group_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "quran_group_member" (
	"student_id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tahsin_semester_report" (
	"id" text PRIMARY KEY NOT NULL,
	"student_id" text NOT NULL,
	"group_id" text NOT NULL,
	"mentor_id" text NOT NULL,
	"academic_year" integer NOT NULL,
	"semester" integer NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "tahsin_tahfidz_report" DROP CONSTRAINT "tahsin_tahfidz_report_class_id_class_group_id_fk";
--> statement-breakpoint
ALTER TABLE "tahsin_tahfidz_report" ALTER COLUMN "class_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "tahsin_tahfidz_report" ADD COLUMN "group_id" text;--> statement-breakpoint
ALTER TABLE "quran_group" ADD CONSTRAINT "quran_group_mentor_id_user_id_fk" FOREIGN KEY ("mentor_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quran_group_member" ADD CONSTRAINT "quran_group_member_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quran_group_member" ADD CONSTRAINT "quran_group_member_group_id_quran_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."quran_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tahsin_semester_report" ADD CONSTRAINT "tahsin_semester_report_student_id_student_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."student"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tahsin_semester_report" ADD CONSTRAINT "tahsin_semester_report_group_id_quran_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."quran_group"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tahsin_semester_report" ADD CONSTRAINT "tahsin_semester_report_mentor_id_user_id_fk" FOREIGN KEY ("mentor_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "tahsin_semester_report_student_period_idx" ON "tahsin_semester_report" USING btree ("student_id","academic_year","semester");--> statement-breakpoint
ALTER TABLE "tahsin_tahfidz_report" ADD CONSTRAINT "tahsin_tahfidz_report_group_id_quran_group_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."quran_group"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tahsin_tahfidz_report" ADD CONSTRAINT "tahsin_tahfidz_report_class_id_class_group_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."class_group"("id") ON DELETE set null ON UPDATE no action;