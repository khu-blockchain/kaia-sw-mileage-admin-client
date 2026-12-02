import type { ColumnDef } from "@tanstack/react-table";

import { sliceWalletAddress } from "@shared/lib/web3";

export type MileageHolderColumns = {
	rank: number;
	studentId: string | null;
	studentName: string;
	department: string;
	walletAddress: string;
	balance: string;
};

export const columns: ColumnDef<MileageHolderColumns>[] = [
	{
		header: "순위",
		accessorKey: "rank",
	},
	{
		header: "학번",
		accessorKey: "studentId",
		cell: ({ row }) => row.original.studentId ?? "-",
	},
	{
		header: "이름",
		accessorKey: "studentName",
		cell: ({ row }) =>
			row.original.studentId ? (
				row.original.studentName
			) : (
				<span className="text-muted-foreground">미등록 주소</span>
			),
	},
	{
		header: "학과",
		accessorKey: "department",
	},
	{
		header: "지갑 주소",
		accessorKey: "walletAddress",
		cell: ({ row }) => (
			<span title={row.original.walletAddress}>
				{sliceWalletAddress(row.original.walletAddress, 6)}
			</span>
		),
	},
	{
		header: "보유 마일리지",
		accessorKey: "balance",
	},
];
