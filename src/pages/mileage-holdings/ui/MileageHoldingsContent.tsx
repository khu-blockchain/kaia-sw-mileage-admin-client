import type { Row } from "@tanstack/react-table";
import type { MileageHolderColumns } from "./columns";

import { useMemo } from "react";

import {
	getCoreRowModel,
	getPaginationRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { CircleAlert, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router";

import { cn } from "@shared/lib/style";
import {
	Alert,
	AlertDescription,
	AlertTitle,
	Button,
	DataTable,
} from "@shared/ui";

import { useMileageHoldings } from "../api";
import { columns } from "./columns";

const TABLE_PAGE_SIZE = 20;

const formatNumber = (value: bigint | number) =>
	value.toLocaleString("ko-KR", { maximumFractionDigits: 1 });

export default function MileageHoldingsContent() {
	const navigate = useNavigate();
	const { data, isFetching, refetch } = useMileageHoldings();
	const { blockNumber, token, totalSupply, holders, registeredStudentCount } =
		data;

	const transformedData = useMemo<MileageHolderColumns[]>(
		() =>
			holders.map((holder) => ({
				rank: holder.rank,
				studentId: holder.student?.student_id ?? null,
				studentName: holder.student?.name ?? "",
				department: holder.student?.department ?? "-",
				walletAddress: holder.account,
				balance: formatNumber(holder.balance),
			})),
		[holders],
	);

	const table = useReactTable({
		data: transformedData,
		columns,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		initialState: {
			pagination: { pageIndex: 0, pageSize: TABLE_PAGE_SIZE },
		},
	});

	const onRowClick = (row: Row<MileageHolderColumns>) => {
		if (row.original.studentId) {
			navigate(`/student/${row.original.studentId}`);
		}
	};

	const average = holders.length > 0 ? Number(totalSupply) / holders.length : 0;

	return (
		<div className="flex flex-col gap-4">
			<div className="flex flex-wrap items-center justify-between gap-2">
				<p className="text-sm text-muted-foreground">
					{token && `${token.name} (${token.symbol}) · `}블록 #
					{blockNumber.toString()} 기준
				</p>
				<Button
					variant="outline"
					size="sm"
					onClick={() => refetch()}
					disabled={isFetching}
				>
					<RefreshCw className={cn(isFetching && "animate-spin")} />
					{isFetching ? "불러오는 중..." : "새로고침"}
				</Button>
			</div>

			{!token ? (
				<NoActiveTokenAlert />
			) : (
				<>
					<div className="grid grid-cols-1 md:grid-cols-3 gap-4">
						<SummaryCard
							title="총 보유 마일리지"
							value={formatNumber(totalSupply)}
							description="전체 학생 보유량 합계"
						/>
						<SummaryCard
							title="보유 학생 수"
							value={`${formatNumber(holders.length)}명`}
							description={`가입 학생 ${formatNumber(registeredStudentCount)}명 중`}
						/>
						<SummaryCard
							title="1인 평균 보유량"
							value={formatNumber(average)}
							description="보유 학생 기준"
						/>
					</div>
					<DataTable table={table} onRowClick={onRowClick} />
				</>
			)}
		</div>
	);
}

function SummaryCard({
	title,
	value,
	description,
}: {
	title: string;
	value: string;
	description: string;
}) {
	return (
		<div className="bg-white rounded-md border p-4">
			<p className="text-sm text-gray-500">{title}</p>
			<p className="text-2xl font-bold text-gray-900">{value}</p>
			<p className="text-xs text-gray-400 mt-1">{description}</p>
		</div>
	);
}

function NoActiveTokenAlert() {
	return (
		<Alert>
			<CircleAlert className="h-4 w-4 color-body" />
			<AlertTitle>활성화된 마일리지 토큰이 없습니다.</AlertTitle>
			<AlertDescription>
				토큰 관리에서 마일리지 토큰을 활성화하면 보유 현황을 확인할 수 있습니다.
			</AlertDescription>
		</Alert>
	);
}
