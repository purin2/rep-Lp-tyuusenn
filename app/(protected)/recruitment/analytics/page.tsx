import { AnalyticsClient } from "./analytics-client";

export default function AnalyticsPage() {
	return (
		<div className="flex flex-1 flex-col gap-4 p-4">
			<div className="flex items-center justify-between">
				<h1 className="text-2xl font-bold">分析</h1>
			</div>

			<AnalyticsClient />
		</div>
	);
}
