import { notFound } from "next/navigation";
import { db } from "@/db";
import { problems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ProblemEditClient } from "./problem-edit-client";

interface PageProps {
	params: Promise<{ id: string }>;
}

export default async function ProblemEditPage({ params }: PageProps) {
	const { id } = await params;

	const problem = await db.query.problems.findFirst({
		where: eq(problems.id, id),
	});

	if (!problem) {
		notFound();
	}

	return <ProblemEditClient problem={problem} />;
}
