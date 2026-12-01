CREATE TABLE "answers" (
	"question_id" text PRIMARY KEY NOT NULL,
	"short_answer" jsonb NOT NULL,
	"deep_answer" jsonb NOT NULL,
	"code_examples" jsonb NOT NULL,
	"compare_table" jsonb,
	"follow_ups" jsonb NOT NULL,
	"pitfalls" jsonb NOT NULL,
	"version_notes" jsonb NOT NULL,
	"references" jsonb NOT NULL,
	"review" jsonb NOT NULL,
	"generated_by" jsonb NOT NULL,
	"human_reviewed" boolean DEFAULT false NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diagrams" (
	"id" text PRIMARY KEY NOT NULL,
	"question_id" text NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"spec" jsonb NOT NULL,
	"layout" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "generation_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"question_id" text NOT NULL,
	"thread_id" text NOT NULL,
	"status" text NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"scores" jsonb,
	"errors" jsonb,
	"input_tokens" integer DEFAULT 0 NOT NULL,
	"output_tokens" integer DEFAULT 0 NOT NULL,
	"est_cost_usd" numeric(10, 6) DEFAULT '0' NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "questions" (
	"id" text PRIMARY KEY NOT NULL,
	"topic_id" text NOT NULL,
	"slug" text NOT NULL,
	"original_text" text NOT NULL,
	"question" text NOT NULL,
	"correction_note" text,
	"aliases" text[] DEFAULT '{}'::text[] NOT NULL,
	"level" text NOT NULL,
	"frequency" text NOT NULL,
	"from_real_interview" boolean DEFAULT false NOT NULL,
	"source_tags" text[] DEFAULT '{}'::text[] NOT NULL,
	"diagram_hints" text[] DEFAULT '{}'::text[] NOT NULL,
	"must_cover" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"content_hash" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"search_tsv" "tsvector"
);
--> statement-breakpoint
CREATE TABLE "topics" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"icon" text DEFAULT 'code-2' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "topics_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
ALTER TABLE "answers" ADD CONSTRAINT "answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagrams" ADD CONSTRAINT "diagrams_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "generation_runs" ADD CONSTRAINT "generation_runs_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "questions" ADD CONSTRAINT "questions_topic_id_topics_id_fk" FOREIGN KEY ("topic_id") REFERENCES "public"."topics"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "diagrams_question_idx" ON "diagrams" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "generation_runs_question_idx" ON "generation_runs" USING btree ("question_id");--> statement-breakpoint
CREATE INDEX "questions_topic_idx" ON "questions" USING btree ("topic_id");--> statement-breakpoint
CREATE INDEX "questions_status_idx" ON "questions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "questions_real_interview_idx" ON "questions" USING btree ("from_real_interview");--> statement-breakpoint
CREATE INDEX "questions_search_tsv_idx" ON "questions" USING gin ("search_tsv");