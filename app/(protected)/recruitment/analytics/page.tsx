import { AnalyticsClient } from "./analytics-client";
import { AdminHeader } from "@/components/admin-header";

export default function AnalyticsPage() {
	return (
		<>
			<AdminHeader
				breadcrumbs={[
					{ label: "採用テスト", href: "/recruitment" },
					{ label: "分析" },
				]}
			/>
			<div className="flex flex-1 flex-col gap-4 p-4 pt-0">
				<div className="flex items-center justify-between">
					<h1 className="text-2xl font-bold">分析</h1>
				</div>

				<AnalyticsClient />
			</div>
		</>
	);
}
