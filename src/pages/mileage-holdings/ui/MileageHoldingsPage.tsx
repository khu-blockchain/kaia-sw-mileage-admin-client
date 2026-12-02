import { PageBoundary } from "@widgets/page-boundary";
import { PageLayout } from "@widgets/page-layout";

import MileageHoldingsContent from "./MileageHoldingsContent";

export default function MileageHoldingsPage() {
	return (
		<PageBoundary>
			<PageLayout
				index="마일리지 보유 현황"
				title="학생별 마일리지 보유 현황"
				description={
					"활성화된 마일리지 토큰 기준으로 학생들이 현재 보유한 마일리지입니다.\n블록체인에서 직접 조회하며, 학생 수가 많으면 불러오는 데 시간이 걸릴 수 있습니다."
				}
			>
				<MileageHoldingsContent />
			</PageLayout>
		</PageBoundary>
	);
}
