import type { Row } from "@tanstack/react-table";
import type { MileageColumns } from "./columns.tsx";

import { useMemo } from "react";

import { useSuspenseQuery } from "@tanstack/react-query";
import {
	functionalUpdate,
	getCoreRowModel,
	getPaginationRowModel,
	useReactTable,
} from "@tanstack/react-table";
import { useNavigate } from "react-router";

import { MILEAGE_STATUS, TRANSACTION_STATUS } from "@shared/api";
import {
	parseToFormattedDate,
	pickEnumValue,
	useClampPage,
	useListSearchParams,
} from "@shared/lib";
import { mileageQueries } from "@/entities/mileage";
import { DataTable } from "@/shared/ui";

import { columns } from "./columns.tsx";
import MileageFilter from "./MileageFilter.tsx";
import { toast } from "sonner";

const PAGE_SIZE = 10;
const FILTER_KEYS = ["status", "studentId"] as const;
const STATUS_VALUES = Object.values(MILEAGE_STATUS);

const MileageRequestTable = () => {
	const navigate = useNavigate();

	const { page, filters, filterKey, setPage, setFilters, resetFilters } =
		useListSearchParams(FILTER_KEYS);
	const status = pickEnumValue(filters.status, STATUS_VALUES);
	const pagination = { pageIndex: page - 1, pageSize: PAGE_SIZE };

	const {
		data: { data, meta },
	} = useSuspenseQuery(
		mileageQueries.getMileageList({
			page,
			limit: PAGE_SIZE,
			...(status && { status }),
			...(filters.studentId && { studentId: filters.studentId }),
		}),
	);

	const pageCount = Math.ceil((meta.total ?? 0) / PAGE_SIZE);
	useClampPage(page, pageCount, setPage);

  console.log(data);

	const transformedData = useMemo(
		() =>
			data.map((mileage) => ({
				id: mileage.id,
				studentName: mileage.student?.name ?? "",
				department: mileage.student?.department ?? "",
				studentId: mileage.student?.student_id ?? "",
				mileageCategoryName: mileage.mileage_category_name,
				mileageActivityName: mileage.mileage_activity_name,
				transactionStatus: mileage.transaction_status,
				status: mileage.status,
				createdAt: parseToFormattedDate(mileage.created_at),
			})),
		[data],
	);

	const onRowClick = (row: Row<MileageColumns>) => {
    if(row.original.transactionStatus === TRANSACTION_STATUS.PROCESSING) {
      toast.info("아직 블록체인에 기록되지 않은 요청입니다.", {
        description: "잠시만 기다려주세요.(잠시 후 새로고침 해주세요.)",
      })
      return;
    }
		navigate(`/request/${row.original.id}`);
	};

	const handleFilter = (filterValues: {
		status: MILEAGE_STATUS | "";
		studentId: string;
	}) => {
		setFilters(filterValues);
	};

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
		<div className="flex flex-col gap-4">
			<MileageFilter
				key={filterKey}
				defaultValues={{ status: status ?? "", studentId: filters.studentId }}
				onFilter={handleFilter}
				onReset={resetFilters}
			/>
			<DataTable table={table} onRowClick={onRowClick} />
		</div>
	);
};

export default MileageRequestTable;
