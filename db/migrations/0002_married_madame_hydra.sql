CREATE INDEX "idx_activity_logs_candidate" ON "activity_logs" USING btree ("candidate_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_candidates_status" ON "candidates" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_submissions_candidate_problem" ON "submissions" USING btree ("candidate_id","problem_id");--> statement-breakpoint
CREATE INDEX "idx_test_cases_problem" ON "test_cases" USING btree ("problem_id","order_index");