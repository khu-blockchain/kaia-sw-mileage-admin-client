import type { Address } from "@kaiachain/viem-ext";

import { useMemo } from "react";

import { useSuspenseQuery } from "@tanstack/react-query";
import {
	functionalUpdate,
	getCoreRowModel,
	getPaginationRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { toast } from "sonner";

import {
	ContractEnum,
	STUDENT_MANAGER_CONTRACT_ADDRESS,
	useKaiaContract,
} from "@features/kaia";
import { walletLostQueries } from "@entities/wallet-lost";
import {
	parseToFormattedDate,
	useClampPage,
	useListSearchParams,
} from "@shared/lib";
import { DataTable } from "@/shared/ui";

import { useApproveWalletLost } from "../api";
import { createColumns } from "./columns";

const PAGE_SIZE = 10;
const FILTER_KEYS = [] as const;

const MileageRequestTable = () => {
	const { page, setPage } = useListSearchParams(FILTER_KEYS);
	const pagination = { pageIndex: page - 1, pageSize: PAGE_SIZE };

	const {
		data: { data, meta },
	} = useSuspenseQuery(
		walletLostQueries.getWalletLostList({
			page,
			limit: PAGE_SIZE,
		}),
	);

	const pageCount = Math.ceil((meta.total ?? 0) / PAGE_SIZE);
	useClampPage(page, pageCount, setPage);

	const { encodeAbi, requestSignTransaction } = useKaiaContract();

	const { mutateAsync } = useApproveWalletLost();

	const transformedData = useMemo(
		() =>
			data.map((walletLost) => ({
				id: walletLost.id,
				studentId: walletLost.student_id,
				studentName: walletLost.student_name,
				studentHash: walletLost.student_hash,
				status: walletLost.status,
				previousWalletAddress: walletLost.previous_wallet_address,
				requestWalletAddress: walletLost.request_wallet_address,
				createdAt: parseToFormattedDate(walletLost.created_at),
			})),
		[data],
	);

	const approveWalletLost = async (
		id: number,
		studentHash: string,
		targetAddress: Address,
	) => {
		const data = encodeAbi({
			method: "changeAccount",
			contractType: ContractEnum.STUDENT_MANAGER,
			args: [studentHash, targetAddress],
		});
		const rawTransaction = await requestSignTransaction({
			contractAddress: STUDENT_MANAGER_CONTRACT_ADDRESS,
			data,
		});
		toast.promise(mutateAsync({ id, rawTransaction }), {
			loading: "승인 중...",
			success: {
				message: "지갑 분실 처리가 완료되었습니다.",
				description: "블록체인에 반영되는데 시간이 소요될 수 있습니다.",
			},
			error: (error) => {
				return {
					message: "지갑 분실 처리에 실패했습니다.",
					description: `${error.message}`,
				};
			},
		});
	};

	const columns = createColumns(approveWalletLost);

	const table = useReactTable({
		data: transformedData,
		columns,
		pageCount,
		manualPagination: true,
		getCoreRowModel: getCoreRowModel(),
		getPaginationRowModel: getPaginationRowModel(),
		onPaginationChange: (updater) =>
			setPage(functionalUpdate(updater, pagination).pageIndex + 1),
		state: {
			pagination,
		},
		debugTable: true,
	});

	return (
		<div className="flex flex-col gap-6">
			<DataTable table={table} />
		</div>
	);
};

export default MileageRequestTable;
