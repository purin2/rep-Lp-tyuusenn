import { Suspense } from "react";
import { CandidatesClient } from "./candidates-client";
import { Skeleton } from "@/components/ui/skeleton";

export default function CandidatesPage() {
	return (
		<div className="flex flex-1 flex-col gap-4 p-4">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">候補者管理</h1>
			</div>
			<Suspense fallback={<CandidatesLoading />}>
				<CandidatesClient />
			</Suspense>
		</div>
	);
}

function CandidatesLoading() {
	return (
		<div className="space-y-4">
			<div className="flex gap-4">
				<Skeleton className="h-10 w-64" />
				<Skeleton className="h-10 w-32" />
				<Skeleton className="h-10 w-32 ml-auto" />
			</div>
			<Skeleton className="h-96" />
		</div>
	);
}
