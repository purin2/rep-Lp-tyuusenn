import { notFound } from "next/navigation";
import { db } from "@/db";
import { problems } from "@/db/schema";
import { eq } from "drizzle-orm";
import { ProblemEditClient } from "./problem-edit-client";
import { AdminHeader } from "@/components/admin-header";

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

	return (
		<>
			<AdminHeader
				breadcrumbs={[
					{ label: "採用テスト", href: "/recruitment" },
					{ label: "問題管理", href: "/recruitment/problems" },
					{ label: `問題${problem.id}`, href: `/recruitment/problems/${problem.id}` },
					{ label: "編集" },
				]}
			/>
			<ProblemEditClient problem={problem} />
		</>
	);
}
